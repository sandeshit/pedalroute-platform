# Architecture

## Request path

Riders' phones call `GET /route?from=<station>&to=<station>`. The request reaches the `pedalroute` Service, which
forwards it to one of the API pods. Each pod builds the same street graph at start-up (a `CITY_GRID` x `CITY_GRID`
grid with elevation and traffic) and answers a route request by searching it three times: fastest, flattest and
quietest. There is no database and no shared state between pods, so any pod can answer any request.

A route search is pure CPU work. The service has no cache and no queue, so throughput is set by how many cores the
pods get, and latency rises as soon as one pod is saturated.

## Packaging

| Piece | Where | Notes |
|---|---|---|
| API code | `app.py` | Python standard library only; shipped to the pods in a ConfigMap, run on `python:3.12-slim` |
| Chart | `Chart.yaml`, `values.yaml`, `templates/` | Deployment, Service, ConfigMap, HPA, PodDisruptionBudget |
| Team quota | `platform/quota.yaml` | Applied by the platform team, not by the chart |
| Rush load | `platform/rush.js`, `load.sh` | k6 or curl riders asking for routes back to back |
| Probe | `probe.js` | Short k6 run that measures what riders get, from a chosen zone |

A change to `app.py` changes the ConfigMap checksum annotation on the pod template, so `helm upgrade` rolls the pods.

## Capacity

The team's `ResourceQuota` (`team-routing`) caps CPU requests at 2 cores and limits at 3. Each API pod requests 650m
and may burst to 1 core, so three pods use 1950m of the 2-core request budget. That is why:

- the autoscaler's maximum is 3 (a fourth pod can't be admitted),
- rollouts replace one pod at a time instead of adding a surge pod (`maxSurge: 0`),
- any capacity change has to move or reshape the three pods, not add one.

## Placement

Pods are spread across nodes (`topologySpreadConstraints` on `kubernetes.io/hostname`, `DoNotSchedule`), and the
PodDisruptionBudget lets a drain evict only one pod at a time. With two nodes the spread allows a 2 and 1 split.

Same-zone routing is available behind the `zoneRouting` switch but is **off**: see
[decision 0004](decisions/0004-zone-routing-off.md).
