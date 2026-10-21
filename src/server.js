const app = require("./app");

const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, "0.0.0.0", () => {
  console.log(`API Relógio de Recife disponível na porta ${PORT}`);
});

// Permite que o Kubernetes encerre requisições em andamento durante o rollout.
function encerrar() {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10000).unref();
}

process.on("SIGTERM", encerrar);
process.on("SIGINT", encerrar);
