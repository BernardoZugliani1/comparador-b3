# Bug Fix Splits + Analytics de Investimento — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Corrigir o cálculo de retorno absoluto de ativos afetados por splits/grupamentos não retroajustados (especialmente ISAE4/TRPL4) e adicionar dois novos recursos analíticos: decomposição de retorno (preço vs dividendo) e gráfico de CAGR rolling de 5 anos.

**Architecture:** Todas as mudanças são em `comparador-b3.html` (arquivo único, ~1478 linhas). Nenhum novo arquivo criado. As correções de split são aplicadas em `parseTicker` logo após construir `yearPx`/`yearNom`. As novas features usam os dados já carregados em `window.D.map`, sem nova chamada de rede.

**Tech Stack:** HTML/JS vanilla, Chart.js 4.4.0 (já incluído), Yahoo Finance API v8 via CORS proxy.

---

## Contexto Crítico para o Implementador

### Por que ISAE4 mostra 3280%?

TRPL4 (ticker antigo de ISAE4) fez um **grupamento de ações 4:1** em outubro/2021: 4 ações antigas viraram 1 nova, o preço subiu ~4×. O Yahoo Finance **não retroajusta** o `adjclose` histórico automaticamente. Resultado:

```
yearPx[2020] ≈ R$25  (preço pré-grupamento — não ajustado)
yearPx[2021] ≈ R$100 (preço pós-grupamento)
rets[2021]   = (100/25 - 1) * 100 = +300%  ← ARTIFICIAL
```

Esse +300% de 2021 propaga na composição de 15 anos → ~3280% total.

### Como o Yahoo Finance retorna splits

A URL atual usa `events=div`. Adicionando `events=div%2Csplit`, o JSON inclui:
```json
"splits": {
  "1634000000": { "date": 1634000000, "numerator": 1, "denominator": 4, "splitRatio": "1:4" }
}
```
Para um grupamento 4→1: `numerator=1, denominator=4`. O preço sobe, então preços históricos (anteriores ao split) devem ser multiplicados por `numerator/denominator` = 0.25...

**ATENÇÃO — direção da correção:**
- **Desdobramento** (1 ação → 4 ações): preço cai. `numerator=4, denominator=1`. Preços históricos devem ser multiplicados por `1/4 = 0.25` para ficarem no nível pré-split... Na verdade, a convenção do Yahoo é: para normalizar ao preço atual (pós-split), multiplica-se os preços históricos por `numerator/denominator`.

Verificação prática:
- Desdobramento 1→4: `numerator=4, denominator=1`. Preço histórico antigo (alto) × (1/4) = preço ajustado ao nível atual (baixo). **Multiplica por `denominator/numerator` = 1/4.**

Conclusão: **para retroajustar os preços históricos ao nível do preço atual**, multiplicar por `denominator / numerator`.

Exemplos:
- Grupamento 4→1 (TRPL4): `numerator=1, denominator=4` → histórico × (4/1) = ×4. Preço histórico de R$25 → R$100. ✓
- Desdobramento 1→4 (VALE3 2019): `numerator=4, denominator=1` → histórico × (1/4) = ×0.25. Preço histórico de R$200 → R$50. ✓

---

## Task 1: Adicionar `events=split` na URL de fetch

**Files:**
- Modify: `comparador-b3.html:552`

**Step 1: Localizar a linha exata**

Grep por `events=div` no arquivo — deve aparecer em 1 único lugar (linha ~552).

**Step 2: Fazer a edição**

Linha atual:
```javascript
  const url = `https://query2.finance.yahoo.com/v8/finance/chart/${ticker}.SA` +
    `?range=20y&interval=1mo&includeAdjustedClose=true&events=div`;
```

Linha nova:
```javascript
  const url = `https://query2.finance.yahoo.com/v8/finance/chart/${ticker}.SA` +
    `?range=20y&interval=1mo&includeAdjustedClose=true&events=div%2Csplit`;
```

**Step 3: Verificar que não há outra ocorrência de `events=div`**

Grep por `events=div` no arquivo. Deve retornar zero resultados após a edição.

**Step 4: Não há testes automatizados neste projeto (HTML puro). Verificação manual via browser após Tasks 1-3 completas.**

---

## Task 2: Retroajustar splits em `parseTicker`

**Files:**
- Modify: `comparador-b3.html:589–628` (função `parseTicker`)

**Step 1: Localizar o bloco de referência**

Encontrar a linha:
```javascript
  return {rets, dy, mRets, maxDD, yearPx};
```
(linha ~627). O código novo vai ANTES dessa linha, DEPOIS do loop de `maxDD`.

**Step 2: Inserir o bloco de correção de splits**

Localizar exatamente:
```javascript
  return {rets, dy, mRets, maxDD, yearPx};
```

Substituir por:
```javascript
  // ── SPLIT RETROADJUSTMENT ─────────────────────────────────────────────────
  // Yahoo Finance does not always retroactively adjust adjclose for Brazilian
  // stock splits/grupamentos. We fix this manually using the split events.
  // Convention: to bring historical prices to today's level,
  //   multiply prices BEFORE the split date by (denominator / numerator).
  // e.g. grupamento 4→1 (TRPL4 Oct/2021): numerator=1, denominator=4 → ×4
  // e.g. desdobramento 1→4 (VALE3 2019):  numerator=4, denominator=1 → ×0.25
  const splits = raw.events?.splits || {};
  const splitList = Object.values(splits)
    .map(s => ({ year: new Date(s.date * 1000).getFullYear(), ratio: s.denominator / s.numerator }))
    .sort((a, b) => a.year - b.year);

  for (const { year: splitYear, ratio } of splitList) {
    for (const y of Object.keys(yearPx).map(Number)) {
      if (y < splitYear) {
        yearPx[y]  *= ratio;
        if (yearNom[y] != null) yearNom[y] *= ratio;
      }
    }
  }
  // ─────────────────────────────────────────────────────────────────────────

  return {rets, dy, mRets, maxDD, yearPx, yearNom};
```

**Nota:** `yearNom` já é calculado no loop anterior mas não era exportado. Esta edição também o adiciona ao retorno (necessário para Task 4).

**Step 3: Confirmar que `yearNom` existe no escopo**

Grep por `const yearPx = {}, yearNom = {}` — confirmar que ambos são declarados na mesma linha (linha ~589). Se forem declarações separadas, ajustar.

---

## Task 3: Verificação do bug fix (manual, via browser)

**Step 1: Abrir o HTML no browser**

Navegar para `comparador-b3.html` no browser (File > Open, ou `start comparador-b3.html` no terminal).

**Step 2: Aguardar carregamento (todos os 14 ativos)**

Deve aparecer a tela de loading e depois o app completo.

**Step 3: Verificar retorno do ISAE4**

Na aba "📊 Comparativo", com período "15 Anos", rolar até a tabela "Desempenho Individual das Ações". Localizar linha ISAE4.

**Resultado esperado:** Retorno total entre +50% e +800% (algo plausível para uma elétrica em 15 anos). **Se ainda aparecer >1000%, o split do Yahoo Finance para TRPL4.SA não tem os dados de split e é necessário fallback manual — ver Tarefa 3b abaixo.**

**Step 3b (contingência) — Se o bug persistir:**

O Yahoo Finance pode não ter dados de split para TRPL4.SA. Nesse caso, adicionar correção hardcoded no `FETCH_FALLBACKS`:

```javascript
// Adicionar logo após a declaração de FETCH_FALLBACKS (~linha 480):
// Correção manual de splits conhecidos que o Yahoo Finance pode não reportar
const KNOWN_SPLITS = {
  // TRPL4: grupamento 4→1 em 25/out/2021 (TRPL4 → ISAE4)
  'TRPL4': [{ year: 2021, ratio: 4 }],  // ratio = denominator/numerator = 4/1
};
```

E em `parseTicker`, APÓS o bloco de splits do Yahoo, adicionar:
```javascript
  // Fallback: splits conhecidos não reportados pelo Yahoo Finance
  const knownSplits = KNOWN_SPLITS[raw.meta?.symbol?.replace('.SA','') || ''] || [];
  for (const { year: splitYear, ratio } of knownSplits) {
    for (const y of Object.keys(yearPx).map(Number)) {
      if (y < splitYear) {
        yearPx[y]  *= ratio;
        if (yearNom[y] != null) yearNom[y] *= ratio;
      }
    }
  }
```

**Step 4: Verificar outros ativos suspeitos**

Na mesma tabela, checar:
- VALE3: retorno total esperado entre +200% e +600% (mineradora volátil, mas não >2000%)
- BBAS3: entre +500% e +1200% (banco cresceu muito em 15 anos)
- WEGE3: pode ser >1000% (WEGE3 de fato multiplicou ~30× em 15 anos — isso é REAL, não bug)
- MGLU3: pode ser muito alto ou muito baixo dependendo do período (empresa destruiu valor recentemente)

**Qualquer ativo mostrando retorno >3000% que não seja WEGE3 merece investigação adicional.**

---

## Task 4: Decomposição Preço vs Dividendo na tabela de ações

**Files:**
- Modify: `comparador-b3.html:326–336` (thead da tabela)
- Modify: `comparador-b3.html:923–953` (função `renderStocks`)

**Step 1: Adicionar colunas no thead da tabela**

Localizar:
```html
            <th class="tc">Retorno Total<br><small style="font-weight:400;opacity:.7">Total Return</small></th><th class="tc">DY Médio/a</th>
```

Substituir por:
```html
            <th class="tc">Retorno Total<br><small style="font-weight:400;opacity:.7">Total Return</small></th>
            <th class="tc">Ret. Preço<br><small style="font-weight:400;opacity:.7">Price Return</small></th>
            <th class="tc">Ret. Dividendo<br><small style="font-weight:400;opacity:.7">Div. Contribution</small></th>
            <th class="tc">DY Médio/a</th>
```

**Step 2: Calcular `priceRet` e `divRet` em `renderStocks`**

Localizar dentro do `.map(t => {` de `renderStocks` (logo após `const cagr = ...`):
```javascript
    const vol=data.mRets.length>=12?std(data.mRets)*Math.sqrt(12):null;
```

Adicionar ANTES dessa linha:
```javascript
    // Price return vs dividend return decomposition
    const nomYears = validY.filter(y => data.yearNom?.[y] != null);
    let priceRet = null, divRet = null;
    if (nomYears.length >= 2) {
      const firstY = nomYears[0], lastY = nomYears[nomYears.length - 1];
      priceRet = (data.yearNom[lastY] / data.yearNom[firstY] - 1) * 100;
      divRet   = ret - priceRet;
    }
```

**Step 3: Adicionar colunas `<td>` no template HTML de cada linha**

Localizar o template de linha da tabela (dentro de `rows.map(({t,m,ret,nyrs,vol,b,avgDY,sharpe,maxDD,cagr}) =>`):
```javascript
    <td class="tc ${ret>=0?'pos':'neg'}">${ret>=0?'+':''}${ret.toFixed(0)}%<br>...
```

Essa linha deve ser seguida pelas duas novas TDs. Localizar o encerramento do `<td>` de retorno total para inserir após ele:

Adicionar ao destructuring do `.map`:
```javascript
  }).filter(Boolean).sort((a,b)=>b.ret-a.ret);
```
→ Mudar para que `priceRet` e `divRet` também entrem. Localizar:
```javascript
    return {t,m,ret,nyrs,vol,b,avgDY,sharpe,maxDD,cagr};
```
Substituir por:
```javascript
    return {t,m,ret,nyrs,vol,b,avgDY,sharpe,maxDD,cagr,priceRet,divRet};
```

**Step 4: Adicionar os `<td>` no template de linha**

Localizar:
```javascript
    <td class="tc ${avgDY!=null&&avgDY>5?'pos':''}">${avgDY!=null?avgDY.toFixed(1)+'%':'n/d'}</td>
```

Adicionar ANTES dessa linha (no template de cada `<tr>`):
```javascript
    <td class="tc ${priceRet!=null?(priceRet>=0?'pos':'neg'):''}">${priceRet!=null?(priceRet>=0?'+':'')+priceRet.toFixed(0)+'%':'n/d'}</td>
    <td class="tc ${divRet!=null?(divRet>=0?'pos':'neg'):''}">${divRet!=null?(divRet>=0?'+':'')+divRet.toFixed(0)+'%':'n/d'}</td>
```

**Step 5: Atualizar o destructuring no `.map` da renderização HTML**

Localizar:
```javascript
  document.getElementById('stocksTb').innerHTML = rows.map(({t,m,ret,nyrs,vol,b,avgDY,sharpe,maxDD,cagr})=>`<tr>
```
Substituir por:
```javascript
  document.getElementById('stocksTb').innerHTML = rows.map(({t,m,ret,nyrs,vol,b,avgDY,sharpe,maxDD,cagr,priceRet,divRet})=>`<tr>
```

**Step 6: Verificação visual**

Abrir o browser, recarregar. Na tabela "Desempenho Individual das Ações" devem aparecer as colunas novas. Para WEGE3 (ação de crescimento):
- `Ret. Preço` deve ser alto (WEGE3 valorizou muito por preço)
- `Ret. Dividendo` deve ser menor

Para TAEE11 (ação de dividendos):
- `Ret. Preço` deve ser moderado
- `Ret. Dividendo` deve contribuir significativamente

---

## Task 5: Gráfico Rolling CAGR de 5 Anos

**Files:**
- Modify: `comparador-b3.html:291–304` (HTML do tab-compare, inserir novo ccard)
- Modify: `comparador-b3.html:698–700` (seção de chart helpers, adicionar `dc('rolling')`)
- Modify: `comparador-b3.html:986–996` (função `updateCompare`)
- Modify: `comparador-b3.html` (adicionar funções `calcRollingCagr` e `renderRolling`)

**Step 1: Adicionar canvas HTML para o gráfico**

Localizar o bloco:
```html
    <div class="crow c3">
      <div class="ccard">
        <div class="chead"><div><div class="ctitle">Dividend Yield Anual</div>
```

Inserir ANTES dessa linha o novo bloco (que ficará entre os stats cards e o bloco c3):
```html
    <div class="crow c22" id="rollingRow">
      <div class="ccard">
        <div class="chead">
          <div>
            <div class="ctitle">CAGR Rolling — Janelas de 5 Anos</div>
            <div class="csub">Rentabilidade anualizada composta em cada janela de 5 anos — quanto rendia quem entrou naquele período</div>
          </div>
          <div class="cbadges">
            <span class="bage g">Dividendos</span>
            <span class="bage a">Crescimento</span>
            <span class="bage b">CDI</span>
          </div>
        </div>
        <div class="cbox" style="height:260px"><canvas id="rollingChart"></canvas></div>
        <div class="leg" id="rollingLeg"></div>
      </div>
      <div class="ccard">
        <div class="chead"><div>
          <div class="ctitle">Interpretação do Rolling CAGR</div>
          <div class="csub">Como usar este gráfico para decisões de investimento</div>
        </div></div>
        <div style="padding:8px 4px;display:flex;flex-direction:column;gap:14px;font-size:.83rem;color:var(--txt2);line-height:1.6">
          <div><strong style="color:var(--green)">Linha verde acima do azul (CDI)</strong> em todas as janelas → dividendos bateram juros consistentemente — tese defensiva validada.</div>
          <div><strong style="color:var(--amber)">Linha âmbar alta em 2018–2022</strong> reflete o ciclo de crescimento de WEGE3/RENT3. Pode não se repetir no mesmo ritmo.</div>
          <div><strong style="color:var(--txt)">Dispersão baixa</strong> (linhas próximas em todas as janelas) indica previsibilidade. Boa para alocação de longo prazo.</div>
          <div><strong style="color:var(--txt)">Janela = ano final</strong>. "2020" = CAGR do período 2016–2020. "2025" = CAGR do período 2021–2025.</div>
        </div>
      </div>
    </div>
```

**Step 2: Adicionar funções `calcRollingCagr` e `renderRolling`**

Localizar a linha:
```javascript
function updateCompare(n) {
```

Inserir ANTES dessa linha:
```javascript
// ════════════════════════════════════════════════════════════
//  ROLLING CAGR
// ════════════════════════════════════════════════════════════
function calcRollingCagr(groupRets, allYears, window=5) {
  // Returns CAGRs for each rolling window ending at years[window-1], years[window], ...
  const results = [];
  for (let i = window - 1; i < allYears.length; i++) {
    const slice = allYears.slice(i - window + 1, i + 1);
    const mult = slice.reduce((acc, y) => {
      const r = groupRets[y];
      return acc * (r != null && !isNaN(r) ? 1 + r / 100 : 1);
    }, 1);
    results.push(+((Math.pow(mult, 1 / window) - 1) * 100).toFixed(2));
  }
  return results;
}

function renderRolling({ years, n, divRets, grwRets, cdiRets }) {
  dc('rolling');
  if (n < 10) {
    // Not enough data for meaningful rolling windows — hide the block
    const row = document.getElementById('rollingRow');
    if (row) row.style.display = 'none';
    return;
  }
  const row = document.getElementById('rollingRow');
  if (row) row.style.display = '';

  // Build per-year maps for the group averages
  const divMap = {}, grwMap = {}, cdiMap = {};
  years.forEach((y, i) => {
    divMap[y] = divRets[i];
    grwMap[y] = grwRets[i];
    cdiMap[y] = cdiRets[i];
  });

  const WINDOW = 5;
  const rollingYears = years.slice(WINDOW - 1); // end-year labels
  const divCagrs = calcRollingCagr(divMap, years, WINDOW);
  const grwCagrs = calcRollingCagr(grwMap, years, WINDOW);
  const cdiCagrs = calcRollingCagr(cdiMap, years, WINDOW);

  const labels = rollingYears.map(y => `até ${y}`);
  const tip = td();
  tip.callbacks = { label: ctx => ` ${ctx.dataset.label}: ${ctx.raw > 0 ? '+' : ''}${ctx.raw != null ? ctx.raw.toFixed(2) : 'n/d'}%/a` };

  C.rolling = new Chart(document.getElementById('rollingChart'), {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Dividendos',
          data: divCagrs,
          borderColor: '#22c55e',
          backgroundColor: 'rgba(34,197,94,.1)',
          borderWidth: 2.5, fill: true, tension: .4,
          pointRadius: 4, pointHoverRadius: 7, pointBackgroundColor: '#22c55e', spanGaps: true,
        },
        {
          label: 'Crescimento',
          data: grwCagrs,
          borderColor: '#f59e0b',
          backgroundColor: 'rgba(245,158,11,.07)',
          borderWidth: 2.5, fill: true, tension: .4,
          pointRadius: 4, pointHoverRadius: 7, pointBackgroundColor: '#f59e0b', spanGaps: true,
        },
        {
          label: 'CDI',
          data: cdiCagrs,
          borderColor: '#3b82f6',
          backgroundColor: 'transparent',
          borderWidth: 1.5, borderDash: [6, 3], fill: false, tension: .3,
          pointRadius: 2, pointBackgroundColor: '#3b82f6', spanGaps: true,
        },
      ],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: tip },
      scales: {
        x: as(),
        y: {
          ...as(),
          ticks: { ...as().ticks, callback: v => `${v > 0 ? '+' : ''}${v}%` },
        },
      },
    },
  });

  document.getElementById('rollingLeg').innerHTML =
    `<div class="litem"><div class="ldot" style="background:#22c55e"></div>Dividendos</div>
     <div class="litem"><div class="ldot" style="background:#f59e0b"></div>Crescimento</div>
     <div class="litem"><div class="ldot" style="background:#3b82f6;border-radius:1px"></div>CDI (ref.)</div>`;
}
```

**Step 3: Chamar `renderRolling` dentro de `updateCompare`**

Localizar:
```javascript
  renderStats(data); renderCum(data); renderAnn(data);
  renderDY(data); renderDist(data); renderMetrics(data);
```

Substituir por:
```javascript
  renderStats(data); renderCum(data); renderAnn(data);
  renderDY(data); renderDist(data); renderMetrics(data);
  renderRolling(data);
```

**Step 4: Verificação visual**

Abrir o browser, recarregar. Com período "15 Anos":
- Deve aparecer o novo bloco com o gráfico de rolling CAGR
- O gráfico deve ter 11 pontos no eixo X (janelas: até 2015, até 2016, ..., até 2025)
- A linha verde (Dividendos) deve estar acima da linha azul (CDI) na maioria das janelas
- Testar trocar para "10 Anos" — gráfico deve adaptar (6 pontos)
- Testar trocar para "5 Anos" — bloco deve ficar oculto (n < 10)

**Step 5: Ajuste fino se necessário**

Se as linhas ficarem muito próximas e difíceis de ler, aumentar a altura do canvas de `260px` para `300px`.

---

## Task 6: Verificação final integrada

**Step 1: Recarregar o browser**

**Step 2: Checklist visual completo**

- [ ] ISAE4 mostra retorno total < 1500% (razoável para 15 anos)
- [ ] Nenhum ativo mostra retorno absurdo exceto WEGE3 (que pode ser >1000% e é real)
- [ ] Tabela "Desempenho Individual" tem colunas "Ret. Preço" e "Ret. Dividendo"
- [ ] Para ativos de dividendos (TAEE11, EGIE3, CSMG3): `Ret. Dividendo` > 0
- [ ] Para ativos de crescimento (WEGE3, RENT3): `Ret. Preço` domina
- [ ] Gráfico de Rolling CAGR aparece no período "15 Anos" e "10 Anos"
- [ ] Gráfico de Rolling CAGR NÃO aparece no período "5 Anos" (bloco oculto)
- [ ] Os outros gráficos existentes (Risco vs Retorno, Donut, etc.) ainda funcionam
- [ ] O backtest (Tab 2) ainda funciona normalmente
- [ ] O explorador de ativos (Tab 3) ainda funciona

**Step 3: Insight final**

Na tabela de métricas comparativas: verificar se o "Melhor Ativo (15 anos)" ainda aparece corretamente. Com o bug fix, ISAE4 pode não ser mais o líder — outro ativo pode tomar esse lugar.

---

## Notas Técnicas

**Sobre `yearNom` no escopo de `parseTicker`:**

`yearNom` é declarado em `const yearPx = {}, yearNom = {}, mRets = [];` (linha ~589). Já está no escopo. A Task 2 apenas retroajusta seus valores e os inclui no `return`.

**Sobre a direção da correção de splits:**

A fórmula `ratio = denominator / numerator` é a correta para retroajustar preços históricos ao nível pós-split:
- Grupamento 4→1: `d/n = 4/1 = 4` → preços históricos ×4 → ficam no mesmo nível que o preço pós-grupamento ✓
- Desdobramento 1→4: `d/n = 1/4 = 0.25` → preços históricos ×0.25 → ficam no mesmo nível que o preço pós-split ✓

**Sobre o `events=div%2Csplit` na URL:**

`%2C` é o encoding de `,`. A URL final fica `events=div,split`. Ambos os proxies (corsproxy.io e allorigins.win) passam a URL transparentemente.

**Sobre o gráfico Rolling não aparecer em "5 Anos":**

O `id="rollingRow"` é a div pai do `crow c22`. Ao setar `display:none`, ambas as ccards (gráfico + explicação) ficam ocultas.
