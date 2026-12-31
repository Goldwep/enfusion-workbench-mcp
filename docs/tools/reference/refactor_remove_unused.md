# refactor_remove_unused

```text
Emit an executable removal script for resources with zero inbound references. DRY-RUN ONLY at v1 — the tool returns a shell/PowerShell/cmd script for the human to review and execute by hand. Live-delete is intentionally NOT provided to prevent LLM-induced data loss. Composes with `find_unused_resources` for the underlying query and shares its blind spots: references are parsed from .gproj/.conf/.et/.layout/.ent/.emat/.ptc/.styles/.st/.acp/.sig/.afm files; .layer/.c/.bt/.ct/.agr/.agf/.asi files count only references written with their {GUID}, so a resource used only by a bare path or in a later root of a multi-root file still lands in the script; verify each line first. Materials (.emat) named by a mesh (its .xob.meta sidecar or .xob bytes) count as used; script string references are not indexed.
```

| Field | Value |
| --- | --- |
| Tier | extended |
| Registered under ENFUSION_TOOLSET | extended, all |
| Census KB page | [data/kb/census/tools/refactor_remove_unused.md](../../../data/kb/census/tools/refactor_remove_unused.md) |

## Input parameters (3)

| Name | Type | Required | Notes |
| --- | --- | --- | --- |
| `source` | string | no | Filter — almost always `user` (you don't want to delete core or workshop content) One of: `user`, `core`, `workshop`. |
| `shell` | string | no | Shell flavor for the emitted script One of: `bash`, `powershell`, `cmd`. Default: `"powershell"`. |
| `limit` | number | no | Max candidates to include in the script (default 500) Default: `500`. |

## Linked census rows

Ledger rows whose `mcp` links name `mcp:action/refactor_remove_unused.<action>`. A row that links several actions is counted under each (9 links in all).

| Action | Rows | By tier | First ids |
| --- | --- | --- | --- |
| `run` | 9 | T2 1, T3 8 | `file:.conf`, `file:.emat`, `file:.ent` |
