# API Relógio de Recife

API feita com Node.js e Express para consultar a data e a hora atuais no fuso de Recife.

## Rotas

| Método | Rota | Resultado |
| --- | --- | --- |
| GET | `/` | Apresenta o projeto e informa a rota principal |
| GET | `/horario` | Retorna horário local, referência UTC e fuso |
| GET | `/health` | Confirma que o serviço está disponível |
| GET | `/versao` | Retorna a versão semântica da API e o nome da instância |

## Executar

```bash
npm ci
npm start
```

Depois, acesse `http://localhost:3000/horario`.

Se a porta 3000 já estiver em uso, a API avisa e fecha. Escolha outra com a variável `PORT`:

```bash
PORT=3001 npm start
```

## Testes

```bash
npm test
```

Os testes verificam a apresentação da API, a consulta do horário, o tratamento de rotas inexistentes e o aviso de porta ocupada ou inválida.

## Executar com Docker

```bash
docker build -t relogio-recife .
docker run --rm -p 3000:3000 --name relogio-recife relogio-recife
```

Em outro terminal, valide o container:

```bash
curl http://localhost:3000/health
```

## Integração contínua

Use Node.js 24 LTS. Os testes de integração verificam as rotas Express com Supertest; os testes unitários conferem o fuso de Recife com datas fixas.

O workflow `.github/workflows/publish-image.yml` roda os testes e publica a imagem no GHCR quando uma tag `vX.Y.Z` é enviada. A versão da tag precisa corresponder ao `package.json`.

Imagem: `ghcr.io/erickgustavo2025/apidatahora`. A versão `1.0.0` permanece disponível; a `1.1.0` acrescenta `/versao` e o campo `versao` em `/`, preservando as rotas anteriores. O aumento de MINOR representa uma funcionalidade compatível com a API existente. `latest` acompanha a publicação mais recente; para implantação e rollback, use uma versão explícita.

## Kubernetes local

Com Docker, kind e kubectl instalados:

```bash
bash scripts/kubernetes.sh up
```

Abra **http://localhost:13000/horario**. O Deployment inicia com duas réplicas da imagem pública `1.0.0`, para demonstrar a atualização para `1.1.0` e o rollback. Os arquivos são `k8s/deployment.yaml`, `k8s/service.yaml` e `infra/kind.yaml`.

O [roteiro das atividades de Kubernetes](docs/ATIVIDADES-KUBERNETES.md) explica os comandos de implantação, escalonamento, recuperação automática, atualização e rollback.

Para repetir a demonstração completa depois de subir o cluster:

```bash
bash scripts/kubernetes.sh demo
```

O script grava as saídas reais em `docs/evidencias/` e termina com duas réplicas de `1.0.0`, após comprovar o rollback. Consulte o [registro de execução](docs/EVIDENCIAS-KUBERNETES.md).

O workflow `.github/workflows/ci.yml` executa testes, auditoria e build em pushes para `main`/`develop` e em pull requests. Depois inicia um cluster kind temporário e valida os dois Pods e as rotas HTTP pelo Service. A implantação no notebook é feita pelo roteiro ou pelo script local.
