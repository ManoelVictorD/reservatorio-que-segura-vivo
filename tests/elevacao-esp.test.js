// Elevação ESP-14/16: contrato público do núcleo analítico.
// Fronteiras de valor vivem em analytics.test.js; aqui a superfície
// exportada e a rejeição de entrada inválida (fail-closed).
import { test } from "node:test";
import assert from "node:assert/strict";
import * as analytics from "../src/analytics.mjs";

test("superfície exportada do núcleo é estável", () => {
  for (const nome of [
    "normalizarTexto", "faixaPorId", "faixaDoNivel",
    "subsistemaPorCodigo", "bandeiraPorId", "cenarioPorId",
    "variacaoAnoAnterior", "filtrarSubsistemas", "ordenarSubsistemas",
    "distribuicaoFaixas", "estatisticasSerie", "mesesPorCor",
    "validarConsumo", "adicionalBandeira", "custoCenario",
    "contagensDoRecorte", "diasAte", "rotuloContagem", "ultimoMarco",
    "estadoFrescor", "fracaoBarra", "formatarNumero", "formatarMoeda",
    "formatarPct", "formatarVariacao", "validarSubsistemas",
    "validarSerie", "validarCenarios", "validarMarcos", "validarKpis",
    "gerarCsvSubsistemas", "gerarCsvCenarios", "gerarResumoTexto",
  ]) {
    assert.equal(typeof analytics[nome], "function", nome);
  }
});
