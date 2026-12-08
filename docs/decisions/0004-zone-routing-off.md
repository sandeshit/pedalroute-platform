# 0004: Keep same-zone routing off for this service

**Status:** accepted

## Context
The platform team set `trafficDistribution: PreferClose` on the Service to cut cross-zone data transfer costs. Riders
enter through zone-a, which holds one of the three pods. Every zone-a request then went to that one pod: it ran at its
CPU limit while the others sat idle, and the autoscaler, averaging CPU across pods, scaled down mid-rush.

Options considered, each measured with the same zone-a probe:

1. **PreferClose** as shipped: overloads the zone-a pod.
2. **Topology mode Auto**: its safeguard compares pods per zone with node CPU, not with where traffic enters, so it
   accepts one pod per zone and changes nothing.
3. **Zone routing plus placement**: a preferred node affinity for the riders' zone (two of three pods there) and an
   autoscaler minimum of 3. Better, but one pod is always stranded in the zone riders don't use, a third of the quota.
4. **No zone routing**, minimum of 3: all three pods share the load.

## Decision
Option 4. Zone routing and the zone affinity stay in the chart behind one `zoneRouting` switch, **off**. The chart
refuses to render with the switch on and `autoscaling.minReplicas` under 3: with one hot and one idle pod, the CPU
average sits just under the target, inside the HPA's 10% tolerance, so it would never scale back up.

## Consequences
About two of every three zone-a requests cross zones again; that cost is the trade-off for rush throughput. Zone
routing pays off only when clients enter each zone in proportion to its pods; a service with balanced clients can turn
it on with one value. Alert on per-pod CPU, not the average.
