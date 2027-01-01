# Runbook: Reservatório Que Segura Vivo

Painel estático da bandeira tarifária e dos reservatórios, recorte de 01/01/2027 com frescor até 31/01/2027.

## Atualizar o recorte (todo mês, ao sair a bandeira)

1. Confirmar a bandeira do mês no canal oficial da Aneel e o nível por subsistema nos dados abertos do ONS, anotando fonte e data de cada número.
2. Editar só `src/data.mjs`: nível, ano anterior, série, cenários e marcos. Valor não publicado entra como null.
3. Rodar `node scripts/export-data.mjs` para regenerar `data/` e conferir o diff.
4. Rodar a suíte completa e os gates visuais antes do push. O gate de frescor reprova recorte vencido no CI.
5. Atualizar `FRESCOR` para a nova coleta e validade até a próxima definição de bandeira.

## Incidentes

- Número errado no ar: corrigir na fonte única, regenerar `data/`, teste de regressão com o valor certo e novo push. Nunca corrigir só o HTML.
- Pages fora: conferir workflow de Pages e uptime; o conteúdo é estático e o rollback é o commit anterior.
- Dependência ou action comprometida: seguir INCIDENT-RESPONSE.md, rotacionar o que o job alcançava e registrar.
- Suspeita de cópia maliciosa: o tripwire A49 plantado no README e no THREAT-MODEL avisa por e-mail; nunca acessar a URL do canário.

## Rollback

Reverter para o commit anterior pelo fluxo de push do programa e conferir Pages e CI no HEAD restaurado.
