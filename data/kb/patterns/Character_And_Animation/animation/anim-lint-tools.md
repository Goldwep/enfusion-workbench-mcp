# Animation Lint Tools: animation_find_unused_clips and weapon_pose_lint

Prose moved out of the two tool descriptions (DEC-067 OD-7: tool descriptions stay at 400 characters or less). Both tools are read-only and keep their 1.x names; folding them into one lint tool waits for wave W8.

---

## animation_find_unused_clips

Walks the project's `.anm` animation clip files and reports any that no AGF, ASI, AGR or character `.conf` references. It never deletes anything. Run it before publishing a mod to prune dead clip assets.

**Scope**

- Default: the configured user-mod project root (`config.projectPath`), or the `project_path` argument.
- `include_workshop: true` also folds the workshop project roots from the ProjectIndex into the disk walk and into the reference scan. Use it when the unused check has to account for workshop addons that the mod cross-references.
- `project_path` must not start with `-` (flag-smuggle guard).

**Output**

- `format: markdown` (default) or `json`.
- The markdown answer gives the totals, then a table with the columns Addon, File, Size and Last Modified. Addon is `user` for the scanned project root and the project id for a workshop root.
- When several clip files carry the same `.meta` GUID (a clip copied together with its `.meta`), a "Duplicate GUIDs" section lists each such GUID with all its files, used or not. An unused one is also marked `(duplicate GUID)` in the table. In `json` these are the `duplicateGuids` list and the `duplicateGuid` field of a row.
- The heavy lifting is in `src/animation/find-unused-clips.ts`; the tool file only validates input, resolves the roots and formats.

**Reading the answer**

- A clip with a `.meta` GUID is used only when a reference in the scanned roots carries that GUID; a reference to the same path with another GUID does not count. A clip without a `.meta` GUID is matched by its path.
- When several clips share a referenced GUID, the path in the reference decides which of them is used. If that path fits none of them (a stale path), all of them count as used.
- A clip used only from a root that was not scanned shows as unused: scan the root that uses it before deleting anything.
- Deleting is always a separate step; use `refactor_remove_unused` or remove the file by hand once the list is confirmed.

---

## weapon_pose_lint

A string-level check of the `GlobalTags { ... }` block of an `.agr` (Animation Graph Runtime) file against a set of expected tags.

**What GlobalTags are**

GlobalTags identify the graph type; they are not a list of weapon poses every character graph must carry. A correct character graph can have no `GlobalTags` block at all (vanilla `player_main.agr` has none). Take the tags to require from a reference `.agr` of the same kind.

**Without `expected_tags` (the default set)**

- An `.agr` with no `GlobalTags` block passes: status OK, no findings, `missingTags` empty.
- A block that is present is compared with the built-in placeholder set `WEAPON`, `ADS`, `STANCE`, `CROUCH`, `PRONE`, `RELOAD`. Real graphs do not use these names, so treat findings from this comparison as a hint, not a failure of the graph.

**With `expected_tags`**

- Every listed tag is required. A missing block fails with one error per listed tag.
- A missing expected tag is an error; a tag in the file that is not in the list is a warning.
- The result is ok when it holds zero errors. Comparison is case-sensitive.

**Why regex-only**

The check is regex and brace matching on purpose. An `.agr` is author-edited text, and a missing tag should be flagged even when the block is syntactically off but the tag set is still readable. There is no Enforce parser and no `.anm` cross-reference, so it is a fast pre-publish gate and nothing more.

**Going deeper**

- `animation_graph` with `action=inspect` reads the whole graph structure.
- `animation_graph` with `inspect` and `inspectAction=validate` checks the graph rules.
- `agr_path` is an absolute path to a character `.agr`; it must not start with `-` (flag-smuggle guard).
