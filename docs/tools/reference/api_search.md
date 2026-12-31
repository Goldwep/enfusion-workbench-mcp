# api_search

```text
Search the Enfusion / Arma Reforger script API by class name, method name, or keyword. A class named exactly by the query (any case), or the only match, is shown in full: every member including protected ones, inherited methods and sibling classes of its API group; other matches are listed briefly. type 'enum' finds top-level enum declarations from the source index and enum-like constant classes (no methods, all properties static or const). Fuzzy-fallback methods are marked as fuzzy matches. Answers end with the build the index was scraped from. For entity components, component_search filters by category.
```

| Field | Value |
| --- | --- |
| Tier | core |
| Registered under ENFUSION_TOOLSET | core, extended, all |
| Census KB page | [data/kb/census/tools/api_search.md](../../../data/kb/census/tools/api_search.md) |

## Input parameters (5)

| Name | Type | Required | Notes |
| --- | --- | --- | --- |
| `query` | string | yes | Class name, method name, or keyword |
| `type` | string | no | One of: `class`, `method`, `enum`, `property`, `any`. Default: `"any"`. |
| `source` | string | no | Engine API, Arma Reforger API, or both One of: `enfusion`, `arma`, `all`. Default: `"all"`. |
| `limit` | number | no | Default: `10`. |
| `format` | string | no | 'tree': ASCII inheritance tree (class searches only) One of: `detailed`, `tree`. Default: `"detailed"`. |

## Linked census rows

No ledger row links an action of `api_search` through its `mcp` field.
