import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

/**
 * `character_anim_pipeline_guide` — explainer for the Enfusion
 * character-animation file set.
 *
 * Bohemia's character setup (skeleton, .anm clips, .ast/.asi animation set,
 * .agf graph, .agr graph resource) is famously confusing for newcomers. Ships
 * as a PROMPT (not a tool) because the output is a static explainer the agent
 * should consume as guidance rather than a data query. The facts follow the
 * package KB (data/kb/patterns/Character_And_Animation/animation/core-concepts.md),
 * which stays the source of truth. See docs/L8-PLAN.md §L8 Wave 3.
 */
export function registerCharacterAnimPipelineGuidePrompt(server: McpServer): void {
  server.registerPrompt(
    "character_anim_pipeline_guide",
    {
      title: "Character animation pipeline guide",
      description:
        "Explain Enfusion's character-animation files (skeleton, .anm clips, .ast/.asi set, .agf graph, .agr resource), with build order and tool recommendations.",
      argsSchema: {
        target_character: z
          .string()
          .optional()
          .describe(
            "Character class this guide is being read for, e.g. 'soldier', 'civilian', 'pilot'. Default 'soldier'. Used only for examples — the pipeline is identical for any humanoid.",
          ),
        audience_level: z
          .enum(["beginner", "intermediate", "expert"])
          .optional()
          .describe(
            "Detail level: 'beginner' (what each file does + build order), 'intermediate' (adds validation tools + common pitfalls), 'expert' (adds DOWN/UP evaluation, random variant selection with the Switch node, legacy PAP/SIGA). Default 'beginner'.",
          ),
      },
    },
    ({ target_character, audience_level }) => {
      const char = target_character ?? "soldier";
      const level = audience_level ?? "beginner";

      const body = renderGuide(char, level);

      return {
        messages: [
          {
            role: "user" as const,
            content: { type: "text" as const, text: body },
          },
        ],
      };
    },
  );
}

function renderGuide(character: string, level: "beginner" | "intermediate" | "expert"): string {
  const sections: string[] = [];

  sections.push(`Walk me through Enfusion's character animation pipeline for a **${character}**. Target reading level: **${level}**.

I want to understand the file set — what each file does, what edits each one, and in what order I need to build them. Use the tools listed below; pull live patterns from \`wb_knowledge\` when you cite specifics (the KB file \`core-concepts.md\` is the reference this guide follows).

## 1. The files

Enfusion's animation system splits a character's animation into these files. All of them except the skeleton are edited in the Animation Editor, grouped by an \`.aw\` animation workspace.

| Layer | File | What it holds |
|---|---|---|
| **Skeleton** | \`.xob\` | Bone hierarchy + bind pose. Clips, IK chains and bone masks all refer to bones by name. |
| **Clips** | \`.txa\` → \`.anm\` | Recorded motions. \`.txa\` is the text source exported from Blender; Workbench compiles it to the binary \`.anm\`. Never edit an \`.anm\` directly. |
| **AST** (Animation Set Template) | \`.ast\` | The schema: group, column and animation names. The AGR, the AGF and the ASI all refer to it. |
| **ASI** (Animation Set Instance) | \`.asi\` | Maps the AST's abstract names (\`group.column.animation\`) to actual \`.anm\` files. One ASI per character variant or weapon config. Edited by hand or with \`animation_set\`; nothing regenerates it from the graph. |
| **AGF** (Animation Graph File) | \`.agf\` | The node graph: sheets of Queue, Source, StateMachine, Blend, Switch, IK2, ProcTransform ... nodes. \`Source\` nodes play clips by their 3-part AST name \`"Group.Column.AnimationName"\`. |
| **AGR** (Animation Graph Resource) | \`.agr\` | Top-level config: \`AnimSetTemplate\` (the \`.ast\`), \`ControlTemplate\` (Variables, Commands, IkChains, BoneMasks), GlobalTags, \`GraphFilesResourceNames\` (every \`.agf\` of the graph) and \`DefaultRunNode\` (the master Queue node evaluation starts from). |

How they connect: the prefab's animation component names the AGR (\`AnimGraph\`) and the ASI (\`AnimInstance\`) — the KB's script-integration prefab checklist shows the pair. The AGR lists its AGF files and its AST; AGF \`Source\` nodes name AST entries; the ASI resolves those entries to \`.anm\` clips, which play on the skeleton's bones.

The \`.ast\` / \`.asi\` / \`.anm\` files are only needed for baked clip playback. A graph that only drives bones procedurally (ProcTransform, IK) needs just the \`.agr\` + \`.agf\`.

## 2. Build order — bottom up

Build in this order. Skipping ahead means re-doing earlier work when names don't line up.

1. **Skeleton** — finalize the rig (\`.xob\`) first. Clips, IK chains and bone masks refer to its bone names.
2. **Clips** — export \`.txa\` from Blender and let Workbench compile them to \`.anm\`.
3. **AST** — declare the groups, columns and animation names the graph will play.
4. **ASI** — map each AST \`group.column.animation\` slot to its \`.anm\` file.
5. **AGF** — build the node graph; \`Source\` nodes use the same 3-part names as the ASI.
6. **AGR** — point \`AnimSetTemplate\` at the \`.ast\`, register every \`.agf\` in \`GraphFilesResourceNames\`, set \`DefaultRunNode\` to the master Queue node's exact (case-sensitive) name, declare the Variables, Commands, IK chains, bone masks and GlobalTags.

Broken references fail quietly: a 2-part \`Source\` name, an unregistered AGF or a mismatched \`DefaultRunNode\` give a graph that plays nothing rather than a clear error.

## 3. Tools available

For any character anim work, these MCP tools are the ones to reach for:

- **\`animation_graph\`** — \`.agf\` / \`.agr\` / \`.ast\` / \`.asi\` / \`.aw\` files offline. \`action: "inspect"\` summarizes a file, \`action: "validate"\` runs the validator rules (rules that fire on vanilla are warnings), \`action: "edit"\` edits AGF nodes and AGR files/variables/DefaultRunNode (dry run unless confirm).
- **\`animation_set\`** — read, validate and edit \`.ast\` and \`.asi\` (slots the AST lacks, unresolved \`.anm\`, map/unmap).
- **\`animation_workspace\`** — read, validate and edit the \`.aw\` workspace and the files it groups.
- **\`animation_find_unused_clips\`** — read-only text scan for \`.anm\` clips that no AGF, ASI, AGR or character \`.conf\` in the scanned roots references by path or GUID. It is not a reachability analysis: a clip used only from a root that was not scanned shows as unused. It never deletes.
- **\`weapon_pose_lint\`** — regex-only check of a character \`.agr\`'s GlobalTags block against an expected tag set (WEAPON, ADS, STANCE ...); case-sensitive.
- **\`wb_knowledge\`** — search the pre-loaded knowledge base for animation patterns. Run this *first* when you hit anything non-obvious. The character animation KB lives at \`data/kb/patterns/Character_And_Animation/animation/\` and includes:
  - **Animation Graph — Local Index** (\`query: "animation index"\`) — read first; picks AGF-node vs baked-clip approach
  - **Animation Core Concepts** (\`query: "animation core concepts"\`) — file types, AGR vs AGF, DOWN/UP evaluation, critical rules
  - **State Machine & Transition Guide** (\`query: "state machine transition"\`) — AGF StateMachine authoring, conditions
  - **Animation Node Reference** + **AGF Node Cheat Sheet** (\`query: "animation node reference"\` / \`"node cheatsheet"\`) — every AGF node type
  - **Animation Script Integration — Patterns & Pitfalls** (\`query: "AnimationControllerComponent script integration"\`) — SetVariable/CallCommand, lifecycle, replication
  - **Animation Lint Tools** (\`query: "animation lint tools"\`) — what \`animation_find_unused_clips\` and \`weapon_pose_lint\` check
  - **Procedural Animation System — PAP / SIGA Reference** (\`query: "procedural pap siga"\`) — legacy procedural system; AGF/AGR preferred for new work
  - **Vehicle Animation Graph — Reference** (\`query: "vehicle animation"\`) — vehicle-specific (skip unless mixing humanoid + vehicle)

Several of these tools (\`animation_graph\`, \`animation_set\`, \`animation_workspace\`, \`animation_find_unused_clips\`, \`weapon_pose_lint\`, \`wb_knowledge\`) are in the extended toolset; if one is missing from your tool list, say so — \`ENFUSION_TOOLSET=extended\` (or \`all\`) registers it.

Recommended opening move on any character anim task:

\`\`\`json
{ "tool": "wb_knowledge", "args": { "query": "${character} animation", "max_files": 2 } }
\`\`\`

If the results don't cover what you need, fall back to \`query: "index"\` to see every topic.`);

  if (level !== "beginner") {
    sections.push(`
## 4. Common pitfalls (intermediate)

- **Bone-name drift.** Clips, IK chains and bone masks refer to bones by name. Renaming a bone after clips exist means re-exporting the clips and fixing every chain and mask that named it.
- **Saving the AGF through the editor.** An AGF written in a text editor loads fine in Workbench, but saving it through the Animation Editor UI wipes its nodes. Edit the file, reopen the \`.aw\`, never save the AGF from the editor.
- **2-part Source names.** \`Source\` nodes and ASI mappings both need the 3-part \`"Group.Column.AnimationName"\` form; a 2-part name fails silently. \`animation_set action=validate\` reports ASI slots the AST lacks.
- **Empty AST.** Populate the \`.ast\` before opening an AGF that contains \`Source\` nodes — an empty AST makes Workbench blank the file.
- **AGR wiring.** Every AGF must be listed in \`GraphFilesResourceNames\`, and \`DefaultRunNode\` must match the master Queue node's \`Name\` exactly (case-sensitive).
- **GlobalTags case sensitivity.** \`weapon_pose_lint\` compares tags case-sensitively — run it whenever you add weapon stances.
- **Validate before commit.** Run \`animation_graph action=validate\` against the AGR/AGF before you commit; read its warnings against vanilla behaviour.
- **Unused clips.** \`animation_find_unused_clips\` after a refactor lists candidates; scan every root that might use a clip before deleting anything.`);
  }

  if (level === "expert") {
    sections.push(`
## 5. Expert layer — evaluation order, random variants, legacy PAP/SIGA

### DOWN / UP evaluation
Evaluation starts at the node named in the AGR's \`DefaultRunNode\`. In the DOWN phase logic travels from the master node toward the leaves: routing, branch pruning and StateMachine transition checks happen here, unless a transition sets \`PostEval\`. In the UP phase each leaf produces a pose that travels back up, blended by each parent. Nodes that read tags, remaining time or animation events need \`PostEval\`; a DOWN-phase check of remaining time silently uses stale values.

\`\`\`json
{ "tool": "wb_knowledge", "args": { "query": "animation core concepts", "max_files": 2 } }
\`\`\`

### Random variant selection
Idle / hit / death variations are picked with the AGF \`Switch\` node: it randomly selects the next child once the current one finishes, weighted by \`FirstProbabilities\` and each \`SwitchItem\`'s \`NextProbabilities\` (the engine normalizes the weights). It is not condition-driven — use a StateMachine for that. Details in the node reference:

\`\`\`json
{ "tool": "wb_knowledge", "args": { "query": "animation node reference switch", "max_files": 2 } }
\`\`\`

### Legacy PAP / SIGA
\`.pap\` (Procedural Animation Project) drives bone transforms from signal values computed by a \`.siga\` (PA Signal) graph, edited in the Procedural Animation Editor (\`procanim\` tool offline). Bohemia is phasing it out: use AGR/AGF (ProcTransform, IK2) for new work and touch PAP/SIGA only for existing assets that already use it.

\`\`\`json
{ "tool": "wb_knowledge", "args": { "query": "procedural pap siga", "max_files": 2 } }
\`\`\``);
  }

  sections.push(`
## ${level === "expert" ? "6" : level === "intermediate" ? "5" : "4"}. Report back

When you've walked through this:
- Tell me which file the current task touches.
- Tell me which tool you'd run first (\`wb_knowledge\` query, \`animation_graph\` inspect, \`animation_set\` validate, \`animation_find_unused_clips\`, or \`weapon_pose_lint\`).
- Surface anything in the KB that looks newer than this guide — the knowledge base is the source of truth.`);

  return sections.join("\n");
}
