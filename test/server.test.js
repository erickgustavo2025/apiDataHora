const { spawn } = require("node:child_process");
const net = require("node:net");
const path = require("node:path");

const SERVIDOR = path.join(__dirname, "../src/server.js");

// Liga o servidor de verdade, em outro processo, e devolve o que ele escreveu.
function ligar(porta, aoEscrever = () => {}) {
  return new Promise((resolve) => {
    const processo = spawn(process.execPath, [SERVIDOR], {
      env: { ...process.env, PORT: porta },
    });
    // Se a porta errada for aceita, o servidor fica ligado: o limite evita prender o teste.
    const limite = setTimeout(() => processo.kill("SIGKILL"), 3000);
    let saida = "";
    let erro = "";
    processo.stdout.on("data", (dados) => {
      saida += dados;
      aoEscrever(processo);
    });
    processo.stderr.on("data", (dados) => (erro += dados));
    processo.on("close", (codigo) => {
      clearTimeout(limite);
      resolve({ codigo, saida, erro });
    });
  });
}

function ocuparPorta() {
  return new Promise((resolve) => {
    const outro = net.createServer();
    outro.listen(0, "0.0.0.0", () => resolve(outro));
  });
}

describe("Porta do servidor", () => {
  test("porta ocupada mostra o erro e sai com falha", async () => {
    const outro = await ocuparPorta();
    const { port } = outro.address();
    try {
      const { codigo, saida, erro } = await ligar(String(port));
      expect(erro).toContain(`A porta ${port} já está em uso`);
      expect(saida).toBe("");
      expect(codigo).toBe(1);
    } finally {
      outro.close();
    }
  });

  test.each(["abc", "0", "70000", "30.5", "-1", "3000abc"])(
    "PORT=%s é recusada",
    async (valor) => {
      const { codigo, saida, erro } = await ligar(valor);
      expect(erro).toContain(`PORT inválida: "${valor}"`);
      expect(saida).toBe("");
      expect(codigo).toBe(1);
    },
  );

  test("porta livre liga o servidor", async () => {
    const outro = await ocuparPorta();
    const { port } = outro.address();
    await new Promise((resolve) => outro.close(resolve));
    const { saida, erro } = await ligar(String(port), (processo) => processo.kill());
    expect(saida).toContain(String(port));
    expect(erro).toBe("");
  });
});
