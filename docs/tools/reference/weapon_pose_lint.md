# weapon_pose_lint

```text
Regex-only check of an `.agr` GlobalTags block. GlobalTags name the graph type; without expected_tags an AGR with no block passes and the built-in WEAPON/ADS/... set is only a placeholder, so pass expected_tags (e.g. from a reference AGR). Missing tags are error findings, unknown tags warnings. No parser; `animation_graph inspect` goes deeper. KB anim-lint-tools.
```

| Field | Value |
| --- | --- |
| Tier | extended |
| Registered under ENFUSION_TOOLSET | extended, all |
| Census KB page | [data/kb/census/tools/weapon_pose_lint.md](../../../data/kb/census/tools/weapon_pose_lint.md) |

## Input parameters (2)

| Name | Type | Required | Notes |
| --- | --- | --- | --- |
| `agr_path` | string | yes | Absolute path to a character .agr file. Must not start with '-' (flag-smuggle guard). |
| `expected_tags` | array<string> | no | Tags the GlobalTags block must hold. GlobalTags name the graph type, so take them from a reference AGR of the same kind. When omitted, an AGR with no GlobalTags block passes, and a present block is compared with the placeholder set "WEAPON", "ADS", "STANCE", "CROUCH", "PRONE", "RELOAD", which real graphs do not use. When given, every listed tag is required. Comparison is case-sensitive — match the engine's behavior. |

## Linked census rows

Ledger rows whose `mcp` links name `mcp:action/weapon_pose_lint.<action>`. A row that links several actions is counted under each (1 links in all).

| Action | Rows | By tier | First ids |
| --- | --- | --- | --- |
| `run` | 1 | T3 1 | `file:.agr` |
