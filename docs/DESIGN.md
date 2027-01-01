# Design: Reservatório Que Segura Vivo

Identidade própria de sala de controle hídrica: fundo verde claro de papel, capa verde rio escuro com medidor lateral do SIN em 61,5%, tipografia Palatino Linotype nos títulos e Trebuchet MS no corpo, cartões com borda esquerda verde rio, mapa esquemático por subsistema e matriz de cenários mês a mês. Estrutura, paleta e tipografia diferentes do repo-modelo e sem paleta Armadaine.

## Arsenal aplicado (referência, decisão, evidência)

- Referência estudada: apache/superset (arsenal, Dados e BI). Decisão sustentada: dashboard como exploração com filtros que cruzam todas as visões, não gráfico solto. Evidência no produto: filtros de faixa, busca, cenário e consumo recalculam mapa, distribuição, ranking, matriz, calculadora e tabela na mesma passada (`src/app.mjs`).
- Referência estudada: c3js/c3 (arsenal, visualização). Decisão sustentada: gráfico como componente sobre escala declarada, com alternativa textual. Evidência: série do SIN em SVG desenhado por código com eixo de 40% a 80% declarado no código e lista textual de pontos ao lado (`src/app.mjs`, visão Série).
- Referência estudada: spiculedata/saiku (arsenal, camada semântica). Decisão sustentada: uma definição de métrica servindo todas as superfícies. Evidência: nível, faixa, variação e custo definidos uma vez em `src/analytics.mjs` e reusados em KPI, mapa, tabela, CSV e resumo.
- Referência estudada: bruin-data/dac (arsenal, painel como código). Decisão sustentada: painel versionado e revisável como código, com dados gerados de fonte única. Evidência: `scripts/export-data.mjs` gera `data/` a partir de `src/data.mjs` e o teste de frescor confere a igualdade.

## Acessibilidade

Cor nunca é o único sinal: faixa, cor de bandeira e não publicado são escritos em texto. Foco visível, alvo de toque de 44px, aria-live no estado, tabela rolável focável, movimento reduzido e cores forçadas tratados em `styles.css` e `elevacao-a11y.css`.
