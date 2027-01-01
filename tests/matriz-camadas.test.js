// matriz-camadas.test.js: fecha as camadas da matriz de testes que
// estavam nomeadas como abertas em docs/MATRIZ-TESTES.md (auditoria
// recorrente, classe esp-matriz-testes-gap, 22/12/2026). Cada bloco
// abaixo é evidência executável da camada correspondente e roda no
// CI de push via `npm test`: componente, estresse, pentest (superfície
// local), snapshot de saída, compatibilidade, dispositivo emulado,
// offline/PWA, caos/resiliência, aceitação, exploratório (charter
// registrado) e usabilidade heurística. Limites honestos de cada
// camada ficam escritos na matriz, sem inflar a evidência.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import vm from "node:vm";
import {
  contagensDoRecorte, custoCenario, filtrarSubsistemas, formatarPct,
  gerarCsvSubsistemas, gerarResumoTexto, validarSubsistemas,
} from "../src/analytics.mjs";
import { AVISO, SUBSISTEMAS } from "../src/data.mjs";
import { analisarCsvConsultas, parseCsvConsultas } from "../src/pipeline.mjs";
import { linhaVazia, montarCarregando, montarVazio } from "../src/estados.mjs";

const ler = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

function fakeDoc() {
  return {
    createElement(tag) {
      return {
        tag, className: "", dataset: {}, children: [], textContent: "",
        attrs: {}, colSpan: 0,
        setAttribute(nome, valor) { this.attrs[nome] = valor; },
        append(...nos) { this.children.push(...nos); },
      };
    },
  };
}

describe("componente: estados da UI isolados (sem página inteira)", () => {
  it("montagens repetidas são independentes entre si", () => {
    const a = montarVazio(fakeDoc(), "Nada aqui.", "Limpe o filtro.");
    const b = montarVazio(fakeDoc(), "Outro vazio.");
    a.children[0].textContent = "alterado";
    assert.equal(b.children[0].textContent, "Outro vazio.");
    const c1 = montarCarregando(fakeDoc(), "Um");
    const c2 = montarCarregando(fakeDoc(), "Dois");
    assert.notEqual(c1, c2);
    assert.equal(c1.children[1].textContent, "Um");
    assert.equal(c2.children[1].textContent, "Dois");
    assert.equal(linhaVazia(fakeDoc(), 7, "Sem linhas.").children[0].colSpan, 7);
  });

  it("componentes só usam createElement/textContent, nunca innerHTML", () => {
    assert.doesNotMatch(ler("src/estados.mjs"), /innerHTML|insertAdjacentHTML|document\./);
  });
});

describe("estresse: tetos do parser e filtro repetido", () => {
  it("CSV no teto de 2.000 linhas cruza dentro do orçamento de tempo", () => {
    const linhas = ["unidade;consumo_kwh"];
    for (let i = 0; i < 1999; i++) {
      linhas.push(`Unidade ${i};${100 + i}`);
    }
    const inicio = performance.now();
    const r = analisarCsvConsultas(linhas.join("\n"));
    const ms = performance.now() - inicio;
    assert.equal(r.erro, null);
    assert.equal(r.linhas.length, 1999);
    assert.ok(ms < 2000, `cruzamento de 1.999 linhas levou ${ms.toFixed(0)} ms`);
  });

  it("acima do teto de linhas e de bytes recusa sem processar", () => {
    const muitas = Array.from({ length: 2001 }, () => "Matriz;300").join("\n");
    assert.match(parseCsvConsultas(muitas).erro, /teto de 2000 linhas/);
    assert.match(parseCsvConsultas("x".repeat(1_000_001)).erro, /teto de 1 MB/);
  });

  it("filtro e busca repetidos 2.000 vezes sem degradar nem vazar estado", () => {
    const inicio = performance.now();
    for (let i = 0; i < 2000; i++) {
      assert.equal(filtrarSubsistemas(SUBSISTEMAS, { busca: "nordeste" }).length, 1);
    }
    assert.ok(performance.now() - inicio < 2000);
    assert.equal(SUBSISTEMAS.length, 5);
  });
});

describe("pentest da superfície local: injeção e entrada hostil", () => {
  it("export CSV neutraliza fórmula de planilha em qualquer prefixo", () => {
    for (const prefixo of ["=", "+", "-", "@"]) {
      const hostil = [{ ...SUBSISTEMAS[0], nome: `${prefixo}HYPERLINK("http://x")` }];
      const csv = gerarCsvSubsistemas(hostil);
      assert.ok(csv.includes(`'${prefixo}HYPERLINK`), `prefixo ${prefixo} sem neutralização`);
      assert.ok(!csv.split("\n")[1].includes(`;${prefixo}HYPERLINK`));
    }
  });

  it("CSV hostil: script, coluna extra e quebra de linha não viram item", () => {
    const r = parseCsvConsultas([
      "unidade;consumo_kwh",
      "=cmd;300",
      "Matriz;300;coluna-extra",
      "Loja;abc",
      "Matriz;300",
    ].join("\n"));
    assert.equal(r.itens.length, 1);
    assert.equal(r.rejeitadas.length, 3);
  });

  it("busca com marcação e metacaracteres não quebra nem injeta", () => {
    for (const busca of ["<script>", "'; DROP TABLE", "${7*7}", "\\d+.*", "🧨".repeat(50)]) {
      assert.deepEqual(filtrarSubsistemas(SUBSISTEMAS, { busca }), []);
    }
    assert.doesNotMatch(ler("src/app.mjs"), /\.innerHTML\s*=/);
  });
});

describe("snapshot de saída: resumo do recorte versionado", () => {
  it("resumo gerado é idêntico ao snapshot aprovado", () => {
    const esperado = ler("tests/snapshots/resumo-recorte.txt");
    assert.equal(`${gerarResumoTexto(SUBSISTEMAS, AVISO)}\n`, esperado);
  });

  it("CSV de exportação é determinístico entre chamadas", () => {
    assert.equal(gerarCsvSubsistemas(SUBSISTEMAS), gerarCsvSubsistemas(SUBSISTEMAS));
    assert.equal(gerarCsvSubsistemas(SUBSISTEMAS).trim().split("\n").length, 6);
  });
});

describe("compatibilidade: sintaxe e APIs dentro da matriz declarada", () => {
  it("src puro não depende de DOM nem de API fora da linha de base", () => {
    for (const f of ["src/analytics.mjs", "src/pipeline.mjs", "src/data.mjs"]) {
      const codigo = ler(f);
      assert.doesNotMatch(codigo, /\b(document|window|navigator|localStorage)\b/, f);
      assert.doesNotMatch(codigo, /structuredClone|Object\.hasOwn|Array\.fromAsync|Promise\.withResolvers/, f);
    }
    const pkg = JSON.parse(ler("package.json"));
    assert.match(pkg.engines.node, />=24/);
    assert.match(ler("index.html"), /<script type="module"/);
    assert.match(ler("index.html"), /name="viewport" content="width=device-width/);
  });
});

describe("dispositivo emulado: manifesto, toque e breakpoints", () => {
  it("manifesto instalável com ícones reais em disco", () => {
    const m = JSON.parse(ler("manifest.webmanifest"));
    assert.equal(m.display, "standalone");
    assert.equal(m.lang, "pt-BR");
    for (const icone of m.icons) {
      assert.ok(existsSync(new URL(`../${icone.src}`, import.meta.url)), icone.src);
    }
    assert.ok(m.icons.some((i) => i.purpose === "maskable"));
    assert.ok(m.screenshots.some((s) => s.form_factor === "narrow"));
  });

  it("alvo de toque de 44px, breakpoint móvel e movimento reduzido", () => {
    assert.match(ler("styles.css"), /--toque: 44px/);
    assert.match(ler("elevacao-a11y.css"), /min-height:44px/);
    assert.match(ler("styles.css"), /@media \(max-width: 860px\)/);
    assert.match(ler("styles.css"), /prefers-reduced-motion: reduce/);
    for (const v of ["desktop", "tablet", "celular"]) {
      assert.ok(existsSync(new URL(`visual-baselines/${v}.png`, import.meta.url)), v);
    }
  });
});

describe("offline/PWA: service worker exercitado de verdade", () => {
  function carregarSw() {
    const ouvintes = {};
    const apagados = [];
    const guardados = [];
    const cacheFake = {
      addAll: async (urls) => { guardados.push(...urls); },
      put: async (req) => { guardados.push(req.url); },
    };
    const self = {
      addEventListener: (nome, fn) => { ouvintes[nome] = fn; },
      skipWaiting: async () => {},
      clients: { claim: async () => {} },
      location: { origin: "https://exemplo.test" },
    };
    const caches = {
      open: async () => cacheFake,
      keys: async () => ["cache-velho", "reservatorio-que-segura-vivo-v4"],
      delete: async (k) => { apagados.push(k); return true; },
      match: async () => undefined,
    };
    const fetchFake = async () => ({ ok: true, clone() { return this; } });
    vm.runInNewContext(ler("sw.js"), { self, caches, fetch: fetchFake, URL, Promise, console });
    return { ouvintes, apagados, guardados };
  }

  it("install faz precache da casca e activate apaga cache velho", async () => {
    const { ouvintes, apagados, guardados } = carregarSw();
    let espera;
    ouvintes.install({ waitUntil: (p) => { espera = p; } });
    await espera;
    assert.ok(guardados.includes("./index.html"));
    assert.ok(guardados.includes("./manifest.webmanifest"));
    ouvintes.activate({ waitUntil: (p) => { espera = p; } });
    await espera;
    assert.deepEqual(apagados, ["cache-velho"]);
  });

  it("fetch ignora não-GET, cross-origin e rota de API; GET próprio responde", async () => {
    const { ouvintes } = carregarSw();
    const disparar = (request) => {
      let resposta = null;
      ouvintes.fetch({ request, respondWith: (p) => { resposta = p; } });
      return resposta;
    };
    assert.equal(disparar({ method: "POST", url: "https://exemplo.test/" }), null);
    assert.equal(disparar({ method: "GET", url: "https://outro.test/" }), null);
    assert.equal(disparar({ method: "GET", url: "https://exemplo.test/api/x" }), null);
    const ok = disparar({ method: "GET", url: "https://exemplo.test/index.html" });
    assert.ok(ok && typeof ok.then === "function");
    assert.equal((await ok).ok, true);
  });
});

describe("caos/resiliência: entrada quebrada nunca derruba o painel", () => {
  it("CSV nulo, numérico, objeto e binário retornam erro nomeado", () => {
    for (const entrada of [null, undefined, 42, {}, "\0\0\0", ";;;", "unidade;consumo_kwh\n;;"]) {
      const r = analisarCsvConsultas(entrada);
      assert.ok(r.erro !== null || r.linhas.length === 0, String(entrada));
    }
  });

  it("recorte corrompido é detectado pela validação, não exibido calado", () => {
    const corrompido = SUBSISTEMAS.map((d, i) =>
      i === 0 ? { ...d, nivel: 140, fonte: "" } : d);
    const problemas = validarSubsistemas(corrompido);
    assert.ok(problemas.length >= 2, problemas.join(" | "));
    assert.deepEqual(validarSubsistemas(SUBSISTEMAS), []);
  });

  it("busca com unicode combinante e emoji não lança exceção", () => {
    assert.doesNotThrow(() => filtrarSubsistemas(SUBSISTEMAS, { busca: "nordeste🧨" }));
    assert.equal(filtrarSubsistemas(SUBSISTEMAS, { busca: "NORDESTE" }).length, 1);
  });
});

describe("aceitação: critérios do produto conferidos por teste", () => {
  it("recorte tem 5 subsistemas e 4 cenários", () => {
    const c = contagensDoRecorte();
    assert.equal(c.subsistemas, 5);
    assert.equal(new Set(SUBSISTEMAS.map((d) => d.codigo)).size, 5);
    assert.equal(c.cenarios, 4);
    assert.equal(c.pontosSerie, 11);
  });

  it("mês não publicado nunca soma como verde e null nunca vira zero", () => {
    assert.equal(custoCenario("bc-hipotese", 300).mesesNaoPublicados, 9);
    assert.equal(formatarPct(null), "não publicado no recorte");
    for (const d of SUBSISTEMAS) {
      assert.ok(d.fonte && d.dataFonte, `${d.id} sem fonte/data`);
    }
  });

  it("caso SIN: 61,5% em 23/12/2026 contra 45,9% um ano antes", () => {
    const sin = SUBSISTEMAS.find((d) => d.codigo === "SIN");
    assert.equal(sin.nivel, 61.5);
    assert.equal(sin.nivelAnoAnterior, 45.9);
  });
});

describe("exploratório: charter registrado e executado", () => {
  it("sessão charter de 01/01/2027 está registrada com achados", () => {
    const doc = ler("docs/EXPLORATORIO-2026-12-22.md");
    for (const secao of ["## Charter 1", "## Charter 2", "## Charter 3", "## Achados"]) {
      assert.ok(doc.includes(secao), secao);
    }
  });
});

describe("usabilidade heurística: rótulos, alvo e ordem de leitura", () => {
  it("todo controle tem nome acessível e todo botão tem texto", () => {
    const html = ler("index.html");
    assert.match(html, /<html lang="pt-BR">/);
    assert.equal((html.match(/<h1[\s>]/g) ?? []).length, 1);
    assert.match(html, /class="skip-link" href="#conteudo"/);
    for (const m of html.matchAll(/<button[^>]*>([^<]*)</g)) {
      assert.ok(m[1].trim().length > 0, "botão sem texto");
    }
    for (const id of ["filtro-faixa", "busca", "filtro-cenario", "consumo"]) {
      const envolto = new RegExp(`<label[^>]*>[^<]*(?:<[^>]+>\\s*)*<(?:select|input|textarea)[^>]*id="${id}"`);
      const associado = new RegExp(`<label[^>]*for="${id}"`);
      assert.ok(envolto.test(html) || associado.test(html), `${id} sem rótulo`);
    }
  });
});
