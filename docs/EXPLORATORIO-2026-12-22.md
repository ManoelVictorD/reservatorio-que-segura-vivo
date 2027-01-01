# Sessão exploratória charter: 01/01/2027

Sessão executada no nascimento para fechar a camada exploratória da matriz de testes. Três charters com sondas executáveis, cada sonda travada em teste permanente. Limite honesto: automação e leitura de código, sem participante externo.

## Charter 1: entrada hostil no cruzamento local

Sondas: fórmula como unidade, coluna extra, consumo fora da faixa, fórmula de planilha nos prefixos `=`, `+`, `-` e `@` no CSV exportado, marcação na busca, CSV nos tetos de linhas e bytes. Resultado: linha hostil rejeitada com motivo, fórmula neutralizada, busca hostil retorna vazio sem exceção.

## Charter 2: recorte que não pode mentir

Sondas: mês não publicado somado como verde, valor nulo formatado como zero, cenário corrompido, subsistema sem fonte, determinismo do CSV e do resumo contra snapshot. Resultado: custo soma só meses detalhados e declara os fora da conta; não publicado aparece como texto; validação aponta o registro corrompido.

## Charter 3: casca offline e tela pequena

Sondas: service worker em ambiente simulado, manifesto e ícones, alvo de 44px, breakpoint móvel, movimento reduzido, um único `h1`, link de pular, controle sem rótulo. Resultado: precache e limpeza de cache velho corretos, controles com nome acessível.

## Achados

Nenhum defeito novo nas sondas; comportamento correto travado por teste permanente no CI.
