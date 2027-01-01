import assert from "node:assert/strict";
import test from "node:test";
import {
  custoCenario, estadoFrescor, faixaDoNivel, filtrarSubsistemas,
  fracaoBarra, gerarCsvSubsistemas, normalizarTexto,
} from "../src/analytics.mjs";
import { SUBSISTEMAS } from "../src/data.mjs";
import { parseCsvConsultas } from "../src/pipeline.mjs";

// Seed fixa: fuzz determinístico, falha reproduzível.
let semente = 20270101;
function aleatorio() {
  semente = (semente * 1103515245 + 12345) % 2147483648;
  return semente / 2147483648;
}
function escolha(lista) {
  return lista[Math.floor(aleatorio() * lista.length)];
}

test("fuzz 3000: filtro com eixos aleatórios sempre subconjunto válido ou RangeError", () => {
  const faixas = ["todos", "confortavel", "intermediaria", "apertada", "x", ""];
  const buscas = ["", "sul", "NORTE", "<script>", "se/co", "💧", "a".repeat(200)];
  for (let i = 0; i < 3000; i++) {
    try {
      const r = filtrarSubsistemas(SUBSISTEMAS,
        { faixa: escolha(faixas), busca: escolha(buscas) });
      assert.ok(r.length <= SUBSISTEMAS.length);
      for (const item of r) assert.ok(SUBSISTEMAS.includes(item));
    } catch (e) {
      assert.ok(e instanceof RangeError);
    }
  }
});

test("fuzz 2000: custo de cenário nunca soma mês não publicado", () => {
  const cenarios = ["ccee-base", "ccee-seco", "ampere", "bc-hipotese"];
  for (let i = 0; i < 2000; i++) {
    const consumo = 1 + Math.floor(aleatorio() * 100000);
    const custo = custoCenario(escolha(cenarios), consumo);
    assert.ok(custo.total >= 0);
    assert.equal(custo.mesesDetalhados + custo.mesesNaoPublicados, 12);
    const soma = custo.porMes.reduce(
      (s, m) => s + (m.adicional ?? 0), 0);
    assert.ok(Math.abs(soma - custo.total) < 0.02);
  }
});

test("fuzz 2000: fração da barra e faixa sempre coerentes", () => {
  for (let i = 0; i < 2000; i++) {
    const nivel = aleatorio() * 100;
    const fracao = fracaoBarra(nivel, 100);
    assert.ok(fracao >= 0 && fracao <= 1);
    const faixa = faixaDoNivel(nivel);
    if (nivel >= 70) assert.equal(faixa, "confortavel");
    else if (nivel >= 50) assert.equal(faixa, "intermediaria");
    else assert.equal(faixa, "apertada");
  }
});

test("fuzz 2000: normalizarTexto nunca lança e devolve texto", () => {
  const entradas = [null, undefined, 42, {}, [], "ÁÉÍ", "💧".repeat(50)];
  for (let i = 0; i < 2000; i++) {
    assert.equal(typeof normalizarTexto(escolha(entradas)), "string");
  }
});

test("fuzz 1000: CSV aleatório nunca lança nem gera consulta inválida", () => {
  const pedacos = ["Matriz", "300", ";", "\n", "=cmd", "abc", "0", "999999999", "💧"];
  for (let i = 0; i < 1000; i++) {
    const texto = Array.from({ length: 20 },
      () => escolha(pedacos)).join(escolha([";", "\n", ""]));
    const r = parseCsvConsultas(texto);
    for (const item of r.itens) {
      assert.ok(item.consumoKwh >= 1 && item.consumoKwh <= 1_000_000);
      assert.ok(!/^[=+\-@]/.test(item.unidade));
    }
  }
});

test("fuzz 500: CSV gerado nunca tem fórmula executável nas células", () => {
  for (let i = 0; i < 500; i++) {
    const hostil = [{
      ...SUBSISTEMAS[0],
      codigo: escolha(["=2+2", "+x", "-x", "@x", "SIN"]),
      nome: escolha(["=cmd", "Nome", "@y"]),
    }];
    const csv = gerarCsvSubsistemas(hostil);
    for (const linha of csv.split("\n").slice(1)) {
      for (const celula of linha.split(";")) {
        assert.ok(!/^[=+\-@]/.test(celula), celula);
      }
    }
  }
});

test("fuzz 500: frescor de datas válidas é consistente", () => {
  for (let i = 0; i < 500; i++) {
    const ano = 2026 + Math.floor(aleatorio() * 3);
    const mes = String(1 + Math.floor(aleatorio() * 12)).padStart(2, "0");
    const dia = String(1 + Math.floor(aleatorio() * 28)).padStart(2, "0");
    const estado = estadoFrescor(`${ano}-${mes}-${dia}`);
    assert.equal(estado.dentroDaValidadeDoRecorte,
      estado.diasDesdeColeta >= 0 && estado.diasDesdeColeta <= 30);
  }
});
