#!/usr/bin/env bash
set -euo pipefail
export PATH="$HOME/.local/bin:$PATH"
cd "$(dirname "$0")/.."

k() { kubectl --context kind-api-data-hora "$@"; }

case "${1:-up}" in
  up)
    if ! kind get clusters 2>/dev/null | grep -Fxq api-data-hora; then
      kind create cluster --name api-data-hora --config infra/kind.yaml --wait 180s
    fi
    k apply -k k8s
    k -n api-data-hora rollout status deployment/api-data-hora --timeout=180s
    k -n api-data-hora get deployment,pods,service
    echo 'API disponível: http://localhost:13000/horario'
    ;;
  status)
    k -n api-data-hora get deployment,pods,service
    ;;
  demo)
    bash scripts/demonstrar-kubernetes.sh
    ;;
  down)
    kind delete cluster --name api-data-hora
    ;;
  *)
    echo 'Uso: bash scripts/kubernetes.sh [up|status|demo|down]' >&2
    exit 2
    ;;
esac
