# Runbook: slow routes during the morning rush

Start from what riders see, then work inwards. Averages hide the problem in most of the incidents below.

## 1. Measure the riders' side

Run the probe from inside the cluster, from the zone the riders enter through:

```
kubectl exec -i -n probes probe -- k6 run -q -d 60s - < probe.js 2>&1 | tee reports/probe-<name>.txt
grep http_reqs reports/*.txt
```

Compare `http_reqs` (requests completed in 60 s) and `http_req_failed` with an earlier report from a good day.
Count failures with `grep -c FAILED reports/probe-<name>.txt`.

## 2. Check CPU per pod, not the average

`kubectl top pods -l app.kubernetes.io/name=pedalroute`

One pod at its 1000m limit next to idle pods means traffic is not being shared. The HPA averages CPU across pods, so
that picture can read as "below target" and the HPA may even scale **down**. Its events say why:

`kubectl describe hpa pedalroute` → `New size: N; reason: All metrics below target`

## 3. Check where traffic goes

`kubectl get endpointslices -l kubernetes.io/service-name=pedalroute -o yaml`

If endpoints carry `hints.forZones`, kube-proxy keeps each zone's traffic on that zone's pods. Check
`spec.trafficDistribution` and the `service.kubernetes.io/topology-mode` annotation on the Service.

## 4. Rollouts and drains

- Rollouts replace one pod at a time (`maxSurge: 0`, `maxUnavailable: 1`) because the quota has no room for a surge pod.
- Each pod waits 5 s in `preStop` before it stops, so the Service stops sending it requests first.
- Drain one node at a time; the PodDisruptionBudget blocks a second eviction until the replacement is Ready.

## 5. Before changing the chart

```
make lint test
helm template pedalroute . | grep -E "trafficDistribution|zone-a|minReplicas"
```

The chart refuses to render with `zoneRouting.enabled=true` and an autoscaler minimum under 3.
