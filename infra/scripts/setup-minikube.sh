#!/usr/bin/env bash
set -euo pipefail

# Provision and bootstrap the Talkie cluster on Minikube.
#
# Usage:
#   bash infra/scripts/setup-minikube.sh [options]
#
# Options:
#   --overlay <dev|prod>   Kustomize overlay for secrets / direct apply (default: dev)
#   --cpus <n>             Minikube CPU count per node (default: 2)
#   --memory <mb>          Minikube memory in MB per node (default: 4096)
#   --nodes <n>            Minikube node count (default: 3)
#   --disk-size <size>     Minikube disk size (default: 30g)
#   --cni <cni>            Minikube CNI plugin (default: calico)
#   --direct               Deploy monitoring via Helm and Talkie via Kustomize instead of Argo CD
#   --skip-argocd-apps     Install Argo CD without applying infra/argo-cd
#   -h, --help             Show this help message

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"

OVERLAY="${OVERLAY:-dev}"
CPUS="${CPUS:-2}"
MEMORY="${MEMORY:-4096}"
NODES="${NODES:-3}"
DISK_SIZE="${DISK_SIZE:-30g}"
CNI="${CNI:-calico}"
DIRECT_MODE=false
SKIP_ARGOCD_APPS=false

log()  { echo "[setup-minikube] $*"; }
warn() { echo "[setup-minikube] WARNING: $*" >&2; }
err()  { echo "[setup-minikube] ERROR: $*" >&2; exit 1; }

usage() {
  sed -n '3,19p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'
  exit 0
}

parse_args() {
  while [[ $# -gt 0 ]]; do
    case "$1" in
      --overlay)          OVERLAY="${2:-}"; shift 2 ;;
      --cpus)             CPUS="${2:-}"; shift 2 ;;
      --memory)           MEMORY="${2:-}"; shift 2 ;;
      --nodes)            NODES="${2:-}"; shift 2 ;;
      --disk-size)        DISK_SIZE="${2:-}"; shift 2 ;;
      --cni)              CNI="${2:-}"; shift 2 ;;
      --direct)           DIRECT_MODE=true; shift ;;
      --skip-argocd-apps) SKIP_ARGOCD_APPS=true; shift ;;
      -h|--help)          usage ;;
      *)                  err "Unknown option: $1 (run with --help for usage)" ;;
    esac
  done

  [[ "$OVERLAY" == "dev" || "$OVERLAY" == "prod" ]] || err "Invalid --overlay '$OVERLAY'. Must be 'dev' or 'prod'."
}

ensure_helm() {
  if command -v helm >/dev/null 2>&1; then
    return 0
  fi

  log "'helm' not found. Installing Helm..."
  case "$(uname -s)" in
    Linux|Darwin)
      command -v curl >/dev/null 2>&1 || err "'curl' is required to install Helm."
      curl -fsSL https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | bash
      ;;
    MINGW*|MSYS*|CYGWIN*)
      if command -v winget >/dev/null 2>&1; then
        winget install -e --id Helm.Helm
      elif command -v choco >/dev/null 2>&1; then
        choco install kubernetes-helm -y
      elif command -v scoop >/dev/null 2>&1; then
        scoop install helm
      else
        err "Install Helm manually (https://helm.sh/docs/intro/install/) and re-run."
      fi
      ;;
    *)
      err "Unsupported OS '$(uname -s)' for automatic Helm install."
      ;;
  esac

  command -v helm >/dev/null 2>&1 || err "Helm installation failed or requires a new shell to update PATH."
}

check_prerequisites() {
  command -v minikube >/dev/null 2>&1 || err "'minikube' is required but not installed."
  command -v kubectl >/dev/null 2>&1 || err "'kubectl' is required but not installed."
  ensure_helm
}

provision_cluster() {
  log "Provisioning Minikube cluster..."
  if minikube status --format='{{.Host}}' 2>/dev/null | grep -q '^Running$'; then
    log "Minikube is already running."
  else
    local start_args=(--cpus="$CPUS" --memory="$MEMORY" --nodes="$NODES" --disk-size="$DISK_SIZE")
    [[ -n "$CNI" ]] && start_args+=(--cni="$CNI")
    minikube start "${start_args[@]}"
  fi

  minikube addons enable ingress
  minikube addons enable metrics-server

  kubectl get nodes
  kubectl wait --namespace ingress-nginx \
    --for=condition=ready pod \
    --selector=app.kubernetes.io/component=controller \
    --timeout=180s || warn "ingress-nginx controller not ready yet; continuing."
}

configure_secrets() {
  local secret_dir="$REPO_ROOT/infra/k8s/overlays/$OVERLAY"
  local secret_env="$secret_dir/secret.env"
  local secret_example="$secret_dir/secret.env.example"

  if [[ ! -f "$secret_env" ]]; then
    [[ -f "$secret_example" ]] || err "Missing $secret_env and $secret_example."
    cp "$secret_example" "$secret_env"
    err "Created $secret_env from example. Populate credentials and re-run."
  fi

  log "Configuring secrets for overlay '$OVERLAY'..."
  kubectl create namespace talkie --dry-run=client -o yaml | kubectl apply -f -
  kubectl create secret generic app-secret -n talkie \
    --from-env-file="$secret_env" \
    --dry-run=client -o yaml | kubectl apply -f -

  local metrics_token="${METRICS_TOKEN:-}"
  if [[ -z "$metrics_token" ]]; then
    metrics_token=$(grep -E '^[[:space:]]*METRICS_TOKEN=' "$secret_env" | tail -n 1 | cut -d'=' -f2- | tr -d '\r' | sed -E 's/^["'\'']|["'\'']$//g' || true)
  fi

  kubectl create namespace monitoring --dry-run=client -o yaml | kubectl apply -f -
  if [[ -n "$metrics_token" && "$metrics_token" != "CHANGE_ME" ]]; then
    kubectl create secret generic talkie-metrics-token -n monitoring \
      --from-literal=token="$metrics_token" \
      --dry-run=client -o yaml | kubectl apply -f -
  else
    warn "METRICS_TOKEN is unset or 'CHANGE_ME' in $secret_env; skipping 'talkie-metrics-token'."
  fi
}

deploy_argocd() {
  if helm status argocd -n argocd >/dev/null 2>&1 || kubectl get deployment -n argocd -l app.kubernetes.io/component=server -o name 2>/dev/null | grep -q .; then
    log "Argo CD is already installed."
  else
    log "Installing Argo CD via Helm..."
    helm repo add argo https://argoproj.github.io/argo-helm
    helm repo update
    helm upgrade --install argocd argo/argo-cd \
      --namespace argocd \
      --create-namespace
  fi

  local server_deploy
  server_deploy=$(kubectl get deployment -n argocd -l app.kubernetes.io/component=server -o name | head -n 1 || true)
  if [[ -n "$server_deploy" ]]; then
    kubectl rollout status "$server_deploy" -n argocd --timeout=180s
  fi

  if kubectl get secret argocd-initial-admin-secret -n argocd >/dev/null 2>&1; then
    local argocd_pass
    argocd_pass=$(kubectl -n argocd get secret argocd-initial-admin-secret -o jsonpath="{.data.password}" | base64 -d || true)
    log "Argo CD credentials -> username: admin | password: $argocd_pass"
  fi

  if [[ "$SKIP_ARGOCD_APPS" == false ]]; then
    log "Applying Argo CD applications..."
    kubectl apply -k "$REPO_ROOT/infra/argo-cd"
    kubectl get applications -n argocd
  fi

  local server_svc
  server_svc=$(kubectl get svc -n argocd -l app.kubernetes.io/component=server -o jsonpath='{.items[0].metadata.name}' 2>/dev/null || echo "argocd-server")
  log "Access Argo CD UI: kubectl port-forward svc/$server_svc -n argocd 8085:443"
}

deploy_direct() {
  log "Installing monitoring stack via Helm..."
  helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
  helm repo add grafana https://grafana.github.io/helm-charts
  helm repo update

  helm upgrade --install kube-prometheus-stack prometheus-community/kube-prometheus-stack \
    --namespace monitoring --create-namespace \
    --version 96.2.1 \
    -f "$REPO_ROOT/infra/k8s/monitoring/helm-values.yaml"

  helm upgrade --install loki grafana/loki \
    --namespace monitoring \
    --version 7.7.0 \
    -f "$REPO_ROOT/infra/k8s/monitoring/loki-values.yaml"

  helm upgrade --install alloy grafana/alloy \
    --namespace monitoring \
    --version 1.16.1 \
    -f "$REPO_ROOT/infra/k8s/monitoring/alloy-values.yaml"

  kubectl apply -f "$REPO_ROOT/infra/k8s/monitoring/api-servicemonitor.yaml"

  log "Deploying Talkie via Kustomize (overlay: $OVERLAY)..."
  kubectl apply -k "$REPO_ROOT/infra/k8s/overlays/$OVERLAY"
}

main() {
  parse_args "$@"
  check_prerequisites
  cd "$REPO_ROOT"

  provision_cluster
  configure_secrets

  if [[ "$DIRECT_MODE" == true ]]; then
    deploy_direct
  else
    deploy_argocd
  fi
}

main "$@"
