# Arquitetura

Site estático sem dependência de runtime e sem rede (`connect-src 'none'`).

- `src/data.mjs`: recorte com fonte e data, fonte única dos dados.
- `src/analytics.mjs`: núcleo puro e testável (faixas, filtros, ranking, série, cenários, custo, validação, exportações).
- `src/pipeline.mjs`: ingestão defensiva do CSV local do usuário.
- `src/estados.mjs`: estados de interface (carregando, vazio, erro).
- `src/app.mjs`: renderização com `createElement` e `textContent`, sem innerHTML com dado externo.
- `scripts/`: exportação de dados, ingestão, gates de console, axe, visual, teclado, performance e links.
- `data/`: artefatos gerados e versionados a partir de `src/`.
