# workshop_validate_manifest

```text
Pre-flight a `.gproj` (at most 8 MiB) against Workshop publish constraints — required ID/GUID, TITLE length, dependency well-formedness, screenshot size caps, dev-handler leak guard, and length/format limits on any VERSION/SUMMARY/DESCRIPTION/CHANGE_NOTES/PREVIEW the file carries (a Workbench-written .gproj has none: author, version and description are set in the publish dialog). Use BEFORE running `-publishAddon*` to catch the most common reject reasons without burning a CLI cycle.
```

| Field | Value |
| --- | --- |
| Tier | extended |
| Registered under ENFUSION_TOOLSET | extended, all |
| Census KB page | [data/kb/census/tools/workshop_validate_manifest.md](../../../data/kb/census/tools/workshop_validate_manifest.md) |

## Input parameters (1)

| Name | Type | Required | Notes |
| --- | --- | --- | --- |
| `gproj_path` | string | yes | Path to the .gproj file to validate (absolute or repo-relative) |

## Linked census rows

Ledger rows whose `mcp` links name `mcp:action/workshop_validate_manifest.<action>`. A row that links several actions is counted under each (1 links in all).

| Action | Rows | By tier | First ids |
| --- | --- | --- | --- |
| `run` | 1 | T3 1 | `file:.gproj` |
