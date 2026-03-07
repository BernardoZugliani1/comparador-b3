"""
Gerador de dados estáticos — Renda Passiva B3
Uso: python generate-data.py
Sem dependências externas (apenas stdlib do Python 3.8+)
Gera: data.js com STATIC_DATA pronto para commit no GitHub
"""

import json, time, sys, os
from datetime import datetime
from urllib.request import urlopen, Request
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode, quote
from http.cookiejar import CookieJar
from urllib.request import build_opener, HTTPCookieProcessor

# ── Tickers ──────────────────────────────────────────────────
ALL_T = [
    # Ações Dividendos
    'EGIE3','ISAE4','TAEE11','SAPR11','CSMG3','VIVT3','BBSE3','ITUB4',
    # FIIs Tijolo
    'HGLG11','KNRI11','VISC11','BTLG11','XPML11',
    # ETFs de Acúmulo
    'BOVA11','IVVB11','DIVO11','DIVD11','SMAL11',
]

UA = ('Mozilla/5.0 (Windows NT 10.0; Win64; x64) '
      'AppleWebKit/537.36 (KHTML, like Gecko) '
      'Chrome/122.0.0.0 Safari/537.36')

# ── Sessão (cookie jar automático) ───────────────────────────
cj = CookieJar()
opener = build_opener(HTTPCookieProcessor(cj))
crumb = ''

def get(url, extra_headers=None):
    headers = {'User-Agent': UA, 'Accept': 'application/json'}
    if extra_headers:
        headers.update(extra_headers)
    req = Request(url, headers=headers)
    with opener.open(req, timeout=20) as r:
        return r.read()

def init_session():
    global crumb
    sys.stdout.write('Iniciando sessão Yahoo Finance... ')
    sys.stdout.flush()
    try:
        get('https://finance.yahoo.com/', {'Accept': 'text/html'})
        time.sleep(0.8)
        crumb = get('https://query2.finance.yahoo.com/v1/test/getcrumb',
                    {'Accept': 'text/plain'}).decode().strip()
        if not crumb or '<' in crumb:
            raise ValueError('Crumb inválido')
        print(f'OK (crumb: {crumb[:6]}...)')
    except Exception as e:
        print(f'AVISO: {e} — tentando sem crumb')
        crumb = ''

# ── Fetch Yahoo Finance ───────────────────────────────────────
def fetch_ticker(ticker, retries=4):
    base = (f'https://query2.finance.yahoo.com/v8/finance/chart/{ticker}.SA'
            f'?range=20y&interval=1mo&includeAdjustedClose=true&events=div%2Csplit')
    url = f'{base}&crumb={quote(crumb)}' if crumb else base

    for i in range(retries):
        try:
            data = get(url)
            j = json.loads(data)
            result = (j.get('chart') or {}).get('result') or []
            if not result:
                err = ((j.get('chart') or {}).get('error') or {}).get('description', 'Sem dados')
                raise ValueError(err)
            r = result[0]
            if len(r.get('timestamp') or []) < 12:
                raise ValueError('Histórico insuficiente')
            return r
        except HTTPError as e:
            if e.code in (401, 403):
                raise ValueError(f'HTTP {e.code} — bloqueado pelo Yahoo Finance')
            if i == retries - 1:
                raise ValueError(f'HTTP {e.code}')
            sys.stdout.write(f' [retry {i+1}]')
            sys.stdout.flush()
            time.sleep(1.5 * (i + 1))
        except Exception as e:
            if i == retries - 1:
                raise
            sys.stdout.write(f' [retry {i+1}]')
            sys.stdout.flush()
            time.sleep(1.5 * (i + 1))

# ── parseTicker (espelho de app.js) ──────────────────────────
def parse_ticker(raw):
    ts  = raw.get('timestamp') or []
    ind = raw.get('indicators') or {}
    adj_list = ((ind.get('adjclose') or [{}])[0].get('adjclose')
                or (ind.get('quote') or [{}])[0].get('close') or [])
    nom_list = (ind.get('quote') or [{}])[0].get('close') or adj_list
    divs   = (raw.get('events') or {}).get('dividends') or {}
    splits = (raw.get('events') or {}).get('splits')    or {}

    year_px  = {}
    year_nom = {}
    m_rets   = []
    prev     = None

    for i, ts_val in enumerate(ts):
        v = adj_list[i] if i < len(adj_list) else None
        if not v or v <= 0:
            continue
        y = datetime.utcfromtimestamp(ts_val).year
        year_px[y] = v
        n = nom_list[i] if i < len(nom_list) else None
        if n and n > 0:
            year_nom[y] = n
        if prev is not None:
            m_rets.append((v / prev - 1) * 100)
        prev = v

    ann_div = {}
    for d in divs.values():
        y = datetime.utcfromtimestamp(d['date']).year
        ann_div[y] = ann_div.get(y, 0) + d['amount']

    dy = {}
    for y, amt in ann_div.items():
        px = year_nom.get(y) or year_px.get(y)
        if px:
            dy[y] = amt / px * 100

    # Max drawdown
    cum = peak = 1.0
    max_dd = 0.0
    for r in m_rets:
        cum *= (1 + r / 100)
        if cum > peak:
            peak = cum
        dd = (cum - peak) / peak * 100
        if dd < max_dd:
            max_dd = dd

    # Split retroajuste
    split_list = sorted(
        [{'year': datetime.utcfromtimestamp(s['date']).year,
          'ratio': s['denominator'] / s['numerator']}
         for s in splits.values()],
        key=lambda x: x['year']
    )
    for sp in split_list:
        sy, ratio = sp['year'], sp['ratio']
        for y in list(year_px.keys()):
            if y < sy:
                year_px[y] *= ratio
                if y in year_nom:
                    year_nom[y] *= ratio

    ys = sorted(year_px.keys())
    rets = {}
    for i in range(1, len(ys)):
        rets[ys[i]] = (year_px[ys[i]] / year_px[ys[i-1]] - 1) * 100

    raw_divs = sorted(
        [{'date': datetime.utcfromtimestamp(d['date']).strftime('%Y-%m-%d'),
          'amount': d['amount'],
          'year': datetime.utcfromtimestamp(d['date']).year}
         for d in divs.values()],
        key=lambda x: x['date'], reverse=True
    )

    # Converter chaves int para str para compatibilidade JSON → JS
    return {
        'rets':    {str(k): v for k, v in rets.items()},
        'dy':      {str(k): v for k, v in dy.items()},
        'mRets':   m_rets,
        'maxDD':   max_dd,
        'yearPx':  {str(k): v for k, v in year_px.items()},
        'yearNom': {str(k): v for k, v in year_nom.items()},
        'rawDivs': raw_divs,
    }

# ── Main ─────────────────────────────────────────────────────
def main():
    print('=' * 45)
    print('  Gerador de dados estaticos - Renda Passiva B3')
    print('=' * 45)
    print()

    init_session()
    print()

    data   = {}
    failed = []

    for t in ALL_T:
        sys.stdout.write(f'  {t:<8} ')
        sys.stdout.flush()
        try:
            raw = fetch_ticker(t)
            parsed = parse_ticker(raw)
            anos     = len(parsed['rets'])
            dy_anos  = len(parsed['dy'])
            data[t]  = parsed
            print(f'OK  {anos} anos preco / {dy_anos} anos div')
        except Exception as e:
            print(f'FALHOU  {e}')
            failed.append(t)
        time.sleep(0.7)

    ok        = len(ALL_T) - len(failed)
    generated = datetime.utcnow().strftime('%Y-%m-%d')

    if ok == 0:
        print('\n❌ Nenhum ticker obtido. Verifique a conexão.')
        sys.exit(1)

    meta = {'generated': generated, 'tickers': ok, 'total': len(ALL_T), 'failed': failed}

    failed_note = f'  (falhou: {", ".join(failed)})' if failed else ''
    header = (
        f'// {"-"*57}\n'
        f'// Dados estaticos - Renda Passiva B3\n'
        f'// Gerado em: {generated}\n'
        f'// Tickers: {ok}/{len(ALL_T)}{failed_note}\n'
        f'// Para atualizar: python generate-data.py\n'
        f'// {"-"*57}\n'
    )
    content = (header +
               f'const STATIC_DATA = {json.dumps(data, separators=(",", ":"), ensure_ascii=False)};\n'
               f'const STATIC_DATA_META = {json.dumps(meta, separators=(",", ":"), ensure_ascii=False)};\n')

    out_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data.js')
    with open(out_path, 'w', encoding='utf-8') as f:
        f.write(content)

    kb = os.path.getsize(out_path) // 1024
    print()
    print('=' * 45)
    if failed:
        print(f'AVISO: {ok}/{len(ALL_T)} tickers - falharam: {", ".join(failed)}')
    else:
        print(f'OK: Todos os {ok} tickers obtidos com sucesso!')
    print(f'data.js salvo - {kb} KB')
    print()
    print('Proximo passo:')
    print('  git add data.js && git commit -m "Atualiza dados estaticos"')
    print('=' * 45)

if __name__ == '__main__':
    main()
