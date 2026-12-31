# Tool: wb_build_data

Build packed .pak data for a project: -wbModule=ResourceManager -builddata <platform> <outDir> <addon ID> (lower-case module switch, positional values; measured on 1.9.0.42, P-W2-23).

Row: mcp:tool/wb_build_data. Tier T2/T2.

## Actions (3)

| action | risk | what |
| --- | --- | --- |
| poll | mutating | a job's status |
| run | mutating | build and report |
| start | mutating | background job, returns its job_id |

## Rows linked to this tool (5)

- cli:-builddata (poll read, run drive, start drive)
- cli:-gproj (poll read, run drive, start drive)
- cli:-wbmodule (poll read, run drive, start drive)
- mcp:action/wb_build_data.poll (poll drive)
- mcp:action/wb_build_data.start (start drive)
