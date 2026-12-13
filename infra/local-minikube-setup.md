# Local Minikube Setup Guide

Provision and run the **Talkie** Kubernetes stack locally on Minikube using [`infra/scripts/setup-minikube.sh`](scripts/setup-minikube.sh), covering **Minikube + NGINX Ingress**, **Argo CD** (or direct Helm + Kustomize), and the **monitoring stack** (Prometheus, Grafana, Loki, Grafana Alloy).

---

## 1. Prerequisites

### CLI Tools

- **`minikube`**
- **`kubectl`** (v1.28+ recommended)
- **`helm`** (v3.14+, auto-installed by the script if missing)
- **`docker`** (optional, if building images locally)

### Resource Sizing

- **Defaults**: 3 nodes, 2 vCPUs and 4 GB RAM per node (`--nodes=3 --cpus=2 --memory=4096`)
- **Disk**: 30 GB+ free space

> [!NOTE]
> The setup script defaults to `--cni calico` so `NetworkPolicy` resources (`infra/k8s/infrastructure/network/network-policies.yaml`) are enforced locally. Override with `--cni` (e.g., `--cni auto` or `--cni cilium`) if needed.

---

## 2. Step 1 — Configure Secrets (`secret.env`)

```bash
cp infra/k8s/overlays/dev/secret.env.example infra/k8s/overlays/dev/secret.env
```

Edit `infra/k8s/overlays/dev/secret.env` and fill in your credentials (`DATABASE_URL`, `POSTGRES_PASSWORD`, `JWT_SECRET`, `REDIS_URL`, `REDIS_CACHE_URL`, `GOOGLE_CLIENT_SECRET`, `MAIL_USER`, `MAIL_PASS`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `GRAFANA_ADMIN_PASSWORD`, `METRICS_TOKEN`).

---

## 3. Step 2 — Run the Minikube Setup Script

### Option A: Argo CD GitOps Mode (Default)

Starts Minikube (3 nodes, Calico CNI), enables `ingress` and `metrics-server`, creates `app-secret` and `talkie-metrics-token`, installs Argo CD via Helm (if not already installed), prints the initial `admin` password, and applies `infra/argo-cd`:

```bash
bash infra/scripts/setup-minikube.sh
```

### Option B: Direct Mode (Without Argo CD)

Installs `kube-prometheus-stack` (`96.2.1`), `loki` (`7.7.0`), and `alloy` (`1.16.1`) via Helm, applies `api-servicemonitor.yaml`, and deploys Talkie directly via Kustomize:

```bash
bash infra/scripts/setup-minikube.sh --direct --overlay dev
```

### Script Options

| Flag                 | Default  | Description                                      |
| -------------------- | -------- | ------------------------------------------------ |
| `--overlay`          | `dev`    | Kustomize overlay (`dev` or `prod`)              |
| `--cpus`             | `2`      | Minikube vCPUs per node                          |
| `--memory`           | `4096`   | Minikube RAM in MB per node                      |
| `--nodes`            | `3`      | Minikube node count                              |
| `--disk-size`        | `30g`    | Minikube disk size                               |
| `--cni`              | `calico` | Minikube CNI plugin (e.g. `calico`, `cilium`, `auto`) |
| `--direct`           | `false`  | Use Helm + Kustomize instead of Argo CD          |
| `--skip-argocd-apps` | `false`  | Install Argo CD without applying `infra/argo-cd` |

---

## 4. Step 3 — Manual Steps After Running the Script

### 4.1 Database Migrations

- **Argo CD mode**: `infra/k8s/base/migration-job.yaml` runs automatically as an Argo CD `PreSync` hook.
- **`--direct` mode (or ad-hoc runs)**: Execute the migration helper script:

```bash
bash infra/scripts/run-migrations.sh talkie omarmohamed04/talkie-api:latest
```

### 4.2 Load Local Docker Images (Optional)

If you are using locally built images instead of pulling from Docker Hub, build inside Minikube's Docker daemon or load the images:

```bash
eval $(minikube docker-env)
# or:
minikube image load omarmohamed04/talkie-api:latest
minikube image load omarmohamed04/talkie-frontend:latest
```

### 4.3 Expose Ingress (`minikube tunnel`)

On Windows/macOS (Docker driver), keep `minikube tunnel` running in a dedicated terminal so Ingress traffic routes to `127.0.0.1`:

```bash
minikube tunnel
```

### 4.4 Update Local Hosts File

Add these entries to `/etc/hosts` (Linux/macOS) or `C:\Windows\System32\drivers\etc\hosts` (Windows, as Administrator):

```text
127.0.0.1 talkie.local
127.0.0.1 api.talkie.local
127.0.0.1 grafana.talkie.local
```

_(On Linux without `minikube tunnel`, replace `127.0.0.1` with the output of `minikube ip`.)_

---

## 5. Verification

### Check Cluster & Workload Status

```bash
kubectl get nodes
kubectl get pods -n ingress-nginx
kubectl get pods -n talkie
kubectl get pods -n monitoring
kubectl get pods -n argocd          # Argo CD mode
kubectl get applications -n argocd  # Argo CD mode
kubectl get ingress -A
kubectl get pvc -A
```

### Access Endpoints

- **Frontend**: `http://talkie.local`
- **API**: `http://api.talkie.local` (`/health`, `/ready`, `/metrics`)
- **Grafana**: `http://grafana.talkie.local` (username: `admin`)
- **Argo CD UI** (if installed):

  ```bash
  kubectl port-forward svc/argocd-server -n argocd 8085:443
  ```

  Open `https://localhost:8085` with username `admin` and the password printed by `setup-minikube.sh` (or re-read it from `argocd-initial-admin-secret` in namespace `argocd`).

### Retrieve Grafana Admin Password

```bash
# Linux/macOS
kubectl get secret -n monitoring kube-prometheus-stack-grafana -o jsonpath="{.data.admin-password}" | base64 -d; echo

# PowerShell
[System.Text.Encoding]::UTF8.GetString([System.Convert]::FromBase64String((kubectl get secret -n monitoring kube-prometheus-stack-grafana -o jsonpath="{.data.admin-password}")))
```

### Common Troubleshooting

1. **Prometheus not scraping `/metrics`**: Confirm `METRICS_TOKEN` in `secret.env` is not `CHANGE_ME` and that `talkie-metrics-token` exists in `monitoring` matching `METRICS_TOKEN` in `talkie/app-secret`.
2. **Pods stuck in `Pending`**: Run `kubectl describe pod <pod> -n <ns>` to check for insufficient CPU/memory or unbound PVCs.
3. **`ImagePullBackOff` on local images**: Ensure images were built with `minikube docker-env` or loaded via `minikube image load`.
