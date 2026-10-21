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

## Testes

```bash
npm test
```

Os testes verificam a apresentação da API, a consulta do horário e o tratamento de rotas inexistentes.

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
