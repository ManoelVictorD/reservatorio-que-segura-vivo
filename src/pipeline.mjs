// pipeline.mjs: ingestão defensiva da lista do usuário (CSV local
// unidade;consumo_kwh) cruzada com os cenários de bandeira: quanto
// o adicional custaria no ano em cada cenário, sem tributos.
// Nada sai da máquina. Limites duros; linha inválida é rejeitada
// com motivo, nunca quebra a importação nem vira número inventado.
import { CENARIOS, LIMITES } from "./data.mjs";
import {
  adicionalBandeira, custoCenario, formatarMoeda, normalizarTexto,
} from "./analytics.mjs";

export const MAX_BYTES_CSV = LIMITES.maxBytesCsv;
export const MAX_LINHAS_CSV = LIMITES.maxLinhasCsv;

export function parseUnidade(texto) {
  if (typeof texto !== "string") return null;
  const limpo = texto.trim();
  if (!limpo || limpo.length > LIMITES.maxNome) return null;
  if (/^[=+\-@]/.test(limpo)) return null;
  return limpo;
}

export function parseConsumo(texto) {
  if (typeof texto !== "string") return null;
  const limpo = texto.trim().replace(/\s/g, "");
  if (!/^\d{1,7}([.,]\d{1,2})?$/.test(limpo)) return null;
  const valor = Number(limpo.replace(",", "."));
  if (!Number.isFinite(valor) || valor < LIMITES.consumoMinKwh ||
      valor > LIMITES.consumoMaxKwh) return null;
  return valor;
}

export function parseCsvConsultas(conteudo) {
  if (typeof conteudo !== "string") {
    return { itens: [], rejeitadas: [], erro: "conteúdo inválido: envie um arquivo CSV em texto, com uma unidade por linha" };
  }
  if (new TextEncoder().encode(conteudo).length > MAX_BYTES_CSV) {
    return { itens: [], rejeitadas: [], erro: "arquivo acima do teto de 1 MB: divida o CSV em partes menores que 1 MB e importe uma de cada vez" };
  }
  const linhas = conteudo.split(/\r?\n/).filter((l) => l.trim() !== "");
  if (linhas.length > MAX_LINHAS_CSV) {
    return { itens: [], rejeitadas: [], erro: `acima do teto de ${MAX_LINHAS_CSV} linhas: divida o CSV em partes com no máximo ${MAX_LINHAS_CSV} linhas e importe uma de cada vez` };
  }
  const itens = [];
  const rejeitadas = [];
  const vistos = new Set();
  linhas.forEach((linha, indice) => {
    const numero = indice + 1;
    const partes = linha.split(";").map((p) => p.trim());
    if (indice === 0 && /^(unidade|local|nome)$/i.test(normalizarTexto(partes[0]))) return;
    if (partes.length !== 2) {
      rejeitadas.push({ numero, motivo: "esperado unidade;consumo_kwh" });
      return;
    }
    const unidade = parseUnidade(partes[0]);
    if (unidade === null) {
      rejeitadas.push({ numero, motivo: "unidade inválida (texto curto, sem fórmula)" });
      return;
    }
    const consumoKwh = parseConsumo(partes[1]);
    if (consumoKwh === null) {
      rejeitadas.push({ numero, motivo: "consumo inválido (número de 1 a 1000000 kWh por mês)" });
      return;
    }
    const chave = `${normalizarTexto(unidade)}|${consumoKwh}`;
    if (vistos.has(chave)) {
      rejeitadas.push({ numero, motivo: "consulta repetida na mesma unidade e consumo" });
      return;
    }
    vistos.add(chave);
    itens.push({ unidade, consumoKwh });
  });
  itens.sort((a, b) => b.consumoKwh - a.consumoKwh ||
    a.unidade.localeCompare(b.unidade, "pt-BR"));
  return { itens, rejeitadas, erro: null };
}

export function cruzarComRecorte(itens) {
  return itens.map((item) => {
    const cenarios = CENARIOS.map((c) => custoCenario(c.id, item.consumoKwh));
    const seco = cenarios.find((c) => c.cenario === "ccee-seco");
    const leitura =
      `${item.unidade}, ${item.consumoKwh} kWh por mês: na bandeira verde o ` +
      `adicional é ${formatarMoeda(0)}; se um mês for amarela, ${formatarMoeda(adicionalBandeira("amarela", item.consumoKwh))} ` +
      `naquele mês, sem tributos. No cenário seco da CCEE (amarela em outubro ` +
      `e novembro/2027), o adicional do ano soma ${formatarMoeda(seco.total)}. ` +
      "Projeção não é garantia: confira a bandeira do mês no canal oficial da Aneel.";
    return { ...item, cenarios, leitura };
  });
}

export function analisarCsvConsultas(texto) {
  const { itens, rejeitadas, erro } = parseCsvConsultas(texto);
  if (erro) return { linhas: [], rejeitadas, erro, comCustoSeco: 0 };
  const linhas = cruzarComRecorte(itens);
  return {
    linhas,
    rejeitadas,
    erro: null,
    comCustoSeco: linhas.filter((l) =>
      l.cenarios.find((c) => c.cenario === "ccee-seco").total > 0).length,
  };
}
