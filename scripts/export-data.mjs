// export-data.mjs: gera data/ a partir de src/ (fonte única):
// contexto oficial do recorte, CSV de subsistemas, CSV de cenários,
// resumo e modelo CSV de consulta local.
import { writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  gerarCsvCenarios, gerarCsvSubsistemas, gerarResumoTexto,
  validarCenarios, validarKpis, validarMarcos, validarSerie,
  validarSubsistemas,
} from "../src/analytics.mjs";
import {
  AVISO, BANDEIRAS, CENARIOS, FRESCOR, KPIS, MARCOS, SERIE_SIN,
  SUBSISTEMAS,
} from "../src/data.mjs";

const problemas = [
  ...validarKpis(KPIS), ...validarSubsistemas(SUBSISTEMAS),
  ...validarSerie(SERIE_SIN), ...validarCenarios(CENARIOS),
  ...validarMarcos(MARCOS),
];
if (problemas.length) {
  console.error("Dados inválidos:\n" + problemas.join("\n"));
  process.exit(1);
}
const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
mkdirSync(join(raiz, "data"), { recursive: true });
const contexto = {
  frescor: FRESCOR, kpis: KPIS, subsistemas: SUBSISTEMAS,
  serieSin: SERIE_SIN, bandeiras: BANDEIRAS, cenarios: CENARIOS,
  marcos: MARCOS,
};
writeFileSync(join(raiz, "data", "contexto-oficial.json"),
  JSON.stringify(contexto, null, 2) + "\n", "utf8");
writeFileSync(join(raiz, "data", "subsistemas.csv"),
  gerarCsvSubsistemas(SUBSISTEMAS), "utf8");
writeFileSync(join(raiz, "data", "cenarios-2027.csv"),
  gerarCsvCenarios(300), "utf8");
writeFileSync(join(raiz, "data", "resumo-recorte.txt"),
  gerarResumoTexto(SUBSISTEMAS, AVISO) + "\n", "utf8");
const modelo = [
  "unidade;consumo_kwh",
  "Matriz;12000",
  "Filial Sul;3500",
  "Casa;300",
].join("\n") + "\n";
writeFileSync(join(raiz, "data", "modelo-consultas.csv"), modelo, "utf8");
console.log("data/contexto-oficial.json, data/subsistemas.csv, data/cenarios-2027.csv, data/resumo-recorte.txt e data/modelo-consultas.csv gerados.");
