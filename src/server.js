const app = require("./app");
const { lerPorta, explicarErro } = require("./porta");

let PORT;
try {
  PORT = lerPorta(process.env.PORT);
} catch (erro) {
  console.error(erro.message);
  process.exit(1);
}

// No Express 5, a falha ao abrir a porta chega aqui como erro.
const server = app.listen(PORT, "0.0.0.0", (erro) => {
  if (erro) {
    console.error(explicarErro(erro, PORT));
    process.exit(1);
  }
  console.log(`API Relógio de Recife disponível na porta ${PORT}`);
});

// Permite que o Kubernetes encerre requisições em andamento durante o rollout.
function encerrar() {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10000).unref();
}

process.on("SIGTERM", encerrar);
process.on("SIGINT", encerrar);
