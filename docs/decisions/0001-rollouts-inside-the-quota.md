# 0001: Roll out one pod at a time inside the team quota

**Status:** accepted

## Context
The API needs CPU limits to run in the team namespace (the quota sets `limits.cpu`). Three pods at 650m requests use
almost all of the 2-core request budget, so the default rolling update, which adds a surge pod before removing an old
one, is rejected by the quota and the rollout stalls.

## Decision
Use `maxSurge: 0` and `maxUnavailable: 1`: replace pods one at a time without going over the quota.

## Consequences
During a rollout one pod is missing for a short time, so the remaining pods carry the load. Decision 0002 covers the
requests in flight on the pod being replaced.
