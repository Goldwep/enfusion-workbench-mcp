# Census: no module, kind diag-option

1 rows (0 aggregate excluded).

## What it is

Module none: diag 1. Seen in builds 1.8.0.13 to 1.8.0.13.

## By dimension and tier

| dim | T0 | T1 | T2 | T3 | T4 | T5 | total |
| --- | --- | --- | --- | --- | --- | --- | --- |
| diag | 1 | 0 | 0 | 0 | 0 | 0 | 1 |

## By kind

- diag-option: 1

## By risk

- mutating: 1

## Rows by kind

### diag-option (1)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| diag:diag-option/NET API call logging | T0/T2 | candidate: file-format | none |

## Below target (1)

- T0 to T2: 1

| id | tier | path |
| --- | --- | --- |
| diag:diag-option/NET API call logging | T0/T2 | candidate: file-format |

## Dispositions (1)

| id | kind | why | evidence |
| --- | --- | --- | --- |
| diag:diag-option/NET API call logging | not-automatable | recon label for a Workbench option, not a Diag Menu entry; the NET API log is read by logs_tail (wave proposal, DEC-076 OI-W8-2, docs/v2/inbox/w8/rows.jsonl); owner signed the not-automatable class, DEC-123 R3 | EV-DEC123-004 |
