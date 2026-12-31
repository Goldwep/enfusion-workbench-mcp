# wb_build_data

```text
Build packed .pak data for a project: -wbModule=ResourceManager -builddata <platform> <outDir> <addon ID> (lower-case module switch, positional values; measured on 1.9.0.42, P-W2-23).
Mutating: spawns its own Workbench, refused while one runs; writes out_dir; success needs a fresh file there.
```

| Field | Value |
| --- | --- |
| Tier | extended |
| Registered under ENFUSION_TOOLSET | extended, all |
| Census KB page | [data/kb/census/tools/wb_build_data.md](../../../data/kb/census/tools/wb_build_data.md) |

## Actions (3)

`run`, `start`, `poll`

## Input parameters (13)

| Name | Type | Required | Notes |
| --- | --- | --- | --- |
| `action` | string | no | `run` (default): build and report. `start`: background job, returns its job_id. `poll`: a job's status. One of: `run`, `start`, `poll`. Default: `"run"`. |
| `job_id` | string | no | Job id from `start`; required for `poll` |
| `gproj_path` | string | no | Path to the .gproj (absolute or repo-relative). Required for `run`/`start`. |
| `out_dir` | string | no | Output directory (created if missing), inside the .gproj's folder or under the artifacts folder. Required for `run`/`start`. |
| `platform` | string | no | Target platform for pak output One of: `PC`, `XBOX_ONE`, `XBOX_SERIES`, `PS4`, `PS5`. Default: `"PC"`. |
| `timeout_seconds` | number | no | Wall-clock timeout in seconds (10-1800, default 100). Raise it for big builds, or use action:"start". Default: `100`. |
| `launcher_nudge` | boolean | no | Auto-confirm the launcher's project picker (Windows only) Default: `true`. |
| `filter_path` | string | no | Build only this folder or file (relative to the .gproj). |
| `include_types` | array<string> | no | -includeTypes: only these file types, e.g. ["edds","xob"]. Filtered on 1.9.0.42. |
| `exclude_types` | array<string> | no | -excludeTypes: file types to leave out. Effect not shown: on 1.9.0.42 ent still built the .ent. |
| `filter_tags` | string | no | -filterTags: a Build Tags expression of tags, & \| ! and (). Filtered on 1.9.0.42. |
| `meta_files` | boolean | no | -metaFiles: copy .meta files into the built data. Worked on 1.9.0.42. |
| `load_built_data` | boolean | no | -loadBuiltData: load each built resource and log its errors. Ran on 1.9.0.42, no effect seen. |

## Linked census rows

Ledger rows whose `mcp` links name `mcp:action/wb_build_data.<action>`. A row that links several actions is counted under each (11 links in all).

| Action | Rows | By tier | First ids |
| --- | --- | --- | --- |
| `poll` | 4 | T2 2, T3 2 | `cli:-builddata`, `cli:-gproj`, `cli:-wbmodule` |
| `run` | 3 | T2 2, T3 1 | `cli:-builddata`, `cli:-gproj`, `cli:-wbmodule` |
| `start` | 4 | T2 2, T3 2 | `cli:-builddata`, `cli:-gproj`, `cli:-wbmodule` |
