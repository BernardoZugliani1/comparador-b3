# Design: Bug Fix de Splits + Analytics de Investimento
**Data:** 2026-02-23
**Arquivo alvo:** `comparador-b3.html`
**Escopo:** Abordagem A — Cirúrgica

---

## Problema Central

ISAE4 (ex-TRPL4, ISA CTEEP) mostra ~3280% de retorno em 15 anos — valor irreal.

**Causa raiz:** O Yahoo Finance não retroajusta automaticamente o `adjclose` histórico para o grupamento (reverse split 4:1) de TRPL4 em outubro/2021. O código calcula:

```
rets[2021] = (yearPx[2021] / yearPx[2020] - 1) * 100
           ≈ (100 / 25 - 1) * 100
           = +300%  ← artificial, não é retorno real
```

Esse +300% artificial propaga-se na série composta de 15 anos, inflando o total.

A URL de fetch (linha 552) usa apenas `events=div`, não solicitando dados de splits ao Yahoo Finance.

---

## Solução: 3 mudanças cirúrgicas

### 1. Correção de Splits em `fetchYFRaw` (linha 552)

**Mudar de:**
```javascript
?range=20y&interval=1mo&includeAdjustedClose=true&events=div
```
**Para:**
```javascript
?range=20y&interval=1mo&includeAdjustedClose=true&events=div%2Csplit
```

Isso faz o Yahoo Finance retornar `result.events.splits` com cada evento de split: `{date, numerator, denominator}`.

---

### 2. Retroajuste de Splits em `parseTicker`

Após construir `yearPx` e `yearNom`, antes de calcular `rets`:

```
splitsData = raw.events?.splits || {}

Para cada split em splitsData (ordenados por data ASC):
  splitYear = new Date(split.date * 1000).getFullYear()
  ratio = split.numerator / split.denominator  // ex: grupamento 4:1 → ratio = 4

  Para cada year em yearPx onde year < splitYear:
    yearPx[year]  *= ratio   // retroajusta preços históricos para cima (ou divisor, conforme o tipo)
    yearNom[year] *= ratio   // idem para preços nominais
```

**Resultado:** `yearPx[2020] ≈ 100` (ajustado) e `yearPx[2021] ≈ 100` → retorno 2021 ≈ 0-10% (correto).

**Cobertura automática:** VALE3 (desdobramento 2019, 1:1 não impacta), BBAS3 (desdobramento 2020 se houver), e qualquer ativo futuro com split — sem tratamento manual adicional.

---

### 3. Expor `yearNom` no retorno de `parseTicker`

Adicionar `yearNom` ao objeto retornado por `parseTicker`:
```javascript
return {rets, dy, mRets, maxDD, yearPx, yearNom};  // ← adicionar yearNom
```

Necessário para calcular decomposição preço vs dividendo.

---

## Nova Feature 1: Decomposição Preço vs Dividendo

**Onde:** novas colunas na tabela "Desempenho Individual das Ações" (linha ~326).

**Colunas adicionadas:**
- `Ret. Preço` — variação do preço nominal puro (sem dividendos)
- `Ret. Dividendo` — diferença entre total return e preço return

**Cálculo em `renderStocks`:**
```
firstNomYear = primeiro year com yearNom disponível no período
lastNomYear  = último year com yearNom disponível no período

priceReturn = (yearNom[lastNomYear] / yearNom[firstNomYear] - 1) * 100
divReturn   = totalReturn - priceReturn
```

**Valor para decisão de investimento:**
- `divReturn >> priceReturn` → ativo de renda (TAEE11, CSMG3) — tese defensiva
- `priceReturn >> divReturn` → ativo de crescimento (WEGE3, RENT3)
- Ambos altos → "crown jewel" de carteira

---

## Nova Feature 2: Rolling CAGR de 5 Anos

**Onde:** novo `ccard` no final do bloco `tab-compare`, antes da `tsec` de métricas comparativas. Uma nova linha `crow c22` contendo o gráfico rolling e o gráfico de scatter (Risco vs Retorno) ao lado.

**Gráfico:** `line chart`, eixo X = ano final da janela (2016–2025 para 15 anos de dados), eixo Y = CAGR% da janela de 5 anos.

**Dados (função nova `calcRollingCagr`):**
```javascript
function calcRollingCagr(rets, years, window=5) {
  return years.slice(window-1).map(y => {
    const slice = years.slice(years.indexOf(y)-window+1, years.indexOf(y)+1);
    const mult = slice.reduce((acc, yr) => acc * (rets[yr] != null ? 1 + rets[yr]/100 : 1), 1);
    return +((Math.pow(mult, 1/window) - 1) * 100).toFixed(2);
  });
}
```

**Labels:** anos 2016–2025 (janelas 2012-2016, 2013-2017, ... 2021-2025).

**Datasets:** Dividendos (verde), Crescimento (âmbar), CDI (azul tracejado) para referência.

**Valor para decisão:**
- Rolling CDI como linha de corte — quantas janelas cada grupo ficou acima do CDI?
- Dispersão baixa = consistência — ativo mais previsível
- Identifica ciclos: ex. Crescimento dominou em 2017-2022 (WEGE3/RENT3 em alta); Dividendos venceram em 2022-2024 (Selic alta, juros beneficiam elétricas/bancos)

---

## Arquitetura de Dados (sem mudanças na estrutura global)

`window.D` permanece inalterado. A decomposição e rolling são computados on-the-fly em `renderStocks` e em nova função `renderRolling` invocada dentro de `updateCompare`.

---

## Arquivos modificados

| Arquivo | Mudanças |
|---|---|
| `comparador-b3.html` | 5 pontos de edição específicos (ver plano de implementação) |

Nenhum novo arquivo criado.
