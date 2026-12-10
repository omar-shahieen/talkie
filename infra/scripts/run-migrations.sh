#!/usr/bin/env bash
set -euo pipefail

NAMESPACE="${1:-talkie}"
IMAGE="${2:-omarmohamed04/talkie-api:latest}"

log() {
  echo "[run-migrations] $*"
}

log "Namespace: $NAMESPACE | Image: $IMAGE"
log "Resolving active app-secret..."

SECRET_NAME=$(kubectl get deployment api -n "$NAMESPACE" -o jsonpath='{.spec.template.spec.containers[0].envFrom[?(@.secretRef)].secretRef.name}' 2>/dev/null || true)
if [ -z "$SECRET_NAME" ]; then
  SECRET_NAME=$(kubectl get secrets -n "$NAMESPACE" -o jsonpath='{range .items[*]}{.metadata.name}{"\n"}{end}' | grep -E '^app-secret(-|$)' | tail -n 1 || true)
fi
if [ -z "$SECRET_NAME" ]; then
  echo "[run-migrations] Error: could not find app-secret in namespace '$NAMESPACE'" >&2
  exit 1
fi
log "Using secret: $SECRET_NAME"

log "Deleting previous job/db-migrate (if any)..."
kubectl delete job db-migrate -n "$NAMESPACE" --ignore-not-found

log "Applying migration job..."
sed "s/name: app-secret$/name: ${SECRET_NAME}/" infra/k8s/base/migration-job.yaml | kubectl apply -n "$NAMESPACE" -f -

if [ "$IMAGE" != "omarmohamed04/talkie-api:latest" ]; then
  log "Overriding job image to $IMAGE..."
  kubectl set image job/db-migrate -n "$NAMESPACE" "migrate=$IMAGE"
fi

log "Waiting up to 180s for job/db-migrate to complete..."
if ! kubectl wait --for=condition=complete job/db-migrate -n "$NAMESPACE" --timeout=180s; then
  echo "[run-migrations] Job did not complete in time. Dumping diagnostics..." >&2
  kubectl get pods -n "$NAMESPACE" -l job-name=db-migrate >&2 || true
  kubectl describe pod -n "$NAMESPACE" -l job-name=db-migrate >&2 || true
  kubectl logs -n "$NAMESPACE" job/db-migrate >&2 || true
  exit 1
fi

log "Job completed. Logs:"
kubectl logs -n "$NAMESPACE" job/db-migrate
