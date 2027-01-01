// data.mjs: recorte de 01/01/2027 sobre bandeira tarifária e
// reservatórios. Fontes com data em cada registro: Aneel (bandeira
// verde de janeiro/2027, anunciada em 23/12/2026), ONS (energia
// armazenada por subsistema em 23/12/2026 e série de 2026, consulta
// de 24/12/2026), CCEE (projeção de 28/12/2026), Ampere Consultoria
// (projeção divulgada em dezembro/2026) e Banco Central (hipótese
// de trabalho do Relatório de Política Monetária de dezembro/2026,
// que não é previsão de bandeira). O que a fonte não publica entra
// como null (não publicado), nunca zero inventado.
export const FONTE_PRINCIPAL = Object.freeze({
  nome: "Aneel, bandeira tarifária verde em janeiro de 2027",
  data: "23/12/2026",
  periodo: "bandeira verde desde outubro/2026, quarto mês sem adicional em janeiro/2027",
  tipo: "primaria",
  url: "https://www.gov.br/aneel/pt-br",
});
export const FRESCOR = Object.freeze({
  coletadoEm: "2027-01-01",
  validadeDias: 30,
  revisarAte: "2027-01-31",
});
export const MESES = Object.freeze([
  "jan", "fev", "mar", "abr", "mai", "jun",
  "jul", "ago", "set", "out", "nov", "dez",
]);
export const FAIXAS = Object.freeze([
  Object.freeze({ id: "confortavel", rotulo: "Confortável (70% ou mais)" }),
  Object.freeze({ id: "intermediaria", rotulo: "Intermediária (50% a 69,9%)" }),
  Object.freeze({ id: "apertada", rotulo: "Apertada (abaixo de 50%)" }),
]);

function subsistema(id, codigo, nome, nivel, nivelAnoAnterior,
  capacidadeMilMwMes, enaJaneiroPct, projecaoFimJaneiro, nota) {
  return Object.freeze({
    id, codigo, nome, nivel, nivelAnoAnterior, capacidadeMilMwMes,
    enaJaneiroPct, projecaoFimJaneiro, nota,
    fonte: "ONS, energia armazenada por subsistema (EAR), dados abertos",
    dataFonte: "23/12/2026",
  });
}

// Nível em 23/12/2026 (% da capacidade). Ano anterior publicado só
// para o SIN (45,9%) e o Sudeste/Centro-Oeste (42,5%). Capacidade
// aproximada publicada por subsistema, sem total do SIN no recorte.
// ENA de janeiro/2027 em % da média histórica (MLT), previsão ONS
// divulgada em 23/12/2026. Projeção de fim de janeiro publicada só
// para o Sudeste/Centro-Oeste (63,3%).
export const SUBSISTEMAS = Object.freeze([
  subsistema("sin", "SIN", "Sistema Interligado Nacional", 61.5, 45.9,
    null, null, null,
    "O sistema todo estava 15,6 pontos percentuais acima do mesmo dia de 2025. É esse nível, com as chuvas, que sustenta a bandeira verde de janeiro."),
  subsistema("seco", "SE/CO", "Sudeste e Centro-Oeste", 61.4, 42.5,
    200, 81, 63.3,
    "Concentra a maior capacidade de armazenamento do país, cerca de 200 mil MW-mês. A água que chega em janeiro deve ficar em 81% da média histórica e o subsistema deve fechar o mês em 63,3%."),
  subsistema("sul", "SUL", "Sul", 86.6, null,
    20, 138, null,
    "Subsistema mais cheio em 23/12/2026 e o único com chegada de água acima da média histórica em janeiro, 138% da MLT."),
  subsistema("nordeste", "NE", "Nordeste", 57.7, null,
    52, 30, null,
    "Nível intermediário, mas a chegada de água prevista para janeiro é a menor do país: 30% da média histórica."),
  subsistema("norte", "N", "Norte", 42.4, null,
    16, 40, null,
    "Subsistema mais apertado em 23/12/2026, abaixo de 50%, com chegada de água de janeiro em 40% da média histórica."),
]);

function ponto(dataISO, rotulo, nivel, tipo) {
  return Object.freeze({
    dataISO, rotulo, nivel, tipo,
    fonte: "ONS, energia armazenada diária do SIN (EAR), dados abertos",
    dataFonte: "24/12/2026",
  });
}

export const SERIE_SIN = Object.freeze([
  ponto("2026-01-01", "01/01/2026", 45.7, "observado"),
  ponto("2026-03-01", "01/03/2026", 60.0, "observado"),
  ponto("2026-05-01", "01/05/2026", 70.9, "observado"),
  ponto("2026-05-31", "31/05/2026", 72.3, "pico do ano"),
  ponto("2026-07-01", "01/07/2026", 71.3, "observado"),
  ponto("2026-09-01", "01/09/2026", 64.2, "observado"),
  ponto("2026-10-01", "01/10/2026", 61.2, "observado"),
  ponto("2026-11-01", "01/11/2026", 58.4, "observado"),
  ponto("2026-11-19", "19/11/2026", 57.4, "mínimo do segundo semestre"),
  ponto("2026-12-01", "01/12/2026", 59.2, "observado"),
  ponto("2026-12-23", "23/12/2026", 61.5, "observado"),
]);

// Adicional por 100 kWh informado pela Aneel. Verde não tem
// adicional: zero aqui é valor publicado, não ausência de dado.
export const BANDEIRAS = Object.freeze([
  Object.freeze({ id: "verde", rotulo: "Verde", adicional100kwh: 0, situacao: "Em vigor de outubro/2026 a janeiro/2027, quarto mês seguido sem adicional.", fonte: "Aneel, anúncio da bandeira de janeiro/2027", dataFonte: "23/12/2026" }),
  Object.freeze({ id: "amarela", rotulo: "Amarela", adicional100kwh: 1.88, situacao: "Vigorou de maio a setembro/2026. É a cor que volta nos cenários secos de outubro e novembro/2027.", fonte: "Aneel, valores das bandeiras tarifárias", dataFonte: "23/12/2026" }),
  Object.freeze({ id: "vermelha-1", rotulo: "Vermelha patamar 1", adicional100kwh: 4.46, situacao: "Sem acionamento em 2026 no recorte. Entra na calculadora como custo de estresse.", fonte: "Aneel, valores das bandeiras tarifárias", dataFonte: "23/12/2026" }),
  Object.freeze({ id: "vermelha-2", rotulo: "Vermelha patamar 2", adicional100kwh: 7.87, situacao: "Sem acionamento em 2026 no recorte. É o teto da calculadora de consumo.", fonte: "Aneel, valores das bandeiras tarifárias", dataFonte: "23/12/2026" }),
]);

const V = "verde";
const A = "amarela";
const NP = null;

// Cenários de 2027 mês a mês. Mês que a fonte não detalha é null
// (não publicado), nunca preenchido por chute.
export const CENARIOS = Object.freeze([
  Object.freeze({
    id: "ccee-base", nome: "CCEE, projeção central",
    meses: Object.freeze([V, V, V, V, V, V, V, V, V, V, V, V]),
    nota: "Projeção apresentada em 28/12/2026: bandeira verde durante 2027 e até o início de 2028. Projeção não é garantia e depende das chuvas do verão.",
    fonte: "CCEE, projeções de bandeira tarifária", dataFonte: "28/12/2026",
  }),
  Object.freeze({
    id: "ccee-seco", nome: "CCEE, cenário seco",
    meses: Object.freeze([V, V, V, V, V, V, V, V, V, A, A, V]),
    nota: "No cenário mais seco da CCEE, a amarela volta em outubro e novembro de 2027, na transição do período seco para o úmido.",
    fonte: "CCEE, projeções de bandeira tarifária", dataFonte: "28/12/2026",
  }),
  Object.freeze({
    id: "ampere", nome: "Ampere Consultoria",
    meses: Object.freeze([V, V, V, V, V, V, V, V, V, V, A, NP]),
    nota: "Dez meses de verde, de janeiro a outubro/2027, com amarela em novembro. Dezembro não foi detalhado na divulgação do recorte.",
    fonte: "Ampere Consultoria, projeção divulgada em dezembro/2026", dataFonte: "12/2026",
  }),
  Object.freeze({
    id: "bc-hipotese", nome: "Banco Central, hipótese de trabalho",
    meses: Object.freeze([NP, NP, V, NP, NP, A, NP, NP, A, NP, NP, NP]),
    nota: "Hipótese do Relatório de Política Monetária de dezembro/2026 para fins de projeção de inflação: verde em março, amarela em junho e setembro. Não é previsão de bandeira e os demais meses não foram publicados.",
    fonte: "Banco Central, Relatório de Política Monetária", dataFonte: "12/2026",
  }),
]);

export const MARCOS = Object.freeze([
  Object.freeze({ dataISO: "2026-05-31", rotulo: "31/05/2026", titulo: "Pico do ano: 72,3%", detalhe: "Maior nível do SIN em 2026, ao fim do período chuvoso das principais bacias.", fonte: "ONS, dados abertos EAR", dataFonte: "24/12/2026" }),
  Object.freeze({ dataISO: "2026-10-01", rotulo: "out/2026", titulo: "Bandeira verde volta", detalhe: "Verde acionada em outubro/2026, depois de amarela de maio a setembro/2026.", fonte: "Aneel", dataFonte: "23/12/2026" }),
  Object.freeze({ dataISO: "2026-11-19", rotulo: "19/11/2026", titulo: "Mínimo do semestre: 57,4%", detalhe: "Menor nível do segundo semestre, antes das chuvas de fim de ano reporem o sistema.", fonte: "ONS, dados abertos EAR", dataFonte: "24/12/2026" }),
  Object.freeze({ dataISO: "2026-12-23", rotulo: "23/12/2026", titulo: "Verde em janeiro/2027", detalhe: "Aneel mantém a verde pelo quarto mês, com o SIN em 61,5% contra 45,9% um ano antes.", fonte: "Aneel e ONS", dataFonte: "23/12/2026" }),
  Object.freeze({ dataISO: "2026-12-28", rotulo: "28/12/2026", titulo: "CCEE projeta verde em 2027", detalhe: "Projeção central verde o ano todo; no cenário seco, amarela em outubro e novembro.", fonte: "CCEE", dataFonte: "28/12/2026" }),
  Object.freeze({ dataISO: "2027-01-31", rotulo: "fim de jan/2027", titulo: "Bandeira de fevereiro", detalhe: "A cor de fevereiro/2027 é definida pela Aneel no fim de janeiro, conforme chuvas e nível dos reservatórios.", fonte: "Aneel, calendário de acionamento", dataFonte: "23/12/2026" }),
]);

export const KPIS = Object.freeze([
  Object.freeze({ id: "sin-615", rotulo: "Reservatórios do SIN em 23/12/2026", valor: "61,5%", detalhe: "Da capacidade de armazenamento, contra 45,9% na mesma data de 2025.", fonte: "ONS, dados abertos EAR", dataFonte: "23/12/2026" }),
  Object.freeze({ id: "variacao-ano", rotulo: "Variação contra um ano antes", valor: "+15,6 p.p.", detalhe: "De 45,9% para 61,5% no SIN; no Sudeste/Centro-Oeste, de 42,5% para 61,4%.", fonte: "ONS, dados abertos EAR", dataFonte: "23/12/2026" }),
  Object.freeze({ id: "verde-janeiro", rotulo: "Bandeira de janeiro/2027", valor: "Verde, sem adicional", detalhe: "Quarto mês seguido sem cobrança extra, verde desde outubro/2026.", fonte: "Aneel", dataFonte: "23/12/2026" }),
  Object.freeze({ id: "amarela-custo", rotulo: "Se fosse amarela, a cada 100 kWh", valor: "R$ 1,88", detalhe: "Vermelha patamar 1 custaria R$ 4,46 e o patamar 2, R$ 7,87 a cada 100 kWh, sem tributos.", fonte: "Aneel, valores das bandeiras", dataFonte: "23/12/2026" }),
  Object.freeze({ id: "cenario-seco", rotulo: "Cenário seco da CCEE", valor: "Amarela em out e nov/2027", detalhe: "Na projeção central a verde dura 2027 inteiro; o aperto, se vier, é na transição seco e úmido.", fonte: "CCEE", dataFonte: "28/12/2026" }),
  Object.freeze({ id: "carga-janeiro", rotulo: "Carga prevista de janeiro/2027", valor: "91.850 MW médios (+8,1%)", detalhe: "Crescimento sobre janeiro/2026 em todas as regiões, com Norte e Nordeste na frente.", fonte: "ONS, previsão divulgada em 23/12/2026", dataFonte: "23/12/2026" }),
]);

export const AVISO =
  "Recorte de 01/01/2027: bandeira verde de janeiro/2027 (Aneel, 23/12/2026), " +
  "reservatórios em 61,5% no SIN em 23/12/2026 (ONS) e projeções da CCEE de " +
  "28/12/2026. Projeção não é garantia: a cor de cada mês é definida pela Aneel " +
  "no fim do mês anterior. Confira a bandeira vigente no canal oficial da Aneel " +
  "antes de orçar. Este painel não é previsão hidrológica.";

export const LIMITES = Object.freeze({
  maxBytesCsv: 1_000_000, maxLinhasCsv: 2000, maxNome: 80,
  consumoMinKwh: 1, consumoMaxKwh: 1_000_000,
});
