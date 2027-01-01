# Pipeline de dados

1. Coleta manual conferida nas fontes com data (Aneel, ONS, CCEE, Ampere, Banco Central) e registrada em `src/data.mjs`, fonte única.
2. Validação em `src/analytics.mjs`: subsistemas, série, cenários, marcos e KPIs com fonte e data; falha bloqueia a exportação.
3. Exportação por `scripts/export-data.mjs` para `data/` (JSON, CSVs, resumo, modelo).
4. Consulta do usuário em CSV local (`unidade;consumo_kwh`) validada por `src/pipeline.mjs` com tetos de 1 MB e 2.000 linhas, rejeição com motivo e cruzamento com os cenários, sem rede.
5. Frescor com validade até 31/01/2027 e gate de teste que falha ao vencer.
