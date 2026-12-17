"""Conferência independente do motor (tests/referencia.py).
Refaz as contas em Python, a partir das regras, e compara com o engine.js em milhares de casos sorteados.
As tabelas do Simples são lidas de tests/simples_lei.json, extraído do texto da LC 214/2025 no Planalto.
Uso: python3 tests/referencia.py"""
import json, random, subprocess, sys, os
AQUI = os.path.dirname(os.path.abspath(__file__))
LEI = json.load(open(os.path.join(AQUI, 'simples_lei.json')))
ANOS = [2027, 2028, 2029, 2030, 2031, 2032, 2033]
RESTA = {2027: 1, 2028: 1, 2029: .9, 2030: .8, 2031: .7, 2032: .6, 2033: 0}      # ADCT, arts. 128 e 129
FASE_IBS = {2029: .1, 2030: .2, 2031: .3, 2032: .4, 2033: 1}
TETOS = [180000, 360000, 720000, 1800000, 3600000, 4800000]

def taxas(ano, c):
    corte = 1 - c['reducao'] / 100
    if ano <= 2028:                     # LC 214, arts. 344 e 347
        cbs, ibs = max(c['cbs27'] / 100 - 0.001, 0), 0.001
    else:
        cbs, ibs = c['cbs29'] / 100, c['ibs'] / 100 * FASE_IBS[ano]
    return cbs, ibs, cbs * corte, ibs * corte

def comprador(c):
    r = c['compradorRegime']
    novo = r in ('real', 'presumido', 'hibrido')
    return novo, r == 'real' and c['creditoPisCofinsHoje'], r in ('real', 'presumido') and c['creditoIcms']

def regular(c):
    nota, servico = c['valor'], c['natureza'] == 'servico'
    pc = 0.0925 if c['regime'] == 'real' else 0.0365
    al = (c['iss'] if servico else c['icms']) / 100
    velho = nota * al
    base_pc = nota if (servico and not c['issForaPisCofins']) else nota - velho
    liq = nota - velho - base_pc * pc
    novo, cred_pc, cred_icms = comprador(c)
    custo_hoje = nota - (0.0925 * (nota if servico else nota - velho) if cred_pc else 0) - (velho if (cred_icms and not servico) else 0)
    out = {'liquido': liq, 'hoje_custo': custo_hoje, 'anos': []}
    for ano in ANOS:
        cbs_c, ibs_c, cbs_r, ibs_r = taxas(ano, c)
        base = max(liq - c['deducaoBase'], 0)                 # LC 214, art. 12
        cbs, ibs = base * cbs_r, base * ibs_r
        it = al * RESTA[ano]
        if c['novosForaBaseAntigo']:
            antigo = liq / (1 - it) - liq                       # imposto antigo só sobre o preço sem CBS e IBS
        else:
            antigo = (liq + cbs + ibs) * it / (1 - it)          # por dentro, com CBS e IBS na base
        total = liq + antigo + cbs + ibs
        custo = total - (cbs + ibs if novo else 0) - (antigo if (cred_icms and not servico) else 0)
        out['anos'].append({'total': total, 'antigo': antigo, 'cbs': cbs, 'ibs': ibs, 'custo': custo})
    return out

def faixa(rbt): return next(i for i, t in enumerate(TETOS) if rbt <= t)

def efet(anexo, rbt, ano):
    f = faixa(rbt); tab = LEI[anexo]
    al, ded = tab['aliq27' if ano in (2027, 2028) else 'aliq29'][f]
    ef = (rbt * al / 100 - ded) / rbt
    if ano == 0: return f, ef, 0, 0
    cbs, ibs = [v / 100 for v in tab['part'][str(2027 if ano == 2028 else ano)][f]]
    lim = {'III': 0.1492537, 'IV': 0.125}.get(anexo)
    if lim and f == 4 and ano <= 2032 and ef > lim:            # teto de 5% do ISS, nota dos anexos
        k = {'III': (0.2320, 0.2346, 0.0026), 'IV': (0.3627, 0.3667, 0.0040)}[anexo]
        cbs = (ef - 0.05) * (k[0] if ano <= 2028 else k[1]) / ef
        ibs = ((ef - 0.05) * k[2] if ano <= 2028 else {2029: .005, 2030: .01, 2031: .015, 2032: .02}[ano]) / ef
    return f, ef, cbs, ibs

def simples(c):
    nota, anexo, rbt = c['valor'], c['anexo'], c['rbt12']
    servico = anexo in ('III', 'IV', 'V')
    f, ef0, _, _ = efet(anexo, rbt, 0)
    seis = f == 5
    al = ((c['iss'] if servico else c['icms']) / 100) if seis else 0
    liq = nota - nota * ef0 - nota * al
    novo, cred_pc, cred_icms = comprador(c)
    fatia = 0 if servico else LEI[anexo]['part']['2033'][f][1] / 100
    icms_hoje = 0 if servico else (nota * al if seis else nota * ef0 * fatia)
    custo_hoje = nota - (icms_hoje if cred_icms else 0) - (0.0925 * (nota - icms_hoje) if cred_pc else 0)
    out = {'hoje_custo': custo_hoje, 'das': nota * ef0, 'anos': []}
    for ano in ANOS:
        _, ef, pcbs, pibs = efet(anexo, rbt, ano)
        cbs_c, ibs_c, cbs_r, ibs_r = taxas(ano, c)
        it = al * RESTA[ano]
        def resolve(ef_das, t_cbs, t_ibs):
            # incógnita: preço P sem os tributos por fora. P - antigo - DAS = líquido de hoje
            t = t_cbs + t_ibs
            if it == 0: a = 0
            elif c['novosForaBaseAntigo']: a = it
            else: a = it * (1 + t) / (1 + it * t)   # antigo = it x (P + (P - antigo) x t)
            P = liq / (1 - a - ef_das); antigo = P * a
            base = max(P - antigo - c['deducaoBase'], 0)
            return P, antigo, base * t_cbs, base * t_ibs
        P, ant, _, ibs_f = resolve(ef, 0, ibs_r if seis else 0)
        icms_ano = 0 if servico else (ant if seis else P * ef * max(fatia - pibs, 0))
        cred = (P * ef * (pcbs + pibs) + ibs_f if novo else 0) + (icms_ano if cred_icms else 0)
        pad = {'total': P + ibs_f, 'custo': P + ibs_f - cred}
        P2, ant2, c2, i2 = resolve(ef * (1 - pcbs - pibs), cbs_r, ibs_r)
        icms2 = 0 if servico else (ant2 if seis else P2 * ef * max(fatia - pibs, 0))
        hib = {'total': P2 + c2 + i2, 'custo': P2 + c2 + i2 - (c2 + i2 if novo else 0) - (icms2 if cred_icms else 0)}
        out['anos'].append({'padrao': pad, 'hibrido': hib})
    return out

def caso(rnd):
    cen = rnd.choice([(11.3, 9.21, 18.7), (11.3, 8.8, 17.7), (11.3, 11.3, 18.7), (rnd.uniform(5, 14), rnd.uniform(5, 14), rnd.uniform(10, 22))])
    return {'valor': round(rnd.uniform(500, 400000), 2), 'natureza': rnd.choice(['servico', 'mercadoria']),
            'regime': rnd.choice(['presumido', 'real', 'simples']), 'iss': rnd.choice([0, 2, 2.9, 3.5, 5]), 'icms': rnd.choice([4, 7, 12, 17, 18, 20.5, 25]),
            'reducao': rnd.choice([0, 0, 30, 40, 50, 60, 70, 100]), 'cbs27': cen[0], 'cbs29': cen[1], 'ibs': cen[2],
            'compradorRegime': rnd.choice(['real', 'presumido', 'hibrido', 'simples', 'final']),
            'creditoPisCofinsHoje': rnd.random() < .8, 'creditoIcms': rnd.random() < .8,
            'issForaPisCofins': rnd.random() < .3, 'novosForaBaseAntigo': rnd.random() < .3,
            'deducaoBase': rnd.choice([0, 0, 0, 600, 5000]), 'anexo': rnd.choice(['I', 'II', 'III', 'IV', 'V']),
            'rbt12': round(rnd.choice([rnd.uniform(30000, 4800000), 180000, 360000, 720000, 1800000, 3600000, 3600000.01, 4800000]), 2), 'compras': 0}

def main(n=6000):
    rnd = random.Random(20261201); casos = [caso(rnd) for _ in range(n)]
    js = "const R=require('%s');const c=JSON.parse(require('fs').readFileSync(0,'utf8'));process.stdout.write(JSON.stringify(c.map(p=>R.calcular(p))))" % os.path.join(AQUI, '..', 'src', 'engine.js').replace('\\', '/')
    motor = json.loads(subprocess.run(['node', '-e', js], input=json.dumps(casos).encode(), capture_output=True, check=True).stdout)
    pior, erros = 0, []
    def cmp(nome, a, b, i):
        nonlocal pior
        d = abs(a - b); pior = max(pior, d)
        if d > 0.005: erros.append((i, nome, round(a, 4), round(b, 4)))
    for i, (c, m) in enumerate(zip(casos, motor)):
        if c['regime'] == 'simples':
            r = simples(c); cmp('das', r['das'], m['das'], i); cmp('custo hoje', r['hoje_custo'], m['hoje']['custoComprador'], i)
            for a, b in zip(r['anos'], m['anos']):
                for k in ('padrao', 'hibrido'):
                    cmp(k + ' total', a[k]['total'], b[k]['total'], i); cmp(k + ' custo', a[k]['custo'], b[k]['custoComprador'], i)
        else:
            r = regular(c); cmp('liquido', r['liquido'], m['liquido'], i); cmp('custo hoje', r['hoje_custo'], m['hoje']['custoComprador'], i)
            for a, b in zip(r['anos'], m['anos']):
                cmp('total', a['total'], b['total'], i); cmp('antigo', a['antigo'], b['antigo'], i)
                cmp('cbs', a['cbs'], b['cbs'], i); cmp('ibs', a['ibs'], b['ibs'], i); cmp('custo', a['custo'], b['custoComprador'], i)
    print('%d casos comparados, maior diferença: R$ %.6f, divergências acima de meio centavo: %d' % (n, pior, len(erros)))
    for e in erros[:10]: print('  caso', e, json.dumps(casos[e[0]]))
    return 1 if erros else 0

if __name__ == '__main__': sys.exit(main())
