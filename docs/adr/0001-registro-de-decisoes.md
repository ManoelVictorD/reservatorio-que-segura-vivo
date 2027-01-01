# ADR 0001: registro de decisões

## Contexto

Dashboard BI da bandeira tarifária e dos reservatórios do SIN, com recorte datado e fontes oficiais e de projeção misturadas na mesma tela.

## Decisões

1. Subsistema é a unidade do dado, com nível, ano anterior, capacidade, ENA e projeção como campos separados, cada um podendo ser não publicado.
2. Projeção nunca vira fato: cenário carrega fonte, data e nota; hipótese do Banco Central é rotulada como hipótese.
3. Não publicado é null em todo o sistema e vazio no CSV, nunca zero. Zero só onde a fonte publica zero, como o adicional da bandeira verde.
4. Custo de cenário soma só meses detalhados e declara os meses fora da conta.
5. Dados em fonte única `src/data.mjs`, artefatos em `data/` gerados por script e conferidos por teste.
6. Site estático sem rede, cálculo local, CSP restritiva e sem innerHTML com dado externo.
