// Confere a porta antes de ligar o servidor, para o erro aparecer com nome certo.
function lerPorta(valor) {
  if (valor === undefined || valor === "") return 3000;
  const porta = Number(valor);
  if (!/^\d+$/.test(valor) || porta < 1 || porta > 65535) {
    throw new Error(`PORT inválida: "${valor}". Use um número de 1 a 65535.`);
  }
  return porta;
}

function explicarErro(erro, porta) {
  if (erro.code === "EADDRINUSE") {
    return `A porta ${porta} já está em uso. Feche o outro programa ou escolha outra com a variável PORT.`;
  }
  if (erro.code === "EACCES") {
    return `Sem permissão para usar a porta ${porta}. Escolha uma acima de 1023 com a variável PORT.`;
  }
  return `Não foi possível abrir a porta ${porta}: ${erro.message}`;
}

module.exports = { lerPorta, explicarErro };
