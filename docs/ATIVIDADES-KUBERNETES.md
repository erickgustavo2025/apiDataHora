# Atividades de Kubernetes da API Data e Hora

A API Relógio de Recife atende às atividades de implantação e gerenciamento de aplicações no Kubernetes. A aplicação já funciona em um único contêiner, sem banco de dados e sem arquivo `.env`. O horário é calculado em `America/Recife`, independentemente do fuso do contêiner.

## Ambiente e arquitetura

- Node.js 24 LTS, Express, Jest e Supertest.
- Docker para construir e executar a imagem.
- GHCR: `ghcr.io/erickgustavo2025/apidatahora`.
- kind 0.33.0 com Kubernetes 1.37.0 e kubectl 1.37.1.
- Cluster local `api-data-hora`, contexto `kind-api-data-hora` e namespace `api-data-hora`.
- Um Deployment gerencia os Pods; o Service NodePort encaminha as requisições às réplicas prontas.
- `infra/kind.yaml` mapeia a porta 30080 do nó para `127.0.0.1:13000` no computador.

Os comandos abaixo precisam de Docker, kind, kubectl, Node.js e Git. `kind` e `kubectl` foram instalados em `~/.local/bin` neste notebook. Caso um terminal antigo não os encontre, abra outro terminal ou execute `export PATH="$HOME/.local/bin:$PATH"`.

## Atividade 1 Implantação

### Construir e validar a imagem local

```bash
npm ci
npm test
docker build -t apidatahora:1.1.0 .
docker run --rm -p 127.0.0.1:13001:3000 apidatahora:1.1.0
```

Em outro terminal:

```bash
curl http://localhost:13001/health
curl http://localhost:13001/horario
curl http://localhost:13001/versao
```

O processo permanece no terminal do `docker run`; `Ctrl+C` encerra esse contêiner.

### Publicação no GHCR

As tags `v1.0.0` e `v1.1.0` são versões do Git. A publicação usa `.github/workflows/publish-image.yml`: instala as dependências, executa testes, audita as dependências, confere a versão do pacote, autentica com `GITHUB_TOKEN` e publica a imagem. As tags do GHCR são `1.0.0`, `1.1.0` e os aliases gerados pelo workflow.

A tag `v1.0.0` já existia. A `v1.1.0` acrescenta `/versao`, o campo `versao` em `/` e melhorias no runtime e nas dependências. As rotas existentes continuam disponíveis. Pela regra MAJOR.MINOR.PATCH, a funcionalidade compatível aumenta MINOR.

Para uma futura versão, primeiro altere o código e a versão em `package.json`/`package-lock.json`, teste e faça um commit. Em seguida envie uma tag nova correspondente. Não mova uma tag que já foi publicada.

```bash
docker pull ghcr.io/erickgustavo2025/apidatahora:1.0.0
docker pull ghcr.io/erickgustavo2025/apidatahora:1.1.0
```

`latest` é um alias mutável, portanto o Deployment usa uma versão explícita para tornar o rollback reproduzível.

### Implantar duas réplicas

O comando simples cria o cluster se necessário, aplica os YAMLs e espera as duas réplicas:

```bash
bash scripts/kubernetes.sh up
```

Equivalente manual, a partir da raiz do repositório:

```bash
kind create cluster --name api-data-hora --config infra/kind.yaml --wait 180s
kubectl config use-context kind-api-data-hora
kubectl apply -k k8s
kubectl -n api-data-hora rollout status deployment/api-data-hora
kubectl -n api-data-hora get deployment,pods,service -o wide
curl http://localhost:13000/horario
```

Se o cluster já existir, pule `kind create cluster`. Os arquivos exigidos são `k8s/deployment.yaml` (duas réplicas) e `k8s/service.yaml` (Service NodePort). `kustomization.yaml` aplica também o namespace.

A aplicação fica acessível no navegador em **http://localhost:13000/horario**. Na versão inicial `1.0.0`, `/versao` ainda retorna 404; a versão da imagem pode ser conferida com `kubectl get deployment`.

## Atividade 2 Escalabilidade recuperação atualização e rollback

Confirme o contexto antes dos comandos manuais:

```bash
kubectl config use-context kind-api-data-hora
kubectl -n api-data-hora get deployment,pods
```

### Aumentar de duas para quatro réplicas

```bash
kubectl -n api-data-hora scale deployment/api-data-hora --replicas=4
kubectl -n api-data-hora rollout status deployment/api-data-hora
kubectl -n api-data-hora get pods
```

### Reduzir de quatro para duas réplicas

```bash
kubectl -n api-data-hora scale deployment/api-data-hora --replicas=2
kubectl -n api-data-hora rollout status deployment/api-data-hora
kubectl -n api-data-hora get pods
```

### Demonstrar recuperação automática

Copie o nome de um dos Pods exibidos e substitua `NOME_DO_POD`:

```bash
kubectl -n api-data-hora delete pod NOME_DO_POD
kubectl -n api-data-hora get pods -w
```

O ReplicaSet controlado pelo Deployment cria um substituto porque o estado desejado continua sendo duas réplicas. O novo Pod terá outro nome/UID. Quando ele ficar `1/1 Running`, use `Ctrl+C` para sair da observação e registre `kubectl get pods` novamente.

### Atualizar para a imagem 1.1.0

```bash
kubectl -n api-data-hora set image deployment/api-data-hora api=ghcr.io/erickgustavo2025/apidatahora:1.1.0
kubectl -n api-data-hora rollout status deployment/api-data-hora
curl http://localhost:13000/versao
kubectl -n api-data-hora get pods -o wide
```

A resposta mostra `versao: 1.1.0` e o nome do Pod em `instancia`. O Deployment usa RollingUpdate, com `maxUnavailable: 0` e `maxSurge: 1`. A prontidão determina quando uma réplica pode receber tráfego pelo Service.

### Voltar para a versão anterior

```bash
kubectl -n api-data-hora rollout history deployment/api-data-hora
kubectl -n api-data-hora rollout undo deployment/api-data-hora
kubectl -n api-data-hora rollout status deployment/api-data-hora
curl http://localhost:13000/horario
kubectl -n api-data-hora get deployment,pods -o wide
```

Ao retornar a `1.0.0`, `/horario` continua respondendo e `/versao` volta a retornar 404, pois a rota foi adicionada somente na nova versão. O rollback altera o template do Deployment; a imagem `1.1.0` continua disponível no GHCR. O arquivo versionado mantém `1.0.0` como ponto de partida da demonstração; reaplicá-lo também restaura essa configuração.

## Testes automação e segurança

- **Unitários:** conversão do horário UTC para Recife e virada de data/ano com entradas fixas (`test/horario.test.js`).
- **Integração:** rotas Express via Supertest, incluindo versão, healthcheck e 404 (`test/app.test.js`).
- **Smoke em Kubernetes:** CI constrói a imagem, inicia um cluster kind temporário, implanta duas réplicas e valida `/health`, `/horario` e `/versao` pelo Service.
- **Entrega da imagem:** uma tag semântica dispara testes e publicação no GHCR. O deploy no notebook é executado pelo roteiro ou pelo script; o workflow não acessa o notebook.
- **Shift Left:** testes e `npm audit --audit-level=high` são executados antes da publicação. As dependências de produção da versão nova foram corrigidas e auditadas.
- **Contêiner:** usuário sem privilégios, filesystem somente leitura no Kubernetes, capabilities removidas, token de ServiceAccount desabilitado e limites de CPU/memória.
- **Saúde:** startup, readiness e liveness probes usam `/health`; o Node recebe SIGTERM diretamente e encerra requisições antes de sair.

A auditoria completa ainda identifica um aviso moderado transitivo em ferramentas de desenvolvimento do Jest (`sprintf-js`). O gate bloqueia severidades alta e crítica; o relatório de produção é separado. A versão histórica `1.0.0` é preservada para demonstrar atualização/rollback; para evoluir o produto, utilize a versão corrigida.

## Entrega e encerramento

O repositório deve conter código, Dockerfile, workflows, Deployment e Service. Registre os dois Pods iniciais, quatro réplicas, retorno a duas, exclusão/substituição do Pod, nova versão e rollback. A demonstração prática deve explicar cada resultado e mostrar a aplicação respondendo HTTP.

O comando abaixo executa a sequência inteira no contexto exclusivo da atividade e registra data, comando e saída em arquivos de texto. Requer Node.js também no computador. Ele aguarda o número exato de Pods prontos, verifica o desaparecimento do Pod excluído, a versão `1.1.0` e o retorno da rota `/versao` ao HTTP 404 após o rollback:

```bash
bash scripts/kubernetes.sh demo
```

O [registro de execução e as evidências](EVIDENCIAS-KUBERNETES.md) relacionam cada requisito ao resultado obtido. Durante a apresentação, abra o terminal com `kubectl get pods -w` para acompanhar as alterações e utilize o navegador para mostrar `/horario` e `/versao` durante a atualização.

Para consultar o ambiente:

```bash
bash scripts/kubernetes.sh status
```

Para remover somente o cluster desta atividade quando terminar:

```bash
bash scripts/kubernetes.sh down
```

Referências oficiais: [Deployment e atualizações](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/), [kind](https://kind.sigs.k8s.io/docs/user/quick-start/) e [GHCR](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry).
