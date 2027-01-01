# Auditoria especializada: AUD-01 a AUD-09 (baseline A98 a A106)

Nascimento em 01/01/2027 (lote GitHub de 02/01/2027, BI & Dashboards, aprovado em 31/12/2026). Auditor que reprova corrige e re-verifica na mesma passada; evidência abaixo é do nascimento, antes da declaração de publicado (CI do HEAD final conferido ao vivo).

| Auditor | Veredito | Evidência |
|---|---|---|
| AUD-01 Design/personalidade | PASSA | Sala de controle hídrica com medidor lateral, mapa esquemático, matriz de cenários e calculadora; identidade distinta do modelo, registrada em `docs/DESIGN.md` |
| AUD-02 Layout visual | PASSA | Screenshots desktop, tablet e celular olhados, baselines versionadas, zero sobreposição, corte ou overflow |
| AUD-03 UX/navegação | PASSA | Cinco visões, filtros cruzados, drill-down, ordenação, exportação e consulta local exercitados; estados carregando, vazio e erro testados |
| AUD-04 Acessibilidade/performance | PASSA | Axe real 0 critical/serious nos 3 viewports; cor nunca é o único sinal; orçamento de performance medido |
| AUD-05 Front-end | PASSA | Console zero, zero innerHTML com dado externo, coverage com threshold, núcleo puro testável |
| AUD-06 Back-end/dados | PASSA | Recorte com fonte e data e frescor até 31/01/2027, pipeline CSV com tetos e rejeição nomeada, nenhum dado sai do navegador |
| AUD-07 Full-stack | N/A | Sem servidor nem integração cliente-servidor; contrato CSV e JSON validado com testes |
| AUD-08 Arsenal/referências | PASSA | Superset, c3, saiku e bruin-data aplicados com cadeia em `docs/DESIGN.md` e `docs/ARSENAL-2026-12-22.md` |
| AUD-09 Cético independente | PASSA | SIN 61,5% e +15,6 p.p. conferidos, cenário seco só com amarela em outubro e novembro, não publicado nunca zero, CSV hostil rejeitado, canário A49 novo plantado em 01/01/2027 sem acesso à URL |
