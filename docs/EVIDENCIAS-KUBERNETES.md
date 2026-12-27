# Evidências das atividades de Kubernetes

As atividades foram executadas na API Relógio de Recife. A imagem inicial foi construída e validada com Docker em 21/10/2026. A demonstração completa no cluster local foi registrada em **22/10/2026, das 09:33:26 às 09:33:58, horário de Recife**. Os arquivos abaixo contêm as saídas reais dos comandos, com data e hora; não são exemplos simulados.

## Atividade 1

| Requisito | Resultado e evidência |
| --- | --- |
| Aplicação em um único contêiner | API Express sem banco e sem dependências externas para consultar a hora. [Dockerfile](../Dockerfile). |
| Construção local | [Build da versão inicial](evidencias/01-build-1.0.0.txt) e [build da versão nova](evidencias/14-build-1.1.0.txt). |
| Execução local com Docker | [Healthcheck](evidencias/02a-health-docker.json), [horário](evidencias/02b-horario-docker.json) e [versão nova](evidencias/18-versao-docker-1.1.0.json). |
| Publicação no GHCR | [Pull público 1.0.0](evidencias/02-pull-1.0.0.txt), [pull público 1.1.0](evidencias/19-pull-ghcr-1.1.0.txt) e [workflow de publicação aprovado](https://github.com/erickgustavo2025/apiDataHora/actions/runs/39667014850). |
| Deployment com duas réplicas | [Deployment](../k8s/deployment.yaml) e [saída com 2/2 disponíveis e dois Pods 1/1 Running](evidencias/03-duas-replicas.txt). |
| Service criado | [Service NodePort](../k8s/service.yaml) e [Service 80:30080/TCP](evidencias/03-duas-replicas.txt). |
| Aplicação funcionando no Kubernetes | [Resposta de /horario pelo Service](evidencias/04-http-inicial.txt). |

As imagens estão no pacote público `ghcr.io/erickgustavo2025/apidatahora`:

| Versão | Digest observado no pull |
| --- | --- |
| 1.0.0 | `sha256:6fd0f7b1644f2dfcc4018209d21e8984e82666f188b4594899f51b75fec1454f` |
| 1.1.0 | `sha256:9a95068abe715d87ef3983a4c2cfd32d56866d469008d6b8d6fe16c8425d0401` |

## Atividade 2

| Requisito | Resultado e evidência |
| --- | --- |
| Conferir Pods e Deployment | [Estado inicial](evidencias/03-duas-replicas.txt). |
| Escalar de duas para quatro réplicas | [4/4 disponíveis e quatro Pods prontos](evidencias/05-quatro-replicas.txt). |
| Reduzir de quatro para duas réplicas | [2/2 disponíveis](evidencias/06-retorno-duas-replicas.txt). |
| Excluir um Pod | [Exclusão de api-data-hora-8455569ccd-6x282](evidencias/07-pod-excluido.txt). |
| Recuperação automática | [Novo Pod api-data-hora-8455569ccd-cb6bc, com 3 segundos de idade, e duas réplicas prontas](evidencias/08-recuperacao-automatica.txt). |
| Pequena alteração e nova imagem | A versão 1.1.0 acrescenta `/versao`, o campo `versao` em `/` e identifica a instância. [Código da API](../src/app.js) e [build local](evidencias/14-build-1.1.0.txt). |
| Publicação e atualização do Deployment | [Pull 1.1.0](evidencias/19-pull-ghcr-1.1.0.txt) e [Deployment usando a nova imagem](evidencias/09-versao-atualizada.txt). |
| Demonstrar a versão nova | [Resposta /versao: 1.1.0 e nome do Pod](evidencias/10-http-versao-nova.txt). |
| Rollback | [Deployment novamente em 1.0.0](evidencias/11-rollback.txt), [HTTP após rollback](evidencias/12-http-apos-rollback.txt) e [histórico de revisões](evidencias/13-historico.txt). |
| Demonstração prática | [Registro completo da execução](evidencias/20-demonstracao-completa.log) e [script reproduzível](../scripts/demonstrar-kubernetes.sh). |

O script verifica também que o Pod removido desapareceu e que `/versao` retorna 404 após voltar a 1.0.0. A rota `/horario` permanece disponível. O aviso do kubectl sobre a anotação de `apply` durante o rollback foi preservado no registro completo; o rollout terminou com sucesso e a imagem final foi conferida.

## CI e segurança

O [workflow de testes e Kubernetes](https://github.com/erickgustavo2025/apiDataHora/actions/runs/39667270228) passou no commit `d23d0ed`. Ele executa os sete testes, a auditoria, o build e uma implantação em cluster kind temporário com validação das rotas HTTP e das duas réplicas.

A [auditoria de produção](evidencias/16-auditoria-producao.txt) registrou zero vulnerabilidades. A [auditoria completa](evidencias/15-auditoria-completa.txt) mantém avisos moderados em dependências transitivas de desenvolvimento do Jest; não foi aplicado downgrade incompatível. Os workflows bloqueiam publicações se houver severidade alta ou crítica.

## Roteiro curto para apresentação

1. Mostre o repositório e o workflow aprovado no GitHub Actions. Explique os testes e a publicação versionada no GHCR.
2. Mostre `k8s/deployment.yaml` com duas réplicas e `service.yaml`. Abra `http://localhost:13000/horario` no navegador.
3. Execute o escalonamento para quatro e depois para duas réplicas. Relacione o número de Pods ao estado desejado do Deployment.
4. Exclua um Pod e mostre o ReplicaSet restaurando a quantidade de réplicas.
5. Atualize para 1.1.0. Abra `/versao` e mostre a versão e a instância.
6. Faça rollback e confira a imagem 1.0.0 no Deployment e a rota `/horario` funcionando.

O [roteiro completo](ATIVIDADES-KUBERNETES.md) contém os comandos manuais. Para repetir a sequência e renovar os registros:

```bash
bash scripts/kubernetes.sh up
bash scripts/kubernetes.sh demo
```

Depois da demonstração, o cluster fica rodando com duas réplicas de 1.0.0. A imagem 1.1.0 continua publicada. O endereço local é **http://localhost:13000/horario**.
