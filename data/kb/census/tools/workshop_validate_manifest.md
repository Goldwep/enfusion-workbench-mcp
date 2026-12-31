# Tool: workshop_validate_manifest

Pre-flight a `.gproj` (at most 8 MiB) against Workshop publish constraints — required ID/GUID, TITLE length, dependency well-formedness, screenshot size caps, dev-handler leak guard, and length/format limits on any VERSION/SUMMARY/DESCRIPTION/CHANGE_NOTES/PREVIEW the file carries (a Workbench-written .gproj has none: author, version and description are set in the publish dialog).

Row: mcp:tool/workshop_validate_manifest. Tier T2/T5.

## Actions (1)

| action | risk | what |
| --- | --- | --- |
| run | mutating | Pre-flight a `.gproj` (at most 8 MiB) against Workshop publish constraints — required ID/GUID, TITLE length, dependency well-formedness, screenshot size caps, dev-handler leak guard, and length/format limits on any VERSION/SUMMARY/DESCRIPTION/CHANGE_NOTES/PREVIEW the file carries (a Workbench-written .gproj has none: author, version and description are set in the publish dialog). |

## Rows linked to this tool (1)

- file:.gproj (run read)
