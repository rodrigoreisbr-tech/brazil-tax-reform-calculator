# Calculadora da Reforma Tributária: regras e fontes (português)

Site estático da GoDataBlue. Simula, ano a ano, quanto uma nota passa a custar com a CBS e o IBS,
por setor e por regime (Lucro Presumido, Lucro Real e Simples Nacional), para quem vende e para quem compra.

## Como rodar

    node tests/engine.test.js     # 32 testes do motor e da planilha, com varredura de 8.928 combinações
    python3 tests/referencia.py   # conferência independente: refaz as contas em Python e compara 6.000 casos com o motor
    node build.js                 # gera dist/ (25 páginas, sitemap e robots)
    SITE=https://outro.dominio node build.js   # troca a URL canônica

`dist/` é só HTML estático, sem dependências. Qualquer servidor de arquivos serve.

## Layout

Só a calculadora fica aberta. Cada seção de conteúdo é um bloco que abre e fecha (`recolher()` em `build.js`), com
título e resumo sempre visíveis (`RESUMOS`). Um link do menu abre a seção de destino. O conteúdo continua no HTML.

## Arquivos

- `src/engine.js`: motor de cálculo (navegador e Node).
- `src/setores.js`: setores, reduções de alíquota e textos das páginas.
- `src/app.js`, `src/style.css`: interface, com abas Mês típico, Total do ano e Mês a mês.
- `src/xlsx.js`: gerador de planilha .xlsx sem dependências (botão Baixar planilha Excel: abas Simulação, Mês a mês e Regras e fontes).
- `build.js`: gera a home e uma página por setor, com SEO e dados estruturados.

## Regras de cálculo e fonte de cada uma

Conferidas em 01/12/2026 no texto oficial (Planalto, TCU, CGIBS, STF e Senado).

| Regra | Fonte |
|---|---|
| CBS e IBS por fora; ICMS, ISS, PIS e COFINS fora da base de 2026 a 2032 | LC 214/2025, art. 12, § 2º, I e V; ADCT, art. 133 |
| 2026: CBS 0,9% e IBS 0,1%, compensados com PIS/COFINS | ADCT, art. 125; LC 214, arts. 343, 346 e 348 |
| 2027: CBS cobrada, PIS e COFINS extintos, IPI a zero (menos ZFM) | ADCT, art. 126 |
| 2027 e 2028: IBS de 0,05% + 0,05% e CBS de referência menos 0,1 ponto, com a redução do setor | ADCT, art. 127; LC 214, arts. 344 e 347 |
| 2029 a 2032: ICMS e ISS em 9/10, 8/10, 7/10 e 6/10; extintos em 2033 | ADCT, arts. 128 e 129 |
| CBS de referência de 2027: 11,3468%, arredondada para 11,3% | TCU, Acórdão 2.933/2026-Plenário, TC 006.529/2026-7, sessão de 28/10/2026 (página do TCU e Nota Técnica 62 da IFI). Arredondamento: LC 214, art. 349, § 14 |
| Sem resolução do Senado até 22/12, vale o cálculo do TCU | LC 214, art. 349, § 2º |
| CBS de 2028 tem cálculo próprio (a calculadora repete a de 2027) | LC 214, art. 354 |
| Medicamentos com alíquota zero por finalidade (Anexo XIV revogado) | LC 214, art. 146, na redação da LC 227/2026 |
| MEI: valores fixos de ICMS, ISS, CBS e IBS por ano | LC 123, Anexo VII, incluído pela LC 214 |
| Cenário padrão de 2033: 27,91% (IBS 18,7%, CBS 9,21% por diferença) | Resolução CGIBS 14, de 29/07/2026 (estimativa, sem valor de alíquota oficial) |
| Cenário de 26,5% (CBS 8,8%, IBS 17,7%) | Secretaria Extraordinária da Reforma Tributária, 2024; a mesma resolução do CGIBS cita os dois números |
| 26,5% é gatilho de revisão, não teto | LC 214, art. 475, § 11 |
| Reduções: 30% (art. 127), 60% (arts. 128 a 142), zero (arts. 125, 143 a 148), imóveis 50% e locação 70% (art. 261), planos de saúde 60% (art. 237), bares 40% (art. 275), hotelaria e parques 40% (art. 281), agências de turismo (art. 289), transporte coletivo 40% (art. 286) | LC 214/2025 e tabela cClassTrib da Receita (V0074) |
| Crédito vedado a quem compra: bares e restaurantes (art. 276), hotelaria e parques (art. 283), planos de saúde (art. 238) | LC 214/2025 |
| Simples: alíquotas e partilha de CBS e IBS por anexo, faixa e ano | LC 123/2006, Anexos I a V, na redação da LC 214/2025 e LC 227/2026 |
| Simples híbrido e opção semestral (setembro e março) | LC 214, art. 41, § 3º; LC 123, art. 13, §§ 9º e 10 |
| Crédito do cliente de empresa do Simples | LC 214, art. 47, § 9º |
| ICMS fora da base do PIS/COFINS; ISS fora por opção na tela | STF, Tema 69 (RE 574.706, transitado em julgado em 09/09/2021) e Tema 118 (RE 592.616, julgado em 21/10/2026, sem modulação definida) |

## Referências no site

A seção "De onde vem cada número" (`REFERENCIAS` em `build.js`) lista 33 regras, cada uma com link para a fonte oficial:
Planalto, TCU, Senado (Agência e IFI), Comitê Gestor do IBS, Ministério da Fazenda, STF, Sefaz-SP, Prefeitura de São Paulo
e Receita Federal. O site não cita blog, escritório nem portal privado. Ao mudar um número no motor, atualizar a linha
correspondente. O rodapé e o painel de resultado trazem o aviso de que a simulação é informativa e de que a GoDataBlue
não se responsabiliza pelo uso.

## Pontos sem lei, e como a calculadora trata cada um

| Ponto | Padrão e fonte oficial | Opção na tela |
|---|---|---|
| CBS e IBS na base do ICMS e do ISS a partir de 2027 | Dentro da base. Sefaz-SP, Respostas à Consulta 32.931/2025 e 33.083/2026; Secretaria da Fazenda do Município de São Paulo, comunicado de 04/11/2026 | Calcular sem a CBS e o IBS na base |
| Alíquotas de 2029 em diante | Estimativa do Comitê Gestor do IBS (Resolução 14/2026): 27,91% | Cenário de 26,5% (Fazenda), de 30% ou alíquotas digitadas |
| CBS de 2027 e 2028 | 11,3% do TCU, que vale por lei se o Senado não fixar até 22/12 (LC 214, art. 349, § 2º) | Campo editável |
| ISS na base do PIS/COFINS de hoje | Dentro (prática atual, STF ainda sem modulação do Tema 118) | Tirar o ISS da base |

A calculadora original do financeiro calcula o ISS sem a CBS e o IBS na base. Isso equivale à opção, não ao padrão.

## Auditoria ponto a ponto (01/12/2026)

Cada conta do motor foi relida contra a regra oficial e refeita em `tests/referencia.py`, um segundo programa escrito
do zero em Python, com as tabelas do Simples extraídas do texto da LC 214 (`tests/simples_lei.json`). Em 6.000 casos
sorteados (todos os regimes, anexos, faixas, setores, cenários e opções) a maior diferença foi zero.

Achados e correções:
- Crédito de ICMS das compras de quem vende: era `compra x alíquota`. Como a compra é informada sem tributos e o ICMS é
  por dentro, o certo é `compra x alíquota / (1 - alíquota)`, com CBS e IBS na base a partir de 2027.
- "A recolher" de hoje era travado em zero e os anos seguintes não. Agora os dois mostram saldo credor quando houver.
- IBS de 2029 a 2032: a lei não diz 10%, 20%, 30% e 40%. Manda o Senado fixar a alíquota de cada ano para repor a queda
  do ICMS e do ISS (LC 214, arts. 361 a 363). A proporção é estimativa da calculadora e o site passou a dizer isso.

Conferidos sem alteração: valor líquido, PIS/COFINS de hoje, ICMS e ISS por dentro, CBS e IBS por fora com redução e
dedução, alíquotas de 2027 e 2028, queda do ICMS/ISS, base do ICMS/ISS com CBS e IBS, créditos de quem compra, alíquota
efetiva e partilha do Simples, teto de 5% do ISS, 6ª faixa, híbrido e soma anual.

No híbrido, a base da CBS e do IBS é o preço sem os dois tributos, sem tirar o ICMS ou o ISS que está dentro do DAS.
É o mesmo critério da base do Simples na calculadora da Receita (exemplo `baseSN` da documentação oficial).

## Compra e venda

A nota é a mesma para quem vende e para quem compra. Por isso a tela tem uma visão só, a de quem fatura (a opção
"Minha compra" saiu em 01/12/2026). Para simular uma compra, informar os dados do fornecedor e escolher o regime de
quem compra no campo "Regime do cliente" (`compradorRegime` no motor), que define o custo depois dos créditos:

| Regime de quem compra | Crédito hoje | Crédito de 2027 em diante |
|---|---|---|
| Lucro Real | PIS/COFINS de 9,25% sobre a compra sem o ICMS (Lei 10.833, art. 3º) e ICMS da mercadoria (LC 87, art. 20) | CBS e IBS, mais o ICMS até 2032 |
| Lucro Presumido | ICMS da mercadoria | CBS e IBS, mais o ICMS até 2032 |
| Simples híbrido | nenhum | CBS e IBS |
| Simples por dentro do DAS, MEI, consumidor final | nenhum | nenhum |

Na compra de fornecedor do Simples, o crédito de ICMS é limitado ao ICMS pago no DAS (LC 123, art. 23, § 1º).
Com todos os créditos, o custo de um comprador do Lucro Real que compra de fornecedor do Lucro Real é igual ao valor
líquido em todos os anos: a reforma é neutra para ele. Até 01/12/2026 a tela ignorava os créditos de hoje e mostrava
uma queda de custo que não existia nesse caso.

## Limitações removidas em 01/12/2026

- Deduções da base de CBS e IBS por setor: redutores de imóveis (arts. 257 a 259), redutor da locação residencial
  (art. 260), indenizações dos planos de saúde (art. 235), repasses das agências de turismo (art. 289) e gorjeta (art. 274).
- Teto de 5% do ISS na 5ª faixa dos Anexos III e IV do Simples, pela fórmula da nota de cada anexo.
- Simples acima de R$ 3,6 milhões: ICMS ou ISS e IBS calculados fora do DAS (LC 123, art. 13-A).

Escolhas de simulação (não são regra): valor líquido mantido em todos os anos, preço recalculado no Simples para
preservar o líquido e créditos de compras com alíquota cheia.

Não entram, por dependerem de dados por operação ou por produto que uma página de simulação não tem: serviços
financeiros, combustíveis (alíquotas por unidade ainda não fixadas), cooperativas, Zona Franca de Manaus e Imposto
Seletivo. A página encaminha esses casos para a Calculadora de Tributos da Receita Federal.

## Cuidado ao reler a lei

O texto da LC 214 no Planalto mantém versões antigas de alguns artigos sem riscar (o art. 146 aparece duas vezes).
Antes de usar um artigo, procurar todas as ocorrências e ficar com a que traz "Redação dada pela Lei Complementar nº 227".

## Quando atualizar

- Resolução do Senado fixando a CBS de 2027: ajustar `CENARIOS` em `src/engine.js` e a pergunta sobre alíquotas em `build.js`.
- Nova versão da tabela cClassTrib da Receita: conferir `src/setores.js`.
- Trocar `ATUALIZADO` e `BASE_RFB` em `build.js` e gerar de novo.
