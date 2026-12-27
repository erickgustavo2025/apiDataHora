const { montarHorarioAtual } = require("../src/horario");

describe("Horário de Recife", () => {
  test("converte UTC para America/Recife sem depender do fuso do computador", () => {
    const resultado = montarHorarioAtual(new Date("2026-01-15T12:04:05.000Z"));
    expect(resultado.fuso).toBe("America/Recife");
    expect(resultado.horario).toContain("09:04:05");
    expect(resultado.referenciaUtc).toBe("2026-01-15T12:04:05.000Z");
  });

  test("preserva a data local na virada do ano em UTC", () => {
    const resultado = montarHorarioAtual(new Date("2026-01-01T01:00:00.000Z"));
    expect(resultado.horario).toContain("31 de dezembro de 2025");
    expect(resultado.horario).toContain("22:00:00");
  });
});
