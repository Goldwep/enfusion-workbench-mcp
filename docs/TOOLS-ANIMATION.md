# Animation tools (L8)

Three shipped animation tools plus an unshipped `project_validate scope=anim` slot. All operate on Reforger's animation file formats: `.agr` (Animation Graph Runtime), `.agf` (Animation Graph File), `.ast` (Animation State Table), `.asi` (Animation State Instance), `.aw` (Animation Workspace), `.anm` (Animation clip).

## animation_graph

The omnibus animation tool — the `action` field discriminates between six actions: `author`, `inspect`, `setup`, `validate`, `nodes`, `edit`. `author` and `setup` are scoped to **vehicles** (wheeled / tracked / helicopter / boat). `inspect`, `validate`, `nodes` and `edit` work on `.agr` / `.agf` / `.ast` / `.asi` / `.aw` files; character tag checks live in `weapon_pose_lint` and the unshipped `project_validate scope=anim`. This page documents `author`, `inspect` (with its `validate` mode) and `setup`; see the registered tool description for `validate`, `nodes` and `edit`.

### action: "author"

Generate and write `.agr` and `.ast` scaffold files for a new vehicle. Produces the boilerplate the user fills in via the AGF visual editor.

**Input:**

```json
{
  "action": "author",
  "vehicleName": "MyTruck",
  "vehicleType": "wheeled",
  "wheelCount": 4,
  "hasTurret": false,
  "hasSuspensionIK": true,
  "outputPath": "Animation/Vehicles/MyTruck"
}
```

`outputPath` is the destination folder, relative to the project root (the configured project, or `projectPath` when given). Always pass it: the tool does not apply a default when it is omitted. `vehicleName` is required. Validates wheel count is even (2/4/6/8).

### action: "inspect"

Read and summarize an animation graph file (`path` is project-relative, or game-relative with `source: "game"`). Setting `inspectAction: "validate"` runs the 1.x text pitfall report against the file structure; the separate `validate` action returns the JSON validation result.

**Input:**

```json
{ "action": "inspect", "path": "Animation/Characters/Rifleman.agr", "inspectAction": "validate" }
```

**Sample output (excerpt):**

```
## animation_graph inspect: Rifleman.agr

- **Format:** AGR (Animation Graph Runtime)
- **Bone count:** 142
- **GlobalTags block:** present
  - WEAPON: rifle, pistol, launcher
  - ADS: aim, hipfire
  - STANCE: stand, crouch, prone

Validation:
  ✓ GlobalTags block well-formed
  ⚠ Bone 'spine03' referenced but not defined in skeleton
```

### action: "setup"

Full guided workflow wizard — generates scaffold, AGF node graph instructions, prefab setup, and verification checklist as markdown. Designed for the LLM to walk a user through a multi-step vehicle animation setup.

**Input:**

```json
{ "action": "setup", "vehicleName": "MyTruck", "vehicleType": "wheeled", "wheelCount": 4 }
```

Returns a long-form markdown guide rather than file output. Compose with `wb_launch` + `wb_open_resource` to drive the user through the AGF visual editor in Workbench.

## animation_find_unused_clips

**Read-only.** Walk the project's `.anm` animation clip files and report any that aren't referenced by any AGF / ASI / AGR / character `.conf`. Never deletes — emits a list. Use before publishing a mod to prune dead clip assets.

**Input:**

```json
{
  "project_path": "C:/.../addons/MyMod",
  "include_workshop": false,
  "format": "markdown"
}
```

**Scope:** defaults to the user-mod project root (`config.projectPath`). Pass `include_workshop: true` to also fold workshop project roots from the ProjectIndex into the disk walk and reference scan — useful when your mod inherits from a workshop dep and you want to confirm the inherited clips are actually used.

**Sample output:**

```
## Unused .anm clips in C:\...\addons\MyMod

Total .anm on disk: 5
Referenced: 2
Unused: 3
(scanned 4 .agf/.asi/.agr/.conf file(s) for references)

Duplicate GUIDs: 1 (one .meta GUID on several clip files)
- {5E1D0C2B3A495867}: Animation/Characters/Rifleman/idle.anm (user), Animation/Characters/Rifleman/idle_copy.anm (user)

| Addon | File | Size | Last Modified |
|---|---|---|---|
| user | Animation/Characters/Rifleman/idle_copy.anm (duplicate GUID) | 84.2 KB | 2025-11-14 |
| user | Animation/Characters/Rifleman/playtest_throw_grenade.anm | 112.5 KB | 2025-12-02 |
| user | Animation/Vehicles/UAZ_469/wheel_spin_test.anm | 9.8 KB | 2026-01-09 |
```

**Addon** is `user` for the scanned project root and the project id for a workshop root. The "Duplicate GUIDs" section appears only when several clip files carry the same `.meta` GUID, and lists them whether used or not.

**What counts as used:** a clip with a `.meta` GUID is used only when a reference carries that GUID; a clip without one is matched by its path. When several clips share a referenced GUID, the path in the reference decides which of them is used; if that path fits none of them, all count as used.

`refactor_remove_unused` can emit a removal script, but it takes only `source`, `shell` and `limit` and covers every unused resource in the project, not just clips, so most workflows let the human inspect each clip first.

## weapon_pose_lint

**Read-only.** String-level check of a character `.agr` against the expected `GlobalTags { "WEAPON" "ADS" "STANCE" ... }` block. Reports missing tags as errors and unknown tags as warnings. Fast pre-publish gate — regex-only, no Enforce parser, no `.anm` cross-reference. Pair with `animation_graph action=inspect` for deeper analysis.

**Input:**

```json
{
  "agr_path": "C:/.../addons/MyMod/Animation/Characters/Rifleman.agr"
}
```

**With custom tag set:**

```json
{
  "agr_path": "C:/.../addons/MyMod/Animation/Characters/Civilian.agr",
  "expected_tags": ["STANCE", "ADS"]
}
```

(A civilian doesn't need `WEAPON` tags — override the default expected set.)

**Sample output:**

```
## weapon_pose_lint: C:/.../addons/MyMod/Animation/Characters/Rifleman.agr

Status: FAILED (1 missing tag(s))

### Missing tags (error)
- STANCE

### Found tags
WEAPON, ADS, CROUCH, PRONE, RELOAD, MOVEMENT

### Unknown tags (warning)
- MOVEMENT (not in expected set; may be project-specific)
```

**Known limits:**

- Regex-only — won't catch logical errors (e.g., a `WEAPON` tag with the wrong set of values).
- Comparison is case-sensitive, matching the engine's behavior.
- Default expected set: `WEAPON`, `ADS`, `STANCE`, `CROUCH`, `PRONE`, `RELOAD`. Any other tag in the block is reported as an unknown-tag warning. Override per file with `expected_tags`.

## project_validate scope=anim — NOT YET SHIPPED

The omnibus `project_validate` tool ships scopes `mod` / `scenario` / `faction` at v1.0.0. The `anim` scope is documented in `docs/L8-PLAN.md` (rules V06-V10 in the L8 plan, expanded to V14-V18 in later planning) but is **not yet implemented**. The tool's source explicitly lists `anim (L8)` under "Future scopes" — calling `project_validate scope=anim` today fails with a zod-validation rejection.

When shipped, the rules will lint:

- **V14** — `.agr` GlobalTags block well-formed (subsumes the bulk of `weapon_pose_lint`).
- **V15** — `.agf` node graph references only resolve to in-project `.anm` clips.
- **V16** — `.ast` state-machine transitions form a connected graph (no orphan states).
- **V17** — every character `.conf` referenced animation graph exists and is loadable.
- **V18** — `GlobalTags` consistency across a faction's character roster.

Until shipped, `weapon_pose_lint` + `animation_graph action=inspect inspectAction=validate` cover the V14 territory; the other rules require new tooling.

## Workflow: cleaning up animation assets before publish

1. **`animation_find_unused_clips`** — list unused `.anm` files.
2. (Human review) — confirm which are actually safe to drop.
3. **`refactor_remove_unused`** — emit a removal script for every unused resource in the project (it takes only `source`, `shell` and `limit`, so it cannot be limited to the clips from step 1).
4. (Human or external CI) — execute the script.
5. **`weapon_pose_lint`** on every character `.agr` — pre-publish tag-set gate.
6. **`animation_graph action=inspect inspectAction=validate`** on each character + vehicle `.agr` — deeper structural check.
7. (Future: `project_validate scope=anim`) — single-call gate over the whole anim cluster.
