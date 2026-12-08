RELEASE ?= pedalroute

.PHONY: lint test render install upgrade rush-start rush-stop

lint:
	helm lint .

test:
	helm unittest .

render:
	helm template $(RELEASE) . | grep -E "trafficDistribution|zone-a|minReplicas" || true

install:
	kubectl apply -f platform/quota.yaml
	helm install $(RELEASE) . --wait

upgrade:
	helm upgrade $(RELEASE) . --wait

rush-start:
	./load.sh start

rush-stop:
	./load.sh stop
