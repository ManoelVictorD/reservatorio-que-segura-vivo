# Dataset card

Recorte de 01/01/2027, gerado de `src/data.mjs` para `data/` por `scripts/export-data.mjs`.

- `data/contexto-oficial.json`: frescor, KPIs, subsistemas, série do SIN, bandeiras, cenários e marcos, cada item com fonte e data.
- `data/subsistemas.csv`: 5 subsistemas com nível de 23/12/2026, ano anterior onde publicado, variação, faixa, capacidade aproximada, ENA de janeiro e projeção de fim de janeiro onde publicada.
- `data/cenarios-2027.csv`: 4 cenários mês a mês com custo anual do adicional para 300 kWh e meses não publicados declarados.
- `data/resumo-recorte.txt`: resumo em texto do recorte.
- `data/modelo-consultas.csv`: modelo da consulta local `unidade;consumo_kwh`.

Fontes: Aneel 23/12/2026; ONS dados abertos EAR 23 e 24/12/2026; CCEE 28/12/2026; Ampere Consultoria dezembro/2026; Banco Central, Relatório de Política Monetária de dezembro/2026. Ausência de publicação é null no JSON e vazio no CSV, nunca zero. Licença MIT do código; dados públicos citados com fonte.
