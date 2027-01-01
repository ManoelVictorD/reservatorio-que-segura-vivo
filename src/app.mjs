// app.mjs: dashboard BI do reservatório (KPIs, mapa esquemático,
// série, cenários, calculadora, tabela ordenável/exportável,
// consulta local em CSV e drill-down). Só createElement e
// textContent: nenhuma inserção de HTML com dado externo.
import {
  AVISO, BANDEIRAS, CENARIOS, KPIS, MARCOS, MESES, SERIE_SIN,
  SUBSISTEMAS,
} from "./data.mjs";
import {
  adicionalBandeira, cenarioPorId, custoCenario, distribuicaoFaixas,
  estatisticasSerie, faixaDoNivel, filtrarSubsistemas, formatarMoeda,
  formatarPct, formatarVariacao, gerarCsvCenarios,
  gerarCsvSubsistemas, ordenarSubsistemas, variacaoAnoAnterior,
} from "./analytics.mjs";
import { analisarCsvConsultas } from "./pipeline.mjs";

const $ = (id) => document.getElementById(id);
const ROTULO_FAIXA = {
  confortavel: "confortável", intermediaria: "intermediária",
  apertada: "apertada",
};

function el(tag, classe, texto) {
  const node = document.createElement(tag);
  if (classe) node.className = classe;
  if (texto !== undefined) node.textContent = texto;
  return node;
}

function baixar(nome, conteudo) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: "text/csv" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = nome;
  link.click();
  URL.revokeObjectURL(url);
}

function iniciar() {
  const estado = $("estado");
  const detalhe = $("ficha-detalhe");
  const mostrarDetalhe = (texto) => {
    detalhe.hidden = false;
    detalhe.textContent = texto;
  };
  let chaveOrdem = "nivel";
  let direcaoOrdem = "desc";

  document.querySelectorAll(".aba").forEach((aba) => {
    aba.addEventListener("click", () => {
      document.querySelectorAll(".aba").forEach((x) =>
        x.classList.toggle("ativa", x === aba));
      ["panorama", "serie", "cenarios", "custo", "metodologia"]
        .forEach((nome) => {
          $("quadro-" + nome).hidden =
            nome !== /** @type {HTMLElement} */ (aba).dataset.aba;
        });
    });
  });

  const kpis = $("kpis");
  kpis.replaceChildren();
  KPIS.forEach((kpi) => {
    const cartao = el("article", "kpi card");
    cartao.append(el("div", "kpi-valor", kpi.valor),
      el("div", "kpi-rotulo", kpi.rotulo),
      el("p", "kpi-detalhe", kpi.detalhe),
      el("p", "kpi-fonte", "Fonte: " + kpi.fonte + ", " + kpi.dataFonte));
    kpis.appendChild(cartao);
  });

  // Série em SVG desenhado por código, com lista textual ao lado
  // para leitor de tela e para quem prefere número a desenho.
  const stats = estatisticasSerie();
  const largura = 720;
  const altura = 240;
  const margem = 36;
  const x = (i) => margem + (i * (largura - 2 * margem)) / (SERIE_SIN.length - 1);
  const y = (nivel) => altura - margem -
    ((nivel - 40) / 40) * (altura - 2 * margem);
  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("viewBox", `0 0 ${largura} ${altura}`);
  svg.setAttribute("aria-hidden", "true");
  const linha = document.createElementNS(svgNS, "polyline");
  linha.setAttribute("points",
    SERIE_SIN.map((p, i) => `${x(i)},${y(p.nivel)}`).join(" "));
  linha.setAttribute("fill", "none");
  linha.setAttribute("stroke", "#146b4a");
  linha.setAttribute("stroke-width", "3");
  svg.appendChild(linha);
  SERIE_SIN.forEach((p, i) => {
    const circulo = document.createElementNS(svgNS, "circle");
    circulo.setAttribute("cx", String(x(i)));
    circulo.setAttribute("cy", String(y(p.nivel)));
    circulo.setAttribute("r", "5");
    circulo.setAttribute("fill", "#1d6f8e");
    svg.appendChild(circulo);
    const texto = document.createElementNS(svgNS, "text");
    texto.setAttribute("x", String(x(i)));
    texto.setAttribute("y", String(y(p.nivel) - 10));
    texto.setAttribute("text-anchor", "middle");
    texto.setAttribute("font-size", "13");
    texto.textContent = formatarPct(p.nivel);
    svg.appendChild(texto);
  });
  $("grafico-serie").appendChild(svg);
  const serieLista = $("serie-lista");
  SERIE_SIN.forEach((p) => {
    const botao = el("button", "ponto");
    botao.type = "button";
    botao.append(el("strong", "", p.rotulo),
      el("span", "", formatarPct(p.nivel) + " · " + p.tipo));
    botao.addEventListener("click", () => mostrarDetalhe(
      `SIN em ${p.rotulo}: ${formatarPct(p.nivel)} da capacidade (${p.tipo}). ` +
      `Fonte: ${p.fonte}, ${p.dataFonte}.`));
    serieLista.appendChild(botao);
  });

  const marcos = $("marcos");
  MARCOS.forEach((marco) => {
    const botao = el("button", "marco");
    botao.type = "button";
    botao.append(el("strong", "", marco.rotulo + ": " + marco.titulo),
      el("span", "", marco.detalhe));
    botao.addEventListener("click", () => mostrarDetalhe(
      marco.titulo + " (" + marco.rotulo + "): " + marco.detalhe +
      " Fonte: " + marco.fonte + ", " + marco.dataFonte + "."));
    marcos.appendChild(botao);
  });

  const matriz = $("matriz-cenarios");
  CENARIOS.forEach((cenario) => {
    const caixa = el("article", "cenario");
    caixa.appendChild(el("h3", "", cenario.nome +
      " · fonte: " + cenario.fonte + ", " + cenario.dataFonte));
    const meses = el("div", "meses");
    cenario.meses.forEach((cor, i) => {
      const celula = el("span", "mes " + (cor ?? "nao-publicado"),
        MESES[i] + " " + (cor ?? "não publicado"));
      meses.appendChild(celula);
    });
    caixa.append(meses, el("p", "nota", cenario.nota));
    matriz.appendChild(caixa);
  });

  function consumoAtual() {
    const valor = Number(/** @type {HTMLInputElement} */ ($("consumo")).value);
    return Number.isFinite(valor) && valor >= 1 && valor <= 1_000_000
      ? valor : null;
  }

  function renderizar() {
    const faixa = /** @type {HTMLSelectElement} */ ($("filtro-faixa")).value;
    const busca = /** @type {HTMLInputElement} */ ($("busca")).value;
    const cenarioId = /** @type {HTMLSelectElement} */ ($("filtro-cenario")).value;
    const consumo = consumoAtual();
    const erro = $("filtro-erro");
    let linhas;
    try {
      linhas = filtrarSubsistemas(SUBSISTEMAS, { faixa, busca });
      if (consumo === null) throw new RangeError("consumo inválido");
    } catch {
      erro.hidden = false;
      erro.textContent =
        "Erro: filtro ou consumo inválido. Consumo vai de 1 a 1.000.000 kWh por mês.";
      estado.textContent = "Painel não atualizado por entrada inválida.";
      return [];
    }
    erro.hidden = true;

    const mapa = $("mapa");
    mapa.textContent = "";
    linhas.forEach((s) => {
      const celula = el("button", "uf faixa-" + faixaDoNivel(s.nivel));
      celula.type = "button";
      celula.append(el("strong", "", s.codigo + " · " + formatarPct(s.nivel)),
        el("span", "", s.nome),
        el("span", "", "faixa " + ROTULO_FAIXA[faixaDoNivel(s.nivel)]));
      celula.addEventListener("click", () => mostrarDetalhe(
        `${s.nome} (${s.codigo}): ${formatarPct(s.nivel)} em 23/12/2026, ` +
        `faixa ${ROTULO_FAIXA[faixaDoNivel(s.nivel)]}. Ano anterior: ` +
        `${formatarPct(s.nivelAnoAnterior)} (variação ${formatarVariacao(variacaoAnoAnterior(s))}). ` +
        `${s.nota} Fonte: ${s.fonte}, ${s.dataFonte}.`));
      mapa.appendChild(celula);
    });
    if (!linhas.length) {
      mapa.appendChild(el("p", "", "Nenhum subsistema no mapa para esse filtro."));
    }

    const distribuicao = $("distribuicao");
    distribuicao.textContent = "";
    distribuicaoFaixas(linhas).forEach((grupo) => {
      const linhaDist = el("div", "dist-linha");
      const barra = el("span", "barra");
      barra.style.width = grupo.participacao + "%";
      linhaDist.append(
        el("span", "", grupo.rotulo + ": " + grupo.total +
          " subsistema(s)" + (grupo.codigos.length
            ? " (" + grupo.codigos.join(", ") + ")" : "")),
        barra,
        el("span", "", formatarPct(grupo.participacao, 0)));
      distribuicao.appendChild(linhaDist);
    });

    const ranking = $("ranking");
    ranking.textContent = "";
    ordenarSubsistemas(linhas).forEach((s, i) => {
      const linhaRank = el("div", "rank-linha");
      const barra = el("span", "barra");
      barra.style.width = s.nivel + "%";
      linhaRank.append(
        el("span", "", `${i + 1}. ${s.codigo} ${s.nome}`),
        barra,
        el("strong", "", formatarPct(s.nivel)));
      ranking.appendChild(linhaRank);
    });

    const cenario = cenarioPorId(cenarioId);
    const custo = custoCenario(cenarioId, consumo);
    const destaque = $("cenario-destaque");
    destaque.textContent = "";
    destaque.append(
      el("h3", "", "Destaque: " + cenario.nome),
      el("p", "", cenario.nota),
      el("p", "", `Com consumo de ${consumo} kWh por mês, o adicional de ` +
        `bandeira somaria ${formatarMoeda(custo.total)} em 2027 neste cenário ` +
        `(meses amarelos: ${custo.mesesAmarelos.join(", ") || "nenhum"}; ` +
        `meses não publicados fora da conta: ${custo.mesesNaoPublicados}), ` +
        "sem tributos. Fonte: " + cenario.fonte + ", " + cenario.dataFonte + "."));

    const calculadora = $("calculadora");
    calculadora.textContent = "";
    calculadora.appendChild(el("p", "",
      `Para ${consumo} kWh por mês, o adicional de um mês em cada bandeira, ` +
      "sem tributos (Aneel, 23/12/2026):"));
    BANDEIRAS.forEach((bandeira) => {
      const linhaCalc = el("div", "calc-linha");
      linhaCalc.append(
        el("span", "", bandeira.rotulo + " · " + bandeira.situacao),
        el("strong", "", formatarMoeda(adicionalBandeira(bandeira.id, consumo))));
      calculadora.appendChild(linhaCalc);
    });
    CENARIOS.forEach((c) => {
      const total = custoCenario(c.id, consumo);
      const linhaCalc = el("div", "calc-linha");
      linhaCalc.append(
        el("span", "", "Ano de 2027 no cenário " + c.nome +
          (total.mesesNaoPublicados
            ? ` (${total.mesesNaoPublicados} mês(es) não publicado(s) fora da conta)`
            : "")),
        el("strong", "", formatarMoeda(total.total)));
      calculadora.appendChild(linhaCalc);
    });

    const corpo = $("corpo-tabela");
    corpo.textContent = "";
    ordenarSubsistemas(linhas, chaveOrdem, direcaoOrdem).forEach((s) => {
      const tr = document.createElement("tr");
      tr.tabIndex = 0;
      [s.codigo + " " + s.nome, formatarPct(s.nivel),
        formatarPct(s.nivelAnoAnterior),
        formatarVariacao(variacaoAnoAnterior(s)),
        s.capacidadeMilMwMes === null
          ? "não publicado no recorte"
          : "cerca de " + s.capacidadeMilMwMes + " mil MW-mês",
        s.enaJaneiroPct === null
          ? "não publicado no recorte"
          : s.enaJaneiroPct + "% da média histórica",
        s.fonte + ", " + s.dataFonte,
      ].forEach((texto) => tr.appendChild(el("td", "", texto)));
      const abrir = () => mostrarDetalhe(s.nome + ": " + s.nota);
      tr.addEventListener("click", abrir);
      tr.addEventListener("keydown", (evento) => {
        if (evento.key === "Enter" || evento.key === " ") {
          evento.preventDefault();
          abrir();
        }
      });
      corpo.appendChild(tr);
    });
    $("vazio").hidden = linhas.length > 0;
    estado.className = "";
    estado.removeAttribute("aria-busy");
    estado.textContent = linhas.length
      ? `Painel atualizado: ${linhas.length} subsistema(s) exibido(s), SIN em ` +
        `${formatarPct(stats.atual)}, cenário em destaque ${cenario.nome}, ` +
        `consumo de ${consumo} kWh. ` + AVISO
      : "Nenhum resultado para esse filtro.";
    return linhas;
  }

  document.querySelectorAll(".ordenar").forEach((botao) => {
    botao.addEventListener("click", () => {
      const chave = /** @type {HTMLElement} */ (botao).dataset.chave;
      if (chaveOrdem === chave) {
        direcaoOrdem = direcaoOrdem === "desc" ? "asc" : "desc";
      } else {
        chaveOrdem = chave;
        direcaoOrdem = chave === "nome" ? "asc" : "desc";
      }
      renderizar();
    });
  });

  $("exportar-csv").addEventListener("click", () => {
    baixar("reservatorio-subsistemas.csv",
      gerarCsvSubsistemas(renderizar()));
  });
  $("exportar-cenarios").addEventListener("click", () => {
    const consumo = consumoAtual() ?? 300;
    baixar("reservatorio-cenarios-2027.csv", gerarCsvCenarios(consumo));
  });
  $("analisar-csv").addEventListener("click", () => {
    const texto = /** @type {HTMLTextAreaElement} */ ($("csv-consulta")).value;
    const resultado = analisarCsvConsultas(texto);
    const caixa = $("resultado-csv");
    caixa.textContent = "";
    if (resultado.erro) {
      caixa.appendChild(el("p", "erro", "Erro: " + resultado.erro));
      return;
    }
    if (!resultado.linhas.length) {
      caixa.appendChild(el("p", "",
        "Nenhuma unidade válida no CSV. Confira o formato unidade;consumo_kwh."));
    }
    resultado.linhas.forEach((linhaCsv) =>
      caixa.appendChild(el("p", "", linhaCsv.leitura)));
    resultado.rejeitadas.forEach((r) =>
      caixa.appendChild(el("p", "erro",
        `Linha ${r.numero} rejeitada: ${r.motivo}.`)));
  });

  ["filtro-faixa", "busca", "filtro-cenario", "consumo"]
    .forEach((id) => $(id).addEventListener("input", renderizar));
  renderizar();
}

document.addEventListener("DOMContentLoaded", iniciar);
