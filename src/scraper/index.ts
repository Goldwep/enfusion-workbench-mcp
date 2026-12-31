import { statSync } from "node:fs";
import {
  readHtmlFromZip,
  readFileFromZip,
  resolveDocsSource,
  detectBuildBranch,
} from "./source-local.js";
import {
  parseAnnotatedPage,
  parseClassPage,
  parseHierarchyPage,
  parseGroupPage,
  parseTutorialPage,
} from "./doxygen-parser.js";
import { writeOutput, type ScrapeOutput } from "./writer.js";
import { locateSourceIndex } from "./backfill-io.js";
import type { SourceIndex } from "../census/source-index.js";
import { logger } from "../utils/logger.js";
import type { ClassInfo, GroupInfo, HierarchyNode, WikiPage } from "../index/types.js";

export interface ScrapeOptions {
  source: "local" | "remote";
  workbenchPath: string;
  dataDir: string;
  /**
   * Backfill from the E02 source index (default true): the index file given
   * here, else the census's current build in the artifacts folder. Skipped,
   * with a log line, when no index is present.
   */
  backfill?: boolean;
  sourceIndexFile?: string;
}

/**
 * File names of class pages: `interface<Name>.html`. Doxygen keeps the class
 * name's case in the file name, so a lowercase-named class has a lowercase
 * page (`interfacestring.html`, `interfaceglobal__pointer.html`), and a
 * template's page may carry a suffix (`interfacearray-1-g.html`).
 */
export const CLASS_PAGE_PATTERN = /^interface[A-Za-z0-9_].*\.html$/;

/** A class page to parse: a class page file name that is not a `-members` (all members) list. */
export function isClassPageFile(filename: string): boolean {
  return CLASS_PAGE_PATTERN.test(filename) && !filename.includes("-members");
}

function scrapeLocalSource(
  workbenchPath: string,
  source: "enfusion" | "arma",
): {
  classes: ClassInfo[];
  groups: GroupInfo[];
  hierarchy: HierarchyNode[];
  wikiPages: WikiPage[];
} {
  const classes: ClassInfo[] = [];
  const groups: GroupInfo[] = [];
  let hierarchy: HierarchyNode[] = [];
  const wikiPages: WikiPage[] = [];

  // 1. Parse annotated.html for the class list
  const annotatedHtml = readFileFromZip(workbenchPath, source, "annotated.html");
  if (!annotatedHtml) {
    logger.error(`Could not read annotated.html from ${source} zip`);
    return { classes, groups, hierarchy, wikiPages };
  }

  const classList = parseAnnotatedPage(annotatedHtml);
  logger.info(`Found ${classList.length} classes in ${source} annotated.html`);

  // 2. Parse hierarchy.html
  const hierarchyHtml = readFileFromZip(workbenchPath, source, "hierarchy.html");
  if (hierarchyHtml) {
    hierarchy = parseHierarchyPage(hierarchyHtml);
    logger.info(`Parsed ${hierarchy.length} hierarchy nodes from ${source}`);
  }

  // 3. Parse each class page
  let processed = 0;
  for (const entry of readHtmlFromZip(workbenchPath, source, CLASS_PAGE_PATTERN)) {
    // Skip -members.html files
    if (!isClassPageFile(entry.filename)) continue;

    try {
      const classInfo = parseClassPage(entry.html, source, entry.filename);
      if (classInfo.name) {
        classes.push(classInfo);
      }
    } catch (e) {
      logger.warn(`Failed to parse ${entry.filename}: ${e}`);
    }

    processed++;
    if (processed % 200 === 0) {
      logger.info(`  Parsed ${processed} class pages from ${source}...`);
    }
  }
  logger.info(`Parsed ${classes.length} classes from ${source}`);

  // 4. Parse group pages
  for (const entry of readHtmlFromZip(workbenchPath, source, /^group__.*\.html$/)) {
    try {
      const group = parseGroupPage(entry.html);
      if (group.name) {
        groups.push(group);
      }
    } catch (e) {
      logger.warn(`Failed to parse group ${entry.filename}: ${e}`);
    }
  }
  logger.info(`Parsed ${groups.length} groups from ${source}`);

  // 5. Parse tutorial pages (Page_*.html)
  for (const entry of readHtmlFromZip(workbenchPath, source, /^Page_.*\.html$/)) {
    try {
      const page = parseTutorialPage(entry.html, source, entry.filename);
      if (page.title) {
        wikiPages.push(page);
      }
    } catch (e) {
      logger.warn(`Failed to parse tutorial ${entry.filename}: ${e}`);
    }
  }
  logger.info(`Parsed ${wikiPages.length} tutorial pages from ${source}`);

  // 6. Cross-reference hierarchy with class data.
  //
  // The hierarchy parsed from hierarchy.html is the authoritative source for
  // inheritance relationships.  The <map><area> diagram parser in parseClassPage
  // is a heuristic that frequently reverses parent/child direction (especially
  // for root classes with no ancestors), so we override its results with
  // hierarchy data whenever available.
  const hChildMap = new Map<string, string[]>(); // parent → children
  const hParentMap = new Map<string, string[]>(); // child → parents

  for (const node of hierarchy) {
    for (const child of node.children) {
      // parent → child
      let children = hChildMap.get(node.name);
      if (!children) {
        children = [];
        hChildMap.set(node.name, children);
      }
      children.push(child);

      // child → parent (inverted)
      let parents = hParentMap.get(child);
      if (!parents) {
        parents = [];
        hParentMap.set(child, parents);
      }
      if (!parents.includes(node.name)) {
        parents.push(node.name);
      }
    }
  }

  const classesInHierarchy = new Set([...hChildMap.keys(), ...hParentMap.keys()]);

  for (const cls of classes) {
    if (classesInHierarchy.has(cls.name)) {
      // Hierarchy data is authoritative — override map-derived relationships
      cls.parents = hParentMap.get(cls.name) ?? [];
      cls.children = hChildMap.get(cls.name) ?? [];
    }
    // Classes not in the hierarchy keep their map-derived data (best-effort).
  }

  // 7. Validate: detect and fix circular parent references.
  //    If A.parents includes B AND B.parents includes A, one direction is wrong.
  //    Remove the less-likely direction.
  const classMap = new Map(classes.map((c) => [c.name, c]));
  for (const cls of classes) {
    cls.parents = cls.parents.filter((parentName) => {
      const parentCls = classMap.get(parentName);
      if (!parentCls) return true; // keep refs to unknown classes
      if (parentCls.parents.includes(cls.name)) {
        // Circular reference detected. Use heuristic: SCR_X extends X, not vice versa.
        // Also: a class with MORE descendants is more likely the parent.
        const clsIsScr = cls.name.startsWith("SCR_") && !parentName.startsWith("SCR_");
        if (clsIsScr) return true; // SCR_X extends X — this direction is correct
        const parentIsScr = parentName.startsWith("SCR_") && !cls.name.startsWith("SCR_");
        if (parentIsScr) return false; // X says parent is SCR_X — wrong
        // For non-SCR pairs, keep the one where parent has more children
        return parentCls.children.length >= cls.children.length;
      }
      return true;
    });
  }

  logger.info(
    `Hierarchy cross-reference: ${classesInHierarchy.size} classes updated from hierarchy data`,
  );

  return { classes, groups, hierarchy, wikiPages };
}

export async function scrape(options: ScrapeOptions): Promise<void> {
  logger.info(`Starting scrape (source: ${options.source})`);

  if (options.source === "remote") {
    logger.error("Remote scraping is not implemented. Use --source local (npm run scrape).");
    process.exit(1);
  }

  // Scrape both API sources from local zips
  logger.info("=== Scraping Enfusion Engine API ===");
  const enfusion = scrapeLocalSource(options.workbenchPath, "enfusion");

  logger.info("=== Scraping Arma Reforger API ===");
  const arma = scrapeLocalSource(options.workbenchPath, "arma");

  // Provenance marker — capture which install + build the scrape came from.
  const sourceMeta: Record<
    string,
    { present: boolean; kind?: "zip" | "dir"; mtime?: string; sizeBytes?: number }
  > = {};
  for (const src of ["enfusion", "arma"] as const) {
    const docs = resolveDocsSource(options.workbenchPath, src);
    if (docs) {
      const st = statSync(docs.path);
      sourceMeta[src] = {
        present: true,
        kind: docs.kind,
        mtime: st.mtime.toISOString(),
        // Size only meaningful for zips; directories report their dirent size.
        ...(docs.kind === "zip" ? { sizeBytes: st.size } : {}),
      };
    } else {
      sourceMeta[src] = { present: false };
    }
  }

  const output: ScrapeOutput = {
    enfusionClasses: enfusion.classes,
    armaClasses: arma.classes,
    hierarchy: [...enfusion.hierarchy, ...arma.hierarchy],
    groups: [...enfusion.groups, ...arma.groups],
    wikiPages: [...enfusion.wikiPages, ...arma.wikiPages],
    meta: {
      scrapedAt: new Date().toISOString(),
      workbenchPath: options.workbenchPath,
      sources: sourceMeta,
      buildBranch:
        detectBuildBranch(options.workbenchPath, "arma") ??
        detectBuildBranch(options.workbenchPath, "enfusion"),
    },
  };

  let sourceIndex: SourceIndex | undefined;
  if (options.backfill !== false) {
    const found = locateSourceIndex({ dataDir: options.dataDir, file: options.sourceIndexFile });
    if (found.status === "found") {
      sourceIndex = found.index;
      logger.info(`Source backfill from the source index of build ${found.build}`);
    } else {
      logger.warn(`Source backfill skipped: ${found.reason}`);
    }
  }

  writeOutput(options.dataDir, output, { sourceIndex });

  // A scraped file the size cap held back is written without its pak layer:
  // the index then lacks what the source declares. Fail the run so a
  // re-baseline stops here instead of committing the incomplete file.
  const carried = output.meta?.sourceBackfill?.files;
  if (carried) {
    const scraped = [
      ["enfusion-classes.json", enfusion.classes.length],
      ["arma-classes.json", arma.classes.length],
    ] as const;
    const heldBack = scraped.filter(([file, n]) => n > 0 && !carried.includes(file));
    if (heldBack.length > 0) {
      logger.error(
        `Scrape incomplete: ${heldBack.map(([f]) => f).join(", ")} written without the pak layer (size cap, plan risk R20). The index lacks methods the source declares; resolve the cap before committing.`,
      );
      process.exitCode = 1;
    }
  }
}
