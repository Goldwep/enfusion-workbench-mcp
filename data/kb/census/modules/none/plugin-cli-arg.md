# Census: no module, kind plugin-cli-arg

1 rows (0 aggregate excluded).

## What it is

Module none: plugin 1. Seen in builds 1.8.0.13 to 1.9.0.42.

## By dimension and tier

| dim | T0 | T1 | T2 | T3 | T4 | T5 | total |
| --- | --- | --- | --- | --- | --- | --- | --- |
| plugin | 0 | 1 | 0 | 0 | 0 | 0 | 1 |

## By kind

- plugin-cli-arg: 1

## By risk

- mutating: 1

## Rows by kind

### plugin-cli-arg (1)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| plugin:GenerateFlowMaps#cli:-forcesaveall | T1/T5 | candidate: cli | none |

## Below target (1)

- T1 to T5: 1

| id | tier | path |
| --- | --- | --- |
| plugin:GenerateFlowMaps#cli:-forcesaveall | T1/T5 | candidate: cli |

## Dispositions (1)

| id | kind | why | evidence |
| --- | --- | --- | --- |
| plugin:GenerateFlowMaps#cli:-forcesaveall | duplicate-of | the plugin script never reads the switch; the only reader is the exe module-args read recorded on cli:-forcesaveall (EV-LB-003) | EV-LB-003 |
