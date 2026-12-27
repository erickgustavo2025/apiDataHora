#!/usr/bin/env bash
set -euo pipefail
export PATH="$HOME/.local/bin:$PATH"
cd "$(dirname "$0")/.."
mkdir -p docs/evidencias
k() { kubectl --context kind-api-data-hora -n api-data-hora "$@"; }

capturar() {
  local arquivo="$1"
  shift
  {
    date --iso-8601=seconds
    printf '$ '
    if [[ "$1" == k ]]; then
      printf 'kubectl --context kind-api-data-hora -n api-data-hora '
      printf '%q ' "${@:2}"
    else
      printf '%q ' "$@"
    fi
    printf '\n'
    "$@"
    printf '\n'
  } | tee "docs/evidencias/$arquivo.txt"
}

esperar_replicas() {
  k rollout status deployment/api-data-hora --timeout=180s
  test "$(k get deployment api-data-hora -o jsonpath='{.status.readyReplicas}')" = "$1"
  for tentativa in $(seq 1 60); do
    if k get pods -l app=api-data-hora -o json | node -e '
      let data=""; process.stdin.on("data", c => data += c);
      process.stdin.on("end", () => {
        const pods=JSON.parse(data).items;
        const ok=pods.length === Number(process.argv[1]) && pods.every(p =>
          !p.metadata.deletionTimestamp && (p.status.conditions || []).some(c => c.type === "Ready" && c.status === "True"));
        process.exit(ok ? 0 : 1);
      });' "$1"; then
      return
    fi
    sleep 1
  done
  echo 'Os Pods não estabilizaram no número esperado.' >&2
  return 1
}

echo 'Preparando a versão inicial 1.0.0 com duas réplicas...'
kubectl --context kind-api-data-hora apply -k k8s
esperar_replicas 2
capturar 03-duas-replicas k get deployment,pods,service -o wide
capturar 04-http-inicial curl --fail --silent --show-error http://localhost:13000/horario

k scale deployment/api-data-hora --replicas=4
esperar_replicas 4
capturar 05-quatro-replicas k get deployment,pods -o wide

k scale deployment/api-data-hora --replicas=2
esperar_replicas 2
capturar 06-retorno-duas-replicas k get deployment,pods -o wide

pod=$(k get pods -l app=api-data-hora -o jsonpath='{.items[0].metadata.name}')
capturar 07-pod-excluido k delete pod "$pod" --wait=true
k wait --for=condition=Ready pod -l app=api-data-hora --timeout=180s
esperar_replicas 2
capturar 08-recuperacao-automatica k get deployment,pods -o wide
test -z "$(k get pod "$pod" --ignore-not-found -o name)"

k set image deployment/api-data-hora api=ghcr.io/erickgustavo2025/apidatahora:1.1.0
esperar_replicas 2
capturar 09-versao-atualizada k get deployment,pods -o wide
capturar 10-http-versao-nova curl --fail --silent --show-error http://localhost:13000/versao
curl --fail --silent http://localhost:13000/versao | node -e '
let body=""; process.stdin.on("data", c => body += c);
process.stdin.on("end", () => { if (JSON.parse(body).versao !== "1.1.0") process.exit(1); });'

k rollout undo deployment/api-data-hora
esperar_replicas 2
capturar 11-rollback k get deployment,pods -o wide
capturar 12-http-apos-rollback curl --fail --silent --show-error http://localhost:13000/horario
test "$(curl -s -o /dev/null -w '%{http_code}' http://localhost:13000/versao)" = 404
capturar 13-historico k rollout history deployment/api-data-hora
echo 'Demonstração concluída. Versão final: 1.0.0, com duas réplicas.'
echo 'Evidências reais gravadas em docs/evidencias/.'
