# Tool: asset_orphan_scan

Find binary asset files on disk (.edds / .acp / .fbx / .ogg / .wav by default) that no indexed Enfusion text resource (or .acp / .sig / .afm / .imageset file on disk, or a mesh's .xob.meta sidecar / .xob bytes) references.

Row: mcp:tool/asset_orphan_scan. Tier T2/T5.

## Actions (1)

| action | risk | what |
| --- | --- | --- |
| run | mutating | Find binary asset files on disk (.edds / .acp / .fbx / .ogg / .wav by default) that no indexed Enfusion text resource (or .acp / .sig / .afm / .imageset file on disk, or a mesh's .xob.meta sidecar / .xob bytes) references. |

## Rows linked to this tool (4)

- file:.acp (run read)
- file:.edds (run read)
- file:.fbx (run read)
- file:.wav (run read)
