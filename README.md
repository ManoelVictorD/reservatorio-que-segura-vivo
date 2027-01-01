# Reservatório Que Segura Vivo

Dashboard BI completo nível hard da bandeira tarifária e dos reservatórios: a bandeira verde de janeiro/2027 segura o ano inteiro, ou o cenário seco traz a amarela de volta?

**Demo:** https://manoelvictord.github.io/reservatorio-que-segura-vivo/

## A dor

A bandeira verde de janeiro vira manchete sem mostrar o nível por subsistema, a projeção do ano e o cenário seco que traz a amarela de volta. Quem orça energia de 2027 com a notícia do mês erra o ano inteiro.

Fonte e data: Aneel, 23/12/2026, bandeira verde em janeiro/2027, quarto mês sem adicional; ONS, 23/12/2026, reservatórios do SIN em 61,5% contra 45,9% um ano antes; CCEE, 28/12/2026, projeção central verde em 2027 e cenário seco com amarela em outubro e novembro.

## O que faz

Cinco visões com narrativa: panorama com KPIs com variação, mapa esquemático, distribuição por faixa e ranking de subsistemas; série do SIN em 2026 com pico de 72,3% e mínimo do semestre de 57,4%; cenários de 2027 mês a mês de quatro fontes; calculadora de custo por bandeira e por cenário no seu consumo, tabela ordenável e exportável e consulta local das suas unidades em CSV; metodologia, qualidade e frescor. Filtros de faixa, busca, cenário e consumo cruzam mapa, gráficos, matriz e tabela. Mês ou valor que a fonte não publica entra como não publicado, nunca zero inventado. Projeção é rotulada como projeção, e a hipótese do Banco Central é rotulada como hipótese, não previsão.

## Como usar

Abra a demo, escolha o cenário e o consumo mensal, clique em um subsistema para detalhar e exporte a tabela para a reunião de orçamento. Para várias unidades, cole um CSV `unidade;consumo_kwh` na consulta local: a conta roda só no navegador.

## Limites honestos

Não é previsão hidrológica e não substitui a bandeira oficial da Aneel, definida mês a mês. Custo de bandeira sem tributos, que variam por estado e distribuidora. Ano anterior publicado só para SIN e Sudeste/Centro-Oeste; nos demais subsistemas, não publicado.

Ferramenta educativa e gratuita, sem vínculo com órgão público ou empresa citada. Não coleta dados, não pede senha e não substitui orientação profissional do caso concreto. Fatos conferidos em 01/01/2027; frescor dos dados até 31/01/2027, com gate que falha ao vencer.

## Segurança

Baseline de segurança do programa aplicada integralmente: CSP restritiva, sem innerHTML com dado externo, testes unitários, de integração, fuzz, mutação, gate visual com console silencioso e axe, CodeQL, Semgrep, gitleaks, trufflehog, Scorecard, SBOM e proteção da branch main com checks obrigatórios. Modelo de ameaças em `THREAT-MODEL.md`.

Tripwire de deteccao (A49): https://canarytokens.com/stuff/articles/0joxss7ju8391dln5wujqofsg/post.jsp

## Licença

MIT. Autor: Manoel Victor Duarte.

Matriz de testes: docs/MATRIZ-TESTES.md
