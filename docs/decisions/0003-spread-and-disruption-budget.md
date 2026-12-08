# 0003: Spread pods across nodes and limit evictions

**Status:** accepted

## Context
All pods could land on one node. Draining that node during the rush took every pod at once and dropped riders.

## Decision
- `topologySpreadConstraints` on `kubernetes.io/hostname` with `maxSkew: 1` and `DoNotSchedule`.
- A PodDisruptionBudget with `maxUnavailable: 1`.

## Consequences
A drain evicts one pod at a time and waits for its replacement. With two nodes the pods split 2 and 1. Because each node
is also a zone in the lab cluster, this spread decides which pods each zone can reach if zone routing is ever on
(decision 0004).
