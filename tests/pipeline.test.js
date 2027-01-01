import assert from "node:assert/strict";
import test from "node:test";
import {
  analisarCsvConsultas, cruzarComRecorte, parseConsumo, parseCsvConsultas,
  parseUnidade,
} from "../src/pipeline.mjs";

test("parseUnidade: texto curto válido, fórmula e vazio recusados", () => {
  assert.equal(parseUnidade("  Matriz  "), "Matriz");
  assert.equal(parseUnidade(""), null);
  assert.equal(parseUnidade("=2+2"), null);
  assert.equal(parseUnidade("@x"), null);
  assert.equal(parseUnidade(42), null);
  assert.equal(parseUnidade("x".repeat(81)), null);
});

test("parseConsumo: inteiro, decimal com vírgula, fora da faixa recusado", () => {
  assert.equal(parseConsumo("300"), 300);
  assert.equal(parseConsumo("300,5"), 300.5);
  assert.equal(parseConsumo("300.5"), 300.5);
  assert.equal(parseConsumo("0"), null);
  assert.equal(parseConsumo("-5"), null);
  assert.equal(parseConsumo("1000001"), null);
  assert.equal(parseConsumo("abc"), null);
  assert.equal(parseConsumo(300), null);
  assert.equal(parseConsumo("1.000.000"), null);
});

test("CSV válido cruza unidades com os cenários", () => {
  const r = analisarCsvConsultas("unidade;consumo_kwh\nMatriz;12000\nCasa;300\n");
  assert.equal(r.erro, null);
  assert.equal(r.linhas.length, 2);
  assert.equal(r.linhas[0].unidade, "Matriz");
  assert.equal(r.comCustoSeco, 2);
  const casa = r.linhas.find((l) => l.unidade === "Casa");
  assert.match(casa.leitura, /R\$\s?5,64/);
  assert.match(casa.leitura, /11,28/);
  assert.equal(casa.cenarios.length, 4);
});

test("CSV com linhas ruins rejeita com motivo e mantém as boas", () => {
  const r = analisarCsvConsultas(
    "Matriz;12000\nSemConsumo\n=cmd;300\nLoja;abc\nMatriz;12000\n");
  assert.equal(r.linhas.length, 1);
  assert.equal(r.rejeitadas.length, 4);
  assert.ok(r.rejeitadas.every((x) => x.motivo.length > 5));
});

test("tetos duros: bytes, linhas e conteúdo inválido", () => {
  assert.match(parseCsvConsultas(null).erro, /conteúdo inválido/);
  assert.match(parseCsvConsultas(42).erro, /conteúdo inválido/);
  assert.match(parseCsvConsultas("x".repeat(1_000_001)).erro, /1 MB/);
  const muitas = Array.from({ length: 2001 }, (_, i) => `U${i};300`).join("\n");
  assert.match(parseCsvConsultas(muitas).erro, /2000 linhas/);
  const noTeto = Array.from({ length: 2000 }, (_, i) => `U${i};300`).join("\n");
  assert.equal(parseCsvConsultas(noTeto).itens.length, 2000);
  assert.deepEqual(analisarCsvConsultas(null).linhas, []);
});

test("cruzarComRecorte nomeia a unidade e o cenário seco", () => {
  const [linha] = cruzarComRecorte([{ unidade: "Filial Sul", consumoKwh: 3500 }]);
  assert.match(linha.leitura, /Filial Sul, 3500 kWh/);
  assert.match(linha.leitura, /outubro e novembro\/2027/);
  assert.equal(
    linha.cenarios.find((c) => c.cenario === "ccee-base").total, 0);
});

test("mutação: fronteiras exatas do CSV local", () => {
  assert.equal(parseUnidade("x".repeat(80)), "x".repeat(80));
  assert.equal(parseUnidade("+cmd"), null);
  assert.equal(parseUnidade("-cmd"), null);
  assert.equal(parseConsumo("1"), 1);
  assert.equal(parseConsumo("1000000"), 1000000);
  assert.equal(parseConsumo("0,99"), null);
  assert.equal(parseConsumo("300,555"), null);
  assert.equal(parseConsumo("300,"), null);
  const comCabecalho = parseCsvConsultas("nome;consumo\nCasa;300\n");
  assert.equal(comCabecalho.itens.length, 1);
  const semCabecalho = parseCsvConsultas("Casa;300\nLoja;400\n");
  assert.deepEqual(semCabecalho.itens.map((i) => i.unidade), ["Loja", "Casa"]);
  const ordem = analisarCsvConsultas("Casa;300\nMatriz;12000\nLoja;400\n");
  assert.deepEqual(ordem.linhas.map((l) => l.unidade), ["Matriz", "Loja", "Casa"]);
  assert.equal(ordem.comCustoSeco, 3);
  const soVerde = cruzarComRecorte([{ unidade: "Casa", consumoKwh: 300 }]);
  assert.ok(soVerde[0].leitura.includes("Casa"));
  assert.ok(soVerde[0].leitura.includes("cenário seco"));
  const vazio = parseCsvConsultas("");
  assert.ok(vazio.erro !== null || vazio.itens.length === 0);
  const duplicada = analisarCsvConsultas("Casa;300\nCasa;300\n");
  assert.equal(duplicada.linhas.length, 1);
  assert.equal(duplicada.rejeitadas.length, 1);
  assert.match(duplicada.rejeitadas[0].motivo, /repetida/);
});
