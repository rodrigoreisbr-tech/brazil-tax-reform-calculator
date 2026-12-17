/* Motor de cálculo da transição da Reforma Tributária do Consumo (2026 a 2033).
   Funciona no navegador (window.RTC) e no Node (module.exports).
   Regras e premissas documentadas em README.md. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RTC = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ano, fração do ICMS/ISS que permanece, fração da alíquota de referência do IBS
  var ANOS = [
    [2027, 1, 0], [2028, 1, 0], [2029, 0.9, 0.1], [2030, 0.8, 0.2],
    [2031, 0.7, 0.3], [2032, 0.6, 0.4], [2033, 0, 1]
  ];
  var IBS_TESTE = 0.001;      // 0,05% estadual + 0,05% municipal em 2027 e 2028
  var REDUTOR_CBS = 0.001;    // CBS cobrada 0,1 ponto abaixo da referência em 2027 e 2028
  var PIS_COFINS = { presumido: 0.0365, real: 0.0925 };

  // referencia: composição apresentada pela Secretaria Extraordinária da Reforma Tributária (Fazenda), abr/2024.
  // cgibs: Resolução CGIBS nº 14, de 29/07/2026 (total de 27,91%, IBS de 18,7%).
  // conservador: CBS calculada pelo TCU para 2027 mantida até 2033, com o IBS do CGIBS.
  var CENARIOS = {
    cgibs: { nome: 'Estimativa do Comitê Gestor: 27,91% em 2033', cbs27: 11.3, cbs29: 9.21, ibs: 18.7 },
    referencia: { nome: 'Estimativa inicial da Fazenda: 26,5% em 2033', cbs27: 11.3, cbs29: 8.8, ibs: 17.7 },
    conservador: { nome: 'CBS do TCU mantida: 30% em 2033', cbs27: 11.3, cbs29: 11.3, ibs: 18.7 }
  };


  // Anexos I a V da LC 123/2006 na redação da LC 214/2025 e da LC 227/2026 (texto do Planalto, 01/12/2026).
  // a27: [alíquota nominal %, parcela a deduzir] de 2027 e 2028; a29: de 2029 em diante (igual à tabela de hoje).
  // p[ano]: por faixa, [% do DAS que é CBS, % do DAS que é IBS]. A tabela de 2027 vale também em 2028.
  var TETOS = [180000, 360000, 720000, 1800000, 3600000, 4800000];
  var SIMPLES = {
    I: { a27: [[4.0,0.0],[7.3,5940.0],[9.5,13860.0],[10.7,22500.0],[14.3,87300.0],[18.9,378000.0]], a29: [[4.0,0.0],[7.3,5940.0],[9.5,13860.0],[10.7,22500.0],[14.3,87300.0],[19.0,378000.0]],
      p: { 2027: [[15.33,0.17],[15.33,0.17],[15.33,0.17],[15.33,0.17],[15.33,0.17],[34.02,0.0]], 2029: [[15.5,3.4],[15.5,3.4],[15.5,3.35],[15.5,3.35],[15.5,3.35],[34.4,0.0]], 2030: [[15.5,6.8],[15.5,6.8],[15.5,6.7],[15.5,6.7],[15.5,6.7],[34.4,0.0]], 2031: [[15.5,10.2],[15.5,10.2],[15.5,10.05],[15.5,10.05],[15.5,10.05],[34.4,0.0]], 2032: [[15.5,13.6],[15.5,13.6],[15.5,13.4],[15.5,13.4],[15.5,13.4],[34.4,0.0]], 2033: [[15.5,34.0],[15.5,34.0],[15.5,33.5],[15.5,33.5],[15.5,33.5],[34.4,0.0]] } },
    II: { a27: [[4.5,0.0],[7.8,5940.0],[10.0,13860.0],[11.2,22500.0],[14.7,85500.0],[29.9,720000.0]], a29: [[4.5,0.0],[7.8,5940.0],[10.0,13860.0],[11.2,22500.0],[14.7,85500.0],[30.0,720000.0]],
      p: { 2027: [[13.85,0.15],[13.85,0.15],[13.85,0.15],[13.85,0.15],[13.85,0.15],[25.22,0.0]], 2029: [[14.0,3.2],[14.0,3.2],[14.0,3.2],[14.0,3.2],[14.0,3.2],[25.5,0.0]], 2030: [[14.0,6.4],[14.0,6.4],[14.0,6.4],[14.0,6.4],[14.0,6.4],[25.5,0.0]], 2031: [[14.0,9.6],[14.0,9.6],[14.0,9.6],[14.0,9.6],[14.0,9.6],[25.5,0.0]], 2032: [[14.0,12.8],[14.0,12.8],[14.0,12.8],[14.0,12.8],[14.0,12.8],[25.5,0.0]], 2033: [[14.0,32.0],[14.0,32.0],[14.0,32.0],[14.0,32.0],[14.0,32.0],[25.5,0.0]] } },
    III: { a27: [[6.0,0.0],[11.2,9360.0],[13.5,17640.0],[16.0,35640.0],[21.0,125640.0],[32.9,648000.0]], a29: [[6.0,0.0],[11.2,9360.0],[13.5,17640.0],[16.0,35640.0],[21.0,125640.0],[33.0,648000.0]],
      p: { 2027: [[15.43,0.17],[16.91,0.19],[16.42,0.19],[16.42,0.19],[15.43,0.17],[19.29,0.0]], 2029: [[15.6,3.35],[17.1,3.2],[16.6,3.25],[16.6,3.25],[15.6,3.35],[19.5,0.0]], 2030: [[15.6,6.7],[17.1,6.4],[16.6,6.5],[16.6,6.5],[15.6,6.7],[19.5,0.0]], 2031: [[15.6,10.05],[17.1,9.6],[16.6,9.75],[16.6,9.75],[15.6,10.05],[19.5,0.0]], 2032: [[15.6,13.4],[17.1,12.8],[16.6,13.0],[16.6,13.0],[15.6,13.4],[19.5,0.0]], 2033: [[15.6,33.5],[17.1,32.0],[16.6,32.5],[16.6,32.5],[15.6,33.5],[19.5,0.0]] } },
    IV: { a27: [[4.5,0.0],[9.0,8100.0],[10.2,12420.0],[14.0,39780.0],[22.0,183780.0],[32.9,828000.0]], a29: [[4.5,0.0],[9.0,8100.0],[10.2,12420.0],[14.0,39780.0],[22.0,183780.0],[33.0,828000.0]],
      p: { 2027: [[21.26,0.24],[24.73,0.27],[23.74,0.26],[22.75,0.25],[21.76,0.24],[24.7,0.0]], 2029: [[21.5,4.45],[25.0,4.0],[24.0,4.0],[23.0,4.0],[22.0,4.0],[25.0,0.0]], 2030: [[21.5,8.9],[25.0,8.0],[24.0,8.0],[23.0,8.0],[22.0,8.0],[25.0,0.0]], 2031: [[21.5,13.35],[25.0,12.0],[24.0,12.0],[23.0,12.0],[22.0,12.0],[25.0,0.0]], 2032: [[21.5,17.8],[25.0,16.0],[24.0,16.0],[23.0,16.0],[22.0,16.0],[25.0,0.0]], 2033: [[21.5,44.5],[25.0,40.0],[24.0,40.0],[23.0,40.0],[22.0,40.0],[25.0,0.0]] } },
    V: { a27: [[15.5,0.0],[18.0,4500.0],[19.5,9900.0],[20.5,17100.0],[23.0,62100.0],[30.4,540000.0]], a29: [[15.5,0.0],[18.0,4500.0],[19.5,9900.0],[20.5,17100.0],[23.0,62100.0],[30.5,540000.0]],
      p: { 2027: [[16.96,0.19],[16.96,0.19],[17.95,0.2],[18.94,0.21],[16.96,0.19],[19.78,0.0]], 2029: [[17.15,1.4],[17.15,1.7],[18.15,1.9],[19.15,2.1],[17.15,2.35],[20.0,0.0]], 2030: [[17.15,2.8],[17.15,3.4],[18.15,3.8],[19.15,4.2],[17.15,4.7],[20.0,0.0]], 2031: [[17.15,4.2],[17.15,5.1],[18.15,5.7],[19.15,6.3],[17.15,7.05],[20.0,0.0]], 2032: [[17.15,5.6],[17.15,6.8],[18.15,7.6],[19.15,8.4],[17.15,9.4],[20.0,0.0]], 2033: [[17.15,14.0],[17.15,17.0],[18.15,19.0],[19.15,21.0],[17.15,23.5],[20.0,0.0]] } }
  };

  function num(v, d) { v = Number(v); return isFinite(v) ? v : (d || 0); }
  function clamp(v, a, b) { return Math.min(Math.max(v, a), b); }

  function aliquotasDoAno(ano, p) {
    var linha = ANOS.filter(function (a) { return a[0] === ano; })[0];
    var fAntigo = linha[1], fIbs = linha[2], cedo = ano < 2029;
    var red = 1 - clamp(num(p.reducao), 0, 100) / 100;
    var cbsCheia = cedo ? Math.max(num(p.cbs27) / 100 - REDUTOR_CBS, 0) : num(p.cbs29) / 100;
    var ibsCheia = cedo ? IBS_TESTE : num(p.ibs) / 100 * fIbs;
    return { ano: ano, fAntigo: fAntigo, fIbs: fIbs, cedo: cedo,
      cbsCheia: cbsCheia, ibsCheia: ibsCheia, cbs: cbsCheia * red, ibs: ibsCheia * red };
  }

  // Teto de 5% do ISS na 5ª faixa dos Anexos III e IV (notas dos anexos da LC 123, redação da LC 214 e LC 227).
  // lim: alíquota efetiva a partir da qual o teto vale; cbs: fator sobre (efetiva - 5%) em 2027/2028 e de 2029 a 2032;
  // ibs27: fator sobre (efetiva - 5%) em 2027/2028; de 2029 a 2032 o IBS é fixo: 0,5%, 1,0%, 1,5% e 2,0% da receita.
  var TETO_ISS = { III: { lim: 0.1492537, cbs27: 0.2320, cbs29: 0.2346, ibs27: 0.0026 },
    IV: { lim: 0.125, cbs27: 0.3627, cbs29: 0.3667, ibs27: 0.0040 } };
  var IBS_FIXO_TETO = { 2029: 0.005, 2030: 0.010, 2031: 0.015, 2032: 0.020 };

  function simplesEfetiva(anexo, rbt12, ano) {
    var t = SIMPLES[anexo] || SIMPLES.III;
    rbt12 = clamp(num(rbt12), 1, 4800000);
    var f = 0; while (f < 5 && rbt12 > TETOS[f]) f++;
    var aliq = (ano === 2027 || ano === 2028) ? t.a27[f] : t.a29[f];
    var ef = Math.max((rbt12 * aliq[0] / 100 - aliq[1]) / rbt12, 0);
    var part = ano ? t.p[ano === 2028 ? 2027 : ano][f] : [0, 0];
    var cbs = part[0] / 100, ibs = part[1] / 100, teto = false;
    var T = TETO_ISS[anexo];
    if (T && f === 4 && ano >= 2027 && ano <= 2032 && ef > T.lim) {
      teto = true;
      cbs = (ef - 0.05) * (ano < 2029 ? T.cbs27 : T.cbs29) / ef;
      ibs = (ano < 2029 ? (ef - 0.05) * T.ibs27 : IBS_FIXO_TETO[ano]) / ef;
    }
    // faixa6: acima de R$ 3,6 milhões o ICMS, o ISS e o IBS são recolhidos fora do Simples (LC 123, art. 13-A)
    return { efetiva: ef, nominal: aliq[0] / 100, faixa: f + 1, cbs: cbs, ibs: ibs, tetoIss: teto, faixa6: f === 5 };
  }

  /* Créditos de quem compra, conforme o regime do comprador.
     novo: crédito de CBS e IBS (regime regular: Lucro Real, Lucro Presumido e Simples híbrido; LC 214, art. 47).
     pc: crédito de PIS/COFINS hoje, 9,25% sobre a compra sem o ICMS (Lei 10.833/2003, art. 3º, §§ 1º e 2º, III). Só Lucro Real.
     icms: crédito de ICMS na compra de mercadoria para revenda ou insumo (LC 87/1996, art. 20), hoje e até 2032.
     Sem compradorRegime, vale o parâmetro antigo compradorCredita (só CBS e IBS). */
  function perfilComprador(p) {
    var reg = p.compradorRegime;
    if (!reg) return { novo: !!p.compradorCredita, pc: false, icms: false };
    return { novo: reg === 'real' || reg === 'presumido' || reg === 'hibrido',
      pc: reg === 'real' && p.creditoPisCofinsHoje !== false,
      icms: (reg === 'real' || reg === 'presumido') && p.creditoIcms !== false };
  }
  var PC_NAO_CUMULATIVO = 0.0925;

  /* Regime regular hoje (Lucro Presumido ou Real). */
  function regular(p) {
    var B = Math.max(num(p.valor), 0);
    var servico = p.natureza !== 'mercadoria';
    var pc = PIS_COFINS[p.regime] || PIS_COFINS.presumido;
    var aliqAntigo = clamp(num(servico ? p.iss : p.icms), 0, 40) / 100;
    var compras = Math.max(num(p.compras), 0), ded = Math.max(num(p.deducaoBase), 0);
    var antigoHoje = B * aliqAntigo;
    // ICMS fora da base do PIS/COFINS (STF, Tema 69). ISS: fora se p.issForaPisCofins (STF, Tema 118, 21/10/2026).
    var pcHoje = (servico && !p.issForaPisCofins) ? B * pc : (B - antigoHoje) * pc;
    var L = B - antigoHoje - pcHoje;
    // compras = valor sem tributos. O ICMS é por dentro: sobre a compra com o próprio ICMS (e, de 2027 em diante, com CBS e IBS).
    var credHoje = (p.regime === 'real' ? compras * pc : 0) + (servico || aliqAntigo >= 1 ? 0 : compras * aliqAntigo / (1 - aliqAntigo));
    var cp = perfilComprador(p);
    var credPcHoje = cp.pc ? PC_NAO_CUMULATIVO * (servico ? B : B - antigoHoje) : 0;
    var credIcmsHoje = cp.icms && !servico ? antigoHoje : 0;
    var hoje = { ano: 'Hoje', liquido: L, aliqAntigo: aliqAntigo, antigo: antigoHoje, pisCofins: pcHoje,
      cbs: 0, ibs: 0, total: B, creditoPisCofins: credPcHoje, creditoAntigo: credIcmsHoje,
      creditoComprador: credPcHoje + credIcmsHoje, custoComprador: B - credPcHoje - credIcmsHoje,
      recolher: antigoHoje + pcHoje, creditoCompras: credHoje,
      liquidoRecolher: antigoHoje + pcHoje - credHoje };
    var anos = ANOS.map(function (a) {
      var r = aliquotasDoAno(a[0], p);
      var it = aliqAntigo * r.fAntigo;
      var base = Math.max(L - ded, 0);      // deduções legais da base (redutores de imóveis, indenizações, repasses, gorjeta)
      var cbs = base * r.cbs, ibs = base * r.ibs;
      // ICMS/ISS por dentro. Padrão: CBS e IBS compõem a base do imposto antigo a partir de 2027 (Sefaz-SP,
      // Resposta à Consulta 33.083/2026, e Prefeitura de São Paulo, comunicado de 04/11/2026). Opção: fora da base (tese dos contribuintes).
      var dentro = !p.novosForaBaseAntigo;
      var total = it < 1 ? (dentro ? (L + cbs + ibs) / (1 - it) : L / (1 - it) + cbs + ibs) : L + cbs + ibs;
      var antigo = total - L - cbs - ibs, S = L + antigo;
      var credNovos = cp.novo ? cbs + ibs : 0, credAnt = cp.icms && !servico ? antigo : 0;
      var credComprador = credNovos + credAnt;
      var novosCompras = compras * (r.cbsCheia + r.ibsCheia);
      var credCompras = novosCompras + (servico || it >= 1 ? 0 : (compras + (dentro ? novosCompras : 0)) * it / (1 - it));
      var recolher = antigo + cbs + ibs;
      return { ano: r.ano, liquido: L, aliqAntigo: it, antigo: antigo, pisCofins: 0,
        aliqCbs: r.cbs, aliqIbs: r.ibs, baseNovos: base, cbs: cbs, ibs: ibs, comAntigo: S, total: total,
        creditoNovos: credNovos, creditoAntigo: credAnt, creditoComprador: credComprador, custoComprador: total - credComprador,
        recolher: recolher, creditoCompras: credCompras,
        liquidoRecolher: recolher - credCompras, fAntigo: r.fAntigo, fIbs: r.fIbs, cedo: r.cedo };
    });
    return { tipo: 'regular', servico: servico, valor: B, liquido: L, hoje: hoje, anos: anos };
  }

  /* Simples Nacional: por dentro do DAS (padrão) e híbrido (CBS e IBS pelo regime regular).
     P = preço sem a CBS e o IBS cobrados por fora. Na 6ª faixa, o ICMS ou o ISS fica fora do DAS, por dentro do preço,
     e o IBS é cobrado por fora mesmo sem a opção pelo híbrido. O preço é recalculado para preservar o líquido de hoje:
     P - ICMS/ISS fora do DAS - DAS = líquido de hoje. */
  function simples(p) {
    var B = Math.max(num(p.valor), 0);
    var s0 = simplesEfetiva(p.anexo, p.rbt12, 0);
    var servico = p.anexo !== 'I' && p.anexo !== 'II';
    var aliqAntigo = s0.faixa6 ? clamp(num(servico ? p.iss : p.icms), 0, 40) / 100 : 0;
    var das = B * s0.efetiva, antigoHoje = B * aliqAntigo;
    var liquidoHoje = B - das - antigoHoje;
    var compras = Math.max(num(p.compras), 0), ded = Math.max(num(p.deducaoBase), 0);
    var dentro = !p.novosForaBaseAntigo;
    var cp = perfilComprador(p), tab = SIMPLES[p.anexo] || SIMPLES.III, f0 = s0.faixa - 1;
    // Fatia de ICMS dentro do DAS hoje (Anexos I e II): igual à fatia que vira IBS em 2033 (LC 123, art. 23, § 1º).
    var fatiaIcms = servico ? 0 : tab.p[2033][f0][1] / 100;
    var icmsHoje = servico ? 0 : (s0.faixa6 ? antigoHoje : B * s0.efetiva * fatiaIcms);
    var credIcmsHoje = cp.icms ? icmsHoje : 0, credPcHoje = cp.pc ? PC_NAO_CUMULATIVO * (B - icmsHoje) : 0;
    var hoje = { ano: 'Hoje', das: das, antigo: antigoHoje, total: B, creditoPisCofins: credPcHoje, creditoAntigo: credIcmsHoje,
      creditoComprador: credPcHoje + credIcmsHoje, custoComprador: B - credPcHoje - credIcmsHoje, liquidoVendedor: liquidoHoje };
    function cenario(r, it, efDas, tCbs, tIbs) {
      var t = tCbs + tIbs;
      var alfa = it ? (dentro ? it * (1 + t) / (1 + it * t) : it) : 0;      // ICMS/ISS fora do DAS como fração de P
      var P = liquidoHoje / (1 - alfa - efDas);
      var antigo = P * alfa, base = Math.max(P - antigo - ded, 0);
      var cbs = base * tCbs, ibs = base * tIbs;
      return { preco: P, antigo: antigo, das: P * efDas, cbs: cbs, ibs: ibs, total: P + cbs + ibs };
    }
    var anos = ANOS.map(function (a) {
      var r = aliquotasDoAno(a[0], p);
      var s = simplesEfetiva(p.anexo, p.rbt12, a[0]);
      var it = aliqAntigo * r.fAntigo;
      // Padrão: CBS (e IBS até a 5ª faixa) dentro do DAS; comprador credita o que foi pago no DAS (LC 214, art. 47, § 9º)
      var x = cenario(r, it, s.efetiva, 0, s.faixa6 ? r.ibs : 0);
      var noDas = x.preco * s.efetiva * (s.cbs + s.ibs);
      // ICMS que ainda está no DAS no ano (Anexos I e II): a fatia de hoje menos a parte que já virou IBS
      var fatiaIcmsAno = servico ? 0 : Math.max(fatiaIcms - s.ibs, 0);
      var icmsX = servico ? 0 : (s.faixa6 ? x.antigo : x.preco * s.efetiva * fatiaIcmsAno);
      var credPadrao = (cp.novo ? noDas + x.ibs : 0) + (cp.icms ? icmsX : 0);
      // Híbrido: as parcelas de CBS e IBS saem do DAS (LC 123, art. 13, § 9º) e os dois são cobrados por fora
      var y = cenario(r, it, s.efetiva * (1 - s.cbs - s.ibs), r.cbs, r.ibs);
      var icmsY = servico ? 0 : (s.faixa6 ? y.antigo : y.preco * s.efetiva * fatiaIcmsAno);
      var credHib = (cp.novo ? y.cbs + y.ibs : 0) + (cp.icms ? icmsY : 0);
      var credCompras = compras * (r.cbsCheia + r.ibsCheia);
      return { ano: r.ano, cedo: r.cedo, efetiva: s.efetiva, tetoIss: s.tetoIss, faixa6: s.faixa6,
        padrao: { das: x.das, preco: x.preco, antigo: x.antigo, total: x.total, ibsFora: x.ibs,
          cbsNoDas: x.preco * s.efetiva * s.cbs, ibsNoDas: x.preco * s.efetiva * s.ibs,
          creditoComprador: credPadrao, custoComprador: x.total - credPadrao, liquidoVendedor: x.preco - x.antigo - x.das },
        hibrido: { das: y.das, preco: y.preco, antigo: y.antigo, aliqCbs: r.cbs, aliqIbs: r.ibs, cbs: y.cbs, ibs: y.ibs, total: y.total,
          creditoComprador: credHib, custoComprador: y.total - credHib,
          creditoCompras: credCompras, recolherFora: Math.max(y.cbs + y.ibs - credCompras, 0),
          saldoCredor: Math.max(credCompras - y.cbs - y.ibs, 0), liquidoVendedor: liquidoHoje + credCompras }
      };
    });
    return { tipo: 'simples', valor: B, efetiva: s0.efetiva, nominal: s0.nominal, faixa: s0.faixa, faixa6: s0.faixa6, servico: servico,
      das: das, hoje: hoje, anos: anos };
  }

  function calcular(p) {
    p = p || {};
    return p.regime === 'simples' ? simples(p) : regular(p);
  }

  /* Simulação com valor diferente em cada mês. meses = 12 valores mensais (nota de hoje, com tributos).
     Devolve, por ano, o resultado de cada mês e a soma do ano. Alíquotas e percentuais não são somados. */
  function somar(acc, o) {
    Object.keys(o).forEach(function (k) {
      var v = o[k];
      if (k === 'ano' || k === 'efetiva' || k === 'fAntigo' || k === 'fIbs' || k.indexOf('aliq') === 0) return;
      if (typeof v === 'number') acc[k] = (acc[k] || 0) + v;
      else if (v && typeof v === 'object') acc[k] = somar(acc[k] || {}, v);
    });
    return acc;
  }
  function anual(p, meses) {
    var res = (meses || []).slice(0, 12).map(function (v) {
      var q = {}; Object.keys(p).forEach(function (k) { q[k] = p[k]; }); q.valor = v;
      return calcular(q);
    });
    var hoje = res.reduce(function (acc, r) { return somar(acc, r.hoje); }, {});
    hoje.valor = res.reduce(function (t, r) { return t + r.valor; }, 0);
    var anos = ANOS.map(function (a, i) {
      var doAno = res.map(function (r) { return r.anos[i]; });
      return { ano: a[0], meses: doAno, soma: doAno.reduce(somar, {}) };
    });
    return { tipo: res.length ? res[0].tipo : 'regular', hoje: hoje, porMes: res, anos: anos };
  }

  return { calcular: calcular, anual: anual, aliquotasDoAno: aliquotasDoAno, simplesEfetiva: simplesEfetiva,
    ANOS: ANOS, CENARIOS: CENARIOS, SIMPLES: SIMPLES, TETOS: TETOS };
});
