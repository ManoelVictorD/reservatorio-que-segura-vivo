// analytics.mjs: leitura do recorte (faixas, filtros, ranking,
// série, cenários, custo por bandeira, frescor, validação e
// exportações). Regra central: não publicado (null) nunca vira
// zero, projeção nunca vira fato e custo de cenário só soma os
// meses que a fonte detalhou, declarando os que faltam.
import {
  BANDEIRAS, CENARIOS, FAIXAS, FRESCOR, LIMITES, MARCOS, MESES,
  SERIE_SIN, SUBSISTEMAS,
} from "./data.mjs";

function exigir(condicao, mensagem) {
  if (!condicao) throw new RangeError(mensagem);
}

export function normalizarTexto(texto) {
  if (typeof texto !== "string") return "";
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "")
    .toLowerCase().trim().replace(/\s+/g, " ");
}

export function faixaPorId(id) {
  const faixa = FAIXAS.find((f) => f.id === id);
  exigir(Boolean(faixa), `faixa desconhecida: ${id}`);
  return faixa;
}

export function faixaDoNivel(nivel) {
  exigir(Number.isFinite(nivel) && nivel >= 0 && nivel <= 100,
    "nível fora de 0 a 100");
  if (nivel >= 70) return "confortavel";
  if (nivel >= 50) return "intermediaria";
  return "apertada";
}

export function subsistemaPorCodigo(codigo) {
  const alvo = normalizarTexto(codigo).toUpperCase();
  const achado = SUBSISTEMAS.find((s) => s.codigo === alvo);
  exigir(Boolean(achado), `subsistema fora do recorte: ${codigo}`);
  return achado;
}

export function bandeiraPorId(id) {
  const bandeira = BANDEIRAS.find((b) => b.id === id);
  exigir(Boolean(bandeira), `bandeira desconhecida: ${id}`);
  return bandeira;
}

export function cenarioPorId(id) {
  const cenario = CENARIOS.find((c) => c.id === id);
  exigir(Boolean(cenario), `cenário desconhecido: ${id}`);
  return cenario;
}

export function variacaoAnoAnterior(subsistema) {
  if (subsistema.nivelAnoAnterior === null) return null;
  return Math.round((subsistema.nivel - subsistema.nivelAnoAnterior) * 10) / 10;
}

export function filtrarSubsistemas(lista, { faixa = "todos", busca = "" } = {}) {
  exigir(Array.isArray(lista), "lista de subsistemas inválida");
  if (faixa !== "todos") faixaPorId(faixa);
  const termo = normalizarTexto(busca);
  return lista.filter((s) => {
    if (faixa !== "todos" && faixaDoNivel(s.nivel) !== faixa) return false;
    if (termo && !normalizarTexto(`${s.codigo} ${s.nome}`).includes(termo)) {
      return false;
    }
    return true;
  });
}

const CHAVES_ORDENACAO = ["nivel", "nome", "enaJaneiroPct", "capacidadeMilMwMes"];

export function ordenarSubsistemas(lista, chave = "nivel", direcao = "desc") {
  exigir(Array.isArray(lista), "lista de subsistemas inválida");
  exigir(CHAVES_ORDENACAO.includes(chave), `chave de ordenação desconhecida: ${chave}`);
  exigir(["asc", "desc"].includes(direcao), `direção desconhecida: ${direcao}`);
  const sinal = direcao === "asc" ? 1 : -1;
  return [...lista].sort((a, b) => {
    if (chave === "nome") {
      return sinal * a.nome.localeCompare(b.nome, "pt-BR");
    }
    const va = a[chave];
    const vb = b[chave];
    if (va === null && vb === null) return a.codigo.localeCompare(b.codigo);
    if (va === null) return 1;
    if (vb === null) return -1;
    return sinal * (va - vb) || a.codigo.localeCompare(b.codigo);
  });
}

export function distribuicaoFaixas(lista) {
  exigir(Array.isArray(lista), "lista de subsistemas inválida");
  return FAIXAS.map((faixa) => {
    const doGrupo = lista.filter((s) => faixaDoNivel(s.nivel) === faixa.id);
    return {
      id: faixa.id, rotulo: faixa.rotulo, total: doGrupo.length,
      codigos: doGrupo.map((s) => s.codigo),
      participacao: lista.length ? (doGrupo.length / lista.length) * 100 : 0,
    };
  });
}

export function estatisticasSerie(serie = SERIE_SIN) {
  exigir(Array.isArray(serie) && serie.length > 0, "série vazia");
  const niveis = serie.map((p) => p.nivel);
  const atual = serie[serie.length - 1];
  const pico = serie.reduce((a, b) => (b.nivel > a.nivel ? b : a));
  const minimo = serie.reduce((a, b) => (b.nivel < a.nivel ? b : a));
  const primeiro = serie[0];
  return {
    pontos: serie.length,
    atual: atual.nivel,
    pico: pico.nivel, picoRotulo: pico.rotulo,
    minimo: minimo.nivel, minimoRotulo: minimo.rotulo,
    variacaoNoAno: Math.round((atual.nivel - primeiro.nivel) * 10) / 10,
    distanciaDoPico: Math.round((pico.nivel - atual.nivel) * 10) / 10,
    media: Math.round((niveis.reduce((s, v) => s + v, 0) / niveis.length) * 10) / 10,
  };
}

export function mesesPorCor(cenario, cor) {
  exigir(cenario && Array.isArray(cenario.meses), "cenário inválido");
  return cenario.meses
    .map((mes, i) => (mes === cor ? MESES[i] : null))
    .filter((mes) => mes !== null);
}

export function validarConsumo(consumoKwh) {
  exigir(Number.isFinite(consumoKwh), "consumo deve ser número");
  exigir(consumoKwh >= LIMITES.consumoMinKwh &&
    consumoKwh <= LIMITES.consumoMaxKwh,
    `consumo fora de ${LIMITES.consumoMinKwh} a ${LIMITES.consumoMaxKwh} kWh`);
  return consumoKwh;
}

export function adicionalBandeira(bandeiraId, consumoKwh) {
  const bandeira = bandeiraPorId(bandeiraId);
  validarConsumo(consumoKwh);
  return Math.round((consumoKwh / 100) * bandeira.adicional100kwh * 100) / 100;
}

// Custo anual do adicional no cenário: soma só meses detalhados
// pela fonte e declara quantos meses ficaram fora da conta.
export function custoCenario(cenarioId, consumoKwh) {
  const cenario = cenarioPorId(cenarioId);
  validarConsumo(consumoKwh);
  let total = 0;
  let mesesDetalhados = 0;
  const porMes = cenario.meses.map((cor, i) => {
    if (cor === null) {
      return { mes: MESES[i], cor: null, adicional: null };
    }
    const adicional = adicionalBandeira(cor, consumoKwh);
    total += adicional;
    mesesDetalhados += 1;
    return { mes: MESES[i], cor, adicional };
  });
  return {
    cenario: cenario.id,
    total: Math.round(total * 100) / 100,
    mesesDetalhados,
    mesesNaoPublicados: 12 - mesesDetalhados,
    mesesAmarelos: mesesPorCor(cenario, "amarela"),
    porMes,
  };
}

export function contagensDoRecorte() {
  return {
    subsistemas: SUBSISTEMAS.length,
    pontosSerie: SERIE_SIN.length,
    bandeiras: BANDEIRAS.length,
    cenarios: CENARIOS.length,
    marcos: MARCOS.length,
    comAnoAnterior: SUBSISTEMAS.filter((s) => s.nivelAnoAnterior !== null).length,
    comEna: SUBSISTEMAS.filter((s) => s.enaJaneiroPct !== null).length,
  };
}

function diasEntre(inicioISO, fimISO) {
  const inicio = Date.parse(`${inicioISO}T12:00:00Z`);
  const fim = Date.parse(`${fimISO}T12:00:00Z`);
  exigir(Number.isFinite(inicio) && Number.isFinite(fim), "data inválida");
  return Math.round((fim - inicio) / 86_400_000);
}

export function diasAte(dataISO, hojeISO) {
  return diasEntre(hojeISO, dataISO);
}

export function rotuloContagem(dataISO, hojeISO) {
  if (dataISO === null) return "sem data publicada no recorte";
  const dias = diasAte(dataISO, hojeISO);
  if (dias === 0) return "é hoje";
  if (dias === 1) return "falta 1 dia";
  if (dias > 1) return `faltam ${dias} dias`;
  if (dias === -1) return "passou há 1 dia";
  return `passou há ${-dias} dias`;
}

export function ultimoMarco(hojeISO) {
  const passados = MARCOS.filter((m) => diasAte(m.dataISO, hojeISO) <= 0)
    .sort((a, b) => b.dataISO.localeCompare(a.dataISO));
  return passados[0] ?? null;
}

export function estadoFrescor(hojeISO) {
  const hoje = Date.parse(`${hojeISO}T12:00:00Z`);
  exigir(Number.isFinite(hoje), "data inválida");
  const coleta = Date.parse(`${FRESCOR.coletadoEm}T12:00:00Z`);
  const diasDesdeColeta = Math.round((hoje - coleta) / 86_400_000);
  return {
    diasDesdeColeta,
    dentroDaValidadeDoRecorte:
      diasDesdeColeta >= 0 && diasDesdeColeta <= FRESCOR.validadeDias,
    revisarAte: FRESCOR.revisarAte,
  };
}

export function fracaoBarra(valor, teto) {
  exigir(Number.isFinite(valor) && valor >= 0, "valor não pode ser negativo");
  exigir(Number.isFinite(teto) && teto > 0, "teto deve ser positivo");
  return Math.min(1, valor / teto);
}

const NUMERO = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });
const MOEDA = new Intl.NumberFormat("pt-BR", {
  style: "currency", currency: "BRL",
});

export function formatarNumero(valor) {
  exigir(Number.isFinite(valor), "valor não finito");
  return NUMERO.format(valor);
}

export function formatarMoeda(valor) {
  exigir(Number.isFinite(valor), "valor não finito");
  return MOEDA.format(valor);
}

export function formatarPct(valor, casas = 1) {
  if (valor === null) return "não publicado no recorte";
  exigir(Number.isFinite(valor), "valor não finito");
  return `${valor.toFixed(casas).replace(".", ",")}%`;
}

export function formatarVariacao(valor) {
  if (valor === null) return "não publicado no recorte";
  exigir(Number.isFinite(valor), "valor não finito");
  const sinal = valor > 0 ? "+" : "";
  return `${sinal}${valor.toFixed(1).replace(".", ",")} p.p.`;
}

function numeroOuNulo(valor) {
  return valor === null || (Number.isFinite(valor) && valor >= 0);
}

export function validarSubsistemas(lista) {
  const problemas = [];
  if (!Array.isArray(lista) || lista.length !== 5) {
    problemas.push(`Recorte com ${lista?.length} subsistemas, esperado 5`);
  }
  const ids = new Set();
  for (const s of lista ?? []) {
    if (!s.id || ids.has(s.id)) problemas.push(`Id ausente/duplicado: ${s.id}`);
    ids.add(s.id);
    if (!s.codigo || !s.nome || !s.nota) {
      problemas.push(`${s.id} sem código, nome ou nota`);
    }
    if (!Number.isFinite(s.nivel) || s.nivel < 0 || s.nivel > 100) {
      problemas.push(`${s.id}: nível inválido ${s.nivel}`);
    }
    for (const campo of ["nivelAnoAnterior", "capacidadeMilMwMes",
      "enaJaneiroPct", "projecaoFimJaneiro"]) {
      if (!numeroOuNulo(s[campo])) {
        problemas.push(`${s.id}: ${campo} inválido (não publicado é null)`);
      }
    }
    if (!s.fonte || !s.dataFonte) problemas.push(`${s.id} sem fonte/data`);
  }
  return problemas;
}

export function validarSerie(serie) {
  const problemas = [];
  let anterior = "";
  for (const p of serie) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(p.dataISO)) {
      problemas.push(`Ponto com data inválida: ${p.dataISO}`);
    }
    if (p.dataISO < anterior) problemas.push(`Ponto fora de ordem: ${p.dataISO}`);
    anterior = p.dataISO;
    if (!Number.isFinite(p.nivel) || p.nivel < 0 || p.nivel > 100) {
      problemas.push(`${p.dataISO}: nível inválido`);
    }
    if (!p.rotulo || !p.tipo || !p.fonte || !p.dataFonte) {
      problemas.push(`${p.dataISO} sem rótulo, tipo ou fonte/data`);
    }
  }
  return problemas;
}

export function validarCenarios(cenarios) {
  const problemas = [];
  const cores = new Set(BANDEIRAS.map((b) => b.id));
  for (const c of cenarios) {
    if (!c.id || !c.nome || !c.nota) problemas.push(`Cenário sem id/nome/nota: ${c.id}`);
    if (!Array.isArray(c.meses) || c.meses.length !== 12) {
      problemas.push(`${c.id}: esperado 12 meses`);
    } else {
      for (const mes of c.meses) {
        if (mes !== null && !cores.has(mes)) {
          problemas.push(`${c.id}: cor desconhecida ${mes}`);
        }
      }
    }
    if (!c.fonte || !c.dataFonte) problemas.push(`${c.id} sem fonte/data`);
  }
  return problemas;
}

export function validarMarcos(marcos) {
  const problemas = [];
  let anterior = "";
  for (const m of marcos) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(m.dataISO)) {
      problemas.push(`Marco com data inválida: ${m.dataISO}`);
    }
    if (m.dataISO < anterior) problemas.push(`Marco fora de ordem: ${m.dataISO}`);
    anterior = m.dataISO;
    if (!m.titulo || !m.detalhe) problemas.push(`Marco ${m.dataISO} sem título ou detalhe`);
    if (!m.fonte || !m.dataFonte) problemas.push(`Marco ${m.dataISO} sem fonte/data`);
  }
  return problemas;
}

export function validarKpis(kpis) {
  const problemas = [];
  const ids = new Set();
  for (const k of kpis) {
    if (!k.id || ids.has(k.id)) problemas.push(`KPI com id ausente/duplicado: ${k.id}`);
    ids.add(k.id);
    if (!k.rotulo || !k.valor) problemas.push(`KPI ${k.id} sem rótulo/valor`);
    if (!k.fonte || !k.dataFonte) problemas.push(`KPI ${k.id} sem fonte/data`);
  }
  return problemas;
}

function csvCelula(valor) {
  const texto = String(valor ?? "");
  const seguro = /^[=+\-@]/.test(texto) ? `'${texto}` : texto;
  return seguro.replace(/;/g, ",").replace(/\r?\n/g, " ");
}

function csvNumero(valor) {
  return valor === null ? "" : String(valor).replace(".", ",");
}

export function gerarCsvSubsistemas(lista) {
  exigir(Array.isArray(lista), "lista de subsistemas inválida");
  const linhas = [
    "codigo;subsistema;nivel_23_12_2026_pct;nivel_ano_anterior_pct;variacao_pp;faixa;capacidade_mil_mw_mes_aprox;ena_janeiro_2027_pct_mlt;projecao_fim_janeiro_pct;nota;fonte;data_fonte",
    ...ordenarSubsistemas(lista).map((s) => [
      csvCelula(s.codigo), csvCelula(s.nome), csvNumero(s.nivel),
      csvNumero(s.nivelAnoAnterior), csvNumero(variacaoAnoAnterior(s)),
      faixaDoNivel(s.nivel), csvNumero(s.capacidadeMilMwMes),
      csvNumero(s.enaJaneiroPct), csvNumero(s.projecaoFimJaneiro),
      csvCelula(s.nota), csvCelula(s.fonte), s.dataFonte,
    ].join(";")),
  ];
  return linhas.join("\n") + "\n";
}

export function gerarCsvCenarios(consumoKwh = 300) {
  validarConsumo(consumoKwh);
  const linhas = [
    `cenario;${MESES.join(";")};meses_amarelos;custo_anual_adicional_${consumoKwh}kwh;meses_nao_publicados;fonte;data_fonte`,
    ...CENARIOS.map((c) => {
      const custo = custoCenario(c.id, consumoKwh);
      return [
        csvCelula(c.nome),
        ...c.meses.map((mes) => mes ?? "nao publicado"),
        custo.mesesAmarelos.join(" ") || "nenhum",
        csvNumero(custo.total), custo.mesesNaoPublicados,
        csvCelula(c.fonte), c.dataFonte,
      ].join(";");
    }),
  ];
  return linhas.join("\n") + "\n";
}

export function gerarResumoTexto(lista, aviso, hojeISO = "2027-01-01") {
  const c = contagensDoRecorte();
  const stats = estatisticasSerie();
  const linhas = [
    "RESERVATÓRIO QUE SEGURA VIVO: a bandeira verde segura 2027?",
    `SIN em ${formatarPct(stats.atual)} em 23/12/2026, pico de ${formatarPct(stats.pico)} em ${stats.picoRotulo}, mínimo do semestre de 57,4% em 19/11/2026.`,
    `Subsistemas exibidos: ${lista.length} de ${c.subsistemas}. Não publicado nunca vira zero.`,
    ...ordenarSubsistemas(lista).map((s) =>
      `${s.codigo} ${s.nome}: ${formatarPct(s.nivel)} em 23/12/2026 ` +
      `(faixa ${faixaDoNivel(s.nivel)}; ano anterior ${formatarPct(s.nivelAnoAnterior)}; ` +
      `ENA de janeiro ${s.enaJaneiroPct === null ? "não publicado no recorte" : `${s.enaJaneiroPct}% da MLT`})`),
    "Cenários de 2027: CCEE central verde o ano todo; CCEE seco amarela em outubro e novembro; Ampere amarela em novembro; hipótese do Banco Central amarela em junho e setembro, sem detalhar os demais meses.",
    `Resumo gerado em ${hojeISO}.`,
    aviso,
  ];
  return linhas.join("\n");
}
