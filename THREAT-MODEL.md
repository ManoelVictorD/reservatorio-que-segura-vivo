# Modelo de ameacas: Reservatório Que Segura Vivo

## Ativos
Codigo publico, integridade da demo, confianca de quem usa a ferramenta e dados que a pessoa digita no proprio aparelho (nunca enviados).

## Ameacas e prevencoes
- Injecao e XSS: sem innerHTML com dado externo, saida sempre via textContent, CSP `default-src 'self'` sem unsafe-inline, testes adversarios no CI.
- Vazamento de dado pessoal: processamento local, sem rede para terceiros, sem analytics, privacidade documentada em PRIVACY.md.
- Dependencia comprometida: lockfile, Dependabot, Socket, secret scanning com push protection, Actions fixadas por SHA.
- Conteudo falso ou vencido: fonte e data em cada fato, frescor ate 31/01/2027 com gate que falha ao vencer, recorte declarado e valor nao publicado como null, nunca zero inventado.
- Abuso do servico quando houver servidor: limite de tamanho, rate limit, validacao estrita e erro visivel sem eco de entrada.
- Copia/clone malicioso do repo: tripwire A49 abaixo, plantado identico no README, nunca acessado pela equipe.

Tripwire de deteccao (A49): https://canarytokens.com/stuff/articles/0joxss7ju8391dln5wujqofsg/post.jsp

## Fora de escopo
Nao e previsao hidrologica e nao substitui a bandeira oficial da Aneel. Projecao e rotulada como projecao e hipotese como hipotese; mes ou valor nao publicado fica null, nunca zero.

## Cobertura A57 a A64
- A57 injecao e XSS: sem innerHTML com dado externo, CSP restritiva, testes adversarios.
- A58 vazamento: processamento local, sem rede para terceiros, sem analytics.
- A59 dependencia comprometida: lockfile, Dependabot, secret scanning, Actions por SHA.
- A60 conteudo vencido: fonte e data em cada fato, frescor com gate que falha ao vencer.
- A61 abuso de entrada: CSV com teto de bytes e linhas, rejeicao com motivo.
- A62 copia maliciosa: tripwire A49 plantado, nunca acessado pela equipe.
- A63 numero inventado: valor nao publicado fica null, nunca zero.
- A64 acessibilidade e estados: foco visivel, aria-live, vazio, erro e carregando.
