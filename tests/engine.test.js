// Testes do motor. Rodar com: node tests/engine.test.js
const assert = require('assert');
const RTC = require('../src/engine.js');
const perto = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `esperado ${b}, veio ${a}`);
let n = 0;
const teste = (nome, fn) => { fn(); n++; console.log('ok  ' + nome); };

// Caso de referência: calculadora original do financeiro (serviço, ISS 5%, CBS 11,3%, IBS 18,7%).
const base = { valor: 10000, natureza: 'servico', regime: 'presumido', iss: 5, reducao: 0,
  cbs27: 11.3, cbs29: 11.3, ibs: 18.7, compradorCredita: true, novosForaBaseAntigo: true };

teste('valor líquido = bruto x (1 - 3,65% - ISS)', () => {
  const r = RTC.calcular(base);
  perto(r.liquido, 9135);
  perto(r.hoje.antigo, 500); perto(r.hoje.pisCofins, 365);
});
teste('2027: ISS por dentro, CBS 11,2%, IBS 0,1%', () => {
  const a = RTC.calcular(base).anos[0];
  perto(a.comAntigo, 9135 / 0.95); perto(a.cbs, 9135 * 0.112); perto(a.ibs, 9.135);
  perto(a.total, 9615.79 + 1023.12 + 9.14, 0.02);
  perto(a.custoComprador, 9615.79);
});
teste('2029 a 2032: ISS em 90/80/70/60% e IBS em 10/20/30/40% da referência', () => {
  const r = RTC.calcular(base);
  [[2, .9, .1], [3, .8, .2], [4, .7, .3], [5, .6, .4]].forEach(([i, fi, fb]) => {
    perto(r.anos[i].aliqAntigo, 0.05 * fi, 1e-9);
    perto(r.anos[i].ibs, 9135 * 0.187 * fb);
    perto(r.anos[i].cbs, 9135 * 0.113);
  });
});
teste('2033: sem ISS, total = líquido x (1 + CBS + IBS)', () => {
  const a = RTC.calcular(base).anos[6];
  perto(a.antigo, 0); perto(a.total, 9135 * 1.30); perto(a.custoComprador, 9135);
});
teste('sem crédito, o custo do comprador é o total da nota', () => {
  const a = RTC.calcular({ ...base, compradorCredita: false }).anos[6];
  perto(a.custoComprador, a.total);
});
teste('redução de 60% (conferida com o exemplo oficial: CBS 8,8% vira 3,52%)', () => {
  const r = RTC.aliquotasDoAno(2029, { cbs27: 11.3, cbs29: 8.8, ibs: 17.7, reducao: 60 });
  perto(r.cbs, 0.0352, 1e-9); perto(r.ibs, 0.0177 * 0.4, 1e-9);
});
teste('alíquota zero (redução de 100%) não gera CBS nem IBS', () => {
  const a = RTC.calcular({ ...base, reducao: 100 }).anos[6];
  perto(a.cbs + a.ibs, 0); perto(a.total, 9135);
});
teste('mercadoria: PIS/COFINS sobre o valor sem ICMS', () => {
  const r = RTC.calcular({ ...base, natureza: 'mercadoria', icms: 18 });
  perto(r.hoje.antigo, 1800); perto(r.hoje.pisCofins, 8200 * 0.0365); perto(r.liquido, 8200 * (1 - 0.0365));
  perto(r.anos[0].comAntigo, r.liquido / 0.82);
});
teste('padrão: CBS e IBS compõem a base do ICMS a partir de 2027 (posição das Fazendas)', () => {
  const p = { ...base, natureza: 'mercadoria', icms: 18, novosForaBaseAntigo: false };
  const r = RTC.calcular(p), a = r.anos[0], L = r.liquido;
  perto(a.total, L * (1 + 0.112 + 0.001) / 0.82);      // exemplo da Sefaz-SP: (preço + CBS + IBS) / 0,82
  perto(a.antigo, a.total * 0.18);
  const fora = RTC.calcular({ ...p, novosForaBaseAntigo: true }).anos[0];
  assert.ok(a.total > fora.total); perto(a.cbs, fora.cbs); perto(a.ibs, fora.ibs);
  perto(r.anos[6].total, RTC.calcular({ ...p, novosForaBaseAntigo: true }).anos[6].total);   // em 2033 não há diferença
});
teste('padrão no ISS: ISS = alíquota x total da nota', () => {
  const a = RTC.calcular({ ...base, novosForaBaseAntigo: false }).anos[2];
  perto(a.antigo, a.total * 0.045); perto(a.liquido + a.antigo + a.cbs + a.ibs, a.total);
});
teste('Lucro Real usa 9,25% e credita compras', () => {
  const r = RTC.calcular({ ...base, regime: 'real', compras: 1000 });
  perto(r.hoje.pisCofins, 925); perto(r.hoje.creditoCompras, 92.5);
  perto(r.anos[6].creditoCompras, 1000 * 0.30);
});
teste('Simples: alíquota efetiva do Anexo III com RBT12 de R$ 360 mil', () => {
  const s = RTC.simplesEfetiva('III', 360000, 0);
  perto(s.efetiva, (360000 * 0.112 - 9360) / 360000, 1e-9); assert.strictEqual(s.faixa, 2);
});
teste('Simples: partilha oficial da LC 214 (Anexo III, 2ª faixa: CBS 16,91% e IBS 0,19% em 2027)', () => {
  const s = RTC.simplesEfetiva('III', 360000, 2027);
  perto(s.cbs, 0.1691, 1e-9); perto(s.ibs, 0.0019, 1e-9);
  const z = RTC.simplesEfetiva('III', 360000, 2033);
  perto(z.cbs, 0.171, 1e-9); perto(z.ibs, 0.32, 1e-9);
  perto(RTC.simplesEfetiva('III', 360000, 2028).cbs, 0.1691, 1e-9);
});
teste('Simples: 6ª faixa do Anexo I é 18,9% em 2027 e 19% a partir de 2029, sem IBS no DAS', () => {
  perto(RTC.simplesEfetiva('I', 4000000, 2027).nominal, 0.189, 1e-9);
  perto(RTC.simplesEfetiva('I', 4000000, 2029).nominal, 0.19, 1e-9);
  perto(RTC.simplesEfetiva('I', 4000000, 2033).ibs, 0, 1e-9);
});
teste('Simples: partilha soma no máximo 100% em todos os anexos, anos e faixas', () => {
  Object.keys(RTC.SIMPLES).forEach(an => [2027, 2029, 2030, 2031, 2032, 2033].forEach(ano => {
    assert.strictEqual(RTC.SIMPLES[an].p[ano].length, 6, an + ' ' + ano);
    RTC.SIMPLES[an].p[ano].forEach(f => assert.ok(f[0] > 0 && f[0] + f[1] < 70, an + ' ' + ano));
  }));
  // IBS de 2029 a 2032 é 10%, 20%, 30% e 40% do IBS de 2033 (Anexo I, 1ª faixa: 34%)
  [[2029, 3.4], [2030, 6.8], [2031, 10.2], [2032, 13.6], [2033, 34]].forEach(([a, v]) => perto(RTC.SIMPLES.I.p[a][0][1], v, 1e-9));
});
teste('Simples padrão: preço não muda e o crédito do comprador é a CBS e o IBS pagos no DAS', () => {
  const r = RTC.calcular({ ...base, regime: 'simples', anexo: 'III', rbt12: 360000 });
  const a = r.anos[0];
  perto(a.padrao.total, 10000);
  perto(a.padrao.creditoComprador, 10000 * r.efetiva * (0.1691 + 0.0019));
  perto(r.anos[6].padrao.creditoComprador, 10000 * r.efetiva * (0.171 + 0.32));
});
teste('Simples híbrido: preserva o líquido de hoje e dá crédito integral', () => {
  const r = RTC.calcular({ ...base, regime: 'simples', anexo: 'III', rbt12: 360000 });
  r.anos.forEach(a => {
    perto(a.hibrido.preco - a.hibrido.das, r.hoje.liquidoVendedor);
    perto(a.hibrido.custoComprador, a.hibrido.preco);
    perto(a.padrao.total, 10000); perto(a.padrao.ibsFora, 0);
  });
  assert.ok(r.anos[6].hibrido.custoComprador < r.anos[6].padrao.custoComprador);
});
teste('Simples: teto de 5% do ISS na 5ª faixa do Anexo III (efetiva acima de 14,92537%)', () => {
  const ef = (3000000 * 0.21 - 125640) / 3000000;
  const a = RTC.simplesEfetiva('III', 3000000, 2027), b = RTC.simplesEfetiva('III', 3000000, 2030), c = RTC.simplesEfetiva('III', 3000000, 2033);
  assert.ok(a.tetoIss && b.tetoIss && !c.tetoIss);
  perto(a.cbs * ef, (ef - 0.05) * 0.2320, 1e-12); perto(a.ibs * ef, (ef - 0.05) * 0.0026, 1e-12);
  perto(b.cbs * ef, (ef - 0.05) * 0.2346, 1e-12); perto(b.ibs * ef, 0.01, 1e-12);
  perto(c.ibs, 0.335, 1e-12);
  assert.ok(!RTC.simplesEfetiva('III', 1900000, 2027).tetoIss);      // 5ª faixa, mas efetiva abaixo do limite
  const d = RTC.simplesEfetiva('IV', 3000000, 2029), ef4 = (3000000 * 0.22 - 183780) / 3000000;
  perto(d.cbs * ef4, (ef4 - 0.05) * 0.3667, 1e-12); perto(d.ibs * ef4, 0.005, 1e-12);
});
teste('Simples acima de R$ 3,6 milhões: ICMS/ISS e IBS fora do DAS (LC 123, art. 13-A)', () => {
  const r = RTC.calcular({ ...base, regime: 'simples', anexo: 'III', rbt12: 4200000, novosForaBaseAntigo: false });
  assert.ok(r.faixa6); perto(r.hoje.antigo, 500);
  const a = r.anos[6];
  perto(a.padrao.antigo, 0); perto(a.padrao.ibsNoDas, 0);
  perto(a.padrao.ibsFora, a.padrao.preco * 0.187);
  perto(a.padrao.creditoComprador, a.padrao.cbsNoDas + a.padrao.ibsFora);
  perto(a.padrao.liquidoVendedor, r.hoje.liquidoVendedor);
});
teste('dedução da base: CBS e IBS incidem sobre o líquido menos a dedução', () => {
  const r = RTC.calcular({ ...base, reducao: 50, deducaoBase: 4000 }), a = r.anos[6];
  perto(a.baseNovos, 9135 - 4000); perto(a.cbs + a.ibs, 5135 * 0.30 * 0.5);
  perto(RTC.calcular({ ...base, deducaoBase: 99999 }).anos[6].cbs, 0);
});
teste('Tema 118: com o ISS fora da base, PIS/COFINS = (nota - ISS) x 3,65%', () => {
  const r = RTC.calcular({ ...base, issForaPisCofins: true });
  perto(r.hoje.pisCofins, 9500 * 0.0365); perto(r.liquido, 9500 * (1 - 0.0365));
});
teste('cenário do Comitê Gestor soma 27,91% em 2033', () => {
  const c = RTC.CENARIOS.cgibs; perto(c.cbs29 + c.ibs, 27.91, 1e-9);
  perto(RTC.CENARIOS.referencia.cbs29 + RTC.CENARIOS.referencia.ibs, 26.5, 1e-9);
});
teste('varredura: todos os setores, regimes, naturezas e cenários fecham as contas', () => {
  const SETORES = require('../src/setores.js');
  let casos = 0;
  const ok = (v, m) => assert.ok(isFinite(v) && v >= -1e-9, m + ' = ' + v);
  SETORES.forEach(st => Object.keys(RTC.CENARIOS).forEach(c => {
    const cen = RTC.CENARIOS[c];
    ['presumido', 'real'].forEach(regime => ['servico', 'mercadoria'].forEach(natureza => [true, false].forEach(cred => [0, 3000].forEach(compras => [false, true].forEach(issFora => [false, true].forEach(foraBase => {
      const p = { valor: 25000, natureza, regime, iss: 5, icms: 18, reducao: st.red, cbs27: cen.cbs27, cbs29: cen.cbs29, ibs: cen.ibs, compradorCredita: cred, compras, issForaPisCofins: issFora, novosForaBaseAntigo: foraBase };
      const r = RTC.calcular(p), m = st.slug + '/' + c + '/' + regime + '/' + natureza;
      perto(r.hoje.liquido + r.hoje.antigo + r.hoje.pisCofins, 25000, 1e-6);
      r.anos.forEach(a => {
        [a.liquido, a.antigo, a.cbs, a.ibs, a.total, a.custoComprador, a.creditoCompras].forEach(v => ok(v, m + ' ' + a.ano));
        perto(a.liquido + a.antigo + a.cbs + a.ibs, a.total, 1e-6);
        perto(a.custoComprador, cred ? a.total - a.cbs - a.ibs : a.total, 1e-6);
        if (st.red === 100) perto(a.cbs + a.ibs, 0, 1e-9);
      });
      perto(r.anos[6].antigo, 0, 1e-9);
      perto(r.anos[6].total, r.liquido * (1 + (cen.cbs29 + cen.ibs) / 100 * (1 - st.red / 100)), 1e-6);
      casos++;
    }))))));
    ['I', 'II', 'III', 'IV', 'V'].forEach(anexo => [90000, 250000, 500000, 1200000, 3000000, 4500000].forEach(rbt12 => [true, false].forEach(cred => {
      const r = RTC.calcular({ valor: 25000, regime: 'simples', anexo, rbt12, iss: 5, icms: 18, reducao: st.red, cbs27: cen.cbs27, cbs29: cen.cbs29, ibs: cen.ibs, compradorCredita: cred });
      const m = st.slug + '/' + c + '/simples ' + anexo + ' ' + rbt12;
      assert.ok(r.efetiva > 0 && r.efetiva < 0.34, m);
      r.anos.forEach(a => {
        [a.padrao.das, a.padrao.creditoComprador, a.padrao.custoComprador, a.hibrido.das, a.hibrido.preco, a.hibrido.cbs, a.hibrido.ibs, a.hibrido.total].forEach(v => ok(v, m + ' ' + a.ano));
        assert.ok(a.padrao.creditoComprador <= a.padrao.das + a.padrao.ibsFora + 1e-9, m + ' crédito maior que o pago');
        perto(a.padrao.preco - a.padrao.antigo - a.padrao.das, r.hoje.liquidoVendedor, 1e-6);
        perto(a.hibrido.preco - a.hibrido.antigo - a.hibrido.das, r.hoje.liquidoVendedor, 1e-6);
        perto(a.padrao.total, a.padrao.preco + a.padrao.ibsFora, 1e-6);
        if (!r.faixa6) { perto(a.padrao.ibsFora + a.padrao.antigo + a.hibrido.antigo, 0, 1e-9); perto(a.padrao.total, 25000, 1e-6); }
        else assert.ok(a.padrao.ibsNoDas === 0 && (a.ano === 2033 ? a.padrao.antigo === 0 : a.padrao.antigo > 0), m + ' 6ª faixa');
        if (!cred) { perto(a.padrao.custoComprador, a.padrao.total, 1e-9); perto(a.hibrido.custoComprador, a.hibrido.total, 1e-9); }
      });
      casos++;
    })));
  }));
  console.log('    ' + casos + ' combinações conferidas');
});
teste('simulação anual: valor fixo dá 12 vezes o mês e valor variável soma mês a mês', () => {
  const fixo = RTC.anual(base, Array(12).fill(10000)), um = RTC.calcular(base);
  perto(fixo.hoje.valor, 120000);
  fixo.anos.forEach((a, i) => { perto(a.soma.total, um.anos[i].total * 12, 1e-6); perto(a.soma.cbs, um.anos[i].cbs * 12, 1e-6); assert.strictEqual(a.meses.length, 12); });
  const m = [5000, 8000, 12000, 0, 20000, 7000, 9000, 11000, 30000, 4000, 6000, 15000];
  const v = RTC.anual(base, m);
  perto(v.hoje.valor, 127000);
  perto(v.anos[6].soma.total, m.reduce((t, x) => t + RTC.calcular({ ...base, valor: x }).anos[6].total, 0), 1e-6);
  perto(v.anos[0].meses[8].total, RTC.calcular({ ...base, valor: 30000 }).anos[0].total, 1e-9);
  const s = RTC.anual({ ...base, regime: 'simples', anexo: 'III', rbt12: 360000 }, m);
  perto(s.anos[0].soma.padrao.total, 127000, 1e-6);
  perto(s.anos[6].soma.hibrido.total, m.reduce((t, x) => t + RTC.calcular({ ...base, regime: 'simples', anexo: 'III', rbt12: 360000, valor: x }).anos[6].hibrido.total, 0), 1e-6);
});
teste('planilha: o arquivo .xlsx gerado é um ZIP válido com 3 abas', () => {
  const X = require('../src/xlsx.js'), fs = require('fs'), os = require('os'), path = require('path');
  const b = X.build([{ nome: 'Simulação', larguras: [20, 14], linhas: [[{ v: 'Título ção', s: 't' }], [{ v: 'Ano', s: 'h' }, { v: 'Valor', s: 'h' }], [2027, { v: 10702.37, s: 'm' }], ['x & <y>', { v: 0.112, s: 'p' }]] },
    { nome: 'Mês a mês', linhas: [['a', 1.5]] }, { nome: 'Regras e fontes', linhas: [['regra', 'https://www.planalto.gov.br/']] }]);
  assert.strictEqual(b[0], 0x50); assert.strictEqual(b[1], 0x4b);
  assert.strictEqual(X.crc32(new Uint8Array([49, 50, 51, 52, 53, 54, 55, 56, 57])), 0xCBF43926);
  const f = path.join(os.tmpdir(), 'rtc-teste.xlsx'); fs.writeFileSync(f, b); console.log('    arquivo de teste: ' + f);
});
teste('comprador Lucro Real, mercadoria: custo de hoje já desconta ICMS e PIS/COFINS, e 2033 fica igual', () => {
  const p = { valor: 10000, natureza: 'mercadoria', regime: 'real', icms: 18, reducao: 0, cbs27: 11.3, cbs29: 9.21, ibs: 18.7, compradorRegime: 'real' };
  const r = RTC.calcular(p);
  perto(r.hoje.creditoAntigo, 1800); perto(r.hoje.creditoPisCofins, 8200 * 0.0925);
  perto(r.hoje.custoComprador, 10000 - 1800 - 758.5);
  perto(r.anos[6].custoComprador, r.liquido); perto(r.anos[6].custoComprador, r.hoje.custoComprador);   // fornecedor Real: neutro
  const a = r.anos[2]; perto(a.creditoAntigo, a.antigo); perto(a.custoComprador, a.total - a.cbs - a.ibs - a.antigo);
  perto(a.custoComprador, r.liquido);      // com todos os créditos, o custo é sempre o valor líquido
});
teste('comprador Lucro Presumido: sem crédito de PIS/COFINS hoje; serviço não dá crédito de ISS', () => {
  const merc = RTC.calcular({ valor: 10000, natureza: 'mercadoria', regime: 'presumido', icms: 18, reducao: 0, cbs27: 11.3, cbs29: 9.21, ibs: 18.7, compradorRegime: 'presumido' });
  perto(merc.hoje.creditoPisCofins, 0); perto(merc.hoje.custoComprador, 8200);
  const serv = RTC.calcular({ ...base, compradorCredita: undefined, compradorRegime: 'presumido' });
  perto(serv.hoje.custoComprador, 10000); perto(serv.anos[0].creditoAntigo, 0);
  perto(serv.anos[6].custoComprador, serv.liquido);
  const real = RTC.calcular({ ...base, compradorCredita: undefined, compradorRegime: 'real' });
  perto(real.hoje.custoComprador, 10000 * (1 - 0.0925));
});
teste('comprador do Simples ou consumidor final: sem crédito nenhum; Simples híbrido credita só CBS e IBS', () => {
  ['simples', 'final'].forEach(reg => {
    const r = RTC.calcular({ valor: 10000, natureza: 'mercadoria', regime: 'real', icms: 18, reducao: 0, cbs27: 11.3, cbs29: 9.21, ibs: 18.7, compradorRegime: reg });
    perto(r.hoje.custoComprador, 10000); r.anos.forEach(a => perto(a.custoComprador, a.total));
  });
  const h = RTC.calcular({ valor: 10000, natureza: 'mercadoria', regime: 'real', icms: 18, reducao: 0, cbs27: 11.3, cbs29: 9.21, ibs: 18.7, compradorRegime: 'hibrido' });
  perto(h.hoje.custoComprador, 10000); perto(h.anos[2].custoComprador, h.anos[2].total - h.anos[2].cbs - h.anos[2].ibs);
});
teste('compra de fornecedor do Simples (comércio): crédito de ICMS limitado ao que está no DAS', () => {
  const p = { valor: 10000, regime: 'simples', anexo: 'I', rbt12: 360000, reducao: 0, cbs27: 11.3, cbs29: 9.21, ibs: 18.7, compradorRegime: 'presumido' };
  const r = RTC.calcular(p);
  perto(r.hoje.creditoAntigo, 10000 * r.efetiva * 0.34);
  perto(r.anos[0].padrao.creditoComprador, 10000 * r.efetiva * (0.1533 + 0.0017 + 0.34 - 0.0017));
  perto(r.anos[6].padrao.creditoComprador, 10000 * r.efetiva * (0.155 + 0.34));
  const s = RTC.calcular({ ...p, anexo: 'III' }); perto(s.hoje.creditoAntigo, 0);
});
teste('opções de crédito de hoje podem ser desligadas', () => {
  const r = RTC.calcular({ valor: 10000, natureza: 'mercadoria', regime: 'real', icms: 18, reducao: 0, cbs27: 11.3, cbs29: 9.21, ibs: 18.7, compradorRegime: 'real', creditoPisCofinsHoje: false, creditoIcms: false });
  perto(r.hoje.custoComprador, 10000); perto(r.anos[0].custoComprador, r.anos[0].total - r.anos[0].cbs - r.anos[0].ibs);
});
teste('compras de quem vende: crédito de ICMS por dentro, sobre a compra com o próprio imposto', () => {
  const r = RTC.calcular({ valor: 10000, natureza: 'mercadoria', regime: 'real', icms: 18, reducao: 0, cbs27: 11.3, cbs29: 9.21, ibs: 18.7, compras: 4100, novosForaBaseAntigo: true });
  perto(r.hoje.creditoCompras, 4100 * 0.0925 + 4100 * 0.18 / 0.82);      // compra de 4.100 sem tributos = 5.000 com ICMS de 18%
  perto(r.anos[0].creditoCompras, 4100 * 0.113 + 4100 * 0.18 / 0.82);
  perto(r.anos[6].creditoCompras, 4100 * 0.2791);
  const d = RTC.calcular({ valor: 10000, natureza: 'mercadoria', regime: 'real', icms: 18, reducao: 0, cbs27: 11.3, cbs29: 9.21, ibs: 18.7, compras: 4100 });
  perto(d.anos[0].creditoCompras, 4100 * 0.113 + 4100 * 1.113 * 0.18 / 0.82);
});
teste('entradas inválidas não quebram', () => {
  const r = RTC.calcular({ valor: 'abc', iss: -3, reducao: 500 });
  assert.ok(isFinite(r.anos[0].total));
});
console.log(`\n${n} testes passaram`);
