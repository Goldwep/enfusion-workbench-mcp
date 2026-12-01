import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type {
  SearchEngine,
  MethodSearchResult,
  EnumSearchResult,
  PropertySearchResult,
} from "../index/search-engine.js";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { ClassInfo, SourceProvenance } from "../index/types.js";
import { normalizeClassName } from "../scraper/signature.js";

/** `<repo>/data`, the default data folder (config.ts), from both `src/tools/` and `dist/tools/`. */
const DEFAULT_DATA_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..", "data");

const buildLines = new Map<string, string>();

/**
 * The data folder the engine loaded its index from (its constructor argument), so the build
 * line describes the index the answers come from; the default data folder when unreadable.
 */
export function engineDataDir(searchEngine: SearchEngine): string {
  const dir = (searchEngine as unknown as { dataDir?: unknown }).dataDir;
  return typeof dir === "string" && dir.length > 0 ? dir : DEFAULT_DATA_DIR;
}

/**
 * The line that says which build the API index was scraped from (A267), read from
 * `<dataDir>/api/scrape-meta.json`: `sourceBackfill.build` and `buildBranch`, for example
 * `Index: 1.8.0.13 scrape (stable_1_88_80)`. Empty when the file is missing or names no build.
 * api_search and component_search print it under every answer.
 */
export function indexBuildLine(dataDir: string = DEFAULT_DATA_DIR): string {
  const cached = buildLines.get(dataDir);
  if (cached !== undefined) return cached;
  let line = "";
  try {
    const meta = JSON.parse(readFileSync(resolve(dataDir, "api", "scrape-meta.json"), "utf-8")) as {
      buildBranch?: unknown;
      sourceBackfill?: { build?: unknown };
    };
    const build = typeof meta.sourceBackfill?.build === "string" ? meta.sourceBackfill.build : "";
    const branch = typeof meta.buildBranch === "string" ? meta.buildBranch : "";
    if (build) line = `Index: ${build} scrape${branch ? ` (${branch})` : ""}`;
    else if (branch) line = `Index: ${branch} scrape`;
  } catch {
    // no scrape metadata: say nothing about the build
  }
  buildLines.set(dataDir, line);
  return line;
}

/** `text` with the index build line under it, when one is known. */
export function withIndexBuild(text: string, dataDir?: string): string {
  const line = indexBuildLine(dataDir);
  return line ? `${text}\n\n${line}` : text;
}

/** A guard as the source writes it: `ENABLE_DIAG` → `#ifdef ENABLE_DIAG`, `!WORKBENCH` → `#ifndef WORKBENCH`, `if <expr>` → `#if <expr>`. */
function guardDirective(guard: string): string {
  if (guard.startsWith("if ")) return `#${guard}`;
  if (guard.startsWith("!")) return `#ifndef ${guard.slice(1)}`;
  return `#ifdef ${guard}`;
}

/**
 * Note appended to the printed line of a method or class the source backfill
 * added (`origin: "pak"`): the game's script source declares it and the
 * scraped API index lacked it, and, when it is guarded, the condition it
 * exists under. It does not say Bohemia's documentation lacks it: many such
 * entries are on Bohemia's pages (protected static methods, the pages of
 * `string`, `int` and the other lowercase-named classes) and the scraper
 * missed them. Empty for a Doxygen entry, so its line prints as before.
 *
 * The one provenance note of the tools: component_search prints it too.
 */
export function provenanceNote(entry: SourceProvenance): string {
  if (entry.origin !== "pak") return "";
  const guards =
    entry.guards && entry.guards.length > 0
      ? `; only under ${entry.guards.map(guardDirective).join(" and ")}`
      : "";
  return ` [added from the game's script source; missing from the scraped API index${guards}]`;
}

interface InheritedContext {
  methods: MethodSearchResult[];
  properties: PropertySearchResult[];
  enums: EnumSearchResult[];
  parentClassNames: string[];
  totalAncestorCount: number;
}

function formatClassResult(
  cls: ClassInfo,
  verbose = true,
  inherited?: InheritedContext,
  siblingClassNames?: string[],
  childNames: string[] = cls.children,
): string {
  const lines: string[] = [];
  lines.push(`## ${cls.name}`);
  lines.push(
    `Source: ${cls.source === "enfusion" ? "Enfusion Engine" : "Arma Reforger"} API${provenanceNote(cls)}`,
  );
  if (cls.group) lines.push(`Group: ${cls.group}`);
  if (cls.parents.length > 0) lines.push(`Inherits from: ${cls.parents.join(", ")}`);
  if (childNames.length > 0) {
    const shown = childNames.slice(0, 10);
    const suffix = childNames.length > 10 ? ` ... and ${childNames.length - 10} more` : "";
    lines.push(`Direct subclasses: ${shown.join(", ")}${suffix}`);
  }

  if (cls.brief) {
    lines.push("");
    lines.push(cls.brief);
  }

  if (verbose && cls.description && cls.description !== cls.brief) {
    lines.push("");
    lines.push(cls.description);
  }

  // Enums
  const enums = cls.enums || [];
  if (enums.length > 0) {
    lines.push("");
    lines.push(`### Enums (${enums.length})`);
    for (const e of enums) {
      const desc = e.description ? ` -- ${e.description}` : "";
      lines.push(`- **${e.name}**${desc}`);
      if (verbose && e.values.length > 0) {
        const shown = e.values.slice(0, 20);
        for (const v of shown) {
          const valStr = v.value ? ` = ${v.value}` : "";
          const valDesc = v.description ? ` -- ${v.description}` : "";
          lines.push(`  - ${v.name}${valStr}${valDesc}`);
        }
        if (e.values.length > 20) {
          lines.push(`  - ... and ${e.values.length - 20} more values`);
        }
      }
    }
  }

  // Static methods
  const staticMethods = cls.staticMethods || [];
  if (staticMethods.length > 0) {
    const shown = verbose ? staticMethods : staticMethods.slice(0, 10);
    lines.push("");
    lines.push(`### Static Methods (${staticMethods.length})`);
    for (const m of shown) {
      const desc = m.description ? ` -- ${m.description}` : "";
      lines.push(`- ${m.signature}${provenanceNote(m)}${desc}`);
    }
    if (!verbose && staticMethods.length > 10) {
      lines.push(`  ... and ${staticMethods.length - 10} more`);
    }
  }

  // Public methods
  if (cls.methods.length > 0) {
    const shown = verbose ? cls.methods : cls.methods.slice(0, 10);
    lines.push("");
    lines.push(`### Public Methods (${cls.methods.length})`);
    for (const m of shown) {
      const desc = m.description ? ` -- ${m.description}` : "";
      lines.push(`- ${m.signature}${provenanceNote(m)}${desc}`);
    }
    if (!verbose && cls.methods.length > 10) {
      lines.push(`  ... and ${cls.methods.length - 10} more`);
    }
  }

  if (!verbose) {
    const hidden = cls.protectedMethods.length + (cls.protectedProperties || []).length;
    if (hidden > 0) {
      lines.push("");
      lines.push(
        `(${hidden} protected member(s) not shown; search the exact class name to list them)`,
      );
    }
  }

  if (verbose && cls.protectedMethods.length > 0) {
    lines.push("");
    lines.push(`### Protected Methods (${cls.protectedMethods.length})`);
    for (const m of cls.protectedMethods) {
      const desc = m.description ? ` -- ${m.description}` : "";
      lines.push(`- ${m.signature}${provenanceNote(m)}${desc}`);
    }
  }

  // Properties
  const properties = cls.properties || [];
  if (properties.length > 0) {
    const shown = verbose ? properties : properties.slice(0, 10);
    lines.push("");
    lines.push(`### Properties (${properties.length})`);
    for (const p of shown) {
      const desc = p.description ? ` -- ${p.description}` : "";
      lines.push(`- ${p.type} **${p.name}**${desc}`);
    }
    if (!verbose && properties.length > 10) {
      lines.push(`  ... and ${properties.length - 10} more`);
    }
  }

  if (verbose) {
    const protectedProps = cls.protectedProperties || [];
    if (protectedProps.length > 0) {
      lines.push("");
      lines.push(`### Protected Properties (${protectedProps.length})`);
      for (const p of protectedProps) {
        const desc = p.description ? ` -- ${p.description}` : "";
        lines.push(`- ${p.type} **${p.name}**${desc}`);
      }
    }
  }

  // Inherited members from parent classes
  if (
    verbose &&
    inherited &&
    inherited.methods.length + inherited.properties.length + inherited.enums.length > 0
  ) {
    const shownCount = inherited.parentClassNames.length;
    const moreNote =
      inherited.totalAncestorCount > shownCount
        ? ` (showing ${shownCount} of ${inherited.totalAncestorCount} ancestor classes)`
        : "";
    lines.push("");
    lines.push(`### Inherited Members${moreNote}`);
    lines.push(`From: ${inherited.parentClassNames.join(", ")}`);

    // Group methods by parent class
    const methodsByClass = new Map<string, MethodSearchResult[]>();
    for (const m of inherited.methods) {
      let arr = methodsByClass.get(m.className);
      if (!arr) {
        arr = [];
        methodsByClass.set(m.className, arr);
      }
      arr.push(m);
    }

    for (const parentName of inherited.parentClassNames) {
      const parentMethods = methodsByClass.get(parentName) || [];
      if (parentMethods.length === 0) continue;
      lines.push("");
      lines.push(`#### ${parentName}`);
      for (const m of parentMethods) {
        lines.push(`- ${m.method.signature}${provenanceNote(m.method)}`);
      }
    }

    // Inherited properties (compact)
    if (inherited.properties.length > 0) {
      lines.push("");
      lines.push("#### Inherited Properties");
      const shown = inherited.properties.slice(0, 20);
      for (const p of shown) {
        lines.push(`- ${p.property.type} **${p.property.name}** *(from ${p.className})*`);
      }
      if (inherited.properties.length > 20) {
        lines.push(`  ... and ${inherited.properties.length - 20} more`);
      }
    }

    // Inherited enums (compact)
    if (inherited.enums.length > 0) {
      lines.push("");
      lines.push("#### Inherited Enums");
      for (const e of inherited.enums) {
        lines.push(`- **${e.enumInfo.name}** *(from ${e.className})*`);
      }
    }
  }

  // Related classes in the same API group
  if (verbose && siblingClassNames && siblingClassNames.length > 0) {
    lines.push("");
    lines.push("### Related Classes in Group");
    const shown = siblingClassNames.slice(0, 15);
    for (const name of shown) {
      lines.push(`- ${name}`);
    }
    if (siblingClassNames.length > 15) {
      lines.push(`  ... and ${siblingClassNames.length - 15} more`);
    }
  }

  if (cls.sourceFile) {
    lines.push("");
    lines.push(`Source file: ${cls.sourceFile}`);
  }
  if (cls.docsUrl) {
    lines.push(`Docs: ${cls.docsUrl}`);
  }

  return lines.join("\n");
}

/** Marker for a method the fuzzy fallback found (edit distance or trigram), not a name match. */
function fuzzyNote(r: MethodSearchResult): string {
  return r.fuzzy ? " [fuzzy match: the name differs from the query]" : "";
}

/**
 * Answer for type: 'enum' with no results. The shipped scrape holds no enum declarations
 * (A256), so say that only enum-like constant classes are searchable.
 */
export function noEnumsText(query: string, enumDeclarationCount: number): string {
  const base = `No enums found matching "${query}".`;
  return enumDeclarationCount === 0
    ? `${base} The scraped index holds no enum declarations; only enum-like constant classes (no methods, every property static or const) are searchable. Try type: 'class' or 'any' for the enum's name.`
    : base;
}

function formatMethodResult(results: MethodSearchResult[]): string {
  const lines: string[] = [];
  lines.push(`Found ${results.length} method match${results.length !== 1 ? "es" : ""}:\n`);

  for (let i = 0; i < results.length; i++) {
    const r = results[i];
    lines.push(
      `${i + 1}. ${r.className}.${r.method.signature}${provenanceNote(r.method)}${fuzzyNote(r)}`,
    );
    if (r.method.description) {
      lines.push(`   ${r.method.description}`);
    }
    const sourceLabel = r.classSource === "enfusion" ? "Enfusion Engine" : "Arma Reforger";
    lines.push(
      `   Class: ${r.className} (${sourceLabel}${r.classGroup ? ` > ${r.classGroup}` : ""})`,
    );
    lines.push("");
  }

  return lines.join("\n");
}

function formatEnumResult(results: EnumSearchResult[]): string {
  const lines: string[] = [];
  lines.push(`Found ${results.length} enum match${results.length !== 1 ? "es" : ""}:\n`);

  for (let i = 0; i < results.length; i++) {
    const r = results[i];
    const sourceLabel = r.classSource === "enfusion" ? "Enfusion Engine" : "Arma Reforger";
    const isEnumLike = r.enumInfo.description.startsWith("[Enum-like class]");
    const label = isEnumLike ? "enum-like class" : `in ${r.className}`;
    lines.push(`${i + 1}. **${r.enumInfo.name}** (${label})`);
    if (r.enumInfo.description) {
      lines.push(`   ${r.enumInfo.description}`);
    }
    lines.push(`   Source: ${sourceLabel}${r.classGroup ? ` > ${r.classGroup}` : ""}`);
    if (r.enumInfo.values.length > 0) {
      lines.push("   Values:");
      const shown = r.enumInfo.values.slice(0, 20);
      for (const v of shown) {
        const valStr = v.value ? ` = ${v.value}` : "";
        const valDesc = v.description ? ` -- ${v.description}` : "";
        lines.push(`   - ${v.name}${valStr}${valDesc}`);
      }
      if (r.enumInfo.values.length > 20) {
        lines.push(`   - ... and ${r.enumInfo.values.length - 20} more values`);
      }
    }
    lines.push("");
  }

  return lines.join("\n");
}

export const MAX_TREE_CHILDREN = 20;

export function formatTreeNode(
  cls: ClassInfo | undefined,
  name: string,
  isTarget: boolean,
): string {
  if (!cls) return `${name} (?)${isTarget ? "  ◀ TARGET" : ""}`;

  const methodCount =
    (cls.methods?.length || 0) +
    (cls.protectedMethods?.length || 0) +
    (cls.staticMethods?.length || 0);
  const propCount = (cls.properties?.length || 0) + (cls.protectedProperties?.length || 0);
  const counts = `${methodCount}m, ${propCount}p`;
  let brief = "";
  if (cls.brief) {
    brief = cls.brief.length > 60 ? ` — ${cls.brief.slice(0, 57)}...` : ` — ${cls.brief}`;
  }
  const marker = isTarget ? "  ◀ TARGET" : "";
  // A class stored under its raw page title prints under the normalised name
  // the children lists use (`Tuple2`, not `Tuple2< Class T1, Class T2 > Interface Template Reference`).
  return `${normalizeClassName(cls.name)} (${counts})${brief}${marker}`;
}

export function formatClassTree(targetClass: ClassInfo, searchEngine: SearchEngine): string {
  const lines: string[] = [];
  lines.push(`Class Hierarchy: ${targetClass.name}`);
  lines.push("");

  // Get the primary inheritance chain (root → ... → target)
  const chain = searchEngine.getInheritanceChain(targetClass.name);

  // Render ancestors as a linear chain
  for (let i = 0; i < chain.length; i++) {
    const name = chain[i];
    const cls = searchEngine.getClass(name);
    const isTarget = name === targetClass.name;
    const nodeText = formatTreeNode(cls, name, isTarget);
    if (i === 0) {
      lines.push(nodeText);
    } else {
      const indent = "    ".repeat(i - 1);
      lines.push(`${indent}└── ${nodeText}`);
    }
  }

  // Render immediate children below the target (stored children plus the
  // classes that name the target as a parent)
  const children = searchEngine.getChildren(targetClass.name);
  if (children.length > 0) {
    const depth = chain.length - 1; // indent level for children
    const indent = "    ".repeat(depth);
    const shown = children.slice(0, MAX_TREE_CHILDREN);
    for (let i = 0; i < shown.length; i++) {
      const childName = shown[i];
      const childCls = searchEngine.getClass(childName);
      const isLast = i === shown.length - 1 && children.length <= MAX_TREE_CHILDREN;
      const connector = isLast ? "└── " : "├── ";
      lines.push(`${indent}${connector}${formatTreeNode(childCls, childName, false)}`);
    }
    if (children.length > MAX_TREE_CHILDREN) {
      lines.push(`${indent}└── ... and ${children.length - MAX_TREE_CHILDREN} more`);
    }
  }

  // Note secondary parents (multi-inheritance)
  if (targetClass.parents.length > 1) {
    const secondary = targetClass.parents.slice(1);
    lines.push("");
    lines.push(`Also inherits from: ${secondary.join(", ")}`);
  }

  // Footer
  lines.push("");
  const sourceLabel = targetClass.source === "enfusion" ? "Enfusion Engine" : "Arma Reforger";
  lines.push(`Source: ${sourceLabel} API${provenanceNote(targetClass)}`);
  if (targetClass.docsUrl) {
    lines.push(`Docs: ${targetClass.docsUrl}`);
  }

  return lines.join("\n");
}

function formatPropertyResult(results: PropertySearchResult[]): string {
  const lines: string[] = [];
  lines.push(`Found ${results.length} property match${results.length !== 1 ? "es" : ""}:\n`);

  for (let i = 0; i < results.length; i++) {
    const r = results[i];
    const sourceLabel = r.classSource === "enfusion" ? "Enfusion Engine" : "Arma Reforger";
    lines.push(`${i + 1}. ${r.className}.${r.property.name} : ${r.property.type}`);
    if (r.property.description) {
      lines.push(`   ${r.property.description}`);
    }
    lines.push(
      `   Class: ${r.className} (${sourceLabel}${r.classGroup ? ` > ${r.classGroup}` : ""})`,
    );
    lines.push("");
  }

  return lines.join("\n");
}

/** One class in full: every member, its inherited members and its group's other classes. */
function formatClassVerbose(cls: ClassInfo, searchEngine: SearchEngine): string {
  let inheritedCtx: InheritedContext | undefined;
  if (cls.parents.length > 0) {
    const chain = searchEngine.getInheritanceChain(cls.name);
    const inherited = searchEngine.getInheritedMembersLimited(cls.name, 3);
    inheritedCtx = { ...inherited, totalAncestorCount: chain.length - 1 };
  }
  let siblings: string[] | undefined;
  if (cls.group) {
    const group = searchEngine.getGroup(cls.group);
    if (group) siblings = group.classes.filter((name) => name !== cls.name);
  }
  return formatClassResult(cls, true, inheritedCtx, siblings, searchEngine.getChildren(cls.name));
}

/** The class whose name is the query (any case), shown in full when other classes also match. */
function exactClassOf(classes: readonly ClassInfo[], query: string): ClassInfo | undefined {
  const q = query.trim().toLowerCase();
  return classes.find((c) => c.name.toLowerCase() === q);
}

/** `dataDir` locates scrape-meta.json; by default the folder the engine loaded. */
export function registerApiSearch(
  server: McpServer,
  searchEngine: SearchEngine,
  dataDir: string = engineDataDir(searchEngine),
): void {
  server.registerTool(
    "api_search",
    {
      description:
        "Search the Enfusion / Arma Reforger script API by class name, method name, or keyword. A class whose name is the query (any case), or the only class that matches, is shown in full: every member including protected ones, the methods inherited from its parent classes, and related sibling classes from the same API group; other matching classes are listed in a short form (or by name only for type: 'class'). type: 'enum' finds enum-like constant classes (no methods, every property static or const); the scraped index holds no enum declarations, so a real enum is not found by it. A method the fuzzy fallback found is marked as a fuzzy match. Every answer ends with the build the index was scraped from. Use format: 'tree' with class searches to visualize the full inheritance hierarchy as an ASCII tree. For component-specific searches (finding what to attach to entities), use the component_search tool for more targeted filtering by category and event handlers.",
      inputSchema: {
        query: z.string().describe("Class name, method name, or keyword to search for"),
        type: z
          .enum(["class", "method", "enum", "property", "any"])
          .default("any")
          .describe(
            "Narrow search to classes, methods, enum-like constant classes ('enum'), or properties",
          ),
        source: z
          .enum(["enfusion", "arma", "all"])
          .default("all")
          .describe("Search enfusion engine API, arma reforger API, or both"),
        limit: z.number().min(1).max(50).default(10).describe("Maximum results to return"),
        format: z
          .enum(["detailed", "tree"])
          .default("detailed")
          .describe(
            "Output format: 'detailed' (default markdown) or 'tree' (ASCII inheritance tree, class searches only)",
          ),
      },
    },
    async ({ query, type, source, limit, format }) => {
      let text: string;

      if (type === "class") {
        const results = searchEngine.searchClasses(query, source, limit);
        if (results.length === 0) {
          text = `No classes found matching "${query}".`;
        } else if (format === "tree") {
          text = formatClassTree(results[0], searchEngine);
          if (results.length > 1) {
            const others = results
              .slice(1, 5)
              .map((c) => `- ${c.name}`)
              .join("\n");
            text += `\n\n---\nOther matches:\n${others}`;
            if (results.length > 5) {
              text += `\n... and ${results.length - 5} more`;
            }
          }
        } else if (results.length === 1 || exactClassOf(results, query)) {
          // The class the query names (or the only match) in full; the other matches by name.
          const cls = results.length === 1 ? results[0] : exactClassOf(results, query)!;
          text = formatClassVerbose(cls, searchEngine);
          const others = results.filter((c) => c !== cls);
          if (others.length > 0) {
            text += `\n\n---\nOther matches:\n${others.map((c) => `- ${c.name}`).join("\n")}`;
          }
        } else {
          text = results
            .map((cls) =>
              formatClassResult(
                cls,
                false,
                undefined,
                undefined,
                searchEngine.getChildren(cls.name),
              ),
            )
            .join("\n\n---\n\n");
        }
      } else if (type === "method") {
        const results = searchEngine.searchMethods(query, source, limit);
        if (results.length === 0) {
          text = `No methods found matching "${query}".`;
        } else {
          text = formatMethodResult(results);
        }
      } else if (type === "enum") {
        const results = searchEngine.searchEnums(query, source, limit);
        if (results.length === 0) {
          text = noEnumsText(query, searchEngine.getEnumDeclarationCount());
        } else {
          text = formatEnumResult(results);
        }
      } else if (type === "property") {
        const results = searchEngine.searchProperties(query, source, limit);
        if (results.length === 0) {
          text = `No properties found matching "${query}".`;
        } else {
          text = formatPropertyResult(results);
        }
      } else {
        const results = searchEngine.searchAny(query, source, limit);
        if (results.length === 0) {
          text = `No results found for "${query}".`;
        } else if (format === "tree" && results[0].type === "class" && results[0].classInfo) {
          text = formatClassTree(results[0].classInfo, searchEngine);
          if (results.length > 1) {
            const others = results
              .slice(1, 5)
              .map((r) => {
                if (r.type === "class" && r.classInfo) return `- ${r.classInfo.name} (class)`;
                if (r.type === "method" && r.methodResult)
                  return `- ${r.methodResult.className}.${r.methodResult.method.name} (method)${provenanceNote(r.methodResult.method)}${fuzzyNote(r.methodResult)}`;
                if (r.type === "enum" && r.enumResult)
                  return `- ${r.enumResult.enumInfo.name} (enum)`;
                if (r.type === "property" && r.propertyResult)
                  return `- ${r.propertyResult.className}.${r.propertyResult.property.name} (property)`;
                return "";
              })
              .filter(Boolean)
              .join("\n");
            if (others) {
              text += `\n\n---\nOther matches:\n${others}`;
              if (results.length > 5) {
                text += `\n... and ${results.length - 5} more`;
              }
            }
          }
        } else {
          const parts: string[] = [];
          // The class the query names is shown in full even when other results match too.
          const exact = exactClassOf(
            results.flatMap((r) => (r.type === "class" && r.classInfo ? [r.classInfo] : [])),
            query,
          );
          for (const r of results) {
            if (r.type === "class" && r.classInfo) {
              const verbose = results.length === 1 || r.classInfo === exact;
              parts.push(
                verbose
                  ? formatClassVerbose(r.classInfo, searchEngine)
                  : formatClassResult(
                      r.classInfo,
                      false,
                      undefined,
                      undefined,
                      searchEngine.getChildren(r.classInfo.name),
                    ),
              );
            } else if (r.type === "method" && r.methodResult) {
              const mr = r.methodResult;
              const sourceLabel = mr.classSource === "enfusion" ? "Enfusion" : "Arma Reforger";
              parts.push(
                `**Method:** ${mr.className}.${mr.method.signature}${provenanceNote(mr.method)}${fuzzyNote(mr)}\n${mr.method.description || ""}\n(${sourceLabel}${mr.classGroup ? ` > ${mr.classGroup}` : ""})`,
              );
            } else if (r.type === "enum" && r.enumResult) {
              const er = r.enumResult;
              const sourceLabel = er.classSource === "enfusion" ? "Enfusion" : "Arma Reforger";
              const valList = er.enumInfo.values
                .slice(0, 5)
                .map((v) => v.name)
                .join(", ");
              const suffix = er.enumInfo.values.length > 5 ? ", ..." : "";
              parts.push(
                `**Enum:** ${er.className}.${er.enumInfo.name} { ${valList}${suffix} }\n${er.enumInfo.description || ""}\n(${sourceLabel}${er.classGroup ? ` > ${er.classGroup}` : ""})`,
              );
            } else if (r.type === "property" && r.propertyResult) {
              const pr = r.propertyResult;
              const sourceLabel = pr.classSource === "enfusion" ? "Enfusion" : "Arma Reforger";
              parts.push(
                `**Property:** ${pr.className}.${pr.property.name} : ${pr.property.type}\n${pr.property.description || ""}\n(${sourceLabel}${pr.classGroup ? ` > ${pr.classGroup}` : ""})`,
              );
            }
          }
          text = parts.join("\n\n---\n\n");
        }
      }

      return { content: [{ type: "text", text: withIndexBuild(text, dataDir) }] };
    },
  );
}
