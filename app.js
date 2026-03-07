/* ──────────────────────────────────────────────────────────
   Comparador B3 — app.js   (1/4: Constantes · Cache · Tema · Fetch · Matemática)
────────────────────────────────────────────────────────── */

// ════════════════════════════════════════════════════════════
//  CONSTANTS
// ════════════════════════════════════════════════════════════
// ── Portfólios principais (foco da análise) ──────────────
const DIV_T  = ['EGIE3','TRPL4','TAEE11','SAPR11','CSMG3','VIVT3','BBSE3','ITUB4'];  // Renda B3
const GRW_T  = ['EQTL3','RADL3','TOTS3','ARZZ3','LREN3','RENT3','SBSP3','MULT3'];    // Crescimento B3
// ── Portfólio auxiliar (referência BofA 2026) ────────────
const UNF7_T = ['PETR4','VALE3','JBSS3','BBAS3','ABEV3','BBDC4','GGBR4'];            // Unforgettable 7
const BENCH  = 'BOVA11';
const ETF_BENCH = ['IVVB11','SMAL11'];
const ALL_T  = [...DIV_T,...GRW_T,...UNF7_T,BENCH,...ETF_BENCH];
const LAST_Y = new Date().getFullYear() - 1;
const TY     = Array.from({length:15},(_,i)=>LAST_Y-14+i);
const FETCH_FALLBACKS = {};

const CDI_H = {
  2009:9.88, 2010:9.77, 2011:11.60,2012:8.40, 2013:8.06,
  2014:10.81,2015:13.24,2016:14.00, 2017:9.93, 2018:6.42,
  2019:5.96, 2020:2.76, 2021:4.42,  2022:12.39,2023:11.72,
  2024:10.81,2025:14.32
};
const IPCA_H = {
  2009:4.31, 2010:5.91, 2011:6.50, 2012:5.84, 2013:5.91,
  2014:6.41, 2015:10.67,2016:6.29, 2017:2.95, 2018:3.75,
  2019:4.31, 2020:4.52, 2021:10.06,2022:5.79, 2023:4.62,
  2024:4.83, 2025:4.26
};
const EVENTOS = [
  {y:2008,label:'Crise 2008'},{y:2015,label:'Recessão BR'},
  {y:2016,label:'Impeachment'},{y:2020,label:'COVID-19'},{y:2022,label:'Eleições BR'},
];

const META = {
  // ── Renda B3 (portfólio principal de dividendos) ──────
  EGIE3: {name:'Engie Brasil',       tp:'div',sec:'Energia Elétrica'},
  TRPL4: {name:'ISA Cteep',          tp:'div',sec:'Energia Elétrica'},
  TAEE11:{name:'Taesa',              tp:'div',sec:'Energia Elétrica'},
  SAPR11:{name:'Sanepar',            tp:'div',sec:'Saneamento'},
  CSMG3: {name:'Copasa',             tp:'div',sec:'Saneamento'},
  VIVT3: {name:'Vivo / Telefônica',  tp:'div',sec:'Telecom'},
  BBSE3: {name:'BB Seguridade',      tp:'div',sec:'Seguros'},
  ITUB4: {name:'Itaú Unibanco',      tp:'div',sec:'Bancos'},
  // ── Crescimento B3 (portfólio principal de crescimento) ──
  EQTL3: {name:'Equatorial Energia',  tp:'grw',sec:'Energia Elétrica'},
  RADL3: {name:'Raia Drogasil',      tp:'grw',sec:'Farmácias'},
  TOTS3: {name:'TOTVS',              tp:'grw',sec:'Tecnologia'},
  ARZZ3: {name:'Arezzo',             tp:'grw',sec:'Varejo'},
  LREN3: {name:'Lojas Renner',       tp:'grw',sec:'Varejo'},
  RENT3: {name:'Localiza',           tp:'grw',sec:'Mobilidade'},
  SBSP3: {name:'Sabesp',             tp:'grw',sec:'Saneamento'},
  MULT3: {name:'Multiplan',          tp:'grw',sec:'Shoppings'},
  // ── Unforgettable 7 BofA 2026 (auxiliar) ─────────────
  PETR4: {name:'Petrobras',          tp:'grw',sec:'Petróleo'},
  VALE3: {name:'Vale',               tp:'grw',sec:'Mineração'},
  JBSS3: {name:'JBS',                tp:'grw',sec:'Alimentos'},
  BBAS3: {name:'Banco do Brasil',    tp:'grw',sec:'Bancos'},
  ABEV3: {name:'Ambev',              tp:'grw',sec:'Bebidas'},
  BBDC4: {name:'Bradesco',           tp:'grw',sec:'Bancos'},
  GGBR4: {name:'Gerdau',             tp:'grw',sec:'Siderurgia'},
  // ── Benchmark ─────────────────────────────────────────
  BOVA11:{name:'BOVA11 (Ibovespa)',  tp:'idx',sec:'ETF Índice'},
  // ── Legacy (mantido para KNOWN / Explorador) ──────────
  ISAE4: {name:'ISA Energia Brasil', tp:'div',sec:'Energia Elétrica'},
};

const KNOWN = Object.assign({}, META, {
  // ── ETFs / Benchmarks Globais ──
  IVVB11:{name:'iShares S&P 500 (USD→BRL)', tp:'etf',sec:'ETF Global'},
  SMAL11:{name:'iShares Small Cap B3',       tp:'etf',sec:'ETF Índice'},
  HASH11:{name:'Hashdex Nasdaq Cripto',      tp:'etf',sec:'ETF Cripto'},
  // ── FIIs ──
  MXRF11:{name:'Maxi Renda',          tp:'fii',sec:'FII Papel'},
  HGLG11:{name:'CSHG Logística',      tp:'fii',sec:'FII Tijolo'},
  KNRI11:{name:'Kinea Renda Imob.',   tp:'fii',sec:'FII Híbrido'},
  RBRF11:{name:'RBR Alpha',           tp:'fii',sec:'FII Fundo'},
  VISC11:{name:'Vinci Shopping',      tp:'fii',sec:'FII Tijolo'},
  BCFF11:{name:'BTG Fundo de Fundos', tp:'fii',sec:'FII Fundo'},
  XPML11:{name:'XP Malls',           tp:'fii',sec:'FII Tijolo'},
  HGRE11:{name:'CSHG Real Estate',   tp:'fii',sec:'FII Tijolo'},
  BTLG11:{name:'BTG Logística',       tp:'fii',sec:'FII Tijolo'},
  IRDM11:{name:'Iridium Recebíveis',  tp:'fii',sec:'FII Papel'},
  // ── Ações — universo ampliado ──
  WEGE3: {name:'Weg',                 tp:'grw',sec:'Industrial'},
  RENT3: {name:'Localiza',            tp:'grw',sec:'Mobilidade'},
  RAIL3: {name:'Rumo',                tp:'grw',sec:'Logística'},
  LREN3: {name:'Lojas Renner',        tp:'grw',sec:'Varejo'},
  MGLU3: {name:'Magazine Luiza',      tp:'grw',sec:'E-commerce'},
  CMIG4: {name:'Cemig',               tp:'div',sec:'Energia Elétrica'},
  ELET3: {name:'Eletrobras',          tp:'div',sec:'Energia Elétrica'},
  CPFE3: {name:'CPFL Energia',        tp:'div',sec:'Energia Elétrica'},
  ENBR3: {name:'Energias do Brasil',  tp:'div',sec:'Energia Elétrica'},
  ALUP11:{name:'Alupar',              tp:'div',sec:'Energia Elétrica'},
  SBSP3: {name:'Sabesp',              tp:'div',sec:'Saneamento'},
  KLBN11:{name:'Klabin',              tp:'div',sec:'Papel e Celulose'},
  SUZB3: {name:'Suzano',              tp:'grw',sec:'Papel e Celulose'},
  BRFS3: {name:'BRF',                 tp:'div',sec:'Alimentos'},
  SLCE3: {name:'SLC Agrícola',        tp:'div',sec:'Agronegócio'},
  TOTS3: {name:'Totvs',               tp:'grw',sec:'Tecnologia'},
  PRIO3: {name:'PetroRio',            tp:'grw',sec:'Petróleo'},
  RDOR3: {name:'Rede D\'Or',          tp:'grw',sec:'Saúde'},
  HAPV3: {name:'Hapvida',             tp:'grw',sec:'Saúde'},
  FLRY3: {name:'Fleury',              tp:'div',sec:'Saúde'},
  RADL3: {name:'Raia Drogasil',       tp:'grw',sec:'Farmácias'},
  EMBR3: {name:'Embraer',             tp:'grw',sec:'Aeronáutica'},
  AZUL4: {name:'Azul Linhas Aéreas',  tp:'grw',sec:'Aviação'},
  CYRE3: {name:'Cyrela',              tp:'grw',sec:'Construção Civil'},
  MRVE3: {name:'MRV Engenharia',      tp:'div',sec:'Construção Civil'},
  EZTC3: {name:'Eztec',               tp:'div',sec:'Construção Civil'},
  ITSA4: {name:'Itaúsa',              tp:'div',sec:'Holdings'},
  MULT3: {name:'Multiplan',           tp:'grw',sec:'Shoppings'},
  ALSO3: {name:'Allos',               tp:'div',sec:'Shoppings'},
  BRML3: {name:'BR Malls',            tp:'div',sec:'Shoppings'},
  PSSA3: {name:'Porto Seguro',        tp:'div',sec:'Seguros'},
  // Bancos & Financeiras
  SANB11:{name:'Santander Brasil',    tp:'grw',sec:'Bancos'},
  BMGB4: {name:'Banco BMG',           tp:'div',sec:'Bancos'},
  BPAC11:{name:'BTG Pactual',         tp:'grw',sec:'Bancos'},
  BRSR6: {name:'Banrisul',            tp:'div',sec:'Bancos'},
  B3SA3: {name:'B3 Bolsa de Valores', tp:'grw',sec:'Bolsa de Valores'},
  IRBR3: {name:'IRB Brasil RE',       tp:'grw',sec:'Seguros'},
  SULA11:{name:'SulAmérica Seguros',  tp:'div',sec:'Seguros'},
  WIZC3: {name:'Wiz Co',              tp:'div',sec:'Seguros'},
  // Energia
  AURE3: {name:'Auren Energia',       tp:'div',sec:'Energia Elétrica'},
  ENGI11:{name:'Energisa',            tp:'div',sec:'Energia Elétrica'},
  EQTL3: {name:'Equatorial Energia',  tp:'grw',sec:'Energia Elétrica'},
  CPLE6: {name:'Copel',               tp:'div',sec:'Energia Elétrica'},
  LIGT3: {name:'Light',               tp:'grw',sec:'Energia Elétrica'},
  TRPL4: {name:'ISA Cteep',           tp:'div',sec:'Energia Elétrica'},
  ENEV3: {name:'Eneva',               tp:'grw',sec:'Energia Elétrica'},
  TIET11:{name:'AES Tietê',           tp:'div',sec:'Energia Elétrica'},
  NEOE3: {name:'Neoenergia',          tp:'div',sec:'Energia Elétrica'},
  // Petróleo & Gás
  RECV3: {name:'PetroRecôncavo',      tp:'grw',sec:'Petróleo'},
  RRRP3: {name:'3R Petroleum',        tp:'grw',sec:'Petróleo'},
  UGPA3: {name:'Ultrapar',            tp:'div',sec:'Petróleo'},
  CSAN3: {name:'Cosan',               tp:'grw',sec:'Petróleo'},
  RAIZ4: {name:'Raízen Energia',      tp:'grw',sec:'Petróleo'},
  VBBR3: {name:'Vibra Energia',       tp:'div',sec:'Petróleo'},
  PETR3: {name:'Petrobras ON',        tp:'grw',sec:'Petróleo'},
  // Varejo
  PETZ3: {name:'Petz',                tp:'grw',sec:'Varejo'},
  SOMA3: {name:'Grupo Soma',          tp:'grw',sec:'Varejo'},
  ARZZ3: {name:'Arezzo',              tp:'grw',sec:'Varejo'},
  VIVA3: {name:'Vivara',              tp:'grw',sec:'Varejo'},
  ASAI3: {name:'Assaí Atacadista',    tp:'grw',sec:'Varejo'},
  PCAR3: {name:'Grupo Pão de Açúcar', tp:'grw',sec:'Varejo'},
  CEAB3: {name:'C&A Modas',           tp:'grw',sec:'Varejo'},
  GRND3: {name:'Grendene',            tp:'div',sec:'Varejo'},
  AMAR3: {name:'Marisa Lojas',        tp:'grw',sec:'Varejo'},
  MATD3: {name:'Mateus Grupo',        tp:'grw',sec:'Varejo'},
  // Saúde
  QUAL3: {name:'Qualicorp',           tp:'grw',sec:'Saúde'},
  PNVL3: {name:'Panvel Farmácias',    tp:'div',sec:'Farmácias'},
  ODPV3: {name:'Odontoprev',          tp:'div',sec:'Saúde'},
  DASA3: {name:'Dasa Diagnósticos',   tp:'grw',sec:'Saúde'},
  HYPE3: {name:'Hypera Pharma',       tp:'div',sec:'Farmácias'},
  // Agro
  AGRO3: {name:'BrasilAgro',          tp:'div',sec:'Agronegócio'},
  SMTO3: {name:'São Martinho',        tp:'div',sec:'Agronegócio'},
  TTEN3: {name:'Três Tentos',         tp:'grw',sec:'Agronegócio'},
  RANI3: {name:'Irani Papel',         tp:'div',sec:'Papel e Celulose'},
  CAML3: {name:'Camil Alimentos',     tp:'div',sec:'Alimentos'},
  BEEF3: {name:'Minerva Foods',       tp:'div',sec:'Alimentos'},
  MRFG3: {name:'Marfrig Global Foods',tp:'grw',sec:'Alimentos'},
  // Construção Civil
  EVEN3: {name:'Even Construtora',    tp:'grw',sec:'Construção Civil'},
  LAVV3: {name:'Lavvi',               tp:'grw',sec:'Construção Civil'},
  JHSF3: {name:'JHSF Participações',  tp:'grw',sec:'Construção Civil'},
  TRIS3: {name:'Trisul',              tp:'grw',sec:'Construção Civil'},
  DIRR3: {name:'Direcional Eng.',     tp:'grw',sec:'Construção Civil'},
  TEND3: {name:'Tenda',               tp:'grw',sec:'Construção Civil'},
  // Tecnologia
  LWSA3: {name:'Locaweb Services',    tp:'grw',sec:'Tecnologia'},
  CASH3: {name:'Méliuz',              tp:'grw',sec:'Tecnologia'},
  POSI3: {name:'Positivo Tecnologia', tp:'grw',sec:'Tecnologia'},
  INTB3: {name:'Intelbrás',           tp:'grw',sec:'Tecnologia'},
  // Telecom
  TIMS3: {name:'TIM Participações',   tp:'div',sec:'Telecom'},
  // Mineração & Siderurgia
  CMIN3: {name:'CSN Mineração',       tp:'grw',sec:'Mineração'},
  CSNA3: {name:'CSN',                 tp:'grw',sec:'Siderurgia'},
  USIM5: {name:'Usiminas PN',         tp:'grw',sec:'Siderurgia'},
  GOAU4: {name:'Metalúrgica Gerdau',  tp:'div',sec:'Siderurgia'},
  DXCO3: {name:'Dexco',               tp:'grw',sec:'Papel e Celulose'},
  // Logística & Transporte
  GOLL4: {name:'Gol Linhas Aéreas',   tp:'grw',sec:'Aviação'},
  CCRO3: {name:'CCR Rodovias',        tp:'div',sec:'Logística'},
  ECOR3: {name:'Ecorodovias',         tp:'div',sec:'Logística'},
  MOVI3: {name:'Movida',              tp:'grw',sec:'Mobilidade'},
  JSLG3: {name:'JSL Logística',       tp:'grw',sec:'Logística'},
  TGMA3: {name:'Tegma Logística',     tp:'div',sec:'Logística'},
  // Outros
  NTCO3: {name:'Natura &Co',          tp:'grw',sec:'Cosméticos'},
  YDUQ3: {name:'Yduqs',               tp:'grw',sec:'Educação'},
  MDIA3: {name:'M.Dias Branco',       tp:'div',sec:'Alimentos'},
  IGTI11:{name:'Iguatemi',            tp:'div',sec:'Shoppings'},
  COGN3: {name:'Cogna Educação',      tp:'grw',sec:'Educação'},
  LEVE3: {name:'Metal Leve',          tp:'div',sec:'Industrial'},
});

const COLORS = ['#3b82f6','#22c55e','#f59e0b','#a855f7','#ef4444','#06b6d4','#f97316','#8b5cf6'];

// ════════════════════════════════════════════════════════════
//  STATE
// ════════════════════════════════════════════════════════════
let CURR_PERIOD  = 15;
let SHOW_EVENTS  = false;
let SHOW_CDI     = true;
let SHOW_IPCA    = false;
let SHOW_IVVB11  = false;
let SHOW_SMAL11  = false;
let SHOW_UNF7    = false;
let BT_PERIOD    = 5;
const BT_WEIGHTS = {};
let AE_ASSETS    = [];
let AE_PERIOD    = 15;
let SAVED_PORTFOLIOS = {A:null, B:null, C:null};
let SC_DATA      = [];
let SC_SORT      = {col:'score', dir:-1};
let loadedN      = 0;
const totalN     = ALL_T.length;

// ════════════════════════════════════════════════════════════
//  CACHE  (localStorage TTL 24h)
// ════════════════════════════════════════════════════════════
const CACHE_TTL = 86400000;
const CACHE_PFX = 'b3_yf2_';

function cacheGet(key) {
  try {
    const s = localStorage.getItem(CACHE_PFX + key);
    if (!s) return null;
    const {ts, data} = JSON.parse(s);
    if (Date.now() - ts > CACHE_TTL) { localStorage.removeItem(CACHE_PFX + key); return null; }
    return data;
  } catch { return null; }
}
function cacheSet(key, data) {
  try { localStorage.setItem(CACHE_PFX + key, JSON.stringify({ts:Date.now(), data})); } catch {}
}

// ── VAULT (offline snapshot de todos os tickers) ──────────
const VAULT_KEY      = 'b3_offline_vault';
const VAULT_META_KEY = 'b3_offline_vault_meta';
const VAULT_VERSION  = 1;
const VAULT_DELAY_MS = 150;
let   VAULT_ABORT    = false;

function cacheGetStale(key) {
  try {
    const s = localStorage.getItem(CACHE_PFX + key);
    if (!s) return null;
    const { data } = JSON.parse(s);
    return data ?? null;
  } catch { return null; }
}
function vaultGet(ticker) {
  try {
    const raw = localStorage.getItem(VAULT_KEY);
    if (!raw) return null;
    return JSON.parse(raw)[ticker] ?? null;
  } catch { return null; }
}
function vaultGetMeta() {
  try { const s = localStorage.getItem(VAULT_META_KEY); return s ? JSON.parse(s) : null; }
  catch { return null; }
}
function vaultSave(dataMap) {
  try {
    let existing = {};
    try { existing = JSON.parse(localStorage.getItem(VAULT_KEY)||'{}'); } catch {}
    const merged = {...existing,...dataMap};
    localStorage.setItem(VAULT_KEY, JSON.stringify(merged));
    const meta = {ts:Date.now(), count:Object.keys(merged).length, version:VAULT_VERSION};
    localStorage.setItem(VAULT_META_KEY, JSON.stringify(meta));
    return meta;
  } catch(e) { console.warn('vaultSave failed:',e); return null; }
}

// ════════════════════════════════════════════════════════════
//  THEME
// ════════════════════════════════════════════════════════════
function setTheme(mode) {
  document.body.classList.toggle('light-mode', mode === 'light');
  const btn = document.getElementById('themeBtn');
  if (btn) btn.textContent = mode === 'light' ? '☀️' : '🌙';
  localStorage.setItem('b3_theme', mode);
  // Re-render charts to apply theme colors
  if (window.D) {
    updateCompare(CURR_PERIOD);
    const [ds, gs] = calcRadarScores(window.D.map);
    renderRadar(ds, gs);
    renderScatter(window.D.map);
    renderDonut(window.D.map);
    renderCorrelation(window.D.map);
  }
}
function toggleTheme() {
  setTheme(document.body.classList.contains('light-mode') ? 'dark' : 'light');
}

// ════════════════════════════════════════════════════════════
//  FETCH & PARSE
// ════════════════════════════════════════════════════════════
const PROXY1 = 'https://corsproxy.io/?';
const PROXY2 = 'https://api.allorigins.win/raw?url=';

async function fetchYFRaw(ticker) {
  const url = `https://query2.finance.yahoo.com/v8/finance/chart/${ticker}.SA` +
    `?range=20y&interval=1mo&includeAdjustedClose=true&events=div%2Csplit`;
  async function tryProxy(px) {
    const r = await fetch(px + encodeURIComponent(url), {headers:{Accept:'application/json'}});
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    return typeof j.contents === 'string' ? JSON.parse(j.contents) : j;
  }
  let json;
  try { json = await tryProxy(PROXY1); } catch { json = await tryProxy(PROXY2); }
  const result = json?.chart?.result?.[0];
  if (!result) throw new Error(json?.chart?.error?.description || 'Sem dados');
  return result;
}

async function fetchYF(displayTicker) {
  const fallbacks = FETCH_FALLBACKS[displayTicker] || [displayTicker];
  let lastErr;
  for (const t of fallbacks) {
    try {
      const raw = await fetchYFRaw(t);
      if ((raw.timestamp || []).length >= 12) return raw;
    } catch(e) { lastErr = e; }
  }
  throw lastErr || new Error('Sem dados para ' + displayTicker);
}

async function loadTicker(t) {
  // 1. Cache fresco (< 24h)
  const cached = cacheGet(t);
  if (cached) return cached;
  // 2. Rede
  try {
    const raw = await fetchYF(t);
    const parsed = parseTicker(raw);
    cacheSet(t, parsed);
    return parsed;
  } catch(netErr) {
    // 3. Cache vencido (qualquer idade)
    const stale = cacheGetStale(t);
    if (stale) { console.warn(`[offline] cache stale: ${t}`); return stale; }
    // 4. Vault offline
    const vaulted = vaultGet(t);
    if (vaulted) { console.warn(`[offline] vault: ${t}`); return vaulted; }
    throw netErr;
  }
}

function parseTicker(raw) {
  const ts  = raw.timestamp || [];
  const adj = raw.indicators?.adjclose?.[0]?.adjclose || raw.indicators?.quote?.[0]?.close || [];
  const nom = raw.indicators?.quote?.[0]?.close || adj;
  const divs = raw.events?.dividends || {};

  const yearPx = {}, yearNom = {}, mRets = [];
  let prev = null;
  for (let i = 0; i < ts.length; i++) {
    const v = adj[i]; if (!v || v <= 0) continue;
    const y = new Date(ts[i]*1000).getFullYear();
    yearPx[y] = v;
    if (nom[i] && nom[i] > 0) yearNom[y] = nom[i];
    if (prev) mRets.push((v/prev-1)*100);
    prev = v;
  }

  const annDiv = {};
  for (const d of Object.values(divs)) {
    const y = new Date(d.date*1000).getFullYear();
    annDiv[y] = (annDiv[y]||0) + d.amount;
  }
  const dy = {};
  for (const [y, d] of Object.entries(annDiv)) {
    const px = yearNom[+y] ?? yearPx[+y];
    if (px) dy[+y] = d / px * 100;
  }

  // Max drawdown from monthly returns
  let cum = 1, peak = 1, maxDD = 0;
  for (const r of mRets) {
    cum *= (1 + r/100);
    if (cum > peak) peak = cum;
    const dd = (cum - peak) / peak * 100;
    if (dd < maxDD) maxDD = dd;
  }

  // Split retroadjustment
  const splits = raw.events?.splits || {};
  const splitList = Object.values(splits)
    .map(s => ({year:new Date(s.date*1000).getFullYear(), ratio:s.denominator/s.numerator}))
    .sort((a,b) => a.year - b.year);
  for (const {year:sy, ratio} of splitList) {
    for (const y of Object.keys(yearPx).map(Number)) {
      if (y < sy) { yearPx[y] *= ratio; if (yearNom[y]!=null) yearNom[y] *= ratio; }
    }
  }

  const ys = Object.keys(yearPx).map(Number).sort();
  const rets = {};
  for (let i=1; i<ys.length; i++) rets[ys[i]] = (yearPx[ys[i]]/yearPx[ys[i-1]]-1)*100;

  // Raw dividends for history table
  const rawDivs = Object.values(divs)
    .map(d => ({date:new Date(d.date*1000).toISOString().slice(0,10), amount:d.amount,
                year:new Date(d.date*1000).getFullYear()}))
    .sort((a,b) => b.date.localeCompare(a.date));

  return {rets, dy, mRets, maxDD, yearPx, yearNom, rawDivs};
}

// ════════════════════════════════════════════════════════════
//  MATH
// ════════════════════════════════════════════════════════════
const mean = a => a.reduce((s,v)=>s+v,0) / a.length;
const std  = a => { if(a.length<2) return 0; const m=mean(a); return Math.sqrt(a.reduce((s,v)=>s+(v-m)**2,0)/(a.length-1)); };

function betaFn(sR, bR) {
  const n = Math.min(sR.length, bR.length);
  if (n < 12) return null;
  const sr=sR.slice(-n), br=bR.slice(-n), sm=mean(sr), bm=mean(br);
  const cov = sr.reduce((a,v,i)=>a+(v-sm)*(br[i]-bm),0)/n;
  const bv  = br.reduce((a,v)=>a+(v-bm)**2,0)/n;
  return bv > 0 ? cov/bv : null;
}

function pearson(a, b) {
  const pairs = a.map((v,i)=>[v,b[i]]).filter(([x,y])=>x!=null&&y!=null);
  const n = pairs.length; if (n < 12) return null;
  const ma = mean(pairs.map(p=>p[0])), mb = mean(pairs.map(p=>p[1]));
  const num = pairs.reduce((s,[x,y])=>s+(x-ma)*(y-mb),0);
  const den = Math.sqrt(pairs.reduce((s,[x])=>s+(x-ma)**2,0)*pairs.reduce((s,[,y])=>s+(y-mb)**2,0));
  return den === 0 ? 0 : num/den;
}

function groupAvg(map, tickers, years) {
  return years.map(y=>{
    const vs = tickers.map(t=>map[t]?.rets?.[y]).filter(v=>v!=null&&!isNaN(v));
    return vs.length ? mean(vs) : null;
  });
}
function groupDY(map, tickers, years) {
  return years.map(y=>{
    const vs = tickers.map(t=>map[t]?.dy?.[y]).filter(v=>v!=null&&v>0);
    return vs.length ? mean(vs) : null;
  });
}
function cumulative(returns, init=10000) {
  const v=[init];
  for (const r of returns) v.push(r!=null&&!isNaN(r)?v[v.length-1]*(1+r/100):v[v.length-1]);
  return v;
}
function maxDDfromCum(arr) {
  let peak=-Infinity, maxDD=0;
  for (const v of arr) {
    if (v>peak) peak=v;
    const dd=(v-peak)/peak*100; if (dd<maxDD) maxDD=dd;
  }
  return maxDD;
}
const sl = (arr,n) => arr.slice(arr.length-n);

function calcIRR(cfs) {
  let r = 0.1;
  for (let i=0; i<120; i++) {
    let npv=0, dnpv=0;
    cfs.forEach((c,t)=>{ const d=Math.pow(1+r,t); npv+=c/d; if(t>0) dnpv-=t*c/(d*(1+r)); });
    if (Math.abs(npv)<0.01) break;
    if (dnpv===0) break;
    const nr = r - npv/dnpv;
    r = Math.max(-0.99, Math.min(10, nr));
    if (Math.abs(nr-r)<1e-7) break;
  }
  return r;
}

// ════════════════════════════════════════════════════════════
//  LOADING PROGRESS
// ════════════════════════════════════════════════════════════
function progress(ticker, ok) {
  loadedN++;
  const pct = Math.round(loadedN/totalN*100);
  document.getElementById('pfill').style.width = pct+'%';
  document.getElementById('ptxt').textContent  = `${loadedN} de ${totalN} ativos`;
  document.getElementById('ppct').textContent  = pct+'%';
  const el = document.createElement('div');
  el.className = 'ptick '+(ok?'ok':'fail');
  el.innerHTML = `<span class="dot">${ok?'✓':'✗'}</span>${ticker}`;
  document.getElementById('pticks').appendChild(el);
}


// ════════════════════════════════════════════════════════════
//  EVENTS PLUGIN (anotações verticais nos gráficos)
// ════════════════════════════════════════════════════════════
const eventsPlugin = {
  id:'eventsAnnotations',
  afterDraw(chart) {
    if (!SHOW_EVENTS) return;
    const {ctx,chartArea,scales} = chart;
    if (!scales.x||!chartArea) return;
    EVENTOS.forEach(ev=>{
      const lbl = String(ev.y);
      const idx = chart.data.labels?.findIndex(l=>String(l).includes(lbl));
      if (idx<0) return;
      const x = scales.x.getPixelForValue(idx);
      if (x<chartArea.left||x>chartArea.right) return;
      ctx.save();
      ctx.strokeStyle='rgba(239,68,68,.55)';
      ctx.lineWidth=1.5; ctx.setLineDash([4,3]);
      ctx.beginPath(); ctx.moveTo(x,chartArea.top); ctx.lineTo(x,chartArea.bottom); ctx.stroke();
      ctx.fillStyle='rgba(239,68,68,.9)'; ctx.font='bold 9px system-ui';
      ctx.fillText(ev.label, x+3, chartArea.top+14);
      ctx.restore();
    });
  }
};
Chart.register(eventsPlugin);

// ════════════════════════════════════════════════════════════
//  CHART HELPERS
// ════════════════════════════════════════════════════════════
const C   = {};
const dc  = id => { if(C[id]){C[id].destroy();delete C[id];} };
const isLight = () => document.body.classList.contains('light-mode');
const td  = () => ({
  backgroundColor:isLight()?'rgba(255,255,255,.97)':'rgba(13,19,35,.97)',
  borderColor:isLight()?'rgba(82,108,200,.3)':'rgba(82,108,200,.25)',
  borderWidth:1,
  titleColor:isLight()?'#1e293b':'#e2e8f0',
  bodyColor:isLight()?'#475569':'#94a3b8',
  padding:12,cornerRadius:8
});
const as  = () => ({
  grid:{color:isLight()?'rgba(82,108,200,.1)':'rgba(82,108,200,.07)'},
  ticks:{color:isLight()?'#475569':'#64748b',font:{size:11}}
});
const fmt = v => 'R$\u00A0'+Math.round(v).toLocaleString('pt-BR');
function cumLabels(n) {
  const end=LAST_Y, start=end-n;
  return Array.from({length:n+1},(_,i)=>i===0?`Jan/${start+1}`:String(start+i+1));
}
function tpBadge(tp) {
  const cls={div:'g',grw:'a',fii:'c',etf:'b',idx:'p',custom:''};
  const lbl={div:'Dividendo',grw:'Crescimento',fii:'FII',etf:'ETF',idx:'Índice',custom:'Outro'};
  return `<span class="bage ${cls[tp]||''}">${lbl[tp]||tp}</span>`;
}

// ════════════════════════════════════════════════════════════
//  TAB 1 — GRÁFICOS
// ════════════════════════════════════════════════════════════
function renderCum({years,n,divRets,grwRets,unf7Rets,cdiRets,benchRets,ipcaRets,ivvb11Rets,smal11Rets}) {
  dc('cum');
  const dC=cumulative(divRets), gC=cumulative(grwRets);
  const tip=td(); tip.callbacks={label:ctx=>` ${ctx.dataset.label}: ${fmt(ctx.raw)}`};
  const labels=cumLabels(n);
  const datasets=[
    {label:'Renda B3',data:dC,borderColor:'#22c55e',backgroundColor:'rgba(34,197,94,.07)',
     borderWidth:2.5,fill:true,tension:.4,pointRadius:3,pointHoverRadius:6,pointBackgroundColor:'#22c55e'},
    {label:'Crescimento B3',data:gC,borderColor:'#f59e0b',backgroundColor:'rgba(245,158,11,.07)',
     borderWidth:2.5,fill:true,tension:.4,pointRadius:3,pointHoverRadius:6,pointBackgroundColor:'#f59e0b'},
  ];
  if (unf7Rets) {
    const uC=cumulative(unf7Rets);
    datasets.push({label:'Unforget. 7 (BofA)',data:uC,borderColor:'#ec4899',backgroundColor:'rgba(236,72,153,.04)',
      borderWidth:2,borderDash:[5,3],fill:false,tension:.4,pointRadius:2,spanGaps:true,pointBackgroundColor:'#ec4899'});
  }
  if (cdiRets) {
    const cC=cumulative(cdiRets);
    datasets.push({label:'CDI',data:cC,borderColor:'#3b82f6',backgroundColor:'rgba(59,130,246,.04)',
      borderWidth:2,borderDash:[6,3],fill:true,tension:.4,pointRadius:2,pointBackgroundColor:'#3b82f6'});
  }
  if (benchRets) {
    const bC=cumulative(benchRets);
    datasets.push({label:'BOVA11',data:bC,borderColor:'#a855f7',backgroundColor:'rgba(168,85,247,.04)',
      borderWidth:2,borderDash:[3,3],fill:false,tension:.4,pointRadius:2,pointBackgroundColor:'#a855f7'});
  }
  if (ipcaRets) {
    const iC=cumulative(ipcaRets);
    datasets.push({label:'IPCA',data:iC,borderColor:'#ef4444',backgroundColor:'rgba(239,68,68,.04)',
      borderWidth:1.5,borderDash:[4,4],fill:false,tension:.4,pointRadius:2,pointBackgroundColor:'#ef4444'});
  }
  if (ivvb11Rets) {
    const vC=cumulative(ivvb11Rets);
    datasets.push({label:'IVVB11',data:vC,borderColor:'#06b6d4',backgroundColor:'rgba(6,182,212,.04)',
      borderWidth:1.5,borderDash:[5,3],fill:false,tension:.4,pointRadius:2,spanGaps:true});
  }
  if (smal11Rets) {
    const sC=cumulative(smal11Rets);
    datasets.push({label:'SMAL11',data:sC,borderColor:'#f97316',backgroundColor:'rgba(249,115,22,.04)',
      borderWidth:1.5,borderDash:[5,3],fill:false,tension:.4,pointRadius:2,spanGaps:true});
  }
  C.cum = new Chart(document.getElementById('cumChart'),{
    type:'line',data:{labels,datasets},
    options:{responsive:true,maintainAspectRatio:false,
      plugins:{legend:{display:false},tooltip:tip},
      scales:{x:as(),y:{...as(),min:0,ticks:{...as().ticks,callback:v=>fmt(v)}}}}
  });
  document.getElementById('cumLeg').innerHTML = datasets.map(ds=>{
    const last=ds.data[ds.data.length-1];
    return `<div class="litem"><div class="ldot" style="background:${ds.borderColor}"></div>${ds.label}: ${fmt(last)}</div>`;
  }).join('');
}

function renderAnn({years,divRets,grwRets}) {
  dc('ann');
  const tip=td(); tip.callbacks={label:ctx=>` ${ctx.dataset.label}: ${ctx.raw>0?'+':''}${ctx.raw!=null?ctx.raw.toFixed(1):'n/d'}%`};
  C.ann = new Chart(document.getElementById('annChart'),{
    type:'bar',
    data:{labels:years.map(String),datasets:[
      {label:'Renda B3',data:divRets,
       backgroundColor:divRets.map(v=>v==null?'transparent':v>=0?'rgba(34,197,94,.72)':'rgba(239,68,68,.5)'),
       borderColor:divRets.map(v=>v==null?'transparent':v>=0?'#22c55e':'#ef4444'),
       borderWidth:1,borderRadius:4,borderSkipped:false,barPercentage:.5},
      {label:'Crescimento B3',data:grwRets,
       backgroundColor:grwRets.map(v=>v==null?'transparent':v>=0?'rgba(245,158,11,.65)':'rgba(239,68,68,.35)'),
       borderColor:grwRets.map(v=>v==null?'transparent':v>=0?'#f59e0b':'#ef4444'),
       borderWidth:1,borderRadius:4,borderSkipped:false,barPercentage:.5},
    ]},
    options:{responsive:true,maintainAspectRatio:false,
      plugins:{legend:{display:false},tooltip:tip},
      scales:{x:as(),y:{...as(),ticks:{...as().ticks,callback:v=>`${v>0?'+':''}${v}%`}}}}
  });
}

function renderDY({years,divDY,grwDY}) {
  dc('dy');
  const labels=years.map(y=>`'${String(y).slice(2)}`);
  const tip=td(); tip.callbacks={label:ctx=>` ${ctx.dataset.label}: ${ctx.raw!=null?ctx.raw.toFixed(2):'n/d'}%`};
  C.dy = new Chart(document.getElementById('dyChart'),{
    type:'line',
    data:{labels,datasets:[
      {label:'Renda B3',data:divDY,borderColor:'#22c55e',backgroundColor:'rgba(34,197,94,.18)',
       borderWidth:2,fill:true,tension:.4,pointRadius:3,pointBackgroundColor:'#22c55e',spanGaps:true},
      {label:'Crescimento B3',data:grwDY,borderColor:'#f59e0b',backgroundColor:'rgba(245,158,11,.12)',
       borderWidth:2,fill:true,tension:.4,pointRadius:3,pointBackgroundColor:'#f59e0b',spanGaps:true},
    ]},
    options:{responsive:true,maintainAspectRatio:false,
      plugins:{legend:{display:false},tooltip:tip},
      scales:{x:as(),y:{...as(),min:0,ticks:{...as().ticks,callback:v=>`${v}%`}}}}
  });
}

function renderRadar(divScore, grwScore) {
  dc('radar');
  const sc=arr=>arr.map(v=>Math.max(0,Math.min(100,v)));
  C.radar = new Chart(document.getElementById('radarChart'),{
    type:'radar',
    data:{labels:['Retorno Total','Consistência','Dividendos','Baixo Risco','Previsibilidade','Liquidez'],
      datasets:[
        {label:'Renda B3',data:sc(divScore),borderColor:'#22c55e',backgroundColor:'rgba(34,197,94,.15)',
         borderWidth:2,pointBackgroundColor:'#22c55e',pointRadius:4},
        {label:'Crescimento B3',data:sc(grwScore),borderColor:'#f59e0b',backgroundColor:'rgba(245,158,11,.12)',
         borderWidth:2,pointBackgroundColor:'#f59e0b',pointRadius:4},
      ]},
    options:{responsive:true,maintainAspectRatio:false,
      plugins:{legend:{display:false},tooltip:td()},
      scales:{r:{min:0,max:100,
        ticks:{color:isLight()?'#475569':'#475569',backdropColor:'transparent',stepSize:25,font:{size:9}},
        grid:{color:'rgba(82,108,200,.12)'},angleLines:{color:'rgba(82,108,200,.12)'},
        pointLabels:{color:isLight()?'#475569':'#94a3b8',font:{size:10.5}}}}}
  });
}

function renderDist({divRets,grwRets}) {
  dc('dist');
  const bins=[[-Infinity,-20],[-20,-10],[-10,0],[0,10],[10,20],[20,30],[30,50],[50,Infinity]];
  const labels=['<-20%','-20~-10','-10~0','0~10','10~20','20~30','30~50','>50%'];
  const cnt=(arr,lo,hi)=>arr.filter(v=>v!=null&&v>=lo&&v<hi).length;
  const tip=td(); tip.callbacks={label:ctx=>` ${ctx.dataset.label}: ${ctx.raw} ano(s)`};
  C.dist = new Chart(document.getElementById('distChart'),{
    type:'bar',
    data:{labels,datasets:[
      {label:'Renda B3',data:bins.map(([lo,hi])=>cnt(divRets,lo,hi)),
       backgroundColor:'rgba(34,197,94,.68)',borderColor:'#22c55e',borderWidth:1,borderRadius:3,barPercentage:.7},
      {label:'Crescimento B3',data:bins.map(([lo,hi])=>cnt(grwRets,lo,hi)),
       backgroundColor:'rgba(245,158,11,.62)',borderColor:'#f59e0b',borderWidth:1,borderRadius:3,barPercentage:.7},
    ]},
    options:{indexAxis:'y',responsive:true,maintainAspectRatio:false,
      plugins:{legend:{display:false},tooltip:tip},
      scales:{x:{...as(),ticks:{...as().ticks,stepSize:1,callback:v=>`${v}×`}},y:{...as(),ticks:{...as().ticks,font:{size:9.5}}}}}
  });
}

function renderScatter(map) {
  dc('scatter');
  function pt(t) {
    const data=map[t]; if(!data) return null;
    const allR=TY.map(y=>data.rets[y]).filter(v=>v!=null);
    if (allR.length<3) return null;
    const tot=TY.reduce((a,y)=>a*(data.rets[y]!=null?1+data.rets[y]/100:1),1);
    const vol=data.mRets.length>=12?std(data.mRets)*Math.sqrt(12):null;
    if (!vol) return null;
    return {x:+vol.toFixed(1), y:+((tot-1)*100).toFixed(1), label:t};
  }
  const tip=td(); tip.callbacks={title:ctx=>ctx[0].raw.label,label:ctx=>[` Vol: ${ctx.raw.x}%/a`,` Ret: ${ctx.raw.y>0?'+':''}${ctx.raw.y}%`]};
  C.scatter = new Chart(document.getElementById('scatterChart'),{
    type:'scatter',
    data:{datasets:[
      {label:'Renda B3',data:DIV_T.map(pt).filter(Boolean),backgroundColor:'rgba(34,197,94,.75)',borderColor:'#22c55e',borderWidth:2,pointRadius:9,pointHoverRadius:12},
      {label:'Crescimento B3',data:GRW_T.map(pt).filter(Boolean),backgroundColor:'rgba(245,158,11,.72)',borderColor:'#f59e0b',borderWidth:2,pointRadius:9,pointHoverRadius:12},
      {label:'Unforget. 7',data:UNF7_T.map(pt).filter(Boolean),backgroundColor:'rgba(236,72,153,.65)',borderColor:'#ec4899',borderWidth:2,pointRadius:8,pointHoverRadius:11},
    ]},
    options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:tip},
      scales:{
        x:{...as(),title:{display:true,text:'Volatilidade Anualizada (%)',color:isLight()?'#475569':'#64748b',font:{size:10.5}},ticks:{...as().ticks,callback:v=>`${v}%`}},
        y:{...as(),title:{display:true,text:'Retorno Total (%)',color:isLight()?'#475569':'#64748b',font:{size:10.5}},ticks:{...as().ticks,callback:v=>`${v>0?'+':''}${v}%`}}}}
  });
}

function renderDonut(map) {
  dc('donut');
  const secs={};
  const colors={'Energia Elétrica':'#22c55e','Saneamento':'#a855f7','Bancos':'#3b82f6',
    'Mineração':'#f59e0b','Petróleo':'#ef4444','Industrial':'#06b6d4','Mobilidade':'#f97316',
    'Logística':'#eab308','Varejo':'#8b5cf6','E-commerce':'#ec4899','Seguros':'#14b8a6',
    'Telecom':'#6366f1','Alimentos':'#f43f5e'};
  DIV_T.forEach(t=>{ const s=META[t]?.sec||'Outro'; secs[s]=(secs[s]||0)+1; });
  const keys=Object.keys(secs);
  C.donut = new Chart(document.getElementById('donutChart'),{
    type:'doughnut',
    data:{labels:keys,datasets:[{data:keys.map(k=>secs[k]),
      backgroundColor:keys.map(k=>(colors[k]||'#64748b')+'cc'),
      borderColor:keys.map(k=>colors[k]||'#64748b'),borderWidth:2,hoverOffset:10}]},
    options:{responsive:true,maintainAspectRatio:false,cutout:'60%',
      plugins:{
        legend:{display:true,position:'bottom',labels:{color:isLight()?'#475569':'#94a3b8',font:{size:10.5},padding:12,boxWidth:13,boxHeight:13}},
        tooltip:{...td(),callbacks:{label:ctx=>` ${ctx.label}: ${ctx.raw} ativo(s)`}}}}
  });
}

function renderCorrelation(map) {
  const tickers=[...DIV_T,...GRW_T,...UNF7_T].filter(t=>map[t]?.mRets?.length>=24);
  const el=document.getElementById('corrTable');
  if (!el) return;
  if (tickers.length<2) { el.innerHTML='<p style="color:var(--txt3);padding:16px;font-size:.85rem">Dados insuficientes para calcular correlação.</p>'; return; }
  const n=tickers.length;
  const corr=Array.from({length:n},(_,i)=>Array.from({length:n},(__,j)=>i===j?1:pearson(map[tickers[i]].mRets,map[tickers[j]].mRets)));
  const corrColor=v=>{
    if (v==null) return 'transparent';
    if (v>0) return `rgba(34,197,94,${Math.min(.7,v*.7).toFixed(2)})`;
    return `rgba(239,68,68,${Math.min(.7,-v*.7).toFixed(2)})`;
  };
  let html='<table class="corr-table"><thead><tr><th></th>';
  tickers.forEach(t=>html+=`<th>${t}</th>`);
  html+='</tr></thead><tbody>';
  tickers.forEach((t,i)=>{
    html+=`<tr><th>${t}</th>`;
    corr[i].forEach((v,j)=>{
      if (i===j) html+=`<td class="diag">1.00</td>`;
      else html+=`<td style="background:${corrColor(v)}">${v!=null?v.toFixed(2):'—'}</td>`;
    });
    html+='</tr>';
  });
  html+='</tbody></table>';
  el.innerHTML=html;
}


// ════════════════════════════════════════════════════════════
//  TAB 1 — STATS, TABELAS & CONTROLES
// ════════════════════════════════════════════════════════════
function renderStats({years,n,divRets,grwRets,cdiRets,divDY}) {
  const dC=cumulative(divRets),gC=cumulative(grwRets);
  const cC=cdiRets?cumulative(cdiRets):null;
  const dV=dC[dC.length-1],gV=gC[gC.length-1],cV=cC?cC[cC.length-1]:null;
  const dP=((dV/10000-1)*100).toFixed(0),gP=((gV/10000-1)*100).toFixed(0);
  const dDY=divDY.filter(v=>v!=null);
  const avgDY=dDY.length?mean(dDY).toFixed(1):'n/d';
  const best=[...DIV_T,...GRW_T,...UNF7_T].map(t=>({t,v:window.D?.map?.[t]?.rets}))
    .filter(({v})=>v).map(({t,v})=>({t,r:TY.reduce((a,y)=>a*(v[y]!=null?1+v[y]/100:1),1)-1}))
    .sort((a,b)=>b.r-a.r)[0];
  document.getElementById('sgrid').innerHTML=`
    <div class="scard g"><div class="slabel">Renda B3 (${n} anos)</div>
      <div class="sval">${fmt(dV)}</div><div class="ssub">+${dP}% · R$\u00A010.000 iniciais</div></div>
    <div class="scard a"><div class="slabel">Crescimento B3 (${n} anos)</div>
      <div class="sval">${fmt(gV)}</div><div class="ssub">+${gP}% · R$\u00A010.000 iniciais</div></div>
    ${cV?`<div class="scard b"><div class="slabel">CDI/Selic (${n} anos)</div>
      <div class="sval">${fmt(cV)}</div><div class="ssub">+${((cV/10000-1)*100).toFixed(0)}% · referência</div></div>`:''}
    <div class="scard p"><div class="slabel">Melhor Ativo (15 anos)</div>
      <div class="sval" style="font-size:1.3rem">${best?best.t:'—'}</div>
      <div class="ssub">+${best?(best.r*100).toFixed(0):'—'}% · Retorno total</div></div>
    <div class="scard r"><div class="slabel">DY Médio · Renda B3</div>
      <div class="sval" style="font-size:1.3rem">${avgDY}%/a</div>
      <div class="ssub">Média anual de proventos pagos</div></div>`;
}

function renderMetrics({years,n,divRets,grwRets,cdiRets,divDY,grwDY}) {
  const dC=cumulative(divRets),gC=cumulative(grwRets);
  const cC=cdiRets?cumulative(cdiRets):null;
  const dV=dC[dC.length-1],gV=gC[gC.length-1],cV=cC?cC[cC.length-1]:null;
  const dT=((dV/10000-1)*100).toFixed(1),gT=((gV/10000-1)*100).toFixed(1),cT=cV?((cV/10000-1)*100).toFixed(1):'—';
  const dCAGR=((Math.pow(dV/10000,1/n)-1)*100).toFixed(2);
  const gCAGR=((Math.pow(gV/10000,1/n)-1)*100).toFixed(2);
  const cCAGR=cV?((Math.pow(cV/10000,1/n)-1)*100).toFixed(2):'—';
  const valid=arr=>arr.filter(v=>v!=null&&!isNaN(v));
  const dVR=valid(divRets),gVR=valid(grwRets);
  const dVol=dVR.length?std(dVR).toFixed(1):'n/d',gVol=gVR.length?std(gVR).toFixed(1):'n/d';
  const dPos=divRets.filter(v=>v>0).length,gPos=grwRets.filter(v=>v>0).length;
  const dWorst=dVR.length?Math.min(...dVR).toFixed(1):'n/d',gWorst=gVR.length?Math.min(...gVR).toFixed(1):'n/d';
  const dDYv=valid(divDY),gDYv=valid(grwDY);
  const dAvgDY=dDYv.length?mean(dDYv).toFixed(1):'n/d',gAvgDY=gDYv.length?mean(gDYv).toFixed(1):'n/d';
  // Retorno real (acima IPCA)
  const avgIPCA=mean(years.map(y=>IPCA_H[y]).filter(v=>v!=null));
  const dReal=((Math.pow(dV/10000,1/n)-1)*100-avgIPCA).toFixed(2);
  const gReal=((Math.pow(gV/10000,1/n)-1)*100-avgIPCA).toFixed(2);
  const rows=[
    {name:'Retorno Total',desc:`Acumulado em ${n} anos`,d:`+${dT}%`,g:`+${gT}%`,c:cV?`+${cT}%`:'—',win:parseFloat(dT)>parseFloat(gT)?'div':'grw'},
    {name:'CAGR',desc:'Taxa de crescimento anual composta',d:`${dCAGR}%/a`,g:`${gCAGR}%/a`,c:`${cCAGR}%/a`,win:parseFloat(dCAGR)>parseFloat(gCAGR)?'div':'grw'},
    {name:'Retorno Real (CAGR − IPCA)',desc:`IPCA médio no período: ${avgIPCA.toFixed(1)}%/a`,d:`${dReal}%/a`,g:`${gReal}%/a`,c:'—',win:parseFloat(dReal)>parseFloat(gReal)?'div':'grw'},
    {name:'Volatilidade (σ)',desc:'Desvio padrão dos retornos anuais',d:`${dVol}%`,g:`${gVol}%`,c:'baixa',win:parseFloat(dVol)<parseFloat(gVol)?'div':'grw'},
    {name:'Anos Positivos',desc:`Frequência positiva em ${n} anos`,d:`${dPos}/${n}`,g:`${gPos}/${n}`,c:`${n}/${n}`,win:dPos>=gPos?'div':'grw'},
    {name:'Pior Ano',desc:'Maior queda em único ano',d:`${dWorst}%`,g:`${gWorst}%`,c:'—',win:parseFloat(dWorst)>parseFloat(gWorst)?'div':'grw'},
    {name:'DY Médio Anual',desc:'Dividendos pagos sobre o preço',d:`${dAvgDY}%/a`,g:`${gAvgDY}%/a`,c:'n/a',win:'div'},
    {name:'Patrimônio Final',desc:'R$ 10.000 investidos no início',d:fmt(dV),g:fmt(gV),c:cV?fmt(cV):'—',win:parseFloat(dT)>parseFloat(gT)?'div':'grw'},
  ];
  document.getElementById('metricsTb').innerHTML=rows.map(r=>`<tr>
    <td><div class="mn">${r.name}</div><div class="md">${r.desc}</div></td>
    <td class="tc pos">${r.d}</td><td class="tc ambc">${r.g}</td><td class="tc neu">${r.c}</td>
    <td class="${r.win==='div'?'pos':'ambc'}">${r.win==='div'?'🟢 Renda B3':'🟡 Crescimento B3'}</td>
  </tr>`).join('');
}

function renderStocks(map, years) {
  const avgCDI=mean(years.map(y=>CDI_H[y]).filter(v=>v!=null));
  const avgIPCA=mean(years.map(y=>IPCA_H[y]).filter(v=>v!=null));
  const benchM=map[BENCH]?.mRets||[];
  const groupOf=t=>DIV_T.includes(t)?'renda':GRW_T.includes(t)?'cresc':'unf7';
  const groupColor=t=>({renda:'var(--green)',cresc:'var(--amber)',unf7:'#ec4899'})[groupOf(t)]||'var(--txt2)';
  const rows=[...DIV_T,...GRW_T,...UNF7_T].map(t=>{
    const data=map[t]; if(!data) return null;
    const m=META[t];
    const validY=years.filter(y=>data.rets[y]!=null);
    if (validY.length<3) return null;
    const mult=validY.reduce((a,y)=>a*(1+data.rets[y]/100),1);
    const ret=(mult-1)*100, nyrs=validY.length;
    const cagr=(Math.pow(mult,1/nyrs)-1)*100;
    const retReal=cagr-avgIPCA;
    const vol=data.mRets.length>=12?std(data.mRets)*Math.sqrt(12):null;
    const b=benchM.length>=24?betaFn(data.mRets,benchM):null;
    const dyArr=years.map(y=>data.dy[y]).filter(v=>v!=null&&v>0);
    const avgDY=dyArr.length?mean(dyArr):null;
    const sharpe=vol!=null?(cagr-avgCDI)/vol:null;
    return {t,m,ret,nyrs,vol,b,avgDY,sharpe,maxDD:data.maxDD,cagr,retReal};
  }).filter(Boolean).sort((a,b)=>b.ret-a.ret);
  document.getElementById('stocksTb').innerHTML=rows.map(({t,m,ret,nyrs,vol,b,avgDY,sharpe,maxDD,cagr,retReal})=>`<tr>
    <td><strong style="color:${groupColor(t)};font-size:.95rem">${t}</strong></td>
    <td>${tpBadge(m.tp)}</td>
    <td style="color:var(--txt2)">${m.sec}</td>
    <td class="tc ${ret>=0?'pos':'neg'}">${ret>=0?'+':''}${ret.toFixed(0)}%<br><span style="font-size:.68rem;font-weight:400;color:var(--txt3)">${nyrs}a · CAGR ${cagr.toFixed(1)}%</span></td>
    <td class="tc ${retReal>=0?'pos':'neg'}">${retReal>=0?'+':''}${retReal.toFixed(1)}%/a</td>
    <td class="tc ${avgDY!=null&&avgDY>5?'pos':''}">${avgDY!=null?avgDY.toFixed(1)+'%':'n/d'}</td>
    <td class="tc ${vol!=null?(vol>35?'neg':'neu'):''}">${vol!=null?vol.toFixed(1)+'%/a':'n/d'}</td>
    <td class="tc" style="color:var(--txt2)">${b!=null?b.toFixed(2):'n/d'}</td>
    <td class="tc ${sharpe!=null?(sharpe>1?'pos':sharpe>.5?'neu':'neg'):''}">${sharpe!=null?sharpe.toFixed(2):'n/d'}</td>
    <td class="tc neg">${maxDD!=null?maxDD.toFixed(1)+'%':'n/d'}</td>
  </tr>`).join('');
}

function calcRadarScores(map) {
  function groupScore(tickers) {
    const vR=[],vDY=[],vVol=[],vCons=[];
    tickers.forEach(t=>{
      const data=map[t]; if(!data) return;
      const yR=TY.map(y=>data.rets[y]).filter(v=>v!=null);
      if(yR.length<5) return;
      const ttl=(TY.reduce((a,y)=>a*(data.rets[y]!=null?1+data.rets[y]/100:1),1)-1)*100;
      const vol=data.mRets.length>=12?std(data.mRets)*Math.sqrt(12):null;
      const pos=yR.filter(v=>v>0).length/yR.length;
      const dyArr=TY.map(y=>data.dy[y]).filter(v=>v!=null&&v>0);
      vR.push(ttl); if(vol)vVol.push(vol);
      if(dyArr.length)vDY.push(mean(dyArr));
      vCons.push(pos*100);
    });
    const avgR=vR.length?mean(vR):0, avgVol=vVol.length?mean(vVol):50;
    const avgDY=vDY.length?mean(vDY):0, avgCons=vCons.length?mean(vCons):50;
    return [Math.min(100,Math.max(0,avgR/10)),avgCons,Math.min(100,avgDY*7),
      Math.min(100,Math.max(0,100-avgVol*1.5)),Math.min(100,avgCons*.9),70];
  }
  return [groupScore(DIV_T),groupScore(GRW_T)];
}

function updateCompare(n) {
  const {divRets,grwRets,unf7Rets,cdiRets,benchRets,divDY,grwDY,map}=window.D;
  const years=sl(TY,n);
  const data={
    years,n,
    divRets:sl(divRets,n), grwRets:sl(grwRets,n),
    unf7Rets:SHOW_UNF7?sl(unf7Rets,n):null,
    cdiRets:SHOW_CDI?sl(cdiRets,n):null,
    benchRets:benchRets?sl(benchRets,n):null,
    ipcaRets:SHOW_IPCA?years.map(y=>IPCA_H[y]??null):null,
    ivvb11Rets:SHOW_IVVB11&&map['IVVB11']?years.map(y=>map['IVVB11'].rets[y]??null):null,
    smal11Rets:SHOW_SMAL11&&map['SMAL11']?years.map(y=>map['SMAL11'].rets[y]??null):null,
    divDY:sl(divDY,n), grwDY:sl(grwDY,n), map
  };
  renderStats(data); renderCum(data); renderAnn(data);
  renderDY(data); renderDist(data); renderMetrics(data);
  renderStocks(map,years);
}

function onBenchChange() {
  SHOW_CDI    = document.getElementById('bCDI').checked;
  SHOW_IPCA   = document.getElementById('bIPCA').checked;
  SHOW_IVVB11 = document.getElementById('bIVVB').checked;
  SHOW_SMAL11 = document.getElementById('bSMAL').checked;
  SHOW_UNF7   = document.getElementById('bUNF7').checked;
  if (window.D) updateCompare(CURR_PERIOD);
}

function toggleEvents() {
  SHOW_EVENTS = !SHOW_EVENTS;
  document.getElementById('eventsBtn').classList.toggle('active', SHOW_EVENTS);
  if (C.cum) C.cum.update();
  if (C.btCum) C.btCum.update();
}

// ════════════════════════════════════════════════════════════
//  TAB 2 — PORTFOLIO BUILDER
// ════════════════════════════════════════════════════════════
function buildPortfolioUI() {
  const stocks=[...DIV_T,...GRW_T,...UNF7_T];
  const grid=document.getElementById('builderGrid');
  stocks.forEach(t=>{
    BT_WEIGHTS[t]=0;
    const m=META[t];
    const div=document.createElement('div');
    div.className='asset-toggle'; div.id='at-'+t;
    div.innerHTML=`
      <input type="checkbox" id="chk-${t}" onchange="btToggle('${t}',this)">
      <div class="at-info" onclick="document.getElementById('chk-${t}').click()">
        <div class="at-tick">${t}</div>
        <div class="at-name">${m.name} · ${m.sec}</div>
      </div>
      <input type="number" class="at-weight" id="wt-${t}" value="0" min="0" max="100" step="1"
        disabled oninput="btWeightChange('${t}',this)">
      <span style="font-size:.75rem;color:var(--txt3)">%</span>`;
    grid.appendChild(div);
  });
  updateWtTotal();
}

function btToggle(t,chk) {
  document.getElementById('at-'+t).classList.toggle('selected',chk.checked);
  const wt=document.getElementById('wt-'+t);
  wt.disabled=!chk.checked;
  if (!chk.checked){BT_WEIGHTS[t]=0;wt.value=0;}
  updateWtTotal();
}
function btWeightChange(t,el){BT_WEIGHTS[t]=parseFloat(el.value)||0;updateWtTotal();}
function updateWtTotal() {
  const total=Object.values(BT_WEIGHTS).reduce((s,v)=>s+v,0);
  const el=document.getElementById('wtVal'), hint=document.getElementById('wtHint');
  el.textContent=total.toFixed(0)+'%';
  if(Math.abs(total-100)<.5){el.className='wt-val ok';hint.textContent='';}
  else if(total<100){el.className='wt-val warn';hint.textContent=`(faltam ${(100-total).toFixed(0)}%)`;}
  else{el.className='wt-val err';hint.textContent=`(excesso ${(total-100).toFixed(0)}%)`;}
}
function normalizeWeights() {
  const sel=[...DIV_T,...GRW_T].filter(t=>document.getElementById('chk-'+t)?.checked);
  if(!sel.length) return;
  const w=+(100/sel.length).toFixed(2);
  sel.forEach(t=>{BT_WEIGHTS[t]=w;document.getElementById('wt-'+t).value=w;});
  const last=sel[sel.length-1], sum=sel.slice(0,-1).reduce((s,t)=>s+BT_WEIGHTS[t],0);
  BT_WEIGHTS[last]=+(100-sum).toFixed(2);
  document.getElementById('wt-'+last).value=BT_WEIGHTS[last];
  updateWtTotal();
}
function getSelectedPortfolio() {
  return [...DIV_T,...GRW_T]
    .filter(t=>document.getElementById('chk-'+t)?.checked&&BT_WEIGHTS[t]>0)
    .map(t=>({ticker:t,weight:BT_WEIGHTS[t]}));
}
function setBtPeriod(n,btn) {
  BT_PERIOD=n;
  document.querySelectorAll('[data-bp]').forEach(b=>b.classList.remove('active'));
  btn.classList.add('active');
}

// ════════════════════════════════════════════════════════════
//  TAB 2 — BACKTEST
// ════════════════════════════════════════════════════════════
function calcPortfolioRets(map,assets,years) {
  return years.map(y=>{
    let tw=0,tr=0;
    for(const {ticker,weight} of assets){const r=map[ticker]?.rets?.[y];if(r!=null&&!isNaN(r)){tw+=weight;tr+=weight*r;}}
    return tw>0?tr/tw:null;
  });
}

function calcPortfolioRetsRebal(map,assets,years,freq) {
  if(freq==='none') return calcPortfolioRets(map,assets,years);
  const periods=freq==='quarterly'?4:freq==='semi'?2:1;
  let portfolio={};
  const sumW=assets.reduce((s,a)=>s+a.weight,0);
  const norm=assets.map(a=>({...a,weight:a.weight/sumW*100}));
  norm.forEach(({ticker,weight})=>{ portfolio[ticker]=10000*weight/100; });
  const annRets=[];
  for(const year of years){
    const startV=Object.values(portfolio).reduce((s,v)=>s+v,0);
    for(let p=0;p<periods;p++){
      const curT=Object.values(portfolio).reduce((s,v)=>s+v,0);
      norm.forEach(({ticker,weight})=>{ portfolio[ticker]=curT*weight/100; });
      norm.forEach(({ticker})=>{
        const r=map[ticker]?.rets?.[year];
        if(r!=null&&!isNaN(r)) portfolio[ticker]*=Math.pow(1+r/100,1/periods);
      });
    }
    const endV=Object.values(portfolio).reduce((s,v)=>s+v,0);
    annRets.push((endV/startV-1)*100);
  }
  return annRets;
}

function runBacktest() {
  const {map}=window.D;
  const portfolio=getSelectedPortfolio();
  if(!portfolio.length){alert('Selecione ao menos um ativo com peso > 0%.');return;}
  const sumW=portfolio.reduce((s,a)=>s+a.weight,0);
  const normalized=portfolio.map(a=>({...a,weight:a.weight/sumW*100}));
  const years=sl(TY,BT_PERIOD);
  const freq=document.getElementById('rebalFreq').value;
  const pRets=calcPortfolioRetsRebal(map,normalized,years,freq);
  const cdiRets=years.map(y=>CDI_H[y]??null);
  const benchRets=map[BENCH]?years.map(y=>map[BENCH].rets[y]??null):null;
  document.getElementById('bt-empty').style.display='none';
  document.getElementById('bt-output').style.display='block';
  renderBtMetrics({years,pRets,cdiRets,n:BT_PERIOD});
  renderBtCharts({years,pRets,cdiRets,benchRets,normalized});
  renderBtDividends({years,normalized,map,pRets});
  document.getElementById('dca-output').style.display='none';
  document.getElementById('multi-output').style.display='none';
  setTimeout(()=>document.getElementById('bt-output').scrollIntoView({behavior:'smooth',block:'start'}),80);
}

function renderBtMetrics({years,pRets,cdiRets,n}) {
  const pC=cumulative(pRets); const pV=pC[pC.length-1];
  const pTot=((pV/10000-1)*100).toFixed(1);
  const pCAGR=((Math.pow(pV/10000,1/n)-1)*100).toFixed(2);
  const validR=pRets.filter(v=>v!=null);
  const pVol=validR.length>1?std(validR).toFixed(1):'n/d';
  const avgCDI=mean(cdiRets.filter(v=>v!=null));
  const sharpe=validR.length>1?((parseFloat(pCAGR)-avgCDI)/parseFloat(pVol)).toFixed(2):'n/d';
  const maxDD=maxDDfromCum(pC).toFixed(1);
  const posY=validR.filter(v=>v>0).length;
  const best=validR.length?Math.max(...validR).toFixed(1):'n/d';
  const worst=validR.length?Math.min(...validR).toFixed(1):'n/d';
  const sc=parseFloat(sharpe)>1?'g':parseFloat(sharpe)>.5?'a':'r';
  document.getElementById('bt-metrics').innerHTML=`
    <div class="scard b"><div class="slabel">Retorno Total (${n} anos)</div>
      <div class="sval">+${pTot}%</div><div class="ssub">${fmt(pV)} · R$\u00A010k iniciais</div></div>
    <div class="scard g"><div class="slabel">CAGR</div>
      <div class="sval">${pCAGR}%</div><div class="ssub">Taxa anual composta</div></div>
    <div class="scard p"><div class="slabel">Volatilidade</div>
      <div class="sval">${pVol}%</div><div class="ssub">Desvio padrão anual</div></div>
    <div class="scard ${sc}"><div class="slabel">Sharpe</div>
      <div class="sval">${sharpe}</div><div class="ssub">Retorno ajustado ao risco</div></div>
    <div class="scard r"><div class="slabel">Max. Drawdown</div>
      <div class="sval">${maxDD}%</div><div class="ssub">Maior queda acumulada</div></div>
    <div class="scard a"><div class="slabel">Melhor / Pior Ano</div>
      <div class="sval" style="font-size:1.2rem">+${best}%</div>
      <div class="ssub">Pior: ${worst}% · ${posY}/${validR.length} positivos</div></div>`;
}

function renderBtCharts({years,pRets,cdiRets,benchRets,normalized}) {
  const pC=cumulative(pRets),cC=cumulative(cdiRets);
  const bC=benchRets?cumulative(benchRets):null;
  const labels=['Início',...years.map(String)];
  const tipC=td(); tipC.callbacks={label:ctx=>` ${ctx.dataset.label}: ${fmt(ctx.raw)}`};
  dc('btCum');
  const dsC=[
    {label:'Carteira',data:pC,borderColor:'#3b82f6',backgroundColor:'rgba(59,130,246,.1)',borderWidth:2.5,fill:true,tension:.4,pointRadius:3,pointHoverRadius:6},
    {label:'CDI',data:cC,borderColor:'#64748b',backgroundColor:'transparent',borderWidth:1.5,borderDash:[5,3],fill:false,tension:.4,pointRadius:2,spanGaps:true},
  ];
  if(bC) dsC.push({label:'BOVA11',data:bC,borderColor:'#a855f7',backgroundColor:'transparent',borderWidth:1.5,borderDash:[3,3],fill:false,tension:.4,pointRadius:2,spanGaps:true});
  C.btCum=new Chart(document.getElementById('btCumChart'),{type:'line',data:{labels,datasets:dsC},
    options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:tipC},
      scales:{x:as(),y:{...as(),min:0,ticks:{...as().ticks,callback:v=>fmt(v)}}}}});
  document.getElementById('btCumLeg').innerHTML=dsC.map(ds=>`<div class="litem"><div class="ldot" style="background:${ds.borderColor}"></div>${ds.label}: ${fmt(ds.data[ds.data.length-1])}</div>`).join('');
  dc('btDonut');
  const dColors=['#3b82f6','#22c55e','#f59e0b','#a855f7','#ef4444','#06b6d4','#f97316','#8b5cf6'];
  C.btDonut=new Chart(document.getElementById('btDonutChart'),{type:'doughnut',
    data:{labels:normalized.map(a=>a.ticker),datasets:[{data:normalized.map(a=>+a.weight.toFixed(1)),
      backgroundColor:normalized.map((_,i)=>dColors[i%dColors.length]+'cc'),
      borderColor:normalized.map((_,i)=>dColors[i%dColors.length]),borderWidth:2,hoverOffset:8}]},
    options:{responsive:true,maintainAspectRatio:false,cutout:'55%',
      plugins:{legend:{display:true,position:'bottom',labels:{color:isLight()?'#475569':'#94a3b8',font:{size:10.5},padding:10,boxWidth:13,boxHeight:13}},
        tooltip:{...td(),callbacks:{label:ctx=>` ${ctx.label}: ${ctx.raw}%`}}}}});
  dc('btAnn');
  const tipA=td(); tipA.callbacks={label:ctx=>` ${ctx.dataset.label}: ${ctx.raw>0?'+':''}${ctx.raw!=null?ctx.raw.toFixed(1):'n/d'}%`};
  const dsA=[{label:'Carteira',data:pRets,
    backgroundColor:pRets.map(v=>v==null?'transparent':v>=0?'rgba(59,130,246,.75)':'rgba(239,68,68,.55)'),
    borderColor:pRets.map(v=>v==null?'transparent':v>=0?'#3b82f6':'#ef4444'),borderWidth:1,borderRadius:4,borderSkipped:false,barPercentage:.55}];
  if(benchRets) dsA.push({label:'BOVA11',data:benchRets,
    backgroundColor:benchRets.map(v=>v==null?'transparent':'rgba(168,85,247,.35)'),
    borderColor:benchRets.map(v=>v==null?'transparent':'#a855f7'),borderWidth:1,borderRadius:4,borderSkipped:false,barPercentage:.55});
  C.btAnn=new Chart(document.getElementById('btAnnChart'),{type:'bar',data:{labels:years.map(String),datasets:dsA},
    options:{responsive:true,maintainAspectRatio:false,
      plugins:{legend:{display:!!benchRets,labels:{color:isLight()?'#475569':'#94a3b8',font:{size:10.5},boxWidth:13}},tooltip:tipA},
      scales:{x:as(),y:{...as(),ticks:{...as().ticks,callback:v=>`${v>0?'+':''}${v}%`}}}}});
  dc('btDd');
  const ddS=[]; let pk=-Infinity;
  for(const v of pC){if(v>pk)pk=v;ddS.push(pk>0?(v-pk)/pk*100:0);}
  C.btDd=new Chart(document.getElementById('btDdChart'),{type:'line',
    data:{labels,datasets:[{label:'Drawdown',data:ddS,borderColor:'#ef4444',backgroundColor:'rgba(239,68,68,.1)',fill:true,tension:.4,borderWidth:1.5,pointRadius:2}]},
    options:{responsive:true,maintainAspectRatio:false,
      plugins:{legend:{display:false},tooltip:{...td(),callbacks:{label:ctx=>` Drawdown: ${ctx.raw.toFixed(1)}%`}}},
      scales:{x:as(),y:{...as(),ticks:{...as().ticks,callback:v=>`${v.toFixed(0)}%`}}}}});
}

// ════════════════════════════════════════════════════════════
//  TAB 2 — DIVIDEND INCOME + REINVEST COMPARISON
// ════════════════════════════════════════════════════════════
function renderBtDividends({years, normalized, map, pRets}) {
  const n = years.length;

  // ── Por ticker: preço puro via yearNom (sem reinvestimento), renda de dividendos acumulada ──
  const tickerDivs = normalized.map(({ticker, weight}) => {
    const alloc = 10000 * weight / 100;
    let value = alloc;
    let totalDiv = 0;
    const dyVals = [];
    const nomPx = map[ticker]?.yearNom ?? map[ticker]?.yearPx ?? {};
    for (const y of years) {
      const dy = map[ticker]?.dy?.[y] ?? null;
      // Retorno de preço puro: usa yearNom (nominal) entre anos consecutivos
      const prevY = y - 1;
      const p0 = nomPx[prevY], p1 = nomPx[y];
      const priceRet = (p0 && p1 && p0 > 0) ? (p1/p0 - 1)*100 : (map[ticker]?.rets?.[y] ?? 0) - (dy ?? 0);
      const divIncome = value * (dy ?? 0) / 100;
      totalDiv += divIncome;
      if (dy != null) dyVals.push(dy);
      value *= (1 + priceRet / 100);
    }
    const avgDY = dyVals.length ? mean(dyVals) : 0;
    return {ticker, weight, totalDiv, avgDY, alloc};
  });

  const totalDivIncome = tickerDivs.reduce((s, t) => s + t.totalDiv, 0);
  const maxDiv = Math.max(...tickerDivs.map(t => t.totalDiv), 1);

  // ── Portfolio sem reinvestimento: valorização price-only + caixa de dividendos ──
  let portValue = 10000;
  let cashDivs  = 0;
  for (let i = 0; i < years.length; i++) {
    const y = years[i];
    // Retorno de preço puro: média ponderada de (nominalPx[y]/nominalPx[y-1]-1)
    let tw = 0, tpr = 0, tdy = 0;
    for (const {ticker, weight} of normalized) {
      const dy = map[ticker]?.dy?.[y] ?? 0;
      const nomPx = map[ticker]?.yearNom ?? map[ticker]?.yearPx ?? {};
      const p0 = nomPx[y-1], p1 = nomPx[y];
      const priceRet = (p0 && p1 && p0 > 0) ? (p1/p0 - 1)*100 : (map[ticker]?.rets?.[y] ?? 0) - dy;
      tw += weight; tpr += weight * priceRet; tdy += weight * dy;
    }
    const portPriceRet = tw > 0 ? tpr / tw : 0;
    const portDY       = tw > 0 ? tdy / tw : 0;
    cashDivs  += portValue * portDY / 100;
    portValue *= (1 + portPriceRet / 100);
  }

  const cumPRets    = cumulative(pRets);
  const withReinvest        = cumPRets[cumPRets.length - 1];
  const withoutReinvestTotal = portValue + cashDivs;
  const reinvestGain = withReinvest - withoutReinvestTotal;
  const withPct     = ((withReinvest / 10000 - 1) * 100).toFixed(1);
  const withoutPct  = ((withoutReinvestTotal / 10000 - 1) * 100).toFixed(1);
  const gainPct     = reinvestGain > 0
    ? ((reinvestGain / withoutReinvestTotal) * 100).toFixed(1)
    : '0.0';
  const maxBar = Math.max(withReinvest, withoutReinvestTotal);

  // ── Tabela de dividendos por ativo ──
  const sorted = [...tickerDivs].sort((a, b) => b.totalDiv - a.totalDiv);
  document.getElementById('btDivSubtitle').textContent =
    `Sobre R$10.000 investidos — ${n} anos`;
  document.getElementById('btDivTable').innerHTML = `
    <div style="overflow-x:auto;padding:0 4px">
      <table class="div-table">
        <thead><tr>
          <th>Ativo</th><th>Peso</th><th>DY Médio</th>
          <th colspan="2">Dividendos Recebidos</th>
          <th>% da Renda</th>
        </tr></thead>
        <tbody>
          ${sorted.map(({ticker, weight, totalDiv, avgDY}) => `
          <tr>
            <td><span class="div-ticker">${ticker}</span>
                <span class="div-name">${META[ticker]?.name ?? ''}</span></td>
            <td class="div-num">${weight.toFixed(1)}%</td>
            <td class="div-num" style="color:var(--green)">${avgDY.toFixed(1)}%</td>
            <td style="width:80px">
              <div class="div-bar-wrap">
                <div class="div-bar-fill" style="width:${totalDivIncome>0?(totalDiv/maxDiv*100).toFixed(0):0}%"></div>
              </div>
            </td>
            <td class="div-num" style="color:var(--txt);font-weight:600">${fmt(totalDiv)}</td>
            <td class="div-num" style="color:var(--txt3)">${totalDivIncome>0?(totalDiv/totalDivIncome*100).toFixed(1):0}%</td>
          </tr>`).join('')}
        </tbody>
        <tfoot><tr>
          <td colspan="3" style="font-weight:700;color:var(--txt)">Total</td>
          <td></td>
          <td class="div-num" style="color:var(--green);font-weight:800">${fmt(totalDivIncome)}</td>
          <td class="div-num" style="color:var(--txt2);font-weight:700">100%</td>
        </tr></tfoot>
      </table>
    </div>`;

  // ── Painel reinvestir vs não reinvestir ──
  document.getElementById('btReinvestPanel').innerHTML = `
    <div class="reinvest-panel">
      <div class="reinvest-row">
        <div class="reinvest-label">
          <span class="reinvest-dot" style="background:var(--green)"></span>
          <div>
            <div class="reinvest-title">Com Reinvestimento</div>
            <div class="reinvest-sub">Dividendos reaplicados automaticamente (retorno ajustado)</div>
          </div>
        </div>
        <div class="reinvest-val">
          <div style="color:var(--green)">${fmt(withReinvest)}</div>
          <div class="reinvest-pct">+${withPct}%</div>
        </div>
      </div>
      <div class="reinvest-bar-wrap">
        <div class="reinvest-bar-fill" style="width:${(withReinvest/maxBar*100).toFixed(1)}%;background:var(--green)"></div>
      </div>

      <div class="reinvest-row" style="margin-top:14px">
        <div class="reinvest-label">
          <span class="reinvest-dot" style="background:var(--amber)"></span>
          <div>
            <div class="reinvest-title">Sem Reinvestimento</div>
            <div class="reinvest-sub">Valorização ${fmt(portValue)} <span style="color:var(--txt3)">+</span> Dividendos em caixa ${fmt(cashDivs)}</div>
          </div>
        </div>
        <div class="reinvest-val">
          <div style="color:var(--amber)">${fmt(withoutReinvestTotal)}</div>
          <div class="reinvest-pct">+${withoutPct}%</div>
        </div>
      </div>
      <div class="reinvest-bar-wrap">
        <div style="display:flex;height:100%;border-radius:100px;overflow:hidden">
          <div style="width:${(portValue/maxBar*100).toFixed(1)}%;background:var(--amber)"></div>
          <div style="width:${(cashDivs/maxBar*100).toFixed(1)}%;background:rgba(245,158,11,.32)"></div>
        </div>
      </div>

      <div class="reinvest-gain-box ${reinvestGain>=0?'pos':'neg'}">
        <div class="reinvest-gain-label">Ganho extra reinvestindo os dividendos</div>
        <div class="reinvest-gain-val">${reinvestGain>=0?'+':''}${fmt(reinvestGain)}</div>
        <div class="reinvest-gain-sub">${reinvestGain>=0?'+':''}${gainPct}% sobre a estratégia sem reinvestimento</div>
      </div>
    </div>`;
}

// ════════════════════════════════════════════════════════════
//  TAB 2 — DCA SIMULATOR
// ════════════════════════════════════════════════════════════
function runDCA() {
  const {map}=window.D;
  const portfolio=getSelectedPortfolio();
  if(!portfolio.length) return showToast('Selecione ativos com peso > 0% para DCA.');
  const monthlyAmt=parseFloat(document.getElementById('dcaAmt').value)||1000;
  const dcaYears=parseInt(document.getElementById('dcaYears').value)||10;
  const years=sl(TY,dcaYears);
  const sumW=portfolio.reduce((s,a)=>s+a.weight,0);
  const norm=portfolio.map(a=>({...a,weight:a.weight/sumW*100}));
  const annRets=calcPortfolioRets(map,norm,years);
  const annualDeposit=monthlyAmt*12;
  const lumpSum=annualDeposit*dcaYears;
  let dcaValue=0, lumpValue=lumpSum;
  const dcaData=[0], lumpData=[lumpSum], investedData=[0];
  for(let i=0;i<annRets.length;i++){
    const r=(annRets[i]??0)/100;
    dcaValue=(dcaValue+annualDeposit)*(1+r);
    lumpValue*=(1+r);
    dcaData.push(dcaValue); lumpData.push(lumpValue);
    investedData.push(annualDeposit*(i+1));
  }
  const irrCfs=Array(dcaYears+1).fill(-annualDeposit);
  irrCfs[dcaYears]=dcaValue;
  const irr=calcIRR(irrCfs)*100;
  renderDCAOutput({dcaData,lumpData,investedData,years,dcaFinal:dcaValue,
    lumpFinal:lumpValue,totalInvested:annualDeposit*dcaYears,irr});
}

function renderDCAOutput({dcaData,lumpData,investedData,years,dcaFinal,lumpFinal,totalInvested,irr}) {
  document.getElementById('dca-metrics').innerHTML=`
    <div class="scard b"><div class="slabel">Patrimônio Final DCA</div>
      <div class="sval">${fmt(dcaFinal)}</div><div class="ssub">Total aportado: ${fmt(totalInvested)}</div></div>
    <div class="scard g"><div class="slabel">Ganho Líquido DCA</div>
      <div class="sval">+${fmt(dcaFinal-totalInvested)}</div>
      <div class="ssub">${((dcaFinal/totalInvested-1)*100).toFixed(0)}% sobre capital</div></div>
    <div class="scard a"><div class="slabel">TIR / IRR Anualizada</div>
      <div class="sval">${isFinite(irr)&&irr>-99?irr.toFixed(1)+'%/a':'n/d'}</div>
      <div class="ssub">Retorno sobre aportes mensais</div></div>
    <div class="scard p"><div class="slabel">Lump Sum (único)</div>
      <div class="sval">${fmt(lumpFinal)}</div>
      <div class="ssub">${lumpFinal>dcaFinal?'Supera DCA em '+fmt(lumpFinal-dcaFinal):'DCA supera em '+fmt(dcaFinal-lumpFinal)}</div></div>`;
  dc('dca');
  const labels=['Início',...years.map(String)];
  const tip=td(); tip.callbacks={label:ctx=>` ${ctx.dataset.label}: ${fmt(ctx.raw)}`};
  C.dca=new Chart(document.getElementById('dcaChart'),{type:'line',
    data:{labels,datasets:[
      {label:'DCA Mensal',data:dcaData,borderColor:'#22c55e',backgroundColor:'rgba(34,197,94,.1)',borderWidth:2.5,fill:true,tension:.4,pointRadius:3},
      {label:'Lump Sum',data:lumpData,borderColor:'#f59e0b',backgroundColor:'rgba(245,158,11,.06)',borderWidth:2,borderDash:[5,3],fill:true,tension:.4,pointRadius:3},
      {label:'Total Aportado',data:investedData,borderColor:'#64748b',backgroundColor:'transparent',borderWidth:1.5,borderDash:[3,3],fill:false,tension:.4,pointRadius:2},
    ]},
    options:{responsive:true,maintainAspectRatio:false,
      plugins:{legend:{display:false},tooltip:tip},
      scales:{x:as(),y:{...as(),min:0,ticks:{...as().ticks,callback:v=>fmt(v)}}}}});
  document.getElementById('dcaLeg').innerHTML=`
    <div class="litem"><div class="ldot" style="background:#22c55e"></div>DCA: ${fmt(dcaFinal)}</div>
    <div class="litem"><div class="ldot" style="background:#f59e0b;border-radius:1px"></div>Lump Sum: ${fmt(lumpFinal)}</div>
    <div class="litem"><div class="ldot" style="background:#64748b;border-radius:1px"></div>Total Aportado: ${fmt(totalInvested)}</div>`;
  document.getElementById('dca-output').style.display='block';
}

// ════════════════════════════════════════════════════════════
//  TAB 2 — MULTI-PORTFOLIO
// ════════════════════════════════════════════════════════════
function savePortfolio(label) {
  const portfolio=getSelectedPortfolio();
  if(!portfolio.length){showToast('Selecione ativos antes de salvar.');return;}
  SAVED_PORTFOLIOS[label]={portfolio,period:BT_PERIOD};
  document.getElementById('pill-'+label).classList.add('saved');
  showToast(`💾 Carteira ${label} salva (${portfolio.length} ativos, ${BT_PERIOD} anos)`);
}

function runMultiBacktest() {
  const {map}=window.D;
  const entries=Object.entries(SAVED_PORTFOLIOS).filter(([,v])=>v!=null);
  if(entries.length<2){showToast('Salve pelo menos 2 carteiras para comparar.');return;}
  const colors={A:'#3b82f6',B:'#22c55e',C:'#f59e0b'};
  const years=sl(TY,BT_PERIOD);
  dc('multi');
  const tip=td(); tip.callbacks={label:ctx=>` ${ctx.dataset.label}: ${fmt(ctx.raw)}`};
  const datasets=entries.map(([lbl,{portfolio}])=>{
    const sumW=portfolio.reduce((s,a)=>s+a.weight,0);
    const norm=portfolio.map(a=>({...a,weight:a.weight/sumW*100}));
    const rets=calcPortfolioRets(map,norm,years);
    return {label:`Carteira ${lbl}`,data:cumulative(rets),borderColor:colors[lbl],
      backgroundColor:colors[lbl]+'18',borderWidth:2.5,fill:false,tension:.4,pointRadius:3};
  });
  C.multi=new Chart(document.getElementById('multiChart'),{type:'line',
    data:{labels:['Início',...years.map(String)],datasets},
    options:{responsive:true,maintainAspectRatio:false,
      plugins:{legend:{display:true,labels:{color:isLight()?'#475569':'#94a3b8',font:{size:10.5},boxWidth:13}},tooltip:tip},
      scales:{x:as(),y:{...as(),min:0,ticks:{...as().ticks,callback:v=>fmt(v)}}}}});
  document.getElementById('multiLeg').innerHTML=datasets.map(ds=>
    `<div class="litem"><div class="ldot" style="background:${ds.borderColor}"></div>${ds.label}: ${fmt(ds.data[ds.data.length-1])}</div>`
  ).join('');
  const avgCDI=mean(years.map(y=>CDI_H[y]).filter(v=>v!=null));
  const tableRows=entries.map(([lbl,{portfolio,period}])=>{
    const sumW=portfolio.reduce((s,a)=>s+a.weight,0);
    const norm=portfolio.map(a=>({...a,weight:a.weight/sumW*100}));
    const rets=calcPortfolioRets(map,norm,years);
    const cum=cumulative(rets); const fV=cum[cum.length-1];
    const tot=((fV/10000-1)*100).toFixed(1);
    const cagr=((Math.pow(fV/10000,1/period)-1)*100).toFixed(2);
    const valid=rets.filter(v=>v!=null);
    const vol=valid.length>1?std(valid).toFixed(1):'n/d';
    const sharpe=valid.length>1?((parseFloat(cagr)-avgCDI)/parseFloat(vol)).toFixed(2):'n/d';
    return {lbl,fV,tot,cagr,vol,sharpe,mdd:maxDDfromCum(cum).toFixed(1),color:colors[lbl]};
  });
  document.getElementById('multi-table').innerHTML=`<table><thead><tr>
    <th>Carteira</th><th class="tc">Patrimônio</th><th class="tc">Retorno</th>
    <th class="tc">CAGR</th><th class="tc">Sharpe</th><th class="tc">Vol.</th><th class="tc">Max DD</th>
  </tr></thead><tbody>${tableRows.map(r=>`<tr>
    <td><strong style="color:${r.color}">Carteira ${r.lbl}</strong></td>
    <td class="tc">${fmt(r.fV)}</td>
    <td class="tc ${parseFloat(r.tot)>=0?'pos':'neg'}">${parseFloat(r.tot)>=0?'+':''}${r.tot}%</td>
    <td class="tc">${r.cagr}%/a</td><td class="tc">${r.sharpe}</td>
    <td class="tc">${r.vol}%</td><td class="tc neg">${r.mdd}%</td>
  </tr>`).join('')}</tbody></table>`;
  document.getElementById('multi-output').style.display='block';
  document.getElementById('multi-output').scrollIntoView({behavior:'smooth',block:'start'});
}

// ════════════════════════════════════════════════════════════
//  TAB 2 — URL SHARING
// ════════════════════════════════════════════════════════════
function exportPortfolioUrl() {
  const sel=getSelectedPortfolio();
  if(!sel.length){showToast('Selecione ativos antes de compartilhar.');return;}
  const q=sel.map(({ticker,weight})=>`${ticker}:${weight.toFixed(0)}`).join(',');
  const url=location.origin+location.pathname+'?p='+encodeURIComponent(q);
  navigator.clipboard.writeText(url)
    .then(()=>showToast('🔗 URL da carteira copiada!'))
    .catch(()=>prompt('Copie a URL da carteira:',url));
}

function importPortfolioFromUrl() {
  const p=new URLSearchParams(location.search).get('p');
  if(!p) return;
  p.split(',').forEach(s=>{
    const [t,w]=s.split(':');
    if(!t||!w) return;
    const ticker=t.trim().toUpperCase(), weight=parseFloat(w)||0;
    const chk=document.getElementById('chk-'+ticker);
    if(chk){chk.checked=true;btToggle(ticker,chk);BT_WEIGHTS[ticker]=weight;
      const wt=document.getElementById('wt-'+ticker); if(wt) wt.value=weight;}
  });
  updateWtTotal();
  if(getSelectedPortfolio().length>0) showToast('📥 Carteira importada da URL!');
}


// ════════════════════════════════════════════════════════════
//  TAB 3 — EXPLORAR ATIVOS
// ════════════════════════════════════════════════════════════
function setAePeriod(n,btn) {
  AE_PERIOD=n;
  document.querySelectorAll('[data-ap]').forEach(b=>b.classList.remove('active'));
  btn.classList.add('active');
  if(AE_ASSETS.length) renderAeCharts();
}

function aeFilter() {
  const q=document.getElementById('aeInput').value.trim().toUpperCase();
  const dd=document.getElementById('aeDropdown');
  if(!q){dd.classList.remove('show');return;}
  const matches=Object.entries(KNOWN)
    .filter(([t,m])=>(t.includes(q)||m.name.toUpperCase().includes(q)||m.sec.toUpperCase().includes(q))&&!AE_ASSETS.includes(t))
    .slice(0,12);
  if(!matches.length){dd.classList.remove('show');return;}
  dd.innerHTML=matches.map(([t,m])=>
    `<div class="ae-opt" onmousedown="aeAddTicker('${t}')">
       <span class="aticker">${t}</span>
       <span class="aname">${m.name}</span>
       <span class="asec">${m.sec}</span>
     </div>`).join('');
  dd.classList.add('show');
}
function hideAeDropdown(){document.getElementById('aeDropdown').classList.remove('show');}
function aeKey(e){if(e.key==='Enter'){e.preventDefault();aeAddFromInput();}if(e.key==='Escape')hideAeDropdown();}
function aeAddFromInput(){const v=document.getElementById('aeInput').value.trim().toUpperCase();if(v)aeAddTicker(v);}

async function aeAddTicker(ticker) {
  hideAeDropdown();
  document.getElementById('aeInput').value='';
  ticker=ticker.toUpperCase().trim();
  if(!ticker||AE_ASSETS.includes(ticker)) return;
  if(AE_ASSETS.length>=8){showToast('Máximo de 8 ativos para comparação.');return;}
  const {map}=window.D;
  if(!map[ticker]){
    const loadEl=document.getElementById('ae-loading');
    loadEl.textContent=`Carregando ${ticker}...`; loadEl.style.display='inline';
    try{
      map[ticker]=await loadTicker(ticker);
      if(!KNOWN[ticker]) KNOWN[ticker]={name:ticker,tp:'custom',sec:'—'};
    }catch(e){
      loadEl.style.display='none';
      showToast(`❌ "${ticker}" não encontrado. Verifique o ticker.`);
      return;
    }
    loadEl.style.display='none';
  }
  AE_ASSETS.push(ticker);
  renderAeTags(); renderAeCharts();
}

function aeRemove(ticker){AE_ASSETS=AE_ASSETS.filter(t=>t!==ticker);renderAeTags();renderAeCharts();}

function renderAeTags() {
  document.getElementById('ae-tags').innerHTML=AE_ASSETS.map((t,i)=>{
    const clr=COLORS[i%COLORS.length];
    return `<div class="ae-tag" style="background:${clr}1a;color:${clr};border-color:${clr}44">
      ${t}<button class="rm" onclick="aeRemove('${t}')" title="Remover">×</button></div>`;
  }).join('');
}

function renderAeCharts() {
  const empty=document.getElementById('ae-empty'), output=document.getElementById('ae-output');
  if(!AE_ASSETS.length){empty.style.display='block';output.style.display='none';return;}
  empty.style.display='none'; output.style.display='block';
  const {map}=window.D;
  const years=sl(TY,AE_PERIOD);
  dc('aeCum');
  const tipC=td(); tipC.callbacks={label:ctx=>` ${ctx.dataset.label}: ${fmt(ctx.raw)}`};
  const dsC=AE_ASSETS.map((t,i)=>{
    const data=map[t]; if(!data) return null;
    return {label:t,data:cumulative(years.map(y=>data.rets[y]??null)),
      borderColor:COLORS[i%COLORS.length],backgroundColor:COLORS[i%COLORS.length]+'18',
      borderWidth:2.5,fill:false,tension:.4,pointRadius:3,pointHoverRadius:6,spanGaps:true};
  }).filter(Boolean);
  C.aeCum=new Chart(document.getElementById('aeCumChart'),{type:'line',
    data:{labels:['Início',...years.map(String)],datasets:dsC},
    options:{responsive:true,maintainAspectRatio:false,
      plugins:{legend:{display:AE_ASSETS.length>1,labels:{color:isLight()?'#475569':'#94a3b8',font:{size:10.5},boxWidth:13,padding:14}},tooltip:tipC},
      scales:{x:as(),y:{...as(),min:0,ticks:{...as().ticks,callback:v=>fmt(v)}}}}});
  document.getElementById('aeCumLeg').innerHTML=dsC.map(ds=>
    `<div class="litem"><div class="ldot" style="background:${ds.borderColor}"></div>${ds.label}: ${fmt(ds.data[ds.data.length-1])}</div>`
  ).join('');
  dc('aeAnn');
  const tipA=td(); tipA.callbacks={label:ctx=>` ${ctx.dataset.label}: ${ctx.raw!=null?(ctx.raw>0?'+':'')+ctx.raw.toFixed(1)+'%':'n/d'}`};
  const dsA=AE_ASSETS.map((t,i)=>{
    const data=map[t]; if(!data) return null;
    return {label:t,data:years.map(y=>data.rets[y]??null),
      backgroundColor:COLORS[i%COLORS.length]+'99',borderColor:COLORS[i%COLORS.length],
      borderWidth:1,borderRadius:3,borderSkipped:false};
  }).filter(Boolean);
  C.aeAnn=new Chart(document.getElementById('aeAnnChart'),{type:'bar',
    data:{labels:years.map(String),datasets:dsA},
    options:{responsive:true,maintainAspectRatio:false,
      plugins:{legend:{display:AE_ASSETS.length>1,labels:{color:isLight()?'#475569':'#94a3b8',font:{size:10.5},boxWidth:13,padding:12}},tooltip:tipA},
      scales:{x:as(),y:{...as(),ticks:{...as().ticks,callback:v=>`${v>0?'+':''}${v}%`}}}}});
  dc('aeDy');
  const tipD=td(); tipD.callbacks={label:ctx=>` ${ctx.dataset.label}: ${ctx.raw!=null?ctx.raw.toFixed(2)+'%':'n/d'}`};
  const dsD=AE_ASSETS.map((t,i)=>{
    const data=map[t]; if(!data) return null;
    if(!years.some(y=>data.dy[y]!=null&&data.dy[y]>0)) return null;
    return {label:t,data:years.map(y=>data.dy[y]??null),
      borderColor:COLORS[i%COLORS.length],backgroundColor:COLORS[i%COLORS.length]+'22',
      borderWidth:2,fill:true,tension:.4,pointRadius:3,spanGaps:true};
  }).filter(Boolean);
  if(dsD.length) C.aeDy=new Chart(document.getElementById('aeDyChart'),{type:'line',
    data:{labels:years.map(y=>`'${String(y).slice(2)}`),datasets:dsD},
    options:{responsive:true,maintainAspectRatio:false,
      plugins:{legend:{display:dsD.length>1,labels:{color:isLight()?'#475569':'#94a3b8',font:{size:10.5},boxWidth:13}},tooltip:tipD},
      scales:{x:as(),y:{...as(),min:0,ticks:{...as().ticks,callback:v=>`${v}%`}}}}});
  renderAeTable(map,years);
}

function renderAeTable(map,years) {
  const avgCDI=mean(years.map(y=>CDI_H[y]).filter(v=>v!=null));
  const benchM=map[BENCH]?.mRets||[];
  const cols=AE_ASSETS.map((t,i)=>{
    const data=map[t]; if(!data) return {t,i,err:true};
    const validY=years.filter(y=>data.rets[y]!=null);
    if(validY.length<2) return {t,i,err:true};
    const mult=validY.reduce((a,y)=>a*(1+data.rets[y]/100),1);
    const nyrs=validY.length, ret=(mult-1)*100, cagr=(Math.pow(mult,1/nyrs)-1)*100;
    const vol=data.mRets.length>=12?std(data.mRets)*Math.sqrt(12):null;
    const beta=benchM.length>=24?betaFn(data.mRets,benchM):null;
    const dyArr=years.map(y=>data.dy[y]).filter(v=>v!=null&&v>0);
    const avgDY=dyArr.length?mean(dyArr):null;
    const sharpe=vol!=null?(cagr-avgCDI)/vol:null;
    return {t,i,ret,nyrs,cagr,vol,beta,avgDY,sharpe,dd:data.maxDD,rawDivs:data.rawDivs||[]};
  });
  const metrics=[
    {label:'Anos de dados',     fn:c=>c.err?'n/d':`${c.nyrs} anos`},
    {label:'Retorno Total',     fn:c=>c.err?'n/d':`${c.ret>=0?'+':''}${c.ret.toFixed(0)}%`},
    {label:'CAGR',              fn:c=>c.err?'n/d':`${c.cagr.toFixed(2)}%/a`},
    {label:'Volatilidade',      fn:c=>c.err?'n/d':c.vol!=null?`${c.vol.toFixed(1)}%/a`:'n/d'},
    {label:'Beta',              fn:c=>c.err?'n/d':c.beta!=null?c.beta.toFixed(2):'n/d'},
    {label:'DY Médio',          fn:c=>c.err?'n/d':c.avgDY!=null?`${c.avgDY.toFixed(1)}%/a`:'n/d'},
    {label:'Sharpe',            fn:c=>c.err?'n/d':c.sharpe!=null?c.sharpe.toFixed(2):'n/d'},
    {label:'Max. Drawdown',     fn:c=>c.err?'n/d':c.dd!=null?`${c.dd.toFixed(1)}%`:'n/d'},
  ];
  // Build dividend history rows
  const divRows=cols.map(c=>{
    if(c.err||!c.rawDivs?.length) return '';
    const rows=c.rawDivs.slice(0,20).map(d=>
      `<tr><td>${d.date}</td><td class="tc">R$ ${d.amount.toFixed(4)}</td><td class="tc" style="color:var(--txt3)">${d.year}</td></tr>`
    ).join('');
    return `<tr id="divrow-${c.t}" style="display:none">
      <td colspan="${cols.length+1}" style="padding:0">
        <div class="div-history">
          <table><thead><tr><th>Data</th><th class="tc">Valor/Cota</th><th class="tc">Ano</th></tr></thead>
          <tbody>${rows}</tbody></table>
        </div>
      </td></tr>`;
  });
  document.getElementById('ae-table').innerHTML=`<table>
    <thead><tr>
      <th>Métrica</th>
      ${cols.map((c,i)=>`<th class="tc" style="color:${COLORS[i%COLORS.length]}">${c.t}</th>`).join('')}
    </tr></thead>
    <tbody>
      ${metrics.map(m=>`<tr><td><div class="mn">${m.label}</div></td>
        ${cols.map(c=>`<td class="tc">${m.fn(c)}</td>`).join('')}
      </tr>`).join('')}
      <tr><td><div class="mn">Histórico Dividendos</div></td>
        ${cols.map(c=>c.err||!c.rawDivs?.length?'<td class="tc" style="color:var(--txt3)">n/d</td>'
          :`<td class="tc"><button class="div-toggle" id="divbtn-${c.t}" onclick="toggleDivHistory('${c.t}')">📅 ${c.rawDivs.length} pagtos</button></td>`).join('')}
      </tr>
      ${divRows.join('')}
    </tbody>
  </table>`;
}

function toggleDivHistory(ticker) {
  const row=document.getElementById('divrow-'+ticker);
  const btn=document.getElementById('divbtn-'+ticker);
  if(!row||!btn) return;
  const open=row.style.display==='table-row';
  row.style.display=open?'none':'table-row';
  btn.classList.toggle('open',!open);
  btn.textContent=open?`📅 ${window.D.map[ticker]?.rawDivs?.length||0} pagtos`:'📅 Fechar';
}

// ════════════════════════════════════════════════════════════
//  TAB 4 — SCREENER
// ════════════════════════════════════════════════════════════
function calcScores(rows) {
  if(!rows.length) return rows;
  const dys=rows.map(r=>r.avgDY??0), sharpes=rows.map(r=>r.sharpe??-10);
  const vols=rows.map(r=>r.vol??200), dds=rows.map(r=>Math.abs(r.maxDD??100));
  const norm=(v,mn,mx)=>mx>mn?(v-mn)/(mx-mn):.5;
  const [maxDY,minDY]=[Math.max(...dys),Math.min(...dys)];
  const [maxSh,minSh]=[Math.max(...sharpes),Math.min(...sharpes)];
  const [maxVol,minVol]=[Math.max(...vols),Math.min(...vols)];
  const maxDD=Math.max(...dds);
  return rows.map(r=>({...r,
    score:+((norm(r.avgDY??0,minDY,maxDY)*3+norm(r.sharpe??minSh,minSh,maxSh)*3+
      (1-norm(r.vol??maxVol,minVol,maxVol))*2+(1-norm(Math.abs(r.maxDD??maxDD),0,maxDD))*2)*1).toFixed(1)
  }));
}

function renderScreener() {
  const {map}=window.D;
  if(!map){showToast('Aguarde o carregamento dos dados.');return;}
  const years=TY, avgCDI=mean(TY.map(y=>CDI_H[y]).filter(v=>v!=null));
  const rows=Object.keys(map).filter(t=>map[t]).map(t=>{
    const data=map[t];
    const meta=KNOWN[t]||{name:t,tp:'custom',sec:'—'};
    const validY=years.filter(y=>data.rets[y]!=null);
    if(validY.length<3) return null;
    const mult=validY.reduce((a,y)=>a*(1+data.rets[y]/100),1);
    const nyrs=validY.length, ret=(mult-1)*100, cagr=(Math.pow(mult,1/nyrs)-1)*100;
    const vol=data.mRets.length>=12?std(data.mRets)*Math.sqrt(12):null;
    const dyArr=years.map(y=>data.dy[y]).filter(v=>v!=null&&v>0);
    const avgDY=dyArr.length?mean(dyArr):null;
    const sharpe=vol!=null?(cagr-avgCDI)/vol:null;
    return {ticker:t,name:meta.name,tp:meta.tp,sec:meta.sec,ret,cagr,vol,avgDY,sharpe,maxDD:data.maxDD,nyrs};
  }).filter(Boolean);
  SC_DATA=calcScores(rows);
  // Populate sector filter
  const sectors=[...new Set(SC_DATA.map(r=>r.sec))].sort();
  const scSec=document.getElementById('scSector');
  const cur=scSec.value;
  scSec.innerHTML='<option value="">Todos</option>'+sectors.map(s=>`<option value="${s}"${s===cur?' selected':''}>${s}</option>`).join('');
  filterScreener();
  document.getElementById('sc-empty').style.display='none';
  document.getElementById('sc-output').style.display='block';
}

function filterScreener() {
  const sector=document.getElementById('scSector').value;
  const type=document.getElementById('scType').value;
  const minDY=parseFloat(document.getElementById('scDY').value)||0;
  const minSharpe=parseFloat(document.getElementById('scSharpe').value)||-99;
  const maxVol=parseFloat(document.getElementById('scVol').value)||999;
  const maxDD=parseFloat(document.getElementById('scDD').value)||100;
  let filtered=SC_DATA.filter(r=>
    (!sector||r.sec===sector)&&(!type||r.tp===type)&&
    (r.avgDY??0)>=minDY&&(r.sharpe??-99)>=minSharpe&&
    (r.vol??0)<=maxVol&&Math.abs(r.maxDD??0)<=maxDD
  );
  filtered=sortRows(filtered,SC_SORT.col,SC_SORT.dir);
  renderScTbody(filtered);
}

function sortRows(rows,col,dir) {
  return [...rows].sort((a,b)=>{
    const g=(r,c)=>c==='ticker'?r.ticker:c==='score'?r.score:c==='ret'?r.ret:c==='cagr'?r.cagr:
      c==='dy'?(r.avgDY??-1):c==='sharpe'?(r.sharpe??-99):c==='vol'?(r.vol??999):Math.abs(r.maxDD??0);
    const av=g(a,col), bv=g(b,col);
    return typeof av==='string'?dir*av.localeCompare(bv):dir*(av-bv);
  });
}

function sortScreener(col) {
  if(SC_SORT.col===col) SC_SORT.dir*=-1; else{SC_SORT.col=col;SC_SORT.dir=-1;}
  filterScreener();
}

function renderScTbody(rows) {
  const bar=s=>`<div style="display:flex;align-items:center;gap:6px">
    <strong style="color:${s>=7?'var(--green)':s>=4?'var(--amber)':'var(--red)'};min-width:28px;font-size:.9rem">${s.toFixed(1)}</strong>
    <div style="flex:1;height:4px;background:var(--border);border-radius:2px;min-width:40px">
      <div style="width:${s*10}%;height:100%;border-radius:2px;background:${s>=7?'var(--green)':s>=4?'var(--amber)':'var(--red)'}"></div>
    </div></div>`;
  document.getElementById('sc-tbody').innerHTML=rows.map(r=>`<tr>
    <td style="min-width:110px">${bar(r.score)}</td>
    <td><strong style="font-size:.9rem">${r.ticker}</strong><div class="md">${r.name}</div></td>
    <td>${tpBadge(r.tp)}</td>
    <td style="color:var(--txt2);font-size:.82rem">${r.sec}</td>
    <td class="tc ${r.ret>=0?'pos':'neg'}">${r.ret>=0?'+':''}${r.ret.toFixed(0)}%</td>
    <td class="tc">${r.cagr.toFixed(1)}%/a</td>
    <td class="tc ${r.avgDY!=null&&r.avgDY>5?'pos':''}">${r.avgDY!=null?r.avgDY.toFixed(1)+'%':'n/d'}</td>
    <td class="tc ${r.sharpe!=null?(r.sharpe>1?'pos':r.sharpe>.5?'neu':'neg'):''}">${r.sharpe!=null?r.sharpe.toFixed(2):'n/d'}</td>
    <td class="tc ${r.vol!=null&&r.vol>40?'neg':''}">${r.vol!=null?r.vol.toFixed(1)+'%':'n/d'}</td>
    <td class="tc neg">${r.maxDD!=null?r.maxDD.toFixed(1)+'%':'n/d'}</td>
    <td class="tc"><button class="btn-small" onclick="aeAddFromScreener('${r.ticker}')">📊 Explorar</button></td>
  </tr>`).join('');
}

function aeAddFromScreener(ticker){showTab('assets');setTimeout(()=>aeAddTicker(ticker),150);}

// ════════════════════════════════════════════════════════════
//  NAVEGAÇÃO & TOAST
// ════════════════════════════════════════════════════════════
function showTab(name) {
  document.querySelectorAll('.tab-content').forEach(t=>t.classList.remove('active'));
  document.querySelectorAll('.tab-btn').forEach(b=>b.classList.remove('active'));
  document.getElementById('tab-'+name).classList.add('active');
  document.querySelector(`.tab-btn[data-tab="${name}"]`).classList.add('active');
  if(name==='screener'&&SC_DATA.length===0&&window.D) renderScreener();
}

let _toastTimer=null;
function showToast(msg) {
  const el=document.getElementById('toast');
  el.textContent=msg; el.classList.add('show');
  if(_toastTimer) clearTimeout(_toastTimer);
  _toastTimer=setTimeout(()=>el.classList.remove('show'),3000);
}

// ════════════════════════════════════════════════════════════
//  VAULT OFFLINE
// ════════════════════════════════════════════════════════════
function updateVaultStatus() {
  const meta   = vaultGetMeta();
  const banner = document.getElementById('offlineBanner');
  const bdTxt  = document.getElementById('offlineBadgeTxt');
  const vInfo  = document.getElementById('vaultMetaInfo');
  if (meta) {
    const age=Date.now()-meta.ts, days=Math.floor(age/86400000);
    const dateStr=new Date(meta.ts).toLocaleDateString('pt-BR');
    const ageStr=days===0?'hoje':days===1?'ontem':`há ${days} dias`;
    if(vInfo) vInfo.textContent=`${meta.count} tickers · gerado ${ageStr} (${dateStr})`;
    const showBanner=!navigator.onLine||(age>7*86400000);
    if(banner){
      banner.style.display=showBanner?'flex':'none';
      if(bdTxt) bdTxt.textContent=!navigator.onLine
        ?`Modo offline — vault de ${dateStr}`
        :`Vault desatualizado (${dateStr})`;
    }
  } else {
    if(banner) banner.style.display='none';
    if(vInfo) vInfo.textContent='Nenhum vault gerado ainda.';
  }
}
function showVaultModal() {
  updateVaultStatus();
  document.getElementById('vaultModal').style.display='flex';
}
function closeVaultModal() {
  VAULT_ABORT=true;
  document.getElementById('vaultModal').style.display='none';
}

async function generateOfflineVault() {
  const tickers=Object.keys(KNOWN);
  const total=tickers.length;
  VAULT_ABORT=false;
  const fill=document.getElementById('vaultFill');
  const pct=document.getElementById('vaultPct');
  const stxt=document.getElementById('vaultStatusTxt');
  const log=document.getElementById('vaultLog');
  const cancelBtn=document.getElementById('vaultCancelBtn');
  const genBtn=document.getElementById('vaultGenBtn');
  genBtn.disabled=true; cancelBtn.disabled=false; log.innerHTML='';
  let done=0,okN=0,failN=0,batch={};

  function tick(t,success){
    done++; if(success)okN++; else failN++;
    const p=Math.round(done/total*100);
    fill.style.width=p+'%'; pct.textContent=p+'%';
    stxt.textContent=`${done}/${total} — ${okN} ok, ${failN} erro(s)`;
    const li=document.createElement('div');
    li.className='vault-log-item '+(success?'ok':'fail');
    li.textContent=(success?'✓ ':'✗ ')+t;
    log.appendChild(li); log.scrollTop=log.scrollHeight;
  }

  for(let i=0;i<tickers.length;i++){
    if(VAULT_ABORT){stxt.textContent=`Cancelado. ${okN} tickers salvos.`;break;}
    const t=tickers[i];
    try{
      let data=cacheGet(t);
      if(!data){const raw=await fetchYF(t);data=parseTicker(raw);cacheSet(t,data);}
      batch[t]=data; tick(t,true);
    } catch(e){
      const fb=cacheGetStale(t)||vaultGet(t);
      if(fb){batch[t]=fb;tick(t,true);}else{tick(t,false);}
    }
    if((i+1)%10===0||i===tickers.length-1){vaultSave(batch);batch={};}
    if(i<tickers.length-1&&!VAULT_ABORT) await new Promise(r=>setTimeout(r,VAULT_DELAY_MS));
  }

  genBtn.disabled=false; cancelBtn.disabled=true; VAULT_ABORT=false;
  const m=vaultGetMeta();
  if(m){
    const ds=new Date(m.ts).toLocaleString('pt-BR');
    stxt.textContent=`Vault completo: ${m.count} tickers em ${ds}`;
    showToast(`✅ Vault offline: ${m.count} tickers salvos`);
    updateVaultStatus();
    // Enrich window.D.map with newly vaulted tickers for screener
    if(window.D){
      const {map}=window.D;
      const vRaw=JSON.parse(localStorage.getItem(VAULT_KEY)||'{}');
      for(const tk of Object.keys(KNOWN)){
        if(!map[tk]&&vRaw[tk]) map[tk]=vRaw[tk];
      }
      window.D.map=map;
    }
  }
}

// ════════════════════════════════════════════════════════════
//  MAIN INIT
// ════════════════════════════════════════════════════════════
// ── Monta a aplicação com dados já disponíveis ───────────────
function bootApp(map) {
  // Enriquecer map com vault para tickers do explorador
  const _vRaw=JSON.parse(localStorage.getItem(VAULT_KEY)||'{}');
  for(const ticker of Object.keys(KNOWN)){
    if(!map[ticker]&&_vRaw[ticker]) map[ticker]=_vRaw[ticker];
  }

  window.D={
    map,
    divRets:  groupAvg(map,DIV_T,TY),
    grwRets:  groupAvg(map,GRW_T,TY),
    unf7Rets: groupAvg(map,UNF7_T,TY),
    cdiRets:  TY.map(y=>CDI_H[y]??null),
    benchRets:map[BENCH]?TY.map(y=>map[BENCH].rets[y]??null):null,
    divDY:    groupDY(map,DIV_T,TY),
    grwDY:    groupDY(map,GRW_T,TY),
    unf7DY:   groupDY(map,UNF7_T,TY),
  };

  window.addEventListener('online',  updateVaultStatus);
  window.addEventListener('offline', updateVaultStatus);
  updateVaultStatus();

  // Tab 1
  updateCompare(15);
  const [dScore,gScore]=calcRadarScores(map);
  renderRadar(dScore,gScore);
  renderScatter(map);
  renderDonut(map);
  renderCorrelation(map);

  // Tab 2
  buildPortfolioUI();
  importPortfolioFromUrl();

  document.getElementById('loadingOv').style.display='none';
  document.getElementById('app').style.display='block';

  document.querySelectorAll('.pbtn[data-p]').forEach(b=>{
    b.addEventListener('click',()=>{
      document.querySelectorAll('.pbtn[data-p]').forEach(x=>x.classList.remove('active'));
      b.classList.add('active');
      CURR_PERIOD=parseInt(b.dataset.p);
      updateCompare(CURR_PERIOD);
    });
  });

  const savedTheme=localStorage.getItem('b3_theme');
  if(savedTheme==='light') setTheme('light');

  if('serviceWorker' in navigator){
    navigator.serviceWorker.register('sw.js').catch(e=>console.warn('SW:',e));
  }
}

// ── Atualiza tickers stale em background sem bloquear UI ─────
async function _bgRefresh(map) {
  for(const t of ALL_T){
    if(cacheGet(t)) continue; // ainda fresco, pula
    await new Promise(r=>setTimeout(r,300)); // espaça as requisições
    try{
      const raw=await fetchYF(t);
      const parsed=parseTicker(raw);
      cacheSet(t,parsed);
      map[t]=parsed;
      vaultSave({[t]:parsed});
    }catch(e){/* silent — offline ou rate limit */}
  }
}

async function init() {
  // ── 1. Caminho rápido: todos os tickers no cache ou vault? ──
  const map={};
  let allInstant=true;
  for(const t of ALL_T){
    const d=cacheGet(t)??cacheGetStale(t)??vaultGet(t);
    if(d){ map[t]=d; } else { allInstant=false; break; }
  }

  if(allInstant){
    // Renderiza imediatamente — sem loading screen
    bootApp(map);
    // Atualiza dados vencidos em segundo plano
    _bgRefresh(map);
    console.log('⚡ Carga instantânea do cache — Comparador B3 pronto.');
    return;
  }

  // ── 2. Primeiro acesso: loading screen + fetch da rede ──────
  document.getElementById('loadingOv').style.display='flex';
  document.getElementById('app').style.display='none';
  document.getElementById('ptxt').textContent=`0 de ${totalN} ativos`;

  await Promise.all(ALL_T.map(async t=>{
    try{map[t]=await loadTicker(t);progress(t,true);}
    catch(e){console.warn(t,e);map[t]=null;progress(t,false);}
  }));

  const ok=Object.values(map).filter(Boolean).length;
  if(ok<4){
    document.getElementById('loadingOv').style.display='none';
    document.getElementById('errorOv').style.display='flex';
    document.getElementById('eMsg').textContent=`Apenas ${ok} ativo(s) carregados. Verifique a conexão.`;
    return;
  }

  // Auto-salva vault para próximas visitas serem instantâneas
  const vd={};
  for(const [t,d] of Object.entries(map)) if(d) vd[t]=d;
  vaultSave(vd);

  bootApp(map);
  console.log(`✅ ${ok}/${totalN} ativos carregados — vault salvo automaticamente.`);
}

init();



