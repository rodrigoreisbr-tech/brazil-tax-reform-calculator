/* Interface da calculadora. Depende de window.RTC (engine.js) e window.SETORES (injetado no build). */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var SET = window.SETORES, RTC = window.RTC;
  var num = function (s) {
    s = String(s == null ? '' : s).trim().replace(/[^\d.,-]/g, '');
    if (s.indexOf(',') >= 0 || /^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
    var n = parseFloat(s); return isFinite(n) ? n : 0;
  };
  var brl = function (v) { return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); };
  var n2 = function (v) { if (Math.abs(v) < 0.005) v = 0; return v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  var pct = function (v, d) { d = d == null ? 2 : d; return (v * 100).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }) + '%'; };
  var dec = function (v) { return String(v).replace('.', ','); };
  var setor = function () { var s = $('setor').value; return SET.filter(function (x) { return x.slug === s; })[0] || SET[0]; };
  var radio = function (name) { var e = document.querySelector('input[name=' + name + ']:checked'); return e ? e.value : ''; };
  var setRadio = function (name, v) { var e = document.querySelector('input[name=' + name + '][value="' + v + '"]'); if (e) e.checked = true; };
  var delta = function (v, base) {
    if (!base) return '';
    var r = v / base - 1, cls = Math.abs(r) < 0.0005 ? 'eq' : r > 0 ? 'up' : 'down';
    var txt = cls === 'eq' ? 'igual a hoje' : (r > 0 ? '▲ ' : '▼ ') + pct(Math.abs(r), 1) + ' vs hoje';
    return '<small class="d ' + cls + '">' + txt + '</small>';
  };
  var varTxt = function (v, base) {
    var r = v / base - 1; if (Math.abs(r) < 0.0005) return 'igual ao de hoje';
    return pct(Math.abs(r), 1) + (r > 0 ? ' acima' : ' abaixo') + ' de hoje';
  };

  function abrirSecaoInicial() { var d = document.getElementById(location.hash.slice(1)); if (d && d.tagName === 'DETAILS') { d.open = true; setTimeout(function () { d.scrollIntoView(); }, 0); } }
  function ler() {
    var s = setor(), nat = radio('natureza');
    var p = {
      perspectiva: radio('persp'), setor: s, valor: num($('valor').value), regime: $('regime').value,
      natureza: nat, iss: num($('aliq').value), icms: num($('aliq').value), reducao: s.red,
      cbs27: num($('cbs27').value), cbs29: num($('cbs29').value), ibs: num($('ibs').value),
      compradorRegime: s.semCredito ? 'final' : $('cregime').value, creditoPisCofinsHoje: $('cpc').checked, creditoIcms: $('cicms').checked, issForaPisCofins: $('issfora').checked, novosForaBaseAntigo: $('forabase').checked, anexo: $('anexo').value, rbt12: num($('rbt12').value),
      compras: num($('compras').value), deducaoBase: s.ded ? num($('ded').value) : 0
    };
    p.compradorCredita = p.compradorRegime === 'real' || p.compradorRegime === 'presumido' || p.compradorRegime === 'hibrido';
    p.meses = lerMeses(p.valor);
    if ($('varia').checked) p.valor = p.meses.reduce(function (t, v) { return t + v; }, 0) / 12;
    return p;
  }

  function card(rot, val, sub) { return '<div class="kpi"><span>' + rot + '</span><strong>' + val + '</strong>' + (sub || '') + '</div>'; }

  function barras(linhas, max) {
    return linhas.map(function (l) {
      var w = function (v) { return (Math.max(v, 0) / max * 100).toFixed(2) + '%'; };
      return '<div class="bar"><span>' + l.ano + '</span><div class="track" role="img" aria-label="' + l.aria + '">' +
        l.partes.map(function (p) { return '<i style="width:' + w(p[0]) + ';background:var(' + p[1] + ')"></i>'; }).join('') +
        '</div><span class="v">' + brl(l.total) + '</span></div>';
    }).join('');
  }

  function renderRegular(p, r) {
    var venda = p.perspectiva !== 'compra', B = r.valor, a27 = r.anos[0], a33 = r.anos[6];
    var rotAnt = r.servico ? 'ISS' : 'ICMS', C0 = r.hoje.custoComprador;
    var hojeTxt = C0 < B - 0.005 ? ' Hoje, com os créditos que essa empresa já toma, o custo é de ' + brl(C0) + '.' : '';
    var temCompras = venda && p.compras > 0;
    var tribHoje = r.hoje.antigo + r.hoje.pisCofins;
    var sub = function (t) { return '<small class="d eq">' + t + '</small>'; };
    $('kpis').innerHTML = venda
      ? card('Nota em 2027', brl(a27.total), delta(a27.total, B)) +
        card('Nota em 2033', brl(a33.total), delta(a33.total, B)) +
        card('Tributos na nota em 2033', brl(a33.recolher), sub('hoje: ' + brl(tribHoje))) +
        (p.compradorCredita ? card('Custo do cliente com crédito em 2033', brl(a33.custoComprador), delta(a33.custoComprador, C0))
          : card('Preço ao consumidor em 2033', brl(a33.total), delta(a33.total, B)))
      : card('Total da nota em 2027', brl(a27.total), delta(a27.total, B)) +
        card('Total da nota em 2033', brl(a33.total), delta(a33.total, B)) +
        card('Crédito a aproveitar em 2033', brl(a33.creditoComprador), sub(p.compradorCredita ? 'CBS + IBS da nota' : 'sem direito a crédito')) +
        card('Custo após crédito em 2033', brl(a33.custoComprador), delta(a33.custoComprador, C0));

    var msg;
    if (!B) msg = 'Informe o valor da nota para ver o resultado.';
    else if (venda) {
      msg = 'Para manter o valor líquido de <strong>' + brl(r.liquido) + '</strong>, a nota passa de ' + brl(B) + ' para <strong>' + brl(a27.total) + ' em 2027</strong> e <strong>' + brl(a33.total) + ' em 2033</strong>. ';
      msg += p.compradorCredita
        ? 'O cliente do regime regular credita a CBS e o IBS destacados: o custo dele fica em ' + brl(a33.custoComprador) + ' em 2033, ' + varTxt(a33.custoComprador, C0) + '.' + hojeTxt + ' Para consumidor final ou cliente sem crédito, vale o total da nota.'
        : 'Sem crédito para o cliente, o preço final fica ' + varTxt(a33.total, B) + ' em 2033.';
      if (temCompras) msg += ' Com ' + brl(p.compras) + ' de compras com crédito por mês, o valor a recolher em 2033 cai de ' + brl(a33.recolher) + ' para ' + brl(Math.max(a33.liquidoRecolher, 0)) + '.';
    } else {
      msg = 'O fornecedor mantém o valor líquido de <strong>' + brl(r.liquido) + '</strong>. A nota passa de ' + brl(B) + ' para ' + brl(a27.total) + ' em 2027 e ' + brl(a33.total) + ' em 2033. ';
      msg += p.compradorCredita
        ? 'Com o crédito de CBS e IBS, o custo efetivo é de <strong>' + brl(a27.custoComprador) + ' em 2027</strong> e <strong>' + brl(a33.custoComprador) + ' em 2033</strong>, ' + varTxt(a33.custoComprador, C0) + '.' + hojeTxt
        : 'Sem aproveitamento de crédito, a CBS e o IBS viram custo: ' + varTxt(a33.total, B) + ' em 2033.';
    }
    if (p.setor.red === 100) msg += ' Este setor tem alíquota zero de CBS e IBS.';
    $('msg').innerHTML = msg;

    var max = Math.max.apply(null, [B].concat(r.anos.map(function (a) { return a.total; }))) || 1;
    var linhas = [{ ano: 'Hoje', total: B, aria: 'Composição da nota hoje', partes: [[r.liquido, '--c-liq'], [r.hoje.antigo, '--c-ant'], [r.hoje.pisCofins, '--c-pc']] }]
      .concat(r.anos.map(function (a) { return { ano: a.ano, total: a.total, aria: 'Composição da nota em ' + a.ano, partes: [[a.liquido, '--c-liq'], [a.antigo, '--c-ant'], [a.cbs, '--c-cbs'], [a.ibs, '--c-ibs']] }; }));
    $('legenda').innerHTML = leg('--c-liq', 'Valor líquido') + leg('--c-ant', rotAnt + ' (por dentro)') + leg('--c-pc', 'PIS/COFINS (hoje)') + leg('--c-cbs', 'CBS (por fora)') + leg('--c-ibs', 'IBS (por fora)');
    $('bars').innerHTML = barras(linhas, max);

    var th = '<tr><th>Ano</th><th>Valor líquido</th><th>' + rotAnt + '</th><th>CBS</th><th>IBS</th><th>Total da nota</th>';
    th += venda ? (temCompras ? '<th>Créditos de compras</th><th class="k">A recolher</th>' : '<th class="k">Custo do cliente' + (p.compradorCredita ? ' com crédito' : '') + '</th>')
      : '<th>Créditos de quem compra</th><th class="k">Custo após crédito</th>';
    $('thead').innerHTML = th + '</tr>';
    var h = r.hoje, rows = '<tr class="now"><td>Hoje</td><td>' + n2(r.liquido) + '</td><td>' + n2(h.antigo) + '<small>' + pct(h.aliqAntigo) + '</small></td><td>' + n2(h.pisCofins) + '<small>PIS/COFINS</small></td><td>-</td><td>' + n2(B) + '</td>';
    rows += venda ? (temCompras ? '<td>' + n2(-h.creditoCompras) + '</td><td class="k">' + n2(h.liquidoRecolher) + '</td>' : '<td class="k">' + n2(C0) + '</td>') : '<td>' + (h.creditoComprador ? n2(-h.creditoComprador) : '-') + '</td><td class="k">' + n2(C0) + '</td>';
    rows += '</tr>';
    r.anos.forEach(function (a) {
      rows += '<tr><td>' + a.ano + '</td><td>' + n2(a.liquido) + '</td><td>' + n2(a.antigo) + '<small>' + pct(a.aliqAntigo) + '</small></td><td>' + n2(a.cbs) + '<small>' + pct(a.aliqCbs) + '</small></td><td>' + n2(a.ibs) + '<small>' + pct(a.aliqIbs) + '</small></td><td class="s">' + n2(a.total) + '</td>';
      if (venda && temCompras) rows += '<td>' + n2(-a.creditoCompras) + '</td><td class="k">' + n2(a.liquidoRecolher) + (a.liquidoRecolher < 0 ? '<small>saldo credor</small>' : '') + '</td>';
      else if (venda) rows += '<td class="k">' + n2(a.custoComprador) + delta(a.custoComprador, C0) + '</td>';
      else rows += '<td>' + (a.creditoComprador ? n2(-a.creditoComprador) : '-') + '</td><td class="k">' + n2(a.custoComprador) + delta(a.custoComprador, C0) + '</td>';
      rows += '</tr>';
    });
    $('tbody').innerHTML = rows;
    return 'Nota de ' + brl(B) + ' hoje (' + p.setor.nome + '): ' + brl(a27.total) + ' em 2027 e ' + brl(a33.total) + ' em 2033.' + (p.compradorCredita ? ' Custo com crédito em 2033: ' + brl(a33.custoComprador) + '.' : '');
  }

  function leg(c, t) { return '<span><b style="background:var(' + c + ')"></b>' + t + '</span>'; }

  function renderSimples(p, r) {
    var B = r.valor, a27 = r.anos[0], a33 = r.anos[6], C0 = r.hoje.custoComprador;
    $('kpis').innerHTML =
      card('DAS de hoje', brl(r.das), '<small class="d eq">alíquota efetiva de ' + pct(r.efetiva) + ' (' + r.faixa + 'ª faixa)' + (r.faixa6 ? ', mais ' + brl(r.hoje.antigo) + ' de ' + (r.servico ? 'ISS' : 'ICMS') + ' fora do DAS' : '') + '</small>') +
      card((p.compradorCredita ? 'Custo do cliente PJ' : 'Preço ao cliente') + ' em 2033, por dentro do DAS', brl(a33.padrao.custoComprador), delta(a33.padrao.custoComprador, C0)) +
      card((p.compradorCredita ? 'Custo do cliente PJ' : 'Preço ao cliente') + ' em 2033, no híbrido', brl(a33.hibrido.custoComprador), delta(a33.hibrido.custoComprador, C0));
    var rotCusto = p.compradorCredita ? 'Custo do cliente PJ' : 'Preço ao cliente';
    var dif = a33.padrao.custoComprador - a33.hibrido.custoComprador;
    var msg = !B ? 'Informe o valor da nota para ver o resultado.' :
      (r.faixa6 ? '<strong>Acima de R$ 3,6 milhões</strong>, o ICMS ou o ISS e o IBS ficam fora do DAS. Sem a opção pelo híbrido, a nota vai a ' + brl(a27.padrao.total) + ' em 2027 e ' + brl(a33.padrao.total) + ' em 2033, e o cliente do regime regular credita a CBS paga no DAS e o IBS cobrado por fora: '
        : '<strong>Por dentro do DAS</strong>, o preço continua em ' + brl(B) + ' e o cliente do regime regular credita só a CBS e o IBS pagos dentro do DAS, conforme a partilha oficial: ') + brl(a27.padrao.creditoComprador) + ' em 2027 e ' + brl(a33.padrao.creditoComprador) + ' em 2033. ' +
      '<strong>No híbrido</strong>, a CBS e o IBS são cobrados por fora e o cliente credita tudo. ' +
      (p.compradorCredita
        ? (dif / a33.padrao.custoComprador > 0.01 ? 'Em 2033 o custo do cliente PJ fica ' + brl(dif) + ' menor no híbrido (' + pct(dif / a33.padrao.custoComprador, 1) + '). Quem vende para empresas tende a ganhar competitividade com o híbrido.'
          : 'Nesta faixa a diferença para o cliente PJ é pequena (' + brl(Math.abs(dif)) + ' em 2033). A escolha depende mais dos créditos das compras e do custo de apurar fora do DAS.')
        : 'Para consumidor final, o híbrido leva a nota a ' + brl(a33.hibrido.total) + ' em 2033, contra ' + brl(a33.padrao.total) + ' por dentro do DAS. Quem vende para pessoa física tende a ficar por dentro do DAS.');
    $('msg').innerHTML = msg;

    var max = Math.max.apply(null, [B].concat(r.anos.map(function (a) { return a.hibrido.total; }))) || 1;
    $('legenda').innerHTML = leg('--c-liq', 'Preço sem CBS e IBS') + leg('--c-cbs', 'CBS (por fora)') + leg('--c-ibs', 'IBS (por fora)');
    $('bars').innerHTML = '<p class="hint">Total da nota no híbrido, ano a ano. Por dentro do DAS a nota fica em ' + brl(a33.padrao.total) + (r.faixa6 ? ' em 2033' : '') + '.</p>' +
      barras(r.anos.map(function (a) { return { ano: a.ano, total: a.hibrido.total, aria: 'Nota no híbrido em ' + a.ano, partes: [[a.hibrido.preco, '--c-liq'], [a.hibrido.cbs, '--c-cbs'], [a.hibrido.ibs, '--c-ibs']] }; }), max);

    $('thead').innerHTML = '<tr class="grp"><th></th><th colspan="3">Por dentro do DAS</th><th colspan="4">Híbrido (CBS e IBS por fora)</th></tr>' +
      '<tr><th>Ano</th><th>Total da nota</th><th>Crédito do cliente</th><th class="k">' + rotCusto + '</th><th>Preço sem CBS e IBS</th><th>CBS + IBS</th><th>Total da nota</th><th class="k">' + rotCusto + '</th></tr>';
    $('tbody').innerHTML = r.anos.map(function (a) {
      var x = a.padrao, y = a.hibrido;
      return '<tr><td>' + a.ano + '</td><td>' + n2(x.total) + '</td><td>' + n2(-x.creditoComprador) + '</td><td class="k">' + n2(x.custoComprador) + delta(x.custoComprador, C0) + '</td><td>' + n2(y.preco) + '</td><td>' + n2(y.cbs + y.ibs) + '<small>' + pct(y.aliqCbs + y.aliqIbs) + '</small></td><td class="s">' + n2(y.total) + '</td><td class="k">' + n2(y.custoComprador) + delta(y.custoComprador, C0) + '</td></tr>';
    }).join('');
    return 'Simples Nacional, nota de ' + brl(B) + ': em 2033 o ' + rotCusto.toLowerCase() + ' fica em ' + brl(a33.padrao.custoComprador) + ' por dentro do DAS e ' + brl(a33.hibrido.custoComprador) + ' no híbrido.';
  }

  /* ---- Simulação anual e mês a mês ---- */
  var MES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  function lerMeses(valor) {
    var out = [], i, vazio = true;
    for (i = 0; i < 12; i++) if ($('m' + i).value.trim()) vazio = false;
    if ($('varia').checked && vazio) for (i = 0; i < 12; i++) $('m' + i).value = brl(valor);
    for (i = 0; i < 12; i++) out.push($('varia').checked ? num($('m' + i).value) : valor);
    return out;
  }
  // Matrizes numéricas: servem para a tela e para a planilha. Primeira coluna é rótulo.
  function matAno(p, A, rotulo) {
    var simples = A.tipo === 'simples', ant = simples ? '' : (p.natureza === 'mercadoria' ? 'ICMS' : 'ISS'), h = A.hoje;
    if (simples) return { head: [rotulo, 'DAS, por dentro', 'Notas, por dentro do DAS', 'Crédito do cliente, por dentro', 'Custo do cliente, por dentro', 'DAS, híbrido', 'CBS + IBS por fora, híbrido', 'Notas, híbrido', 'Custo do cliente, híbrido'],
      rows: [['Hoje', h.das, h.total, h.creditoComprador, h.custoComprador, h.das, 0, h.total, h.custoComprador]].concat(A.anos.map(function (a) {
        var x = a.soma.padrao, y = a.soma.hibrido;
        return [a.ano, x.das, x.total, x.creditoComprador, x.custoComprador, y.das, y.cbs + y.ibs, y.total, y.custoComprador];
      })) };
    return { head: [rotulo, 'Notas', 'Valor líquido', ant, 'PIS/COFINS', 'CBS', 'IBS', 'Tributos na nota', 'Créditos de quem compra', 'Custo de quem compra'],
      rows: [['Hoje', h.total, h.liquido, h.antigo, h.pisCofins, 0, 0, h.antigo + h.pisCofins, h.creditoComprador, h.custoComprador]].concat(A.anos.map(function (a) {
        var s = a.soma;
        return [a.ano, s.total, s.liquido, s.antigo, 0, s.cbs, s.ibs, s.recolher, s.creditoComprador, s.custoComprador];
      })) };
  }
  function matMes(p, A, i, valores) {
    var simples = A.tipo === 'simples', ant = p.natureza === 'mercadoria' ? 'ICMS' : 'ISS', a = A.anos[i];
    var head = simples ? ['Mês', 'Nota hoje', 'Nota, por dentro do DAS', 'Custo do cliente, por dentro', 'Nota, híbrido', 'Custo do cliente, híbrido']
      : ['Mês', 'Nota hoje', 'Valor líquido', ant, 'CBS', 'IBS', 'Nota em ' + a.ano, 'Custo do cliente'];
    var rows = a.meses.map(function (m, k) {
      return simples ? [MES[k], valores[k], m.padrao.total, m.padrao.custoComprador, m.hibrido.total, m.hibrido.custoComprador]
        : [MES[k], valores[k], m.liquido, m.antigo, m.cbs, m.ibs, m.total, m.custoComprador];
    });
    var tot = ['Total do ano'], c, k;
    for (c = 1; c < head.length; c++) { tot[c] = 0; for (k = 0; k < rows.length; k++) tot[c] += rows[k][c]; }
    rows.push(tot);
    return { head: head, rows: rows };
  }
  function tabelaHtml(m, base) {
    var h = '<thead><tr>' + m.head.map(function (t, i) { return '<th' + (i === m.head.length - 1 ? ' class="k"' : '') + '>' + t + '</th>'; }).join('') + '</tr></thead><tbody>';
    m.rows.forEach(function (r) {
      var cls = r[0] === 'Hoje' ? ' class="now"' : r[0] === 'Total do ano' ? ' class="tot"' : '';
      h += '<tr' + cls + '>' + r.map(function (v, i) {
        if (i === 0) return '<td>' + v + '</td>';
        var ult = i === r.length - 1;
        return '<td' + (ult ? ' class="k"' : '') + '>' + n2(v) + (ult && base && r[0] !== 'Hoje' && r[0] !== 'Total do ano' ? delta(v, base) : '') + '</td>';
      }).join('') + '</tr>';
    });
    return h + '</tbody>';
  }
  var ultimo = null;
  function renderAnual(p, r) {
    var A = RTC.anual(p, p.meses);
    ultimo = { p: p, r: r, A: A };
    var mA = matAno(p, A, 'Ano');
    $('t-anual').innerHTML = tabelaHtml(mA, A.hoje.custoComprador);
    var i = Math.max(0, $('anomes').selectedIndex);
    $('t-mes').innerHTML = tabelaHtml(matMes(p, A, i, p.meses));
    var simples = A.tipo === 'simples', a27 = A.anos[0].soma, a33 = A.anos[6].soma;
    $('msg-anual').innerHTML = !A.hoje.total ? '' : 'No ano, as notas somam <strong>' + brl(A.hoje.total) + '</strong> hoje. ' + (simples
      ? 'Por dentro do DAS: ' + brl(a27.padrao.total) + ' em 2027 e ' + brl(a33.padrao.total) + ' em 2033. No híbrido: ' + brl(a27.hibrido.total) + ' em 2027 e ' + brl(a33.hibrido.total) + ' em 2033.'
      : 'Com as mesmas vendas, somam <strong>' + brl(a27.total) + ' em 2027</strong> e <strong>' + brl(a33.total) + ' em 2033</strong>, com ' + brl(a33.recolher) + ' de tributos na nota em 2033' + (p.compradorCredita ? ' e ' + brl(a33.creditoComprador) + ' de crédito para o cliente.' : '.'));
  }

  /* ---- Planilha Excel ---- */
  function cent(v) { return Math.abs(v) < 0.005 ? 0 : Math.round(v * 100) / 100; }
  function celulas(m) {
    return [m.head.map(function (t) { return { v: t, s: 'h' }; })].concat(m.rows.map(function (r) {
      return r.map(function (v, i) { return i === 0 ? { v: v, s: r[0] === 'Total do ano' ? 'b' : undefined } : { v: cent(v), s: r[0] === 'Total do ano' ? 'mb' : 'm' }; });
    }));
  }
  function baixarExcel() {
    if (!ultimo) return;
    var p = ultimo.p, A = ultimo.A, simples = A.tipo === 'simples', hoje = new Date();
    var data = ('0' + hoje.getDate()).slice(-2) + '/' + ('0' + (hoje.getMonth() + 1)).slice(-2) + '/' + hoje.getFullYear();
    var tipico = RTC.anual(p, [p.valor]);
    var par = [['Setor', p.setor.nome], ['Tratamento do setor', (p.setor.red === 100 ? 'Alíquota zero' : p.setor.red ? 'Redução de ' + p.setor.red + '%' : 'Alíquota cheia') + ' de CBS e IBS (' + p.setor.lei + ')'],
      ['Regime da empresa', simples ? 'Simples Nacional, Anexo ' + p.anexo : p.regime === 'real' ? 'Lucro Real' : 'Lucro Presumido']];
    if (simples) par.push(['Faturamento dos últimos 12 meses', { v: p.rbt12, s: 'm' }]);
    else par.push(['Tipo de operação', p.natureza === 'mercadoria' ? 'Mercadoria (ICMS)' : 'Serviço (ISS)'], ['Alíquota do ' + (p.natureza === 'mercadoria' ? 'ICMS' : 'ISS') + ' hoje', { v: num($('aliq').value) / 100, s: 'p' }]);
    par.push(['Valor mensal médio da nota hoje', { v: p.valor, s: 'm' }], ['Valor varia mês a mês', $('varia').checked ? 'Sim' : 'Não'],
      ['Regime de quem compra', p.setor.semCredito ? 'Sem crédito: vedado por lei (' + p.setor.semCredito + ')' : $('cregime').options[$('cregime').selectedIndex].text],
      ['Créditos de hoje de quem compra', (p.compradorRegime === 'real' && p.creditoPisCofinsHoje ? 'PIS e COFINS de 9,25%' : 'sem PIS e COFINS') + '; ' + ((p.compradorRegime === 'real' || p.compradorRegime === 'presumido') && p.creditoIcms ? 'ICMS da mercadoria' : 'sem ICMS')],
      ['CBS de referência em 2027 e 2028', { v: p.cbs27 / 100, s: 'p' }], ['CBS de 2029 em diante', { v: p.cbs29 / 100, s: 'p' }], ['IBS de referência', { v: p.ibs / 100, s: 'p' }],
      ['CBS e IBS na base do ICMS/ISS a partir de 2027', p.novosForaBaseAntigo ? 'Não (opção marcada na tela)' : 'Sim (posição do fisco)'],
      ['ISS na base do PIS/COFINS de hoje', p.issForaPisCofins ? 'Não (STF, Tema 118)' : 'Sim']);
    if (p.deducaoBase) par.push(['Deduções mensais da base de CBS e IBS', { v: p.deducaoBase, s: 'm' }]);
    if (p.compras) par.push(['Compras mensais com crédito', { v: p.compras, s: 'm' }]);
    var l1 = [[{ v: 'Simulação da Reforma Tributária: CBS e IBS de 2027 a 2033', s: 't' }], ['Gerada em ' + data + ' na calculadora da GoDataBlue'], [location.href], [],
      [{ v: 'Dados informados', s: 'b' }]].concat(par).concat([[], [{ v: 'Total por ano (soma dos 12 meses), em R$', s: 'b' }]]).concat(celulas(matAno(p, A, 'Ano')))
      .concat([[], [{ v: 'Mês típico (valor mensal médio), em R$', s: 'b' }]]).concat(celulas(matAno(p, tipico, 'Ano')));
    var m0 = matMes(p, A, 0, p.meses), l2 = [[{ v: 'Ano', s: 'h' }].concat(m0.head.map(function (t, i) { return { v: i === m0.head.length - 2 && !simples ? 'Nota no ano' : t, s: 'h' }; }))];
    A.anos.forEach(function (a, i) {
      matMes(p, A, i, p.meses).rows.forEach(function (r) {
        var tot = r[0] === 'Total do ano';
        l2.push([{ v: a.ano, s: tot ? 'b' : undefined }].concat(r.map(function (v, k) { return k === 0 ? { v: v, s: tot ? 'b' : undefined } : { v: cent(v), s: tot ? 'mb' : 'm' }; })));
      });
    });
    var l3 = [[{ v: 'Regras usadas no cálculo e fonte oficial de cada uma', s: 't' }], [],
      [{ v: 'O que a calculadora usa', s: 'h' }, { v: 'Valor ou regra', s: 'h' }, { v: 'Fonte oficial', s: 'h' }, { v: 'Link', s: 'h' }]]
      .concat(window.REFS).concat([[], [{ v: 'Como o cálculo é feito', s: 'b' }]]).concat(window.REGRAS.map(function (t) { return [t]; }))
      .concat([[], [{ v: 'Aviso', s: 'b' }], [window.AVISO]]);
    var bytes = XLSXLITE.build([{ nome: 'Simulação', larguras: [44, 18, 18, 18, 18, 18, 18, 18, 18, 18], linhas: l1 },
      { nome: 'Mês a mês', larguras: [8, 14, 16, 18, 18, 18, 18, 18, 18], linhas: l2 },
      { nome: 'Regras e fontes', larguras: [52, 46, 70, 80], linhas: l3 }]);
    var url = URL.createObjectURL(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    var a = document.createElement('a'); a.href = url; a.download = 'simulacao-reforma-tributaria.xlsx';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    aviso('Planilha gerada.');
    return bytes;
  }
  window.__rtcExcel = baixarExcel;

  var resumo = '';
  var manual = { aliq: false, anexo: false };
  function calc() {
    var p = ler(), simples = p.regime === 'simples';
    var faixa6 = simples && p.rbt12 > 3600000, comercio = p.anexo === 'I' || p.anexo === 'II';
    $('f-simples').hidden = !simples; $('f-nat').hidden = simples; $('f-aliq').hidden = simples && !faixa6;
    $('l-aliq').textContent = simples ? 'Alíquota do ' + (comercio ? 'ICMS' : 'ISS') + ' pago fora do DAS (%)' : p.natureza === 'mercadoria' ? 'Alíquota do ICMS hoje (%)' : 'Alíquota do ISS hoje (%)';
    $('f-ded').hidden = !p.setor.ded; $('h-ded').textContent = p.setor.ded || '';
    var mercadoria = simples ? comercio : p.natureza === 'mercadoria', cr = $('cregime').value;
    $('f-cpc').hidden = !!p.setor.semCredito || cr !== 'real';
    $('f-cicms').hidden = !!p.setor.semCredito || !mercadoria || (cr !== 'real' && cr !== 'presumido');
    $('f-compras').hidden = p.perspectiva === 'compra';
    $('f-issfora').hidden = simples || p.natureza === 'mercadoria';
    $('f-forabase').hidden = simples && !faixa6;
    $('l-forabase').textContent = 'Calcular o ' + ((simples ? comercio : p.natureza === 'mercadoria') ? 'ICMS' : 'ISS') + ' sem a CBS e o IBS na base (entendimento contrário ao do fisco)';
    $('cregime').disabled = !!p.setor.semCredito;
    $('h-credita').hidden = !p.setor.semCredito;
    $('h-credita').textContent = p.setor.semCredito ? 'Neste setor a lei veda o crédito de CBS e IBS para quem compra (' + p.setor.semCredito + ').' : '';
    $('setor-info').innerHTML = '<strong>' + (p.setor.red === 100 ? 'Alíquota zero' : p.setor.red ? 'Redução de ' + p.setor.red + '%' : 'Alíquota cheia') + '</strong> de CBS e IBS. Base: ' + p.setor.lei + ', classificação ' + p.setor.cct + ' da tabela da Receita.' + (p.setor.aviso ? ' <em>' + p.setor.aviso + '</em>' : '');
    var varia = $('varia').checked;
    $('f-meses').hidden = !varia; $('valor').disabled = varia;
    if (varia) $('valor').value = brl(p.valor);
    $('h-valor').textContent = varia ? 'Média dos 12 meses informados abaixo.' : '';
    var r = RTC.calcular(p);
    resumo = (simples ? renderSimples(p, r) : renderRegular(p, r));
    renderAnual(p, r);
    $('n-simples').hidden = !simples; $('n-regular').hidden = simples;
    $('n-teto').hidden = !(simples && r.anos[0].tetoIss);
    salvar(p);
  }

  /* Estado na URL (hash), para compartilhar a simulação sem criar URLs duplicadas para o Google. */
  function salvar(p) {
    var q = ['p=' + (p.perspectiva === 'compra' ? 'c' : 'v'), 's=' + p.setor.slug, 'v=' + Math.round(p.valor * 100) / 100, 'r=' + p.regime, 'n=' + (p.natureza === 'mercadoria' ? 'm' : 's'),
      'a=' + num($('aliq').value), 'cr=' + $('cregime').value, 'pc=' + ($('cpc').checked ? 1 : 0), 'ci=' + ($('cicms').checked ? 1 : 0), 'i=' + (p.issForaPisCofins ? 1 : 0), 'b=' + (p.novosForaBaseAntigo ? 1 : 0), 'x=' + p.anexo, 'f=' + p.rbt12, 'k=' + p.compras, 'd=' + num($('ded').value), 'mm=' + ($('varia').checked ? p.meses.join('_') : ''), 'cb=' + p.cbs27, 'c9=' + p.cbs29, 'ib=' + p.ibs].join('&');
    try { history.replaceState(null, '', '#' + q); } catch (e) { /* sem histórico */ }
  }
  function carregar() {
    var h = location.hash.replace(/^#/, ''); if (!h || h.indexOf('=') < 0) return false;
    var q = {}; h.split('&').forEach(function (kv) { var i = kv.indexOf('='); q[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1)); });
    if (q.s && SET.some(function (x) { return x.slug === q.s; })) $('setor').value = q.s;
    if (q.p) setRadio('persp', q.p === 'c' ? 'compra' : 'venda');
    if (q.n) setRadio('natureza', q.n === 'm' ? 'mercadoria' : 'servico');
    if (q.r) $('regime').value = q.r;
    if (q.v) $('valor').value = brl(num(q.v));
    if (q.a) { $('aliq').value = dec(num(q.a)); manual.aliq = true; }
    if (q.cr) $('cregime').value = q.cr; else if (q.c) $('cregime').value = q.c === '1' ? 'presumido' : 'final';
    if (q.pc) $('cpc').checked = q.pc === '1';
    if (q.ci) $('cicms').checked = q.ci === '1';
    if (q.i) $('issfora').checked = q.i === '1';
    if (q.b) $('forabase').checked = q.b === '1';
    if (q.x) { $('anexo').value = q.x; manual.anexo = true; }
    if (q.f) $('rbt12').value = brl(num(q.f));
    if (q.k && num(q.k)) $('compras').value = brl(num(q.k));
    if (q.d && num(q.d)) $('ded').value = brl(num(q.d));
    if (q.mm) { var mm = q.mm.split('_'); if (mm.length === 12) { $('varia').checked = true; mm.forEach(function (v, i) { $('m' + i).value = brl(num(v)); }); } }
    if (q.cb) $('cbs27').value = dec(num(q.cb)); if (q.c9) $('cbs29').value = dec(num(q.c9)); if (q.ib) $('ibs').value = dec(num(q.ib));
    var c = Object.keys(RTC.CENARIOS).filter(function (k) { var z = RTC.CENARIOS[k]; return z.cbs27 === num(q.cb) && z.cbs29 === num(q.c9) && z.ibs === num(q.ib); })[0];
    $('cenario').value = c || 'livre';
    return true;
  }

  function aplicarSetor() {
    var s = setor(), natAntes = radio('natureza');
    setRadio('natureza', s.n === 'm' ? 'mercadoria' : 'servico');
    // a troca de setor só mexe na alíquota e no anexo que o usuário não alterou à mão
    if (!manual.aliq || natAntes !== radio('natureza')) { $('aliq').value = dec(s.aliq != null ? s.aliq : (s.n === 'm' ? 18 : 5)); manual.aliq = false; }
    if (!manual.anexo) $('anexo').value = s.n === 'm' ? 'I' : 'III';
    $('cregime').value = (s.b2c || s.semCredito) ? 'final' : 'presumido';
  }
  function aplicarCenario() {
    var c = RTC.CENARIOS[$('cenario').value]; if (!c) return;
    $('cbs27').value = dec(c.cbs27); $('cbs29').value = dec(c.cbs29); $('ibs').value = dec(c.ibs);
  }
  function aviso(t) { var e = $('toast'); e.textContent = t; e.hidden = false; clearTimeout(aviso.t); aviso.t = setTimeout(function () { e.hidden = true; }, 2600); }
  function copiar(txt, ok) {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { aviso(ok); }, function () { aviso('Não foi possível copiar.'); });
    else aviso('Não foi possível copiar neste navegador.');
  }

  if (location.hash.indexOf('=') < 0) abrirSecaoInicial();
  var tinhaHash = carregar();
  if (!tinhaHash) { aplicarSetor(); aplicarCenario(); }
  $('setor').addEventListener('change', function () { aplicarSetor(); calc(); });
  $('aliq').addEventListener('input', function () { manual.aliq = true; });
  $('anexo').addEventListener('change', function () { manual.anexo = true; });
  $('cenario').addEventListener('change', function () { aplicarCenario(); calc(); });
  ['cbs27', 'cbs29', 'ibs'].forEach(function (id) { $(id).addEventListener('input', function () { $('cenario').value = 'livre'; }); });
  document.querySelector('#calc').addEventListener('input', calc);
  document.querySelector('#calc').addEventListener('change', calc);
  document.querySelectorAll('input[name=natureza]').forEach(function (e) {
    e.addEventListener('change', function () { $('aliq').value = dec(radio('natureza') === 'mercadoria' ? 18 : 5); manual.aliq = false; calc(); });
  });
  ['valor', 'rbt12', 'compras', 'ded', 'm0', 'm1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9', 'm10', 'm11'].forEach(function (id) {
    var el = $(id);
    el.addEventListener('blur', function () { if (el.value.trim() !== '') el.value = brl(num(el.value)); });
    el.addEventListener('focus', function () { el.select(); });
    el.addEventListener('keydown', function (e) { if (e.key === 'Enter') el.blur(); });
  });
  $('b-link').addEventListener('click', function () { copiar(location.href, 'Link da simulação copiado.'); });
  var emb = $('b-embed'); if (emb) emb.addEventListener('click', function () { copiar($('embed').textContent, 'Código copiado.'); });
  $('b-resumo').addEventListener('click', function () { copiar(resumo + ' Simulação em ' + location.href, 'Resumo copiado.'); });
  $('b-zap').addEventListener('click', function () { window.open('https://wa.me/?text=' + encodeURIComponent(resumo + ' Simulação: ' + location.href), '_blank', 'noopener'); });
  $('b-print').addEventListener('click', function () { window.print(); });
  // Seções recolhíveis: um link interno abre a seção de destino antes de rolar a página.
  function abrirSecao(id) { var d = id && document.getElementById(id); if (d && d.tagName === 'DETAILS') d.open = true; return d; }
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a[href^="#"]') : null; if (!a) return;
    var d = abrirSecao(a.getAttribute('href').slice(1));
    if (d) { e.preventDefault(); d.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  });
  window.addEventListener('beforeprint', function () { document.querySelectorAll('details.sec').forEach(function (d) { d.open = true; }); });
  $('b-excel').addEventListener('click', baixarExcel);
  $('varia').addEventListener('change', function () {
    if ($('varia').checked) { var v = num($('valor').value); for (var i = 0; i < 12; i++) if (!$('m' + i).value.trim()) $('m' + i).value = brl(v); }
    calc();
  });
  $('anomes').addEventListener('change', calc);
  document.querySelectorAll('.tabs button').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('.tabs button').forEach(function (x) { x.setAttribute('aria-selected', x === b ? 'true' : 'false'); });
      ['p-tipico', 'p-anual', 'p-mes'].forEach(function (id) { $(id).hidden = id !== b.getAttribute('data-p'); });
    });
  });
  calc();
})();
