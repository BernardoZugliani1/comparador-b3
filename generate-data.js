/**
 * Gerador de dados estáticos — Renda Passiva B3
 * Uso: node generate-data.js
 * Requer: Node.js 18+ (fetch nativo)
 * Gera: data.js com STATIC_DATA pronto para commit
 */

const fs = require('fs');

// ── Tickers ──────────────────────────────────────────────────
const ALL_T = [
  'EGIE3','TRPL4','TAEE11','SAPR11','CSMG3','VIVT3','BBSE3','ITUB4',  // Ações Dividendos
  'HGLG11','KNRI11','VISC11','BTLG11','XPML11',                        // FIIs Tijolo
  'BOVA11','IVVB11','DIVO11','DIVD11','SMAL11',                        // ETFs
];

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36';

// ── Sessão Yahoo Finance (cookie + crumb) ────────────────────
let cookieStr = '';
let crumb = '';

async function initSession() {
  process.stdout.write('Iniciando sessão Yahoo Finance... ');
  try {
    const r = await fetch('https://finance.yahoo.com/', {
      headers: { 'User-Agent': UA, 'Accept': 'text/html,application/xhtml+xml' }
    });

    // Extrair cookies
    const setCookies = typeof r.headers.getSetCookie === 'function'
      ? r.headers.getSetCookie()
      : (r.headers.get('set-cookie') || '').split(/,(?=\s*[A-Za-z_-]+=)/);
    cookieStr = setCookies.map(c => c.split(';')[0]).filter(Boolean).join('; ');

    // Aguarda um momento antes de pedir o crumb
    await sleep(800);

    const cr = await fetch('https://query2.finance.yahoo.com/v1/test/getcrumb', {
      headers: { 'User-Agent': UA, 'Cookie': cookieStr, 'Accept': 'text/plain' }
    });
    crumb = (await cr.text()).trim();

    if (!crumb || crumb.includes('<')) throw new Error('Crumb inválido');
    console.log(`OK (crumb: ${crumb.slice(0, 6)}...)`);
  } catch(e) {
    console.log(`AVISO: ${e.message} — tentando sem crumb`);
    crumb = '';
  }
}

// ── Fetch Yahoo Finance ───────────────────────────────────────
async function fetchTicker(ticker, retries = 4) {
  const base = `https://query2.finance.yahoo.com/v8/finance/chart/${ticker}.SA` +
    `?range=20y&interval=1mo&includeAdjustedClose=true&events=div%2Csplit`;
  const url = crumb ? `${base}&crumb=${encodeURIComponent(crumb)}` : base;

  for (let i = 0; i < retries; i++) {
    try {
      const r = await fetch(url, {
        headers: { 'User-Agent': UA, 'Cookie': cookieStr, 'Accept': 'application/json' }
      });
      if (r.status === 401 || r.status === 403) throw new Error(`HTTP ${r.status} — crumb expirou?`);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const j = await r.json();
      const result = j?.chart?.result?.[0];
      if (!result) throw new Error(j?.chart?.error?.description || 'Sem dados');
      if ((result.timestamp || []).length < 12) throw new Error('Histórico insuficiente');
      return result;
    } catch(e) {
      if (i === retries - 1) throw e;
      const wait = 1200 * (i + 1);
      process.stdout.write(` [retry ${i+1}]`);
      await sleep(wait);
    }
  }
}

// ── parseTicker (espelho de app.js) ───────────────────────────
function parseTicker(raw) {
  const ts  = raw.timestamp || [];
  const adj = raw.indicators?.adjclose?.[0]?.adjclose || raw.indicators?.quote?.[0]?.close || [];
  const nom = raw.indicators?.quote?.[0]?.close || adj;
  const divs  = raw.events?.dividends || {};
  const splits = raw.events?.splits   || {};

  const yearPx = {}, yearNom = {}, mRets = [];
  let prev = null;
  for (let i = 0; i < ts.length; i++) {
    const v = adj[i]; if (!v || v <= 0) continue;
    const y = new Date(ts[i] * 1000).getFullYear();
    yearPx[y] = v;
    if (nom[i] && nom[i] > 0) yearNom[y] = nom[i];
    if (prev) mRets.push((v / prev - 1) * 100);
    prev = v;
  }

  const annDiv = {};
  for (const d of Object.values(divs)) {
    const y = new Date(d.date * 1000).getFullYear();
    annDiv[y] = (annDiv[y] || 0) + d.amount;
  }
  const dy = {};
  for (const [y, d] of Object.entries(annDiv)) {
    const px = yearNom[+y] ?? yearPx[+y];
    if (px) dy[+y] = d / px * 100;
  }

  // Max drawdown
  let cum = 1, peak = 1, maxDD = 0;
  for (const r of mRets) {
    cum *= (1 + r / 100);
    if (cum > peak) peak = cum;
    const dd = (cum - peak) / peak * 100;
    if (dd < maxDD) maxDD = dd;
  }

  // Split retroajuste
  const splitList = Object.values(splits)
    .map(s => ({ year: new Date(s.date * 1000).getFullYear(), ratio: s.denominator / s.numerator }))
    .sort((a, b) => a.year - b.year);
  for (const { year: sy, ratio } of splitList) {
    for (const y of Object.keys(yearPx).map(Number)) {
      if (y < sy) { yearPx[y] *= ratio; if (yearNom[y] != null) yearNom[y] *= ratio; }
    }
  }

  const ys = Object.keys(yearPx).map(Number).sort();
  const rets = {};
  for (let i = 1; i < ys.length; i++) rets[ys[i]] = (yearPx[ys[i]] / yearPx[ys[i-1]] - 1) * 100;

  const rawDivs = Object.values(divs)
    .map(d => ({
      date:   new Date(d.date * 1000).toISOString().slice(0, 10),
      amount: d.amount,
      year:   new Date(d.date * 1000).getFullYear()
    }))
    .sort((a, b) => b.date.localeCompare(a.date));

  return { rets, dy, mRets, maxDD, yearPx, yearNom, rawDivs };
}

// ── Utilitários ───────────────────────────────────────────────
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ── Main ──────────────────────────────────────────────────────
async function main() {
  console.log('═══════════════════════════════════════════');
  console.log('  Gerador de dados estáticos — Renda Passiva B3');
  console.log('═══════════════════════════════════════════\n');

  await initSession();
  console.log('');

  const data = {};
  const failed = [];

  for (const t of ALL_T) {
    process.stdout.write(`  ${t.padEnd(8)} `);
    try {
      const raw = await fetchTicker(t);
      data[t] = parseTicker(raw);
      const anos = Object.keys(data[t].rets).length;
      const dyAnos = Object.keys(data[t].dy).length;
      console.log(`✓  ${anos} anos preço · ${dyAnos} anos div`);
    } catch(e) {
      console.log(`✗  ${e.message}`);
      failed.push(t);
    }
    await sleep(700);
  }

  const ok = ALL_T.length - failed.length;
  const generated = new Date().toISOString().slice(0, 10);

  if (ok === 0) {
    console.error('\n❌ Nenhum ticker obtido. Verifique a conexão.');
    process.exit(1);
  }

  // Gerar data.js
  const content = `// ─────────────────────────────────────────────────────────────
// Dados estáticos — Renda Passiva B3
// Gerado em: ${generated}
// Tickers: ${ok}/${ALL_T.length}${failed.length ? `  (falhou: ${failed.join(', ')})` : ''}
// Para atualizar: node generate-data.js
// ─────────────────────────────────────────────────────────────
const STATIC_DATA = ${JSON.stringify(data)};
const STATIC_DATA_META = ${JSON.stringify({ generated, tickers: ok, total: ALL_T.length, failed })};
`;

  fs.writeFileSync('data.js', content, 'utf8');
  const kb = Math.round(Buffer.byteLength(content, 'utf8') / 1024);

  console.log('\n═══════════════════════════════════════════');
  if (failed.length) {
    console.log(`⚠️  ${ok}/${ALL_T.length} tickers — falharam: ${failed.join(', ')}`);
  } else {
    console.log(`✅ Todos os ${ok} tickers obtidos com sucesso!`);
  }
  console.log(`📄 data.js salvo — ${kb} KB`);
  console.log('\nPróximo passo: git add data.js && git commit -m "Atualiza dados estáticos"');
  console.log('═══════════════════════════════════════════\n');
}

main().catch(e => { console.error('\n❌ Erro fatal:', e.message); process.exit(1); });
