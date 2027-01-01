# Testes adversariais

- Custo enganoso: cenário com mês não publicado nunca soma esse mês como verde; o total declara quantos meses ficaram fora da conta.
- Número inventado: ano anterior, capacidade, ENA e projeção não publicados aparecem como texto, nunca zero; zero só no adicional publicado da bandeira verde.
- CSV hostil: fórmula em célula exportada é neutralizada; CSV do visitante acima dos tetos, com consumo inválido ou linha repetida é rejeitado por linha com motivo.
- Busca e filtro com entrada estranha: fuzz de filtro só devolve subconjunto válido ou `RangeError` nomeado.
- XSS: interface só com `textContent` e `createElement`, CSP com `connect-src 'none'` e console zero.
- Servidor local: host externo, origem externa, symlink para fora e irmão com mesmo prefixo de caminho são recusados.
