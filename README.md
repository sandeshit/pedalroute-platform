# pedalroute

Route-planning API for the city bike-share. Riders pick a start and end docking station and get
three cycle routes back (fastest, flattest, quietest). Each request searches the city's street
graph, so the API is CPU-bound and scales out with a HorizontalPodAutoscaler inside a fixed team quota.

## Layout

| Path | What |
|---|---|
| `app.py` | The API (Python standard library only), shipped to the pods in a ConfigMap |
| `Chart.yaml`, `values.yaml`, `templates/` | The Helm chart: Deployment, Service, ConfigMap, HPA, PodDisruptionBudget |
| `tests/` | Chart unit tests ([helm-unittest](https://github.com/helm-unittest/helm-unittest)) |
| `platform/` | Owned by the platform team: the namespace quota and the k6 morning-rush load |
| `probe.js` | Short k6 probe that measures what riders get |
| `load.sh`, `watch.sh` | Curl-based rush load and an autoscaler watch loop |
| `docs/` | [Architecture](docs/architecture.md), [runbook](docs/runbook.md), [decision records](docs/decisions/) |
| `reports/` | Probe and watch output (text reports are not committed) |

## Run it (minikube with metrics-server)

```
kubectl apply -f platform/quota.yaml
helm install pedalroute . --wait
./load.sh start          # 8 riders asking for routes
./watch.sh               # autoscaler CPU and replicas every 5 s
```

Endpoints: `/route?from=1&to=100`, `/stations`, `/stations/<id>`, `/healthz`, `/ready`, `/version`.

## Check a change

```
make lint test           # helm lint + chart unit tests
make render              # the lines that matter: routing, zone affinity, autoscaler minimum
```

## Settings that matter

| Value | Default | Why |
|---|---|---|
| `autoscaling.minReplicas` / `maxReplicas` | 3 / 3 | The quota fits three pods; the HPA's CPU average can hide one hot pod, so it may not drop below three |
| `autoscaling.targetCPUUtilizationPercentage` | 80 | Target for the CPU average |
| `resources.requests.cpu` / `limits.cpu` | 650m / 1000m | Three pods use 1950m of the 2-core quota |
| `zoneRouting.enabled` | false | Same-zone routing plus a node preference for `zoneRouting.riderZone`; off, see [decision 0004](docs/decisions/0004-zone-routing-off.md) |

The chart refuses to render with `zoneRouting.enabled=true` and a minimum under 3.
