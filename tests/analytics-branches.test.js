import assert from "node:assert/strict";
import test from "node:test";
import {
  custoCenario, filtrarSubsistemas, gerarCsvCenarios,
  ordenarSubsistemas, validarCenarios, validarMarcos,
  validarSerie, validarSubsistemas,
} from "../src/analytics.mjs";
import { SUBSISTEMAS } from "../src/data.mjs";

test("ramos: ordenação com empate e null dos dois lados", () => {
  const lista = [
    { codigo: "B", nome: "B", nivel: 50, enaJaneiroPct: 10, capacidadeMilMwMes: null },
    { codigo: "A", nome: "A", nivel: 50, enaJaneiroPct: 10, capacidadeMilMwMes: null },
    { codigo: "C", nome: "C", nivel: 50, enaJaneiroPct: null, capacidadeMilMwMes: 5 },
  ];
  assert.deepEqual(ordenarSubsistemas(lista).map((s) => s.codigo), ["A", "B", "C"]);
  assert.deepEqual(
    ordenarSubsistemas(lista, "capacidadeMilMwMes").map((s) => s.codigo),
    ["C", "A", "B"]);
  assert.deepEqual(
    ordenarSubsistemas(lista, "enaJaneiroPct", "asc").map((s) => s.codigo),
    ["A", "B", "C"]);
});

test("ramos: filtro vazio, busca vazia e cenário todo verde", () => {
  assert.equal(filtrarSubsistemas([], { faixa: "todos", busca: "" }).length, 0);
  assert.equal(custoCenario("ccee-base", 500).total, 0);
  assert.match(gerarCsvCenarios(100), /custo_anual_adicional_100kwh/);
});

test("ramos: validação com lista curta, duplicada e mês inválido", () => {
  assert.ok(validarSubsistemas(SUBSISTEMAS.slice(0, 2))
    .some((p) => p.includes("esperado 5")));
  const duplicado = [...SUBSISTEMAS, SUBSISTEMAS[0]];
  assert.ok(validarSubsistemas(duplicado)
    .some((p) => p.includes("duplicado")));
  assert.ok(validarSerie([]).length === 0);
  assert.ok(validarMarcos([]).length === 0);
  assert.ok(validarCenarios([]).length === 0);
});
