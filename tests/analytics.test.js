import assert from "node:assert/strict";
import test from "node:test";
import {
  adicionalBandeira, bandeiraPorId, cenarioPorId, contagensDoRecorte,
  custoCenario, diasAte, distribuicaoFaixas, estatisticasSerie,
  estadoFrescor, faixaDoNivel, faixaPorId, filtrarSubsistemas,
  formatarMoeda, formatarNumero, formatarPct, formatarVariacao,
  fracaoBarra, gerarCsvCenarios, gerarCsvSubsistemas,
  gerarResumoTexto, mesesPorCor, normalizarTexto, ordenarSubsistemas,
  rotuloContagem, subsistemaPorCodigo, ultimoMarco, validarCenarios,
  validarConsumo, validarKpis, validarMarcos, validarSerie,
  validarSubsistemas, variacaoAnoAnterior,
} from "../src/analytics.mjs";
import {
  AVISO, BANDEIRAS, CENARIOS, KPIS, MARCOS, SERIE_SIN, SUBSISTEMAS,
} from "../src/data.mjs";

test("recorte: 5 subsistemas, ids únicos, validação limpa", () => {
  assert.equal(SUBSISTEMAS.length, 5);
  assert.deepEqual(validarSubsistemas(SUBSISTEMAS), []);
  assert.deepEqual(validarSerie(SERIE_SIN), []);
  assert.deepEqual(validarCenarios(CENARIOS), []);
  assert.deepEqual(validarMarcos(MARCOS), []);
  assert.deepEqual(validarKpis(KPIS), []);
  for (const item of [...SUBSISTEMAS, ...SERIE_SIN, ...CENARIOS, ...MARCOS, ...KPIS, ...BANDEIRAS]) {
    assert.ok(item.fonte && item.dataFonte, `sem fonte/data: ${item.id ?? item.rotulo}`);
  }
});

test("números da dor real: SIN 61,5%, +15,6 p.p., Sul 86,6%, Norte 42,4%", () => {
  const sin = subsistemaPorCodigo("SIN");
  assert.equal(sin.nivel, 61.5);
  assert.equal(sin.nivelAnoAnterior, 45.9);
  assert.equal(variacaoAnoAnterior(sin), 15.6);
  const seco = subsistemaPorCodigo("se/co");
  assert.equal(seco.nivel, 61.4);
  assert.equal(variacaoAnoAnterior(seco), 18.9);
  assert.equal(subsistemaPorCodigo("SUL").nivel, 86.6);
  assert.equal(subsistemaPorCodigo("N").nivel, 42.4);
  assert.equal(subsistemaPorCodigo("NE").enaJaneiroPct, 30);
  assert.equal(seco.projecaoFimJaneiro, 63.3);
  assert.throws(() => subsistemaPorCodigo("XX"), RangeError);
});

test("não publicado nunca vira zero", () => {
  const sul = subsistemaPorCodigo("SUL");
  assert.equal(sul.nivelAnoAnterior, null);
  assert.equal(variacaoAnoAnterior(sul), null);
  assert.equal(formatarPct(null), "não publicado no recorte");
  assert.equal(formatarVariacao(null), "não publicado no recorte");
  const csv = gerarCsvSubsistemas(SUBSISTEMAS);
  assert.match(csv, /SUL;Sul;86,6;;;/);
  assert.ok(!csv.includes(";0;"), "zero inventado no CSV");
});

test("faixas de nível nas fronteiras", () => {
  assert.equal(faixaDoNivel(100), "confortavel");
  assert.equal(faixaDoNivel(70), "confortavel");
  assert.equal(faixaDoNivel(69.9), "intermediaria");
  assert.equal(faixaDoNivel(50), "intermediaria");
  assert.equal(faixaDoNivel(49.9), "apertada");
  assert.equal(faixaDoNivel(0), "apertada");
  assert.throws(() => faixaDoNivel(-1), RangeError);
  assert.throws(() => faixaDoNivel(101), RangeError);
  assert.throws(() => faixaDoNivel(Number.NaN), RangeError);
  assert.equal(faixaPorId("apertada").id, "apertada");
  assert.throws(() => faixaPorId("x"), RangeError);
});

test("filtros: faixa e busca sem acento cruzam", () => {
  assert.equal(filtrarSubsistemas(SUBSISTEMAS).length, 5);
  assert.deepEqual(
    filtrarSubsistemas(SUBSISTEMAS, { faixa: "confortavel" }).map((s) => s.codigo),
    ["SUL"]);
  assert.deepEqual(
    filtrarSubsistemas(SUBSISTEMAS, { faixa: "apertada" }).map((s) => s.codigo),
    ["N"]);
  assert.equal(filtrarSubsistemas(SUBSISTEMAS, { busca: "nordeste" }).length, 1);
  assert.equal(filtrarSubsistemas(SUBSISTEMAS, { busca: "SUDESTE" }).length, 1);
  assert.equal(filtrarSubsistemas(SUBSISTEMAS, { busca: "xyz" }).length, 0);
  assert.throws(() => filtrarSubsistemas(SUBSISTEMAS, { faixa: "x" }), RangeError);
  assert.throws(() => filtrarSubsistemas("x"), RangeError);
  assert.equal(normalizarTexto("  São   Paulo "), "sao paulo");
  assert.equal(normalizarTexto(42), "");
});

test("ordenação estável, null por último, sem mutar", () => {
  const ordenado = ordenarSubsistemas(SUBSISTEMAS);
  assert.deepEqual(ordenado.map((s) => s.codigo), ["SUL", "SIN", "SE/CO", "NE", "N"]);
  assert.equal(SUBSISTEMAS[0].codigo, "SIN");
  assert.deepEqual(
    ordenarSubsistemas(SUBSISTEMAS, "nivel", "asc").map((s) => s.codigo),
    ["N", "NE", "SE/CO", "SIN", "SUL"]);
  assert.deepEqual(
    ordenarSubsistemas(SUBSISTEMAS, "enaJaneiroPct").map((s) => s.codigo),
    ["SUL", "SE/CO", "N", "NE", "SIN"]);
  assert.deepEqual(
    ordenarSubsistemas(SUBSISTEMAS, "capacidadeMilMwMes", "asc").map((s) => s.codigo),
    ["N", "SUL", "NE", "SE/CO", "SIN"]);
  assert.equal(ordenarSubsistemas(SUBSISTEMAS, "nome", "asc")[0].nome, "Nordeste");
  assert.equal(ordenarSubsistemas(SUBSISTEMAS, "nome", "desc")[0].nome,
    "Sul");
  const nulos = [
    { codigo: "B", nome: "B", nivel: 1, enaJaneiroPct: null },
    { codigo: "A", nome: "A", nivel: 1, enaJaneiroPct: null },
  ];
  assert.deepEqual(ordenarSubsistemas(nulos, "enaJaneiroPct").map((s) => s.codigo),
    ["A", "B"]);
  assert.throws(() => ordenarSubsistemas(SUBSISTEMAS, "x"), RangeError);
  assert.throws(() => ordenarSubsistemas(SUBSISTEMAS, "nivel", "x"), RangeError);
  assert.throws(() => ordenarSubsistemas("x"), RangeError);
});

test("distribuição por faixa soma o recorte filtrado", () => {
  const dist = distribuicaoFaixas(SUBSISTEMAS);
  assert.deepEqual(dist.map((d) => [d.id, d.total]), [
    ["confortavel", 1], ["intermediaria", 3], ["apertada", 1],
  ]);
  assert.equal(dist.reduce((s, d) => s + d.participacao, 0), 100);
  assert.deepEqual(distribuicaoFaixas([]).map((d) => d.participacao), [0, 0, 0]);
  assert.throws(() => distribuicaoFaixas("x"), RangeError);
});

test("série do SIN: pico, mínimo, variação e distância do pico", () => {
  const stats = estatisticasSerie();
  assert.equal(stats.pontos, 11);
  assert.equal(stats.atual, 61.5);
  assert.equal(stats.pico, 72.3);
  assert.equal(stats.picoRotulo, "31/05/2026");
  assert.equal(stats.minimo, 45.7);
  assert.equal(stats.variacaoNoAno, 15.8);
  assert.equal(stats.distanciaDoPico, 10.8);
  assert.ok(stats.media > 60 && stats.media < 65);
  assert.throws(() => estatisticasSerie([]), RangeError);
  assert.throws(() => estatisticasSerie("x"), RangeError);
});

test("cenários: meses por cor e não publicado fora da conta", () => {
  assert.deepEqual(mesesPorCor(cenarioPorId("ccee-seco"), "amarela"), ["out", "nov"]);
  assert.deepEqual(mesesPorCor(cenarioPorId("ccee-base"), "amarela"), []);
  assert.deepEqual(mesesPorCor(cenarioPorId("ampere"), "amarela"), ["nov"]);
  assert.deepEqual(mesesPorCor(cenarioPorId("bc-hipotese"), "amarela"), ["jun", "set"]);
  assert.equal(mesesPorCor(cenarioPorId("bc-hipotese"), null).length, 9);
  assert.throws(() => cenarioPorId("x"), RangeError);
  assert.throws(() => mesesPorCor(null, "verde"), RangeError);
});

test("custo por bandeira e por cenário no consumo", () => {
  assert.equal(adicionalBandeira("verde", 300), 0);
  assert.equal(adicionalBandeira("amarela", 300), 5.64);
  assert.equal(adicionalBandeira("amarela", 100), 1.88);
  assert.equal(adicionalBandeira("vermelha-1", 300), 13.38);
  assert.equal(adicionalBandeira("vermelha-2", 300), 23.61);
  assert.equal(bandeiraPorId("amarela").adicional100kwh, 1.88);
  assert.throws(() => bandeiraPorId("x"), RangeError);
  const seco = custoCenario("ccee-seco", 300);
  assert.equal(seco.total, 11.28);
  assert.equal(seco.mesesDetalhados, 12);
  assert.equal(seco.mesesNaoPublicados, 0);
  const bc = custoCenario("bc-hipotese", 300);
  assert.equal(bc.total, 11.28);
  assert.equal(bc.mesesDetalhados, 3);
  assert.equal(bc.mesesNaoPublicados, 9);
  assert.equal(bc.porMes[0].adicional, null);
  assert.equal(custoCenario("ccee-base", 10000).total, 0);
  assert.throws(() => custoCenario("x", 300), RangeError);
});

test("consumo validado nas fronteiras", () => {
  assert.equal(validarConsumo(1), 1);
  assert.equal(validarConsumo(1_000_000), 1_000_000);
  assert.throws(() => validarConsumo(0), RangeError);
  assert.throws(() => validarConsumo(1_000_001), RangeError);
  assert.throws(() => validarConsumo(Number.NaN), RangeError);
  assert.throws(() => adicionalBandeira("amarela", -5), RangeError);
});

test("contagens, frescor, contagem regressiva e último marco", () => {
  assert.deepEqual(contagensDoRecorte(), {
    subsistemas: 5, pontosSerie: 11, bandeiras: 4, cenarios: 4,
    marcos: 6, comAnoAnterior: 2, comEna: 4,
  });
  assert.equal(estadoFrescor("2027-01-01").dentroDaValidadeDoRecorte, true);
  assert.equal(estadoFrescor("2027-01-31").diasDesdeColeta, 30);
  assert.equal(estadoFrescor("2027-02-15").dentroDaValidadeDoRecorte, false);
  assert.throws(() => estadoFrescor("lixo"), RangeError);
  assert.equal(diasAte("2027-01-31", "2027-01-01"), 30);
  assert.equal(rotuloContagem(null, "2027-01-01"), "sem data publicada no recorte");
  assert.equal(rotuloContagem("2027-01-01", "2027-01-01"), "é hoje");
  assert.equal(rotuloContagem("2027-01-02", "2027-01-01"), "falta 1 dia");
  assert.equal(rotuloContagem("2027-01-31", "2027-01-01"), "faltam 30 dias");
  assert.equal(rotuloContagem("2026-12-31", "2027-01-01"), "passou há 1 dia");
  assert.equal(rotuloContagem("2026-12-23", "2027-01-01"), "passou há 9 dias");
  assert.equal(ultimoMarco("2027-01-01").dataISO, "2026-12-28");
  assert.equal(ultimoMarco("2026-01-01"), null);
});

test("formatação pt-BR e fração de barra", () => {
  assert.equal(formatarPct(61.5), "61,5%");
  assert.equal(formatarPct(86.6, 0), "87%");
  assert.equal(formatarVariacao(15.6), "+15,6 p.p.");
  assert.equal(formatarVariacao(-2), "-2,0 p.p.");
  assert.equal(formatarVariacao(0), "0,0 p.p.");
  assert.equal(formatarNumero(91850), "91.850");
  assert.match(formatarMoeda(5.64), /5,64/);
  assert.throws(() => formatarPct(Number.NaN), RangeError);
  assert.throws(() => formatarVariacao("x"), RangeError);
  assert.throws(() => formatarNumero(Number.POSITIVE_INFINITY), RangeError);
  assert.throws(() => formatarMoeda(Number.NaN), RangeError);
  assert.equal(fracaoBarra(61.5, 100), 0.615);
  assert.equal(fracaoBarra(150, 100), 1);
  assert.throws(() => fracaoBarra(-1, 100), RangeError);
  assert.throws(() => fracaoBarra(1, 0), RangeError);
});

test("validação reprova registro quebrado em cada eixo", () => {
  const quebrado = [{
    id: "x", codigo: "", nome: "", nota: "", nivel: 140,
    nivelAnoAnterior: -1, capacidadeMilMwMes: "a", enaJaneiroPct: null,
    projecaoFimJaneiro: null, fonte: "", dataFonte: "",
  }];
  const problemas = validarSubsistemas(quebrado);
  assert.ok(problemas.length >= 5, problemas.join("; "));
  assert.ok(validarSubsistemas(null).length >= 1);
  assert.ok(validarSerie([{ dataISO: "x", rotulo: "", tipo: "", nivel: -1, fonte: "", dataFonte: "" }]).length >= 3);
  assert.ok(validarSerie([
    { dataISO: "2026-02-01", rotulo: "a", tipo: "observado", nivel: 1, fonte: "f", dataFonte: "d" },
    { dataISO: "2026-01-01", rotulo: "b", tipo: "observado", nivel: 1, fonte: "f", dataFonte: "d" },
  ]).some((p) => p.includes("fora de ordem")));
  assert.ok(validarCenarios([{ id: "c", nome: "", nota: "", meses: ["roxa"], fonte: "", dataFonte: "" }]).length >= 3);
  assert.ok(validarCenarios([{ id: "c", nome: "n", nota: "n", meses: Array(12).fill("roxa"), fonte: "f", dataFonte: "d" }])
    .some((p) => p.includes("cor desconhecida")));
  assert.ok(validarMarcos([{ dataISO: "x", titulo: "", detalhe: "", fonte: "", dataFonte: "" }]).length >= 3);
  assert.ok(validarKpis([{ id: "k", rotulo: "", valor: "", fonte: "", dataFonte: "" }]).length >= 2);
  assert.ok(validarKpis([
    { id: "k", rotulo: "r", valor: "v", fonte: "f", dataFonte: "d" },
    { id: "k", rotulo: "r", valor: "v", fonte: "f", dataFonte: "d" },
  ]).some((p) => p.includes("duplicado")));
});

test("CSV exportado: cabeçalho, neutralização de fórmula, null vazio", () => {
  const csv = gerarCsvSubsistemas(SUBSISTEMAS);
  assert.match(csv, /^codigo;subsistema;nivel_23_12_2026_pct;/);
  assert.match(csv, /SIN;Sistema Interligado Nacional;61,5;45,9;15,6;intermediaria;;/);
  const hostil = [{
    ...SUBSISTEMAS[0], codigo: "=2+2", nome: "@x;y", nota: "a\nb",
  }];
  const csvHostil = gerarCsvSubsistemas(hostil);
  assert.ok(csvHostil.includes("'=2+2"), csvHostil);
  assert.ok(csvHostil.includes("'@x,y"), csvHostil);
  assert.throws(() => gerarCsvSubsistemas("x"), RangeError);
  const cenarios = gerarCsvCenarios(300);
  assert.match(cenarios, /^cenario;jan;fev;/);
  assert.match(cenarios, /nao publicado/);
  assert.match(cenarios, /out nov;11,28;0/);
  assert.throws(() => gerarCsvCenarios(0), RangeError);
});

test("resumo em texto: nível, cenário seco e fonte", () => {
  const resumo = gerarResumoTexto(SUBSISTEMAS, AVISO);
  assert.match(resumo, /61,5%/);
  assert.match(resumo, /outubro e novembro/);
  assert.match(resumo, /não publicado/i);
  assert.match(resumo, /Aneel/);
});

test("mutação: textos exatos de CSV, resumo e validação", async () => {
  const a = await import("../src/analytics.mjs");
  const { SUBSISTEMAS, SERIE_SIN, CENARIOS, MARCOS, KPIS } = await import("../src/data.mjs");
  const csv = a.gerarCsvSubsistemas(SUBSISTEMAS);
  assert.ok(csv.startsWith("codigo;subsistema;nivel_23_12_2026_pct;"));
  assert.ok(csv.includes("SIN;Sistema Interligado Nacional;61,5;45,9;15,6;intermediaria;;"));
  assert.ok(csv.endsWith("\n"));
  const csvCen = a.gerarCsvCenarios(300);
  assert.ok(csvCen.includes("meses_nao_publicados;fonte;data_fonte"));
  assert.ok(csvCen.includes("nao publicado"));
  assert.ok(csvCen.includes("nenhum"));
  const resumo = a.gerarResumoTexto(SUBSISTEMAS, "AVISO-X", "2027-01-01");
  assert.ok(resumo.startsWith("RESERVATÓRIO QUE SEGURA VIVO: a bandeira verde segura 2027?"));
  assert.ok(resumo.includes("SIN em 61,5% em 23/12/2026, pico de 72,3%"));
  assert.ok(resumo.includes("Subsistemas exibidos: 5 de 5. Não publicado nunca vira zero."));
  assert.ok(resumo.includes("ENA de janeiro não publicado no recorte"));
  assert.ok(resumo.includes("ENA de janeiro 81% da MLT"));
  assert.ok(resumo.endsWith("AVISO-X"));
  // validações: cada campo ausente isolado gera problema nomeado
  const base = structuredClone(SUBSISTEMAS);
  for (const campo of ["codigo", "nome", "nota", "fonte", "dataFonte"]) {
    const copia = structuredClone(base); copia[0][campo] = "";
    assert.ok(a.validarSubsistemas(copia).length >= 1, campo);
  }
  for (const nivel of [-0.1, 100.1, Number.NaN]) {
    const copia = structuredClone(base); copia[0].nivel = nivel;
    assert.ok(a.validarSubsistemas(copia).some((p) => p.includes("nível inválido")));
  }
  for (const nivel of [0, 100]) {
    const copia = structuredClone(base); copia[0].nivel = nivel;
    assert.deepEqual(a.validarSubsistemas(copia), []);
  }
  const dup = structuredClone(base); dup[1].id = dup[0].id;
  assert.ok(a.validarSubsistemas(dup).some((p) => p.includes("duplicado")));
  assert.ok(a.validarSubsistemas(base.slice(0, 4)).some((p) => p.includes("esperado 5")));
  const serie = structuredClone(SERIE_SIN);
  serie[0].dataISO = "x2026-01-01";
  assert.ok(a.validarSerie(serie).some((p) => p.includes("data inválida")));
  const serie2 = structuredClone(SERIE_SIN); serie2[1].dataISO = "2025-01-01";
  assert.ok(a.validarSerie(serie2).some((p) => p.includes("fora de ordem")));
  for (const campo of ["rotulo", "tipo", "fonte", "dataFonte"]) {
    const s3 = structuredClone(SERIE_SIN); s3[0][campo] = "";
    assert.ok(a.validarSerie(s3).length >= 1, campo);
  }
  const cen = structuredClone(CENARIOS); cen[0].meses = cen[0].meses.slice(0, 11);
  assert.ok(a.validarCenarios(cen).some((p) => p.includes("12 meses")));
  const cen2 = structuredClone(CENARIOS); cen2[0].meses[0] = "roxa";
  assert.ok(a.validarCenarios(cen2).some((p) => p.includes("cor desconhecida")));
  for (const campo of ["id", "nome", "nota", "fonte", "dataFonte"]) {
    const c3 = structuredClone(CENARIOS); c3[0][campo] = "";
    assert.ok(a.validarCenarios(c3).length >= 1, campo);
  }
  for (const campo of ["titulo", "detalhe", "fonte", "dataFonte"]) {
    const m = structuredClone(MARCOS); m[0][campo] = "";
    assert.ok(a.validarMarcos(m).length >= 1, campo);
  }
  for (const campo of ["rotulo", "valor", "fonte", "dataFonte"]) {
    const k = structuredClone(KPIS); k[0][campo] = "";
    assert.ok(a.validarKpis(k).length >= 1, campo);
  }
  // fronteiras de frescor, fração e contagem
  assert.equal(a.estadoFrescor("2027-01-31").dentroDaValidadeDoRecorte, true);
  assert.equal(a.estadoFrescor("2027-02-01").dentroDaValidadeDoRecorte, false);
  assert.equal(a.estadoFrescor("2026-12-31").dentroDaValidadeDoRecorte, false);
  assert.equal(a.fracaoBarra(0, 10), 0);
  assert.equal(a.fracaoBarra(5, 10), 0.5);
  assert.throws(() => a.fracaoBarra(-1, 10));
  assert.throws(() => a.fracaoBarra(5, 0));
  assert.equal(a.rotuloContagem("2027-01-02", "2027-01-01"), "falta 1 dia");
  assert.equal(a.rotuloContagem("2026-12-31", "2027-01-01"), "passou há 1 dia");
  assert.equal(a.rotuloContagem("2027-01-01", "2027-01-01"), "é hoje");
  assert.equal(a.rotuloContagem(null, "2027-01-01"), "sem data publicada no recorte");
  assert.equal(a.formatarVariacao(0), "0,0 p.p.");
  assert.equal(a.formatarVariacao(-1.5), "-1,5 p.p.");
  assert.equal(a.formatarPct(null), "não publicado no recorte");
});
