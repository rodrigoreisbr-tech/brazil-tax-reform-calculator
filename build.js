// Gera o site estático em dist/. Uso: node build.js  (SITE=https://dominio para trocar a URL canônica)
const fs = require('fs');
const path = require('path');
const RTC = require('./src/engine.js');
const SETORES = require('./src/setores.js');

const SITE = (process.env.SITE || 'https://reformatributaria.godatablue.com').replace(/\/$/, '');
const ATUALIZADO = '01/12/2026';
const ATUALIZADO_ISO = '2026-12-01';
const BASE_RFB = 'versão V0074, de 26/11/2026';
const REF = RTC.CENARIOS.cgibs;
const DIST = path.join(__dirname, 'dist');

const css = fs.readFileSync('src/style.css', 'utf8').replace(/\s*\n\s*/g, '').replace(/\s*([{};,])\s*/g, '$1');
const engine = fs.readFileSync('src/engine.js', 'utf8');
const app = fs.readFileSync('src/app.js', 'utf8');
const xlsx = fs.readFileSync('src/xlsx.js', 'utf8');
const brl = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const pct = (v, d = 2) => (v * 100).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }) + '%';
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const SOMA33 = pct((REF.cbs29 + REF.ibs) / 100);
const curto = s => s.curto || s.nome;
const minus = t => t.charAt(0).toLowerCase() + t.slice(1);
const efetiva2033 = s => (REF.cbs29 + REF.ibs) / 100 * (1 - s.red / 100);

function exemplo(s) {
  return RTC.calcular({ valor: 10000, natureza: s.n === 'm' ? 'mercadoria' : 'servico', regime: 'presumido',
    iss: s.aliq != null ? s.aliq : 5, icms: s.aliq != null ? s.aliq : 18, reducao: s.red,
    cbs27: REF.cbs27, cbs29: REF.cbs29, ibs: REF.ibs, compradorCredita: !s.semCredito });
  // o exemplo mostra os dois públicos: total da nota (consumidor) e custo com crédito (empresa)
}

const P = 'https://www.planalto.gov.br/ccivil_03/';
const F = {
  ec132: ['Emenda Constitucional 132/2023 (ADCT)', P + 'constituicao/emendas/emc/emc132.htm'],
  lc214: ['Lei Complementar 214/2025', P + 'leis/lcp/lcp214.htm'],
  lc227: ['Lei Complementar 227/2026', P + 'leis/lcp/Lcp227.htm'],
  lc123: ['Lei Complementar 123/2006', P + 'leis/lcp/lcp123.htm'],
  lc116: ['Lei Complementar 116/2003', P + 'leis/lcp/lcp116.htm'],
  lc87: ['Lei Complementar 87/1996', P + 'leis/lcp/lcp87.htm'],
  l9715: ['Lei 9.715/1998', P + 'leis/l9715.htm'],
  l9718: ['Lei 9.718/1998', P + 'leis/l9718.htm'],
  l10637: ['Lei 10.637/2002', P + 'leis/2002/l10637.htm'],
  l10833: ['Lei 10.833/2003', P + 'leis/2003/l10.833.htm'],
  tcu: ['Tribunal de Contas da União, cálculo da CBS de 2027 (TC 006.529/2026-7)', 'https://sites.tcu.gov.br/reforma-tributaria/visao-cbs-2027.html'],
  ifi: ['Instituição Fiscal Independente do Senado, Nota Técnica 62', 'https://www12.senado.leg.br/ifi/pdf/nt62_nov2026_cbs.pdf'],
  senado: ['Agência Senado, 28/10/2026', 'https://www12.senado.leg.br/noticias/materias/2026/10/28/reforma-tributaria-tcu-calcula-aliquota-da-cbs-em-11-3-para-2027'],
  cgibs: ['Comitê Gestor do IBS, Resolução 14, de 29/07/2026', 'https://www.cgibs.gov.br/upload/arquivos/202607/31144942-resoluc-ao-cgibs-n-14-de-29-de-julho-de-2026-proposta-percentual-ibs-cgibs-2027.pdf'],
  mf: ['Ministério da Fazenda, apresentação de 24/04/2024', 'https://www.gov.br/fazenda/pt-br/acesso-a-informacao/acoes-e-programas/reforma-tributaria/regulamentacao-da-reforma-tributaria/lei-geral-do-ibs-da-cbs-e-do-imposto-seletivo/apresentacoes/2024-04-24_regulamentacao-da-reforma-tributaria.pdf'],
  stf69: ['STF, Tema 69 (RE 574.706)', 'https://portal.stf.jus.br/jurisprudenciaRepercussao/tema.asp?num=69'],
  stf118: ['STF, Tema 118 (RE 592.616), julgado em 21/10/2026', 'https://noticias.stf.jus.br/postsnoticias/stf-decide-que-iss-nao-integra-base-de-calculo-do-pis-e-da-cofins/'],
  sefazsp: ['Sefaz-SP, Resposta à Consulta 33.083/2026', 'https://legislacao.fazenda.sp.gov.br/Paginas/RC33083_2026.aspx'],
  sefazsp2: ['Sefaz-SP, Resposta à Consulta 32.931/2025', 'https://legislacao.fazenda.sp.gov.br/Paginas/RC32931_2025.aspx'],
  pmsp: ['Secretaria da Fazenda do Município de São Paulo, comunicado de 04/11/2026', 'https://notadomilhao.sf.prefeitura.sp.gov.br/noticias/novas-formulas-para-a-determinacao-das-bases-de-calculo-na-nfs-e-a-partir-de-01-01-27/'],
  rfb: ['Receita Federal, tabela de classificação tributária (calculadora-rtc-regime-regular)', 'https://github.com/ReceitaFederal/calculadora-rtc-regime-regular']
};
const fonte = (k, det) => `<a href="${F[k][1]}" rel="noopener">${F[k][0]}</a>${det ? ', ' + det : ''}`;
// [o que a calculadora usa, valor, fontes]
const REFERENCIAS = [
  ['PIS e COFINS de hoje no Lucro Presumido', '0,65% + 3% = 3,65%', fonte('l9715', 'art. 8º, I') + '; ' + fonte('l9718', 'art. 8º')],
  ['PIS e COFINS de hoje no Lucro Real', '1,65% + 7,6% = 9,25%', fonte('l10637', 'art. 2º') + '; ' + fonte('l10833', 'art. 2º')],
  ['ICMS fora da base do PIS e da COFINS', 'regra do cálculo de hoje', fonte('stf69')],
  ['ISS fora da base do PIS e da COFINS', 'opção na tela', fonte('stf118')],
  ['Limites do ISS', '2% a 5%', fonte('lc116', 'arts. 8º e 8º-A')],
  ['Crédito de PIS e COFINS de quem compra hoje (Lucro Real)', '9,25% sobre a compra, sem o ICMS', fonte('l10833', 'art. 3º, I e II, e §§ 1º e 2º, III') + '; ' + fonte('l10637', 'art. 3º')],
  ['Crédito de ICMS de quem compra mercadoria', 'ICMS da nota, para revenda ou insumo', fonte('lc87', 'art. 20')],
  ['Crédito de ICMS na compra de empresa do Simples', 'limitado ao ICMS pago no DAS', fonte('lc123', 'art. 23, § 1º')],
  ['Simples por dentro do DAS não toma crédito', 'nem hoje nem de CBS e IBS', fonte('lc123', 'art. 23') + '; ' + fonte('lc214', 'art. 47, § 9º, I')],
  ['CBS e IBS em 2026', '0,9% e 0,1%, compensados', fonte('ec132', 'art. 125') + '; ' + fonte('lc214', 'arts. 343, 346 e 348')],
  ['Fim do PIS e da COFINS e IPI a zero', 'a partir de 2027', fonte('ec132', 'art. 126')],
  ['IBS em 2027 e 2028', '0,05% estadual + 0,05% municipal', fonte('ec132', 'art. 127') + '; ' + fonte('lc214', 'art. 344')],
  ['CBS em 2027 e 2028', 'referência menos 0,1 ponto', fonte('ec132', 'art. 127, parágrafo único') + '; ' + fonte('lc214', 'art. 347')],
  ['Redução do ICMS e do ISS', '90%, 80%, 70% e 60% de 2029 a 2032; extinção em 2033', fonte('ec132', 'arts. 128 e 129')],
  ['ICMS, ISS, PIS e COFINS fora da base da CBS e do IBS', '2026 a 2032', fonte('lc214', 'art. 12, § 2º, V') + '; ' + fonte('ec132', 'art. 133')],
  ['CBS e IBS dentro da base do ICMS', 'padrão a partir de 2027', fonte('sefazsp') + '; ' + fonte('sefazsp2')],
  ['CBS e IBS dentro da base do ISS', 'padrão a partir de 2027', fonte('pmsp')],
  ['Alíquota de referência da CBS em 2027', '11,3468%, arredondada para 11,3%', fonte('tcu') + '; Acórdão 2.933/2026-Plenário citado em ' + fonte('ifi') + '; arredondamento: ' + fonte('lc214', 'art. 349, § 14')],
  ['Fixação pelo Senado e regra de 22 de dezembro', 'vale o cálculo do TCU até a resolução', fonte('lc214', 'art. 349, §§ 1º e 2º') + '; ' + fonte('senado')],
  ['CBS de 2028', 'cálculo próprio; a calculadora repete 2027', fonte('lc214', 'art. 354')],
  ['IBS de 2029 a 2032', 'estimado em 10%, 20%, 30% e 40% da alíquota de 2033', fonte('lc214', 'arts. 361 a 363: alíquota de cada ano fixada para repor a queda do ICMS e do ISS') + '; ' + fonte('ec132', 'art. 130')],
  ['Cenário padrão para 2033', '27,91% no total, IBS de 18,7%, CBS de 9,21% por diferença', fonte('cgibs')],
  ['Cenário de 26,5% para 2033', 'CBS de 8,8% e IBS de 17,7%', fonte('mf')],
  ['Gatilho de revisão das alíquotas', '26,5%', fonte('lc214', 'art. 475, § 11')],
  ['Redução de 30%', 'profissões regulamentadas', fonte('lc214', 'art. 127')],
  ['Redução de 60%', 'saúde, educação, medicamentos, alimentos, higiene, agro, cultura, esporte', fonte('lc214', 'arts. 128 a 142')],
  ['Alíquota zero', 'cesta básica, hortifrúti e ovos, medicamentos e dispositivos listados', fonte('lc214', 'arts. 125 e 143 a 148')],
  ['Redução de 60% em planos de saúde', 'crédito vedado a quem contrata', fonte('lc214', 'arts. 235, 237 e 238')],
  ['Imóveis', 'redução de 50%, locação 70%, redutores de base', fonte('lc214', 'arts. 257 a 261')],
  ['Bares e restaurantes', 'redução de 40%, gorjeta fora da base, crédito vedado a quem compra', fonte('lc214', 'arts. 273 a 276')],
  ['Hotelaria e parques', 'redução de 40%, crédito vedado a quem compra', fonte('lc214', 'arts. 277 a 283')],
  ['Transporte coletivo e agências de turismo', 'redução de 40%', fonte('lc214', 'arts. 284 a 291')],
  ['Classificação tributária de cada setor', 'códigos cClassTrib', fonte('rfb', BASE_RFB)],
  ['Simples Nacional: alíquotas, partilha de CBS e IBS e teto de 5% do ISS', 'Anexos I a V', fonte('lc123', 'Anexos I a V, na redação da LC 214/2025 e da LC 227/2026')],
  ['Simples acima de R$ 3,6 milhões', 'ICMS, ISS e IBS fora do DAS', fonte('lc123', 'art. 13-A')],
  ['Simples híbrido e opção semestral', 'setembro e março', fonte('lc214', 'art. 41, § 3º') + '; ' + fonte('lc123', 'art. 13, §§ 9º e 10')],
  ['Crédito de quem compra de empresa do Simples', 'valor pago no DAS', fonte('lc214', 'art. 47, § 9º')],
  ['MEI', 'valores fixos por ano', fonte('lc123', 'Anexo VII')]
];

const AVISO = 'Simulação de caráter informativo e educativo. Não é consultoria tributária, contábil ou jurídica e não substitui a análise de um profissional habilitado nem os sistemas oficiais. As alíquotas de 2029 em diante são estimativas e as regras podem mudar. A GoDataBlue não garante a exatidão dos resultados para um caso concreto e não se responsabiliza por decisões, perdas ou danos decorrentes do uso da ferramenta. Ferramenta independente, sem vínculo com a Receita Federal, o Comitê Gestor do IBS ou qualquer órgão público.';
const REGRAS = [
  '1. Valor líquido = nota de hoje menos PIS/COFINS (3,65% no Lucro Presumido, 9,25% no Lucro Real) e menos ISS ou ICMS. O ICMS fica fora da base do PIS/COFINS. O ISS fica dentro, salvo se a opção do Tema 118 estiver marcada.',
  '2. O valor líquido é mantido em todos os anos, para isolar o efeito da reforma.',
  '3. CBS e IBS são calculados por fora, sobre o valor líquido menos as deduções legais do setor, com a redução de alíquota do setor.',
  '4. Em 2027 e 2028 a CBS é a referência menos 0,1 ponto e o IBS é de 0,1%. De 2029 a 2032 a alíquota do IBS de cada ano ainda será fixada pelo Senado, para repor a queda do ICMS e do ISS (LC 214/2025, arts. 361 a 363). A calculadora estima esse valor em 10%, 20%, 30% e 40% da alíquota de 2033. Em 2033 vale a alíquota inteira.',
  '5. ICMS e ISS continuam por dentro: 100% da alíquota em 2027 e 2028, 90%, 80%, 70% e 60% de 2029 a 2032 e extinção em 2033. A partir de 2027 incidem também sobre a CBS e o IBS, salvo se a opção contrária estiver marcada.',
  '6. Total da nota = valor líquido + ICMS ou ISS + CBS + IBS. Custo de quem compra = total da nota menos os créditos do regime dele: hoje, PIS e COFINS de 9,25% no Lucro Real (sobre a compra sem o ICMS) e ICMS da mercadoria no Lucro Real e no Presumido; a partir de 2027, CBS e IBS no Lucro Real, no Presumido e no Simples híbrido, mais o ICMS até 2032. Simples por dentro do DAS, MEI e consumidor final não tomam crédito.',
  '7. Simples Nacional: alíquotas e partilha dos Anexos I a V da LC 123/2006. Por dentro do DAS, o cliente credita a CBS e o IBS pagos no DAS. No híbrido, CBS e IBS são cobrados por fora e o preço é recalculado para manter o líquido de hoje.',
  '8. Total por ano = soma dos 12 meses informados. O mesmo conjunto de vendas é repetido em cada ano.'
];

// Perguntas organizadas por tema. A seleção veio da pesquisa em pesquisa/perguntas.csv (buscas reais e FAQs de 41 sites).
const FAQ_TEMAS = [
  ['O básico', [
    ['O que é a reforma tributária do consumo?', 'É a troca de cinco tributos sobre o consumo (PIS, COFINS, IPI, ICMS e ISS) por dois tributos de mesma base, a CBS e o IBS, mais o Imposto Seletivo. Foi criada pela Emenda Constitucional 132/2023 e regulamentada pela Lei Complementar 214/2025. Não trata do Imposto de Renda.'],
    ['O que são a CBS e o IBS?', 'A CBS (Contribuição sobre Bens e Serviços) é federal e substitui o PIS e a COFINS. O IBS (Imposto sobre Bens e Serviços) é de estados e municípios e substitui o ICMS e o ISS. Os dois têm a mesma base de cálculo, são cobrados por fora do preço e dão crédito a quem compra para a atividade da empresa.'],
    ['Quais impostos a CBS e o IBS substituem?', 'A CBS substitui o PIS e a COFINS a partir de 2027. O IBS substitui o ICMS e o ISS, aos poucos, de 2029 a 2032, e por completo em 2033. O IPI tem as alíquotas reduzidas a zero em 2027, menos para produtos com industrialização incentivada na Zona Franca de Manaus (ADCT, arts. 126 a 129).'],
    ['O que é IVA dual?', 'É o nome do modelo adotado: um imposto sobre valor agregado dividido em dois, com as mesmas regras. A CBS fica com a União e o IBS com estados e municípios.'],
    ['O que é o Imposto Seletivo?', 'É um imposto federal sobre bens e serviços prejudiciais à saúde ou ao meio ambiente: veículos, embarcações e aeronaves, produtos fumígenos, bebidas alcoólicas, bebidas açucaradas, bens minerais e concursos de prognósticos (LC 214/2025, art. 409). Começa a ser cobrado em 2027. A calculadora não simula o Imposto Seletivo.']
  ]],
  ['Prazos', [
    ['Quando a reforma tributária começa a valer?', '2026 é o ano de teste, com CBS de 0,9% e IBS de 0,1% compensados com o PIS e a COFINS. Em 2027 a CBS passa a ser cobrada de verdade e o PIS e a COFINS deixam de existir. De 2029 a 2032 as alíquotas do ICMS e do ISS caem para 90%, 80%, 70% e 60% do valor atual, enquanto o IBS sobe. Em 2033 o ICMS e o ISS são extintos e ficam só a CBS e o IBS (ADCT, arts. 125 a 129).'],
    ['Preciso recolher CBS e IBS em 2026?', 'Quem cumpre as obrigações acessórias, como destacar os dois tributos nos documentos fiscais, fica dispensado do recolhimento em 2026 (LC 214/2025, art. 348, § 1º). Para quem recolhe, o valor é compensado com o PIS e a COFINS do mesmo período. As alíquotas de teste não se aplicam às empresas do Simples Nacional.'],
    ['O que muda em 2027?', 'A CBS passa a ser cobrada com a alíquota de referência menos 0,1 ponto, o PIS e a COFINS são extintos, o IPI vai a zero para a maior parte dos produtos, o Imposto Seletivo começa e o IBS segue em 0,1%. O ICMS e o ISS continuam inteiros até 2028.'],
    ['A reforma tributária vai ser adiada?', 'As datas estão na Constituição (ADCT, arts. 125 a 129). Mudar o calendário exigiria nova emenda constitucional. Até 01/12/2026 não houve alteração.']
  ]],
  ['Alíquotas', [
    ['Qual é a alíquota da CBS e do IBS?', 'O Tribunal de Contas da União calculou a alíquota de referência da CBS de 2027 em 11,3468%, arredondada para 11,3% como manda a lei (Acórdão 2.933/2026-Plenário, processo TC 006.529/2026-7, sessão de 28/10/2026). A fixação cabe ao Senado, por resolução. Até 01/12/2026 não havia registro de votação nas páginas do Senado. Pela LC 214/2025 (art. 349, § 2º), se a resolução não sair até 22 de dezembro, vale o cálculo do TCU até o Senado fixar a alíquota. A de 2028 terá cálculo próprio (art. 354): a calculadora repete a de 2027 até ele sair. Em 2027 e 2028 a CBS é cobrada 0,1 ponto abaixo da referência e o IBS é de 0,1%, metade estadual e metade municipal (arts. 344 e 347). A alíquota de referência do IBS só será fixada para 2029. Para 2033 não há alíquota oficial: o Ministério da Fazenda trabalhou com 26,5% (CBS de 8,8% e IBS de 17,7%) e o Comitê Gestor do IBS, na Resolução 14/2026, com 27,91% (IBS de 18,7%).'],
    ['A alíquota vai ser de 26,5% ou de 28%?', 'Nenhum dos dois números é oficial. São estimativas para 2033. A LC 214/2025 (art. 475, § 11) usa 26,5% como gatilho: se a soma das alíquotas de referência estimadas passar disso, o Poder Executivo deve enviar ao Congresso um projeto de lei complementar com medidas para reduzir o percentual. Não é um teto automático.'],
    ['Quais setores têm alíquota reduzida?', 'Profissões regulamentadas têm redução de 30%. Bares, restaurantes, hotelaria, parques, agências de turismo e transporte coletivo de passageiros têm 40%. Operações com imóveis têm 50% e locação, 70% (art. 261). Saúde, educação, medicamentos, alimentos do Anexo VII, higiene, agronegócio, cultura e esporte têm 60%. Cesta básica, hortifrúti e ovos têm alíquota zero.']
  ]],
  ['Preço e contratos', [
    ['A reforma vai aumentar os impostos?', 'O desenho da reforma é de neutralidade: as alíquotas de referência são calculadas para que a arrecadação da CBS e do IBS seja equivalente à dos tributos extintos (ADCT, art. 130). No total, a carga não deveria subir. Para cada empresa, o efeito muda conforme o setor, o regime e o perfil dos clientes. Serviços sem redução de alíquota que vendem para consumidor final tendem a sentir alta. Quem vende para empresas com direito a crédito tende a não sentir.'],
    ['O preço dos meus produtos ou serviços vai aumentar?', 'Depende de para quem a empresa vende. A nota fica maior porque a CBS e o IBS aparecem por fora. Se o cliente é empresa do regime regular, ele credita esse valor e o custo dele costuma cair. A lei veda esse crédito em alguns setores, como bares e restaurantes, hotelaria e planos de saúde. Se o cliente é consumidor final, é do Simples sem crédito ou é isento, vale o total da nota, e o efeito depende da alíquota do setor.'],
    ['Quem paga a CBS e o IBS?', 'Quem recolhe é o fornecedor, que é o contribuinte (LC 214/2025, art. 21). O valor vem destacado na nota e é cobrado de quem compra. A empresa do regime regular que compra para a atividade recupera esse valor como crédito. Quem arca de fato é o consumidor final.'],
    ['Como formar o preço com a CBS e o IBS?', 'O caminho é separar o preço líquido, que é a remuneração da empresa sem tributos sobre o consumo, e somar os tributos de cada ano. A calculadora faz essa conta: informa o valor da nota de hoje, mostra o valor líquido e projeta a nota de 2027 a 2033 mantendo esse líquido.'],
    ['Como ficam os contratos de longo prazo já assinados?', 'Para contratos com a administração pública, a lei prevê o reequilíbrio econômico-financeiro quando a mudança de carga for comprovada (LC 214/2025, art. 374). Para contratos privados, não há regra automática: eles seguem a legislação específica e o que as partes combinarem (art. 373, § 2º). Vale revisar as cláusulas de preço e de tributos antes de 2027.']
  ]],
  ['Crédito', [
    ['Como funciona o crédito da CBS e do IBS?', 'A empresa do regime regular credita a CBS e o IBS das compras de bens e serviços usados na atividade, quando o tributo da operação anterior foi pago. Ficam de fora os itens de uso ou consumo pessoal (LC 214/2025, arts. 47 e 57). Os créditos de CBS e de IBS são controlados separadamente.'],
    ['Folha de pagamento gera crédito?', 'Não. O crédito nasce de compras de bens e serviços tributados pela CBS e pelo IBS, e o trabalho com vínculo de emprego não é tributado por eles (LC 214/2025, art. 6º, I). Por isso empresas com muita folha e poucas compras, como as de serviços, têm menos crédito a abater.'],
    ['Em quais casos quem compra não toma crédito?', 'Em bares e restaurantes (art. 276), hotelaria e parques (art. 283) e planos de saúde (art. 238), a lei veda o crédito de quem compra. Também não há crédito cheio na compra de empresa do Simples que recolhe por dentro do DAS: o crédito é limitado ao que foi pago no Simples (art. 47, § 9º).'],
    ['O que acontece com os créditos de PIS e COFINS que sobrarem?', 'Continuam válidos. Podem ser compensados com a CBS, ressarcidos em dinheiro ou compensados com outros tributos federais, nas condições da lei (LC 214/2025, art. 378).']
  ]],
  ['Cálculo', [
    ['Como calcular a CBS e o IBS na nota fiscal?', 'Passo 1: achar a base, que é o valor da operação sem a CBS, o IBS, o ICMS, o ISS, o PIS e a COFINS (LC 214/2025, art. 12). Passo 2: aplicar a alíquota do ano, com a redução do setor quando houver. Passo 3: somar o resultado ao preço. Exemplo com uma base de R$ 1.000,00 em 2027, sem redução: CBS de 11,2% dá R$ 112,00 e IBS de 0,1% dá R$ 1,00.'],
    ['O que significa imposto por fora?', 'Hoje o ICMS, o ISS, o PIS e a COFINS estão embutidos no preço: o imposto incide sobre um valor que já inclui o próprio imposto. A CBS e o IBS são calculados sobre o valor da operação sem eles mesmos e somados ao final, como um item separado da nota.'],
    ['O ICMS e o ISS entram na base de cálculo da CBS e do IBS?', 'Não. De 2026 a 2032, o ICMS, o ISS, o PIS e a COFINS não integram a base de cálculo da CBS e do IBS (art. 12, § 2º, V, da Lei Complementar 214/2025, e art. 133 do ADCT). A calculadora parte do valor líquido, sem tributos, para calcular os dois.'],
    ['A CBS e o IBS entram na base de cálculo do ICMS e do ISS?', 'Não há lei complementar que trate do assunto. A Secretaria da Fazenda de São Paulo respondeu, nas Respostas à Consulta 32.931/2025 e 33.083/2026, que a CBS e o IBS integram a base do ICMS quando efetivamente exigíveis, ou seja, a partir de 2027 e não em 2026. A Secretaria da Fazenda do Município de São Paulo divulgou em 04/11/2026 a fórmula da nota de serviço com os dois na base do ISS a partir de 01/01/2027. A calculadora segue essa posição por padrão e traz a opção de calcular sem a CBS e o IBS na base, para quem adota entendimento diferente.']
  ]],
  ['Simples Nacional e MEI', [
    ['Como fica o Simples Nacional?', 'O Simples continua, com a mesma guia única (DAS) e as mesmas alíquotas nominais até a 5ª faixa. A LC 214/2025 trouxe novas tabelas de partilha: a fatia que hoje é PIS e COFINS vira CBS em 2027 e a fatia de ICMS ou ISS vira IBS aos poucos até 2033. A empresa pode manter a CBS e o IBS dentro do DAS ou optar por recolher os dois pelo regime regular, o chamado Simples híbrido (LC 123/2006, art. 13, § 9º). Por dentro do DAS, o cliente do regime regular credita só o valor pago no Simples (LC 214/2025, art. 47, § 9º). No híbrido, credita o valor cheio destacado na nota.'],
    ['O Simples híbrido vale a pena?', 'Depende de quem são os clientes. Para quem vende a empresas do regime regular, o híbrido dá crédito cheio ao cliente e permite tomar crédito das compras, o que pode baixar o custo final. Para quem vende a consumidor final, o híbrido encarece a nota sem contrapartida. Na calculadora, selecione Simples Nacional para ver os dois caminhos lado a lado, ano a ano.'],
    ['Quando a empresa do Simples escolhe entre o DAS e o regime regular?', 'A opção vale por semestre, para os períodos iniciados em janeiro e julho, e não pode ser desfeita dentro do semestre. Ela é feita em setembro e em março, os meses anteriores a cada semestre, na forma que o Comitê Gestor do Simples Nacional regulamentar (LC 123/2006, art. 13, § 10, na redação da LC 227/2026).'],
    ['O que muda para o MEI?', 'O MEI continua pagando valor fixo mensal. O Anexo VII da LC 123/2006, incluído pela LC 214/2025, traz a parte dos tributos sobre o consumo: em 2027 e 2028, R$ 1,00 de ICMS, R$ 5,00 de ISS, R$ 0,994 de CBS e R$ 0,006 de IBS. De 2029 a 2032 o ICMS e o ISS diminuem e o IBS aumenta. A partir de 2033 ficam R$ 1,00 de CBS e R$ 2,00 de IBS. A calculadora não simula o MEI porque o valor não depende do faturamento.'],
    ['O que é o nanoempreendedor?', 'É a pessoa física com receita bruta anual abaixo de metade do limite do MEI e que não aderiu ao MEI. Ela não é contribuinte da CBS e do IBS (LC 214/2025, art. 26, IV).']
  ]],
  ['Setores', [
    ['O que muda para prestador de serviço PJ, como TI e consultoria?', 'Serviços sem tratamento diferenciado pagam a alíquota cheia. Quem está no Lucro Presumido troca 3,65% de PIS e COFINS e 2% a 5% de ISS pela CBS e pelo IBS cobrados por fora. Se o cliente é empresa do regime regular, ele credita o valor e o custo dele tende a cair. Quem está no Simples pode ficar no DAS ou optar pelo híbrido.'],
    ['O que muda para médicos e clínicas?', 'Os serviços de saúde do Anexo III da LC 214/2025 têm redução de 60% nas alíquotas (art. 130). Como o paciente não toma crédito, o que conta é o total da nota. A página de saúde traz a simulação pronta.'],
    ['O que muda para advogados, contadores e engenheiros?', 'Dezoito profissões regulamentadas têm redução de 30% (LC 214/2025, art. 127). Para sociedades, a redução exige sócios habilitados, sem sócio pessoa jurídica, sem participação em outra empresa e serviço prestado pelos próprios sócios.'],
    ['Aluguel de imóvel paga CBS e IBS?', 'A empresa que aluga imóveis paga, com redução de 70% nas alíquotas e redutor de R$ 600,00 por mês por imóvel residencial (LC 214/2025, arts. 260 e 261). A pessoa física só vira contribuinte se, no ano anterior, recebeu mais de R$ 240.000,00 de aluguel e tinha mais de três imóveis alugados (art. 251, § 1º, I).'],
    ['O que muda para o produtor rural?', 'O produtor com receita anual abaixo de R$ 3,6 milhões não é contribuinte, mas pode optar por ser (LC 214/2025, arts. 164 e 165). A empresa do regime regular que compra dele toma crédito presumido (art. 168). Produtos agropecuários in natura e insumos do Anexo IX têm redução de 60%.'],
    ['O que muda para bares e restaurantes?', 'Há regime específico com redução de 40%. A gorjeta de até 15% repassada ao empregado e o valor retido por aplicativos de entrega ficam fora da base. Quem compra a refeição não toma crédito (LC 214/2025, arts. 273 a 276).'],
    ['O que muda para transportadoras?', 'O transporte de cargas segue a regra geral, com alíquota cheia e crédito para quem contrata. O transporte coletivo de passageiros intermunicipal e interestadual tem redução de 40% (art. 286) e o transporte público urbano rodoviário e metroviário é isento (art. 157).']
  ]],
  ['Caixa e consumidor', [
    ['O que é o split payment?', 'É o recolhimento da CBS e do IBS no momento do pagamento. A instituição que processa o pagamento eletrônico separa o valor dos tributos e envia direto ao fisco, e o fornecedor recebe o restante (LC 214/2025, art. 31). Não muda quanto se paga de tributo. Muda o momento: o valor deixa de passar pelo caixa da empresa.'],
    ['Como funciona o cashback?', 'É a devolução de parte da CBS e do IBS a famílias de baixa renda inscritas no CadÚnico, com renda mensal por pessoa de até meio salário mínimo (LC 214/2025, arts. 112 e 113). A devolução é de 100% da CBS e 20% do IBS no botijão de gás de até 13 kg e nas contas de energia, água, esgoto, gás canalizado e telecomunicações, e de 20% nos demais casos (art. 118).'],
    ['A cesta básica vai pagar imposto?', 'Os produtos da Cesta Básica Nacional de Alimentos, listados no Anexo I da LC 214/2025, têm alíquota zero de CBS e IBS (art. 125). Hortifrúti e ovos do Anexo XV também (art. 148).']
  ]],
  ['Sobre a calculadora', [
    ['A calculadora serve para simular uma compra?', 'Serve. A nota é a mesma para quem vende e para quem compra, então basta informar os dados do fornecedor (setor, regime e valor) e escolher o regime da empresa compradora no campo Regime do cliente. A coluna de custo do cliente mostra quanto a compra custa depois dos créditos. Esse custo depende do regime de quem compra: Lucro Real e Lucro Presumido tomam crédito de CBS e IBS, o Lucro Real já toma crédito de PIS e COFINS hoje, e quem compra mercadoria para revenda ou insumo toma crédito de ICMS. Simples por dentro do DAS, MEI e consumidor final não tomam crédito.'],
    ['A calculadora é gratuita? Gera planilha?', 'É gratuita e não pede cadastro. O botão Baixar planilha Excel gera um arquivo com os valores ano a ano e mês a mês, as regras usadas e o link da fonte oficial de cada uma.'],
    ['Esta calculadora é oficial?', 'Não. É uma ferramenta independente da GoDataBlue. As reduções por setor vêm da tabela de classificação tributária que a Receita Federal publica em código aberto. Para calcular nota a nota, por NCM ou NBS, a Receita mantém a própria Calculadora de Tributos no portal da Reforma Tributária.'],
    ['Os dados informados ficam salvos em algum lugar?', 'Não. O cálculo roda inteiro no navegador. Nada é enviado a servidor e não há cadastro. O link de compartilhamento guarda os valores no próprio endereço.'],
    ['Quando a simulação não basta e é preciso uma análise sob medida?', 'A simulação responde bem a uma nota ou a um contrato. Quando há muitos contratos, vários produtos com tratamentos diferentes, dúvida entre regimes ou preços a renegociar com clientes, a conta precisa dos dados reais da empresa. Para esses casos existe a consultoria da GoDataBlue, descrita na página de consultoria.']
  ]]
];
const FAQ_GERAL = FAQ_TEMAS.reduce((t, g) => t.concat(g[1]), []);

function faqSetor(s, ex) {
  const a27 = ex.anos[0], a33 = ex.anos[6], nome = curto(s).toLowerCase();
  const red = s.red === 100 ? 'alíquota zero' : s.red ? `redução de ${s.red}%` : 'alíquota cheia, sem redução';
  return [
    [`Qual a alíquota de CBS e IBS para ${nome}?`, s.red === 100
      ? `O setor tem alíquota zero de CBS e IBS (${s.lei}). O PIS e a COFINS saem do preço em 2027 e o ICMS diminui até acabar em 2033.`
      : `O setor tem ${red} (${s.lei}). No cenário de ${SOMA33} em 2033, a alíquota efetiva fica em ${pct(a27.aliqCbs + a27.aliqIbs)} em 2027 e ${pct(efetiva2033(s))} em 2033, somando CBS e IBS.`],
    [`Quanto fica uma nota de R$ 10.000 de ${nome} depois da reforma?`, `Mantendo o valor líquido de ${brl(ex.liquido)}, a nota vai a ${brl(a27.total)} em 2027 e ${brl(a33.total)} em 2033. ${s.semCredito ? 'Neste setor quem compra não toma crédito (' + s.semCredito + '), então vale o total da nota.' : 'Para cliente do regime regular, que credita a CBS e o IBS, o custo fica em ' + brl(a33.custoComprador) + ' em 2033.'} O exemplo considera Lucro Presumido, ${ex.servico ? 'ISS' : 'ICMS'} de ${pct(ex.hoje.aliqAntigo, 0)} hoje e o cenário de ${SOMA33}.`]
  ];
}

function tabelaAliquotas() {
  const anos = RTC.ANOS.map(a => RTC.aliquotasDoAno(a[0], { cbs27: REF.cbs27, cbs29: REF.cbs29, ibs: REF.ibs, reducao: 0 }));
  const linha = (rot, hoje, f) => `<tr><td>${rot}</td><td>${hoje}</td>${anos.map(a => `<td>${f(a)}</td>`).join('')}</tr>`;
  return `<div class="tablebox"><table class="ref"><thead><tr><th>Tributo</th><th>2026</th>${anos.map(a => `<th>${a.ano}</th>`).join('')}</tr></thead><tbody>
${linha('PIS e COFINS', 'vigentes', () => 'extintos')}
${linha('ICMS e ISS (parcela que permanece)', '100%', a => a.fAntigo ? Math.round(a.fAntigo * 100) + '%' : 'extintos')}
${linha('CBS', '0,9% (teste)', a => pct(a.cbsCheia))}
${linha('IBS', '0,1% (teste)', a => pct(a.ibsCheia))}
${linha('CBS + IBS', '1,0%', a => pct(a.cbsCheia + a.ibsCheia))}
</tbody></table></div>`;
}

function tabelaSetores(raiz) {
  return `<div class="tablebox"><table class="ref txt"><thead><tr><th>Setor</th><th>Tratamento</th><th>CBS + IBS em 2033</th></tr></thead><tbody>
${SETORES.map(s => `<tr><td><a href="${raiz}${s.slug}/">${esc(s.nome)}</a></td><td>${s.red === 100 ? 'Alíquota zero' : s.red ? 'Redução de ' + s.red + '%' : 'Alíquota cheia'}</td><td>${pct(efetiva2033(s))}</td></tr>`).join('\n')}
</tbody></table></div>`;
}

function pagina(s) {
  const home = !s, raiz = home ? './' : '../';
  const url = SITE + '/' + (home ? '' : s.slug + '/');
  const ex = exemplo(s || SETORES[0]);
  const nome = home ? '' : curto(s);
  const title = home ? 'Calculadora da Reforma Tributária 2027: simule CBS e IBS grátis'
    : [`Reforma Tributária para ${minus(nome)}: calculadora de CBS e IBS`, `${nome}: calculadora da Reforma Tributária`, `${nome} na Reforma Tributária`].find(t => t.length <= 65);
  const desc = home
    ? 'Simule quanto a nota vai custar com a CBS e o IBS de 2027 a 2033, por setor e por regime: Lucro Presumido, Lucro Real e Simples Nacional. Grátis e sem cadastro.'
    : [`Veja quanto ${minus(nome)} vai pagar de CBS e IBS de 2027 a 2033. ${s.red === 100 ? 'Alíquota zero' : s.red ? 'Redução de ' + s.red + '%' : 'Alíquota cheia'}, cálculo ano a ano, com crédito e Simples Nacional. Grátis, sem cadastro.`,
      `CBS e IBS para ${minus(nome)} de 2027 a 2033: ${s.red === 100 ? 'alíquota zero' : s.red ? 'redução de ' + s.red + '%' : 'alíquota cheia'}, cálculo ano a ano e Simples Nacional. Grátis.`].find(t => t.length <= 158);
  const h1 = home ? 'Calculadora da Reforma Tributária: CBS e IBS de 2027 a 2033' : `Calculadora da Reforma Tributária para ${minus(nome)}`;
  const lead = home
    ? 'Informe o valor da nota de hoje e veja quanto ela passa a custar de 2027 a 2033, quanto vira crédito para o cliente e quanto fica de tributo. Vale para serviço, comércio e indústria, no Lucro Presumido, no Lucro Real e no Simples Nacional.'
    : s.texto;
  const faq = (home ? [] : faqSetor(s, ex)).concat(FAQ_GERAL);
  const ld = [
    { '@context': 'https://schema.org', '@type': 'WebApplication', name: h1, url, description: desc, applicationCategory: 'FinanceApplication',
      operatingSystem: 'Qualquer navegador', inLanguage: 'pt-BR', isAccessibleForFree: true, dateModified: ATUALIZADO_ISO,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'BRL' },
      publisher: { '@type': 'Organization', name: 'GoDataBlue', url: 'https://www.godatablue.com/' } },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Calculadora da Reforma Tributária', item: SITE + '/' }]
      .concat(home ? [] : [{ '@type': 'ListItem', position: 2, name: nome, item: url }]) }
  ];
  const grupos = [...new Set(SETORES.map(x => x.grupo))];
  const opcoes = grupos.map(g => `<optgroup label="${g}">${SETORES.filter(x => x.grupo === g).map(x => `<option value="${x.slug}"${(s || SETORES[0]).slug === x.slug ? ' selected' : ''}>${esc(x.nome)}</option>`).join('')}</optgroup>`).join('');
  const a27 = ex.anos[0], a33 = ex.anos[6];

  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta name="robots" content="index,follow,max-snippet:-1,max-image-preview:large">
<meta name="theme-color" content="#0a56d8">
<meta property="og:type" content="website">
<meta property="og:locale" content="pt_BR">
<meta property="og:site_name" content="GoDataBlue">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/og.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%230a56d8'/%3E%3Cpath d='M9 22V10m7 12V14m7 8V7' stroke='%23fff' stroke-width='3.4' stroke-linecap='round'/%3E%3C/svg%3E">
<style>${css}</style>
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body>
<div class="band"><div class="wrap">
<header class="top">
  <a class="logo" href="${raiz}" aria-label="Calculadora da Reforma Tributária, página inicial">GoData<b>Blue</b></a>
  <nav aria-label="Seções"><a href="#calc">Calculadora</a><a href="#aliquotas">Alíquotas</a><a href="#setores">Setores</a><a href="#simples">Simples Nacional</a><a href="#fontes">Fontes</a><a href="#faq">Perguntas</a><a href="${raiz}consultoria/">Consultoria</a></nav>
</header>

<div class="hero">
  ${home ? '' : `<nav class="crumbs" aria-label="Você está em"><a href="../">Calculadora da Reforma Tributária</a> / ${esc(nome)}</nav>`}
  <h1>${esc(h1)}</h1>
  <p class="lead">${esc(lead)}</p>
  <ul class="chips"><li>Grátis e sem cadastro</li><li>Tabela da Receita Federal, ${BASE_RFB.replace('versão ', '')}</li><li>Fontes oficiais em cada número</li><li>Atualizada em ${ATUALIZADO}</li></ul>
</div>
</div></div>

<div class="wrap">
<main>
<div class="grid">
  <form class="panel" id="calc" aria-label="Dados da simulação" onsubmit="return false">
    <h2 class="step"><b>1</b>A operação</h2>
    <div class="field"><label for="setor">Setor da empresa</label><select id="setor">${opcoes}</select><p class="hint" id="setor-info"></p></div>
    <div class="field"><label for="valor" id="l-valor">Faturamento mensal de hoje (R$, valor das notas com tributos)</label><input type="text" id="valor" inputmode="decimal" value="R$ 10.000,00" autocomplete="off"><p class="hint" id="h-valor"></p></div>
    <label class="check"><input type="checkbox" id="varia"><span>O valor muda de mês para mês</span></label>
    <div id="f-meses" class="meses" hidden>${['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'].map((m, i) => `<div><label for="m${i}">${m}</label><input type="text" id="m${i}" inputmode="decimal" autocomplete="off"></div>`).join('')}</div>
    <h2 class="step"><b>2</b>Tributos de hoje</h2>
    <div class="field"><label for="regime">Regime da empresa</label><select id="regime"><option value="presumido">Lucro Presumido</option><option value="real">Lucro Real</option><option value="simples">Simples Nacional</option></select></div>
    <div class="field" id="f-nat"><span class="lbl">Tipo de operação</span>
      <div class="seg"><label><input type="radio" name="natureza" value="servico" checked><span>Serviço (ISS)</span></label><label><input type="radio" name="natureza" value="mercadoria"><span>Mercadoria (ICMS)</span></label></div></div>
    <div class="field" id="f-aliq"><label for="aliq" id="l-aliq">Alíquota do ISS hoje (%)</label><input type="text" id="aliq" inputmode="decimal" value="5" autocomplete="off"></div>
    <div id="f-simples" hidden>
      <div class="field"><label for="anexo">Anexo do Simples Nacional</label><select id="anexo"><option value="I">Anexo I: comércio</option><option value="II">Anexo II: indústria</option><option value="III" selected>Anexo III: serviços</option><option value="IV">Anexo IV: construção, limpeza, vigilância, advocacia</option><option value="V">Anexo V: serviços com fator R abaixo de 28%</option></select></div>
      <div class="field"><label for="rbt12">Faturamento dos últimos 12 meses (R$)</label><input type="text" id="rbt12" inputmode="decimal" value="R$ 360.000,00" autocomplete="off"></div>
    </div>
    <h2 class="step"><b>3</b>Regras e créditos</h2>
    <div class="field" id="f-ded" hidden><label for="ded">Deduções mensais da base de CBS e IBS (R$)</label><input type="text" id="ded" inputmode="decimal" value="" placeholder="R$ 0,00" autocomplete="off"><p class="hint" id="h-ded"></p></div>
    <label class="check" id="f-forabase"><input type="checkbox" id="forabase"><span id="l-forabase">Calcular o ISS sem a CBS e o IBS na base (entendimento contrário ao do fisco)</span></label>
    <label class="check" id="f-issfora"><input type="checkbox" id="issfora"><span>Calcular o PIS e a COFINS de hoje sem o ISS na base (STF, Tema 118, julgado em 21/10/2026)</span></label>
    <div class="field"><label for="cregime" id="l-cregime">Regime do cliente (quem recebe a nota)</label><select id="cregime"><option value="presumido"${(s || SETORES[0]).b2c || (s || SETORES[0]).semCredito ? '' : ' selected'}>Lucro Presumido</option><option value="real">Lucro Real</option><option value="hibrido">Simples Nacional híbrido</option><option value="simples">Simples Nacional, por dentro do DAS</option><option value="final"${(s || SETORES[0]).b2c || (s || SETORES[0]).semCredito ? ' selected' : ''}>Consumidor final, MEI ou sem crédito</option></select>
      <p class="hint">Define os créditos de quem compra. Lucro Real, Lucro Presumido e Simples híbrido tomam crédito de CBS e IBS.</p><p class="hint" id="h-credita" hidden></p></div>
    <label class="check" id="f-cpc"><input type="checkbox" id="cpc" checked><span>Hoje esta compra dá crédito de PIS e COFINS (insumo ou revenda)</span></label>
    <label class="check" id="f-cicms"><input type="checkbox" id="cicms" checked><span>Esta compra dá crédito de ICMS (mercadoria para revenda ou insumo)</span></label>
    <details class="adv">
      <summary>Alíquotas e créditos (opcional)</summary>
      <div class="field"><label for="cenario">Cenário de alíquotas</label><select id="cenario"><option value="cgibs">Comitê Gestor do IBS: 27,91% em 2033</option><option value="referencia">Ministério da Fazenda: 26,5% em 2033</option><option value="conservador">CBS do TCU mantida: 30% em 2033</option><option value="livre">Alíquotas informadas abaixo</option></select></div>
      <div class="row3">
        <div class="field"><label for="cbs27">CBS 2027 e 2028 (%)</label><input type="text" id="cbs27" inputmode="decimal" value="11,3"></div>
        <div class="field"><label for="cbs29">CBS de 2029 em diante (%)</label><input type="text" id="cbs29" inputmode="decimal" value="9,21"></div>
        <div class="field"><label for="ibs">IBS de referência (%)</label><input type="text" id="ibs" inputmode="decimal" value="18,7"></div>
      </div>
      <p class="hint">CBS de 2027: cálculo do TCU de 28/10/2026, pendente de resolução do Senado. A de 2028 terá cálculo próprio e repete a de 2027 até ele sair. De 2029 em diante não há alíquota oficial: os cenários usam as estimativas do Comitê Gestor do IBS (Resolução 14/2026: total de 27,91% e IBS de 18,7%; a CBS de 9,21% é a diferença) e do Ministério da Fazenda (26,5%).</p>
      <div class="field" id="f-compras"><label for="compras">Compras mensais com nota que geram crédito (R$, sem tributos)</label><input type="text" id="compras" inputmode="decimal" value="" placeholder="R$ 0,00" autocomplete="off"><p class="hint">Estimativa: considera fornecedores do regime regular com alíquota cheia. Para mercadoria, soma o crédito de ICMS com a mesma alíquota informada acima.</p></div>
    </details>
  </form>

  <section class="panel" aria-label="Resultado" aria-live="polite">
    <h2>Resultado da simulação</h2>
    <div class="kpis" id="kpis"></div>
    <p class="msg" id="msg"></p>
    <p class="msg alt" id="msg-anual"></p>
    <div class="tabs" role="tablist" aria-label="Visões do resultado"><button type="button" role="tab" aria-selected="true" data-p="p-tipico">Mês típico</button><button type="button" role="tab" aria-selected="false" data-p="p-anual">Total do ano</button><button type="button" role="tab" aria-selected="false" data-p="p-mes">Mês a mês</button></div>
    <div id="p-tipico">
      <div class="legend" id="legenda"></div>
      <div class="bars" id="bars"></div>
      <div class="tablebox"><table><thead id="thead"></thead><tbody id="tbody"></tbody></table></div>
    </div>
    <div id="p-anual" hidden>
      <p class="hint">Soma dos 12 meses, em R$, com as mesmas vendas em cada ano.</p>
      <div class="tablebox"><table id="t-anual"></table></div>
    </div>
    <div id="p-mes" hidden>
      <div class="field inline"><label for="anomes">Ano</label><select id="anomes">${RTC.ANOS.map(a => `<option>${a[0]}</option>`).join('')}</select></div>
      <div class="tablebox"><table id="t-mes"></table></div>
    </div>
    <div class="notes">
      <p id="n-regular">Valores mensais em R$. A simulação mantém o valor líquido de hoje em todos os anos para isolar o efeito da reforma. CBS e IBS são calculados por fora, sobre o valor líquido. ICMS e ISS seguem por dentro até 2032 e, a partir de 2027, incidem também sobre a CBS e o IBS, como orientam a Secretaria da Fazenda de São Paulo (Resposta à Consulta 33.083/2026) e a Prefeitura de São Paulo. A opção de calcular sem eles na base está nos campos da simulação. O custo de quem compra considera os créditos do regime escolhido: hoje, PIS e COFINS de 9,25% no Lucro Real e ICMS da mercadoria no Lucro Real e no Presumido; a partir de 2027, CBS e IBS, mais o ICMS enquanto ele existir.</p>
      <p id="n-simples" hidden>Valores mensais em R$. Alíquotas e partilha de CBS e IBS pelos Anexos I a V da LC 123/2006, na redação da LC 214/2025 e da LC 227/2026. O preço é recalculado para manter o líquido de hoje. Acima de R$ 3,6 milhões de faturamento, o ICMS ou o ISS e o IBS são calculados fora do DAS (LC 123/2006, art. 13-A).</p>
      <p id="n-teto" hidden>Nesta faixa vale o teto de 5% do ISS: a partilha de CBS e IBS segue a fórmula da nota do anexo da LC 123/2006.</p>
    </div>
    <p class="legal">Simulação informativa, sem valor de consultoria. Veja as <a href="#fontes">fontes oficiais</a> de cada número e o aviso no rodapé.</p>
    <div class="actions"><button type="button" class="pri" id="b-excel">Baixar planilha Excel</button><button type="button" id="b-link">Copiar link da simulação</button><button type="button" id="b-zap">Enviar por WhatsApp</button><button type="button" id="b-resumo">Copiar resumo</button><button type="button" id="b-print">Imprimir ou salvar em PDF</button></div>
  </section>
</div>

${home ? '' : `<section class="panel seo"><div class="prose">
  <h2>${esc(nome)} na reforma tributária: o que muda</h2>
  <p>${esc(s.texto)}</p>
  <p><strong>Quem entra aqui:</strong> ${esc(s.quem)}.</p>
  <p><strong>Exemplo:</strong> uma nota de R$ 10.000,00 hoje, no Lucro Presumido, tem valor líquido de ${brl(ex.liquido)}. Mantido esse líquido, a nota vai a ${brl(a27.total)} em 2027 (CBS de ${pct(a27.aliqCbs)} e IBS de ${pct(a27.aliqIbs)}) e a ${brl(a33.total)} em 2033 (CBS e IBS somando ${pct(efetiva2033(s))}). Esse é o preço para o consumidor final. ${s.semCredito ? 'Neste setor a lei veda o crédito para quem compra (' + s.semCredito + ').' : 'Para o cliente empresa que credita a CBS e o IBS, o custo em 2033 é de ' + brl(a33.custoComprador) + '.'}</p>
  ${s.aviso ? `<p><strong>Atenção:</strong> ${esc(s.aviso)}</p>` : ''}
  <p>Base legal: ${esc(s.lei)}. Classificação tributária ${s.cct} na tabela da Receita Federal (${BASE_RFB}).</p>
</div></section>`}

${home ? `<section class="panel seo" id="guia">
  <h2>O que a calculadora responde</h2>
  <ul class="cards">
    <li><strong>Quanto a nota vai custar</strong><span>O total da nota em cada ano de 2027 a 2033, com o ICMS ou o ISS em queda e a CBS e o IBS entrando.</span></li>
    <li><strong>Se o preço sobe ou desce</strong><span>A variação para o consumidor final e para o cliente empresa, que toma crédito.</span></li>
    <li><strong>Quanto vira crédito</strong><span>O crédito de CBS e IBS para quem compra e os setores em que a lei veda esse crédito.</span></li>
    <li><strong>Simples: DAS ou híbrido</strong><span>Os dois caminhos lado a lado, com as tabelas oficiais de partilha.</span></li>
    <li><strong>O ano inteiro</strong><span>Valores diferentes em cada mês e o total do ano, de 2027 a 2033.</span></li>
    <li><strong>Planilha pronta</strong><span>Excel com os valores, as regras e o link da fonte oficial de cada número.</span></li>
  </ul>
  <h3 class="sub">Como usar em três passos</h3>
  <ol class="passos">
    <li><strong>Escolha o setor e informe o valor da nota de hoje</strong>, com os tributos. Se o valor muda ao longo do ano, marque a opção e preencha os 12 meses.</li>
    <li><strong>Informe o regime e o imposto de hoje</strong>: Lucro Presumido, Lucro Real ou Simples Nacional, e a alíquota de ISS ou de ICMS.</li>
    <li><strong>Leia o resultado</strong> nas abas Mês típico, Total do ano e Mês a mês. Depois baixe a planilha ou copie o link para enviar ao contador ou ao cliente.</li>
  </ol>
</section>` : ''}

<section class="panel seo" id="como"><div class="prose">
  <h2>Como o cálculo é feito</h2>
  <ol>
    <li><strong>Valor líquido.</strong> Do valor da nota de hoje saem o PIS e a COFINS (3,65% no Lucro Presumido, 9,25% no Lucro Real) e o ISS ou o ICMS. O ICMS fica fora da base do PIS e da COFINS (STF, Tema 69, RE 574.706). Para o ISS, o STF decidiu o mesmo em 21/10/2026 (Tema 118), ainda sem definição sobre a partir de quando vale: a calculadora mantém o ISS na base por padrão e traz a opção de retirar. O que sobra é a remuneração de quem vende, sem tributos sobre o consumo.</li>
    <li><strong>ICMS e ISS em queda.</strong> Enquanto existirem, continuam por dentro do preço e, a partir de 2027, incidem também sobre a CBS e o IBS (posição da Secretaria da Fazenda de São Paulo e da Prefeitura de São Paulo; a calculadora traz a opção contrária): 100% da alíquota em 2027 e 2028, 90% em 2029, 80% em 2030, 70% em 2031, 60% em 2032 e extinção em 2033 (ADCT, arts. 128 e 129).</li>
    <li><strong>CBS e IBS por fora.</strong> São calculados sobre o valor líquido e somados ao final. Em 2027 e 2028 a CBS é a alíquota de referência menos 0,1 ponto e o IBS é de 0,1% (LC 214/2025, arts. 344 e 347). De 2029 a 2032 a alíquota do IBS de cada ano será fixada pelo Senado para repor a queda do ICMS e do ISS (LC 214/2025, arts. 361 a 363). A calculadora estima esse valor em 10%, 20%, 30% e 40% da alíquota de 2033. Em 2033 vale a alíquota inteira.</li>
    <li><strong>Redução do setor.</strong> A redução de 30%, 40%, 50%, 60%, 70% ou 100% se aplica às duas alíquotas, conforme a classificação tributária oficial.</li>
    <li><strong>Crédito.</strong> A empresa do regime regular que compra para a atividade credita a CBS e o IBS destacados. O custo dela é o total da nota menos o crédito. Em bares e restaurantes, hotelaria, parques e planos de saúde a lei veda o crédito de quem compra.</li>
  </ol>
  <p>Fórmula padrão: total da nota = valor líquido × (1 + CBS do ano + IBS do ano) ÷ (1 − ICMS ou ISS do ano). Com a opção de tirar a CBS e o IBS da base: valor líquido ÷ (1 − ICMS ou ISS do ano) + valor líquido × (CBS do ano + IBS do ano).</p>
</div></section>

<section class="panel seo" id="aliquotas"><div class="prose">
  <h2>Alíquotas da transição, ano a ano</h2>
  <p>Cenário padrão da calculadora, antes das reduções por setor. A CBS de 2027 segue o cálculo do TCU, ainda sem resolução do Senado, e a de 2028 repete a de 2027 até sair o cálculo próprio. De 2029 em diante não há alíquota oficial: a tabela usa a estimativa do Comitê Gestor do IBS (Resolução 14/2026), de 27,91% no total. O cenário pode ser trocado na calculadora.</p>
</div>
${tabelaAliquotas()}
</section>

<section class="panel seo" id="setores"><div class="prose">
  <h2>Reduções de alíquota por setor</h2>
  <p>Cada setor abaixo tem uma calculadora já ajustada, com exemplo e base legal.</p>
</div>
${tabelaSetores(raiz)}
<p class="hint">Serviços financeiros, combustíveis, cooperativas, Zona Franca de Manaus e Imposto Seletivo têm regras próprias por operação ou por produto. Para esses casos, a ferramenta indicada é a <a href="https://piloto-cbs.tributos.gov.br/servico/calculadora-consumo/calculadora" rel="noopener">Calculadora de Tributos da Receita Federal</a>.</p>
</section>

<section class="panel seo" id="simples"><div class="prose">
  <h2>Simples Nacional: por dentro do DAS ou híbrido</h2>
  <p>A empresa do Simples tem duas escolhas para a CBS e o IBS.</p>
  <ul>
    <li><strong>Por dentro do DAS.</strong> Nada muda na rotina: a guia única continua e o preço não precisa mudar. O cliente do regime regular credita só o que foi pago de CBS e IBS dentro do DAS, conforme a partilha oficial de cada faixa.</li>
    <li><strong>Híbrido.</strong> A CBS e o IBS saem do DAS e são cobrados por fora, com as alíquotas do regime regular. A empresa passa a tomar crédito das compras e o cliente credita o valor cheio.</li>
  </ul>
  <p>A opção é semestral: vale para os períodos que começam em janeiro e julho e é feita em setembro e março.</p>
  <p>Regra prática: quem vende para empresas do regime regular tende a ganhar preço no híbrido. Quem vende para consumidor final tende a ficar por dentro do DAS. Selecione Simples Nacional no campo de regime para comparar os dois lado a lado.</p>
</div></section>

<section class="panel seo" id="fontes"><div class="prose">
  <h2>De onde vem cada número</h2>
  <p>Todas as regras e alíquotas usadas no cálculo, com o link do texto oficial. Conferência feita em ${ATUALIZADO}.</p>
</div>
<div class="tablebox"><table class="ref fontes"><thead><tr><th>O que a calculadora usa</th><th>Valor ou regra</th><th>Fonte oficial</th></tr></thead><tbody>
${REFERENCIAS.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('\n')}
</tbody></table></div>
<p class="hint">Onde ainda não existe alíquota oficial (de 2029 em diante), a calculadora usa estimativas de órgãos públicos e indica a origem. Quando a norma muda, a página é atualizada e a data acima também.</p>
</section>

<section class="panel faq seo" id="faq">
  <h2>Perguntas frequentes sobre a reforma tributária</h2>
  <p class="hint">As perguntas abaixo são as que mais aparecem nas buscas e nos sites sobre a reforma. Cada resposta cita a regra oficial.</p>
  ${home ? '' : `<h3>${esc(nome)}</h3>` + faqSetor(s, ex).map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}
  ${FAQ_TEMAS.map(([tema, itens]) => `<h3>${tema}</h3>` + itens.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')).join('\n  ')}
</section>

${home ? `<section class="panel seo" id="incorporar"><div class="prose">
  <h2>Para contadores: a calculadora no site do escritório</h2>
  <p>O código abaixo coloca a calculadora em qualquer página, sem custo. Os clientes simulam direto no site do escritório.</p>
  <pre id="embed">&lt;iframe src="${SITE}/" title="Calculadora da Reforma Tributária" width="100%" height="1500" style="border:0" loading="lazy"&gt;&lt;/iframe&gt;
&lt;p&gt;Calculadora da &lt;a href="${SITE}/"&gt;Reforma Tributária&lt;/a&gt; por GoDataBlue&lt;/p&gt;</pre>
  <div class="actions"><button type="button" id="b-embed">Copiar código</button></div>
</div></section>` : ''}

<section class="panel cta">
  <div><h2>Muitos contratos ou produtos para simular?</h2><p>A consultoria da GoDataBlue faz a conta da empresa inteira: contratos, produtos, regime e preços, de 2027 a 2033, com a fonte oficial de cada número.</p></div>
  <a href="${raiz}consultoria/">Conhecer a consultoria</a>
</section>

${home ? '' : `<section class="panel seo"><h2>Outros setores</h2><ul class="cols">${SETORES.filter(x => x.slug !== s.slug).map(x => `<li><a href="../${x.slug}/">${esc(curto(x))}</a></li>`).join('')}</ul></section>`}
</main>

<footer>
  <p>Fontes: todas as regras e alíquotas estão listadas, com o link oficial, em <a href="#fontes">De onde vem cada número</a>. Conferência de ${ATUALIZADO}.</p>
  <p class="legal">Aviso: ${AVISO} Os dados informados não são armazenados.</p>
  <p>© 2026 GoDataBlue</p>
</footer>
</div>
<div class="toast" id="toast" role="status" hidden></div>
<script>${engine}
${xlsx}
window.REFS=${JSON.stringify(REFERENCIAS.map(r => [r[0], r[1], r[2].replace(/<[^>]+>/g, ''), (r[2].match(/href="([^"]+)"/g) || []).map(h => h.slice(6, -1)).filter((u, i, a) => a.indexOf(u) === i).join(' ; ')]))};
window.REGRAS=${JSON.stringify(REGRAS)};
window.AVISO=${JSON.stringify(AVISO)};
window.SETORES=${JSON.stringify(SETORES.map(x => ({ slug: x.slug, nome: x.nome, red: x.red, n: x.n, cct: x.cct, lei: x.lei, aliq: x.aliq, aviso: x.aviso, b2c: x.b2c, semCredito: x.semCredito, ded: x.ded })))};
${app}</script>
</body>
</html>
`;
}

// Transforma cada seção de conteúdo em um bloco que abre e fecha, com o título e um resumo sempre visíveis.
// Só a calculadora (formulário e resultado) fica aberta. O conteúdo continua no HTML, então o Google lê tudo.
const RESUMOS = {
  guia: 'As seis respostas que o resultado traz e o passo a passo para usar.',
  como: 'A conta passo a passo: valor líquido, ICMS e ISS em queda, CBS e IBS por fora, redução do setor e crédito.',
  aliquotas: 'Tabela de 2026 a 2033 com PIS, COFINS, ICMS, ISS, CBS e IBS em cada ano.',
  setores: SETORES.length + ' setores com alíquota cheia, reduzida ou zero, cada um com a própria calculadora.',
  simples: 'As duas escolhas do Simples para a CBS e o IBS e quando cada uma tende a valer a pena.',
  fontes: REFERENCIAS.length + ' regras e alíquotas, cada uma com o link do texto oficial.',
  faq: FAQ_GERAL.length + ' perguntas em ' + FAQ_TEMAS.length + ' temas: prazos, alíquotas, preço, crédito, Simples, setores e mais.',
  incorporar: 'Código para colocar a calculadora no site do escritório, sem custo.',
  setor: 'O que muda no setor, quem entra, um exemplo de nota e a base legal.',
  outros: 'Atalhos para as calculadoras dos outros setores.'
};
function recolher(html) {
  return html.replace(/<section class="(panel (?:faq )?seo)"(?: id="([^"]+)")?>([\s\S]*?)<\/section>/g, (tudo, cls, id, corpo) => {
    const m = corpo.match(/<h2[^>]*>([\s\S]*?)<\/h2>/);
    if (!m) return tudo;
    const titulo = m[1];
    const chave = id || (/Outros setores/.test(titulo) ? 'outros' : 'setor');
    return `<details class="${cls} sec" id="${id || (chave === 'setor' ? 'sobre-setor' : chave)}"><summary><span class="st">${titulo}</span><span class="sr">${RESUMOS[chave] || ''}</span></summary><div class="secbody">${corpo.replace(m[0], '')}</div></details>`;
  });
}

function consultoria() {
  const url = SITE + '/consultoria/';
  const title = 'Consultoria da Reforma Tributária: CBS e IBS na sua empresa';
  const desc = 'A conta da reforma tributária com os números da empresa: contratos, produtos, regime e preços de 2027 a 2033, em planilha e com a fonte oficial de cada regra.';
  const LINKEDIN = 'https://www.linkedin.com/in/rodrigoreisbr';
  const faq = [
    ['Qual a diferença entre a calculadora e a consultoria?', 'A calculadora simula uma nota ou um contrato por vez, com premissas gerais. A consultoria usa os dados reais da empresa, trata cada contrato e cada produto com a regra que se aplica a ele e entrega a conta consolidada.'],
    ['A consultoria substitui o contador?', 'Não. O trabalho é de simulação e de apoio à decisão. A apuração, as obrigações e a orientação fiscal continuam com o contador da empresa, que participa da leitura dos resultados.'],
    ['Quanto custa e quanto tempo leva?', 'Depende do número de contratos, produtos e empresas do grupo. Valor e prazo são definidos depois da conversa inicial, sem compromisso.'],
    ['Os dados da empresa ficam protegidos?', 'Os dados enviados são usados só para a simulação contratada e não são compartilhados com terceiros.']
  ];
  const ld = [{ '@context': 'https://schema.org', '@type': 'Service', name: title, serviceType: 'Consultoria em reforma tributária do consumo', description: desc, url, areaServed: 'BR', provider: { '@type': 'Organization', name: 'GoDataBlue', url: 'https://www.godatablue.com/' } },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Calculadora da Reforma Tributária', item: SITE + '/' }, { '@type': 'ListItem', position: 2, name: 'Consultoria', item: url }] }];
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta name="robots" content="index,follow">
<meta name="theme-color" content="#0a56d8">
<meta property="og:type" content="website"><meta property="og:locale" content="pt_BR"><meta property="og:site_name" content="GoDataBlue">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${SITE}/og.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%230a56d8'/%3E%3Cpath d='M9 22V10m7 12V14m7 8V7' stroke='%23fff' stroke-width='3.4' stroke-linecap='round'/%3E%3C/svg%3E">
<style>${css}</style>
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body>
<div class="band"><div class="wrap">
<header class="top">
  <a class="logo" href="../" aria-label="Calculadora da Reforma Tributária, página inicial">GoData<b>Blue</b></a>
  <nav aria-label="Seções"><a href="../">Calculadora</a><a href="#entrega">O que é entregue</a><a href="#como">Como funciona</a><a href="#duvidas">Dúvidas</a></nav>
</header>
<div class="hero">
  <nav class="crumbs" aria-label="Você está em"><a href="../">Calculadora da Reforma Tributária</a> / Consultoria</nav>
  <h1>A reforma tributária aplicada aos números da sua empresa</h1>
  <p class="lead">A calculadora mostra o efeito em uma nota. A consultoria faz a conta da empresa inteira: contratos, produtos, regime e preços, de 2027 a 2033, em planilha e com a fonte oficial de cada regra.</p>
  <div class="heroacts"><a class="btn" href="${LINKEDIN}" rel="noopener">Pedir uma conversa inicial</a><a class="btn alt" href="../">Testar a calculadora grátis</a></div>
</div>
</div></div>

<div class="wrap">
<main>
<section class="panel sales first">
  <h2>O problema</h2>
  <div class="prose">
    <p>Em 2027 a CBS passa a ser cobrada por fora do preço, o PIS e a COFINS acabam e a regra do crédito muda. De 2029 a 2033 o ICMS e o ISS saem e o IBS entra. O efeito não é igual para todo mundo: muda conforme o setor, o regime e quem é o cliente.</p>
    <p>As dúvidas que mais aparecem na internet são sempre as mesmas: o preço vai subir, quem paga a conta nos contratos já assinados, vale ficar no Simples ou ir para o híbrido, quanto de crédito o cliente vai tomar. Nenhuma delas se responde com um número só. É preciso fazer a conta com os dados da empresa.</p>
  </div>
</section>

<section class="panel sales">
  <h2>Para quem é</h2>
  <ul class="cards">
    <li><strong>Empresas de serviços com contratos recorrentes</strong><span>Que precisam saber o novo valor de cada contrato e o que negociar com cada cliente.</span></li>
    <li><strong>Empresas do Simples que vendem para outras empresas</strong><span>Que precisam decidir, a cada semestre, entre ficar no DAS e optar pelo híbrido.</span></li>
    <li><strong>Indústria e comércio com muitos produtos</strong><span>Com itens de alíquota cheia, reduzida e zero na mesma operação.</span></li>
    <li><strong>Escritórios de contabilidade</strong><span>Que querem levar a simulação pronta para a carteira de clientes.</span></li>
  </ul>
</section>

<section class="panel sales" id="entrega">
  <h2>O que é entregue</h2>
  <ol class="passos">
    <li><strong>Diagnóstico.</strong> Mapa das receitas por setor e por tratamento: alíquota cheia, reduzida ou zero, com ou sem crédito para o cliente.</li>
    <li><strong>Simulação da carteira.</strong> Contrato a contrato ou produto a produto, ano a ano e mês a mês, de 2027 a 2033, em planilha aberta.</li>
    <li><strong>Decisão de regime.</strong> Simples por dentro do DAS, Simples híbrido e regime regular comparados com os números reais.</li>
    <li><strong>Preços e contratos.</strong> Preço líquido de cada item, impacto para cada tipo de cliente e pontos a revisar nas cláusulas de preço e de tributos.</li>
    <li><strong>Fontes.</strong> Cada alíquota e cada regra com o artigo da lei ou o ato oficial, para apresentar a clientes, sócios e auditoria.</li>
    <li><strong>Atualização.</strong> Revisão da conta quando o Senado fixar as alíquotas ou a regulamentação mudar.</li>
  </ol>
</section>

<section class="panel sales" id="como">
  <h2>Como funciona</h2>
  <ol class="passos">
    <li><strong>Conversa inicial.</strong> Entendimento do negócio, do regime e do que precisa ser decidido. Sem compromisso.</li>
    <li><strong>Envio dos dados.</strong> Relação de contratos ou produtos, faturamento e regime. O contador da empresa pode participar.</li>
    <li><strong>Entrega e leitura.</strong> Planilha com a simulação, resumo do que muda e reunião para tirar dúvidas.</li>
  </ol>
  <p class="hint">A consultoria é de simulação e apoio à decisão. Não substitui o contador da empresa nem parecer jurídico.</p>
</section>

<section class="panel faq sales" id="duvidas">
  <h2>Dúvidas sobre a consultoria</h2>
  ${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}
</section>

<section class="panel cta">
  <div><h2>Comece pela conversa inicial</h2><p>Conte o setor, o regime e o que precisa decidir. A resposta diz se a calculadora já resolve ou se vale a consultoria.</p></div>
  <a href="${LINKEDIN}" rel="noopener">Falar com Rodrigo Reis no LinkedIn</a>
</section>
</main>
<footer>
  <p><a href="../">Calculadora da Reforma Tributária</a> · <a href="../#fontes">Fontes oficiais</a> · <a href="https://www.godatablue.com/" rel="noopener">GoDataBlue</a></p>
  <p class="legal">Aviso: ${AVISO}</p>
  <p>© 2026 GoDataBlue</p>
</footer>
</div>
</body>
</html>
`;
}

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });
fs.writeFileSync(path.join(DIST, 'index.html'), recolher(pagina(null)));
SETORES.forEach(s => {
  fs.mkdirSync(path.join(DIST, s.slug), { recursive: true });
  fs.writeFileSync(path.join(DIST, s.slug, 'index.html'), recolher(pagina(s)));
});
fs.mkdirSync(path.join(DIST, 'consultoria'), { recursive: true });
fs.writeFileSync(path.join(DIST, 'consultoria', 'index.html'), consultoria());
fs.writeFileSync(path.join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
fs.writeFileSync(path.join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  ['', 'consultoria/'].concat(SETORES.map(s => s.slug + '/')).map(u => `  <url><loc>${SITE}/${u}</loc><lastmod>${ATUALIZADO_ISO}</lastmod></url>`).join('\n') + '\n</urlset>\n');
if (fs.existsSync('src/og.png')) fs.copyFileSync('src/og.png', path.join(DIST, 'og.png'));
// Arquivos servidos como estão (ex.: verificação do Google Search Console).
if (fs.existsSync('src/static')) fs.readdirSync('src/static').forEach(f => fs.copyFileSync(path.join('src/static', f), path.join(DIST, f)));
const kb = f => (fs.statSync(f).size / 1024).toFixed(1) + ' KB';
console.log(`dist/ gerado: ${SETORES.length + 1} páginas, home com ${kb(path.join(DIST, 'index.html'))}, canônica ${SITE}`);
