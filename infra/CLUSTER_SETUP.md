# Setup Guide

This guide covers all requirements, prerequisites, and step-by-step instructions to provision and run the **Talkie** Kubernetes cluster, including **infrastructure**, **Argo CD** (GitOps), **Helm** charts, and the **monitoring stack** (Prometheus, Grafana, Loki, and Grafana Alloy).

---

## 1. Architecture Overview

The cluster is organized into four primary namespaces:

| Namespace       | Purpose                                                                                                        | Managed By                                     |
| :-------------- | :------------------------------------------------------------------------------------------------------------- | :--------------------------------------------- |
| `ingress-nginx` | NGINX Ingress Controller for HTTP/WebSocket routing                                                            | Cluster addon / Helm                           |
| `argocd`        | Argo CD GitOps control plane & `Application` manifests                                                         | `kubectl` / Helm                               |
| `talkie`        | Application (`api`, `frontend`, `worker`), `postgres`, `redis`, `redis-cache` (prod), Ingress, NetworkPolicies | Kustomize (`infra/k8s/overlays/*`) via Argo CD |
| `monitoring`    | `kube-prometheus-stack` (Prometheus + Grafana), `loki`, `alloy`, `ServiceMonitor`                              | Helm via Argo CD                               |

---

## 2. Requirements & Prerequisites

### 2.1 Local CLI Tools

Ensure the following tools are installed on your workstation:

- **`kubectl`** (v1.28+ recommended)
- **`minikube`** (for local cluster) or access to a managed Kubernetes cluster
- **`helm`** (v3.14+)
- **`argocd`** CLI (optional, for CLI-based sync/management)
- **`docker`** (optional, if building images locally)

### 2.2 Cluster Sizing (Minimum Recommended)

Running the full stack (`talkie` + `argocd` + `kube-prometheus-stack` + `loki` + `alloy`) requires adequate CPU and memory:

- **CPU**: 4 vCPUs minimum (6+ recommended)
- **Memory**: 8 GB RAM minimum (10–12 GB recommended)
- **Disk**: 30 GB+ free space (PVCs: Postgres, Redis, Prometheus 5Gi, Grafana 2Gi, Loki 5Gi)

### 2.3 Required Cluster Addons & Capabilities

1. **NGINX Ingress Controller**: Required for `talkie.local`, `api.talkie.local`, and `grafana.talkie.local`.
   - Note: `NetworkPolicy` `allow-ingress-to-apps` (`infra/k8s/infrastructure/network/network-policies.yaml`) expects the Ingress namespace to have the label `kubernetes.io/metadata.name: ingress-nginx`.
2. **StorageClass**:
   - `standard` (default in Minikube) — used by Prometheus, Grafana, Loki, and `dev` stateful workloads.
   - `local-retain` (`infra/k8s/infrastructure/storage/local-retain-sc.yaml`) — uses `k8s.io/minikube-hostpath` with `Retain` reclaim policy for `prod` Postgres/Redis.
3. **NetworkPolicy-capable CNI** (if enforcing `network-policies.yaml`):
   - Minikube's default Docker bridge CNI does **not** enforce NetworkPolicies. Start Minikube with `--cni=calico` or `--cni=cilium` if you want NetworkPolicy enforcement locally.
4. **Metrics Server** (required for `prod` HPAs in `infra/k8s/overlays/prod/hpa.yaml`).
5. **cert-manager** (required for `prod` TLS Ingress in `infra/k8s/overlays/prod/ingress-patch.yaml`, configured with `letsencrypt-prod` `ClusterIssuer`).

---

## 3. Step 1 — Provision the Kubernetes Cluster (Minikube)

Start Minikube with sufficient resources and enable the required addons:

```bash
# Start cluster (add --cni=calico if you want NetworkPolicy enforcement)
minikube start --cpus=4 --memory=8192 --disk-size=30g

# Enable NGINX Ingress Controller
minikube addons enable ingress

# Enable Metrics Server (required for HPA in prod overlay)
minikube addons enable metrics-server

# Verify node and addons
kubectl get nodes
kubectl get pods -n ingress-nginx
```

> [!NOTE]
> The `helm-values.yaml` (Prometheus) and `loki-values.yaml` (Loki) files pin pods with:
> `nodeSelector: { kubernetes.io/hostname: minikube }`.
> If deploying to a multi-node or managed cluster (EKS, GKE, AKS), remove or update those `nodeSelector` blocks and adjust `storageClassName` from `standard` / `local-retain` to your cloud provider's StorageClass.

---

## 4. Step 2 — Configure Secrets & Environment Files

### 4.1 Application Secrets (`talkie` namespace)

#### For `dev` overlay (`infra/k8s/overlays/dev`)

`dev/kustomization.yaml` uses `secretGenerator` reading from `infra/k8s/overlays/dev/secret.env`:

```bash
cp infra/k8s/overlays/dev/secret.env.example infra/k8s/overlays/dev/secret.env
```

Edit `infra/k8s/overlays/dev/secret.env` and populate all required values:

- `DATABASE_URL` (e.g., `postgres://postgres:<POSTGRES_PASSWORD>@postgres:5432/talkie`)
- `POSTGRES_PASSWORD`
- `JWT_SECRET`
- `REDIS_PASSWORD`, `REDIS_URL`, `REDIS_CACHE_URL`
- `GOOGLE_CLIENT_SECRET`
- `MAIL_USER`, `MAIL_PASS`
- `S3_ACCESS_KEY`, `S3_SECRET_KEY`
- `METRICS_TOKEN`, `GRAFANA_ADMIN_PASSWORD`

> [!IMPORTANT]
> Never commit `secret.env` with real credentials to Git. When using Argo CD, Argo CD pulls manifests from Git — for GitOps, create the `app-secret` manually in the cluster or use Sealed Secrets / External Secrets Operator instead of committing `secret.env`.

#### For `prod` overlay (`infra/k8s/overlays/prod`)

`prod/kustomization.yaml` does **not** use `secretGenerator`. Create the secret directly in the `talkie` namespace before syncing:

```bash
kubectl create namespace talkie --dry-run=client -o yaml | kubectl apply -f -

cp infra/k8s/overlays/prod/secret.env.example infra/k8s/overlays/prod/secret.env
# Edit secret.env with production credentials, then:
kubectl create secret generic app-secret -n talkie --from-env-file=infra/k8s/overlays/prod/secret.env
```

### 4.2 Prometheus Scrape Token (`monitoring` namespace)

`infra/k8s/monitoring/api-servicemonitor.yaml` configures Prometheus to scrape `api:3000/metrics` using a Bearer token stored in `talkie-metrics-token` inside the `monitoring` namespace. Create it before enabling monitoring:

```bash
kubectl create namespace monitoring --dry-run=client -o yaml | kubectl apply -f -

kubectl create secret generic talkie-metrics-token -n monitoring \
  --from-literal=token=<YOUR_METRICS_TOKEN>
```

_(Ensure `<YOUR_METRICS_TOKEN>` matches `METRICS_TOKEN` in `app-secret`.)_

---

## 5. Step 3 — Install & Configure Argo CD

### 5.1 Install Argo CD

```bash
kubectl create namespace argocd
kubectl apply -n argocd -f https://raw.githubusercontent.com/argoproj/argo-cd/stable/manifests/install.yaml

# Wait for Argo CD server to be ready
kubectl rollout status deployment/argocd-server -n argocd --timeout=180s
```

### 5.2 Access Argo CD UI & Retrieve Admin Password

```bash
# Get initial admin password (Linux/macOS)
kubectl -n argocd get secret argocd-initial-admin-secret -o jsonpath="{.data.password}" | base64 -d; echo

# PowerShell (Windows)
[System.Text.Encoding]::UTF8.GetString([System.Convert]::FromBase64String((kubectl -n argocd get secret argocd-initial-admin-secret -o jsonpath="{.data.password}")))

# Port-forward Argo CD UI to https://localhost:8085
kubectl port-forward svc/argocd-server -n argocd 8085:443
```

Log in at `https://localhost:8085` with username `admin` and the decoded password.

### 5.3 Deploy Argo CD Applications

Apply the Kustomize bundle in `infra/argo-cd/` (`talkie-app`, `monitoring-kube-prometheus-stack`, `monitoring-loki`, `monitoring-alloy`, `monitoring-config`):

```bash
kubectl apply -k infra/argo-cd
```

Check application status:

```bash
kubectl get applications -n argocd
```

---

## 6. Step 4 — Helm & Monitoring Stack (Manual Alternative / Reference)

If you prefer installing or debugging the monitoring stack directly with **Helm** (without Argo CD):

### 6.1 Add Helm Repositories

```bash
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo add grafana https://grafana.github.io/helm-charts
helm repo update
```

### 6.2 Install `kube-prometheus-stack` (Prometheus + Grafana)

Chart version pinned in Argo CD: `96.2.1`

```bash
helm upgrade --install kube-prometheus-stack prometheus-community/kube-prometheus-stack \
  --namespace monitoring --create-namespace \
  --version 96.2.1 \
  -f infra/k8s/monitoring/helm-values.yaml
```

**What this configures:**

- **Prometheus**: 7-day retention, `60s` scrape interval, `5Gi` PVC (`standard`), `serviceMonitorSelectorNilUsesHelmValues: false` (discovers `ServiceMonitor`s across namespaces).
- **Grafana**: `2Gi` PVC (`standard`), NGINX Ingress at `grafana.talkie.local`, pre-wired Loki datasource (`http://loki.monitoring.svc.cluster.local:3100`).
- Alertmanager and cluster control-plane monitors are disabled for lightweight local execution.

### 6.3 Install Loki (Log Aggregation)

Chart version pinned in Argo CD: `7.7.0`

```bash
helm upgrade --install loki grafana/loki \
  --namespace monitoring \
  --version 7.7.0 \
  -f infra/k8s/monitoring/loki-values.yaml
```

**What this configures:**

- `SingleBinary` mode (1 replica), filesystem + TSDB (`v13`) storage, `5Gi` PVC (`standard`).

### 6.4 Install Grafana Alloy (Log Collector)

Chart version pinned in Argo CD: `1.16.1`

```bash
helm upgrade --install alloy grafana/alloy \
  --namespace monitoring \
  --version 1.16.1 \
  -f infra/k8s/monitoring/alloy-values.yaml
```

**What this configures:**

- Discovers `api` and `worker` pods in the `talkie` namespace (`app.kubernetes.io/name: talkie`), parses JSON log fields (`level`, `correlationId`, `context`), and forwards logs to Loki.

### 6.5 Apply the API `ServiceMonitor`

```bash
kubectl apply -f infra/k8s/monitoring/api-servicemonitor.yaml
```

---

## 7. Step 5 — Deploying Talkie Directly with Kustomize (Optional / Without Argo CD)

If deploying manually instead of via Argo CD:

```bash
# Development overlay
kubectl apply -k infra/k8s/overlays/dev

# Production overlay (requires app-secret, metrics-server, and cert-manager)
kubectl apply -k infra/k8s/overlays/prod
```

---

## 8. Step 6 — Database Migrations

Database migrations are defined in `infra/k8s/base/migration-job.yaml` (annotated as an Argo CD `PreSync` hook). Note that `migration-job.yaml` is not listed in `infra/k8s/base/kustomization.yaml`, so when deploying manually or running ad-hoc migrations, use the helper script:

```bash
# Usage: ./infra/scripts/run-migrations.sh <namespace> [image]
bash infra/scripts/run-migrations.sh talkie omarmohamed04/talkie-api:latest
```

---

## 9. Step 7 — Networking & Local Access

### 9.1 Expose Ingress in Minikube

On Windows/macOS (Docker driver), run `minikube tunnel` in a dedicated terminal to route LoadBalancer/Ingress traffic to `127.0.0.1`:

```bash
minikube tunnel
```

### 9.2 Configure Local Hosts File

Add the following entries to `/etc/hosts` (Linux/macOS) or `C:\Windows\System32\drivers\etc\hosts` (Windows, as Administrator):

```text
127.0.0.1 talkie.local
127.0.0.1 api.talkie.local
127.0.0.1 grafana.talkie.local
```

_(If not using `minikube tunnel` on Linux, replace `127.0.0.1` with the output of `minikube ip`.)_

### 9.3 Service Endpoints

- **Frontend**: `http://talkie.local`
- **API**: `http://api.talkie.local` (Health: `/health`, Readiness: `/ready`, Metrics: `/metrics`)
- **Grafana**: `http://grafana.talkie.local` (Default user: `admin`; retrieve password from `kube-prometheus-stack-grafana` secret in `monitoring` namespace)

---

## 10. Verification & Troubleshooting

### Check Pod Health

```bash
kubectl get pods -n talkie
kubectl get pods -n monitoring
kubectl get pods -n argocd
```

### Check Ingress & PVCs

```bash
kubectl get ingress -A
kubectl get pvc -A
```

### Retrieve Grafana Admin Password

```bash
# Linux/macOS
kubectl get secret -n monitoring kube-prometheus-stack-grafana -o jsonpath="{.data.admin-password}" | base64 -d; echo

# PowerShell
[System.Text.Encoding]::UTF8.GetString([System.Convert]::FromBase64String((kubectl get secret -n monitoring kube-prometheus-stack-grafana -o jsonpath="{.data.admin-password}")))
```

### Common Gotchas

1. **Argo CD `monitoring-*` apps OutOfSync / ComparisonError**: Ensure `infra/argo-cd/monitoring-*.yaml` points to `infra/k8s/monitoring/...` rather than `infra/k8s/infra/monitoring/...`.
2. **Prometheus not scraping `/metrics`**: Verify `talkie-metrics-token` exists in `monitoring` namespace and matches `METRICS_TOKEN` in `talkie/app-secret`.
3. **Pods stuck in `Pending`**: Check `kubectl describe pod <pod> -n <ns>` for PVC binding issues or insufficient CPU/memory on the Minikube node.
4. **ImagePullBackOff for `talkie-api` / `talkie-frontend`**: If using locally built images in Minikube, build inside Minikube's Docker daemon (`eval $(minikube docker-env)` or `minikube image load <image>`).
