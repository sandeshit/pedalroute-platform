# 0002: Wait before shutting a pod down

**Status:** accepted

## Context
Riders saw errors during every rollout. A pod was stopped while the Service was still sending it new requests, because
removing an endpoint and stopping the container happen at the same time.

## Decision
Add a `preStop` sleep of 5 seconds, so the endpoint is removed and traffic moves to the other pods before the
container gets its stop signal.

## Consequences
Each pod takes a few seconds longer to stop, so a full rollout takes a little longer. The pod's termination grace
period must stay longer than the wait.
