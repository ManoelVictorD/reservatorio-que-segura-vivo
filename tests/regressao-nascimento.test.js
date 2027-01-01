// Regressões de nascimento (01/01/2027): os números da dor real e as
// travas que o painel promete. Se um destes quebrar, o painel mente.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  contagensDoRecorte, custoCenario, mesesPorCor,
} from "../src/analytics.mjs";
import { AVISO, CENARIOS, MARCOS, SUBSISTEMAS } from "../src/data.mjs";

const ler = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("5 subsistemas, 4 cenários, marco final em 31/01/2027", () => {
  const c = contagensDoRecorte();
  assert.equal(c.subsistemas, 5);
  assert.equal(c.cenarios, 4);
  assert.equal(MARCOS.at(-1).dataISO, "2027-01-31");
});

test("caso SIN: 61,5% contra 45,9%, verde em janeiro", () => {
  const sin = SUBSISTEMAS.find((s) => s.id === "sin");
  assert.equal(sin.nivel, 61.5);
  assert.equal(sin.nivelAnoAnterior, 45.9);
  assert.match(AVISO, /bandeira verde de janeiro\/2027/);
});

test("cenário seco só amarela em outubro e novembro", () => {
  const seco = CENARIOS.find((c) => c.id === "ccee-seco");
  assert.deepEqual(mesesPorCor(seco, "amarela"), ["out", "nov"]);
  assert.equal(custoCenario("ccee-seco", 300).total, 11.28);
});

test("não publicado nunca vira zero", () => {
  for (const s of SUBSISTEMAS) {
    assert.notEqual(s.nivelAnoAnterior, 0, s.id);
    assert.notEqual(s.enaJaneiroPct, 0, s.id);
  }
  assert.match(ler("index.html"), /não publicado, nunca zero/);
});

test("cor nunca é o único sinal: faixa e cor escritos em texto", () => {
  const app = ler("src/app.mjs");
  assert.match(app, /faixa /);
  assert.match(ler("index.html"), /não publicado/);
});

test("recorte vencido é dito em texto, com caminho oficial", () => {
  assert.match(ler("index.html"), /revisar até 31\/01\/2027/);
  assert.match(AVISO, /canal oficial da Aneel/);
});

test("zero rede: CSP fechada e CSS sem recurso externo", () => {
  const html = ler("index.html");
  assert.match(html, /connect-src 'none'/);
  const css = ler("styles.css");
  assert.match(css, /\.marcos/);
  assert.ok(!/url\(https?:/.test(css), "CSS sem recurso externo");
});

test("regiões roláveis focáveis por teclado nos 3 viewports", () => {
  const html = ler("index.html");
  const regioes = html.match(/<div class="tabela-rolavel"[^>]*>/g) ?? [];
  assert.equal(regioes.length, 1);
  for (const regiao of regioes) {
    assert.match(regiao, /tabindex="0"/);
    assert.match(regiao, /role="region"/);
    assert.match(regiao, /aria-label="Tabela rolável:/);
  }
  const axe = ler("scripts/axe-check.mjs");
  assert.match(axe, /width: 390/);
  assert.match(axe, /width: 768/);
  assert.match(axe, /width: 1440/);
});

test("celular: capa em coluna única e matriz em 6 colunas", () => {
  const css = ler("styles.css");
  const mobile = css.slice(css.indexOf("@media (max-width: 860px)"));
  assert.match(mobile, /\.cabecalho-rio\{grid-template-columns:1fr\}/);
  assert.match(mobile, /\.meses\{grid-template-columns:repeat\(6/);
});

test("identidade própria: sala de controle hídrica, sem Armadaine nem modelo", () => {
  const css = ler("styles.css");
  for (const token of ["#e8efe9", "#0e3b2e", "#146b4a", "#1d6f8e"]) {
    assert.ok(css.includes(token), `token ausente: ${token}`);
  }
  assert.ok(!css.toLowerCase().includes("armadaine"));
  assert.ok(!css.includes("#0a1628") && !css.includes("#00d4b8"));
  assert.ok(!css.includes("#241611") && !css.includes("#b3261e"),
    "sem paleta do modelo");
});

test("sem form GET: spider não gera atributo controlável (ZAP 10031)", () => {
  const html = ler("index.html");
  assert.ok(!/<form[\s>]/.test(html), "filtros são div, não form submetível");
});
