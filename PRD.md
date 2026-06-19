# ThesisForge AI — Product Requirements Document
**Autonomous Multi-Agent Equity Research Engine**
Timebox: 90-minute prompt-a-thon · Markets: US + India · LLMs: Groq + OpenRouter (free tier)

---

## 1. One-liner

> Give it a ticker (US or Indian). A panel of AI analyst agents pulls real fundamentals, debates the bull case vs. the bear case, fact-checks itself against the raw numbers, and hands you a scored, data-backed investment thesis — live, in your browser, in under 30 seconds.

---

## 2. The Strategic Insight (read this first)

In a prompt-a-thon, judges see ten "ask GPT to analyze a stock" submissions in a row. Those are a single prompt wearing a trench coat. You will not win by having *a* prompt — you win by having an **architecture**: multiple agents with distinct roles, distinct models, a deterministic math layer the LLMs aren't allowed to touch, and a verifier that catches the LLM if it lies. That story is what you pitch in the last 30 seconds of your demo, and it's true, not decoration.

Three things to protect at all costs in 90 minutes, in priority order:
1. **It runs end-to-end without crashing**, for at least one US ticker and one Indian ticker.
2. **The multi-agent debate is visibly happening** (not hidden behind a spinner).
3. **No fabricated numbers reach the screen** (verifier badge).

Everything else in this doc is negotiable under time pressure. Those three are not.

---

## 3. Goals & Non-Goals

**Goals (MVP, must work):**
- User enters a ticker + market (US/India), clicks Generate.
- App fetches real fundamentals + recent news.
- A deterministic engine computes growth/valuation/health metrics and a 0–100 Growth Potential Score.
- Three+ LLM agents (Bull, Bear, Judge) reason over those metrics and produce a thesis.
- A non-LLM verifier checks the thesis text against the source numbers.
- Results render as a structured, visual report — not a wall of text.

**Non-Goals (do not attempt under this timebox):**
- User accounts / auth.
- Persistent database (MongoDB is a stretch-only add-on, see §11).
- Real-time streaming market data / WebSocket price ticks.
- PDF export pipeline (use the browser print stylesheet trick instead, 5 min cost).
- Backtesting, multi-stock portfolios, alerting — all explicitly Tier 3/parking lot.

---

## 4. System Architecture

```
┌─────────────┐      ┌──────────────────────────────────────────────┐
│   Browser    │ ───▶ │  /api/analyze  (SSE stream)                  │
│  (Next.js)   │ ◀─── │                                              │
└─────────────┘      │  1. Data Agent (no LLM)                       │
                     │     yahoo-finance2 + Google News RSS          │
                     │           │                                   │
                     │           ▼                                   │
                     │  2. Deterministic Metrics Engine (no LLM)     │
                     │     CAGR, margins, ROE, D/E, PEG, momentum    │
                     │     → Growth Potential Score (0–100)          │
                     │           │                                   │
                     │     ┌─────┴─────┐                              │
                     │     ▼           ▼                              │
                     │  3a. Bull Agent  3b. Bear Agent   (parallel,   │
                     │  (Groq Llama)    (OpenRouter free) diff models)│
                     │     └─────┬─────┘                              │
                     │           ▼                                   │
                     │  4. Judge Agent (Groq Llama-70B)              │
                     │     synthesizes bull+bear+metrics → verdict   │
                     │           │                                   │
                     │           ▼                                   │
                     │  5. Verifier (no LLM, regex/number matcher)   │
                     │     flags any unsupported figure in the text  │
                     └──────────────────────────────────────────────┘
```

**Why this wins on engineering depth:** Steps 1, 2, and 5 are deliberately **not** LLM calls. That's the pitch line: *"We only let the AI reason about numbers we already trust — never compute them."* Steps 3a/3b use two different inference providers, which is a genuinely different claim than "we used GPT twice."

---

## 5. Tech Stack

| Layer | Choice | Why |
|---|---|---|
| Framework | Next.js 14 (App Router) | One repo, frontend + API routes, zero separate backend to wire up |
| Styling | Tailwind CSS | Fast, no design-system debt |
| Data source | `yahoo-finance2` (npm) | Keyless, covers US + `.NS`/`.BO` Indian tickers, pre-computed ratios |
| News | Google News RSS (`news.google.com/rss/search`) | Keyless, no signup, no rate limit drama mid-demo |
| LLM client | `openai` npm package, pointed at two base URLs | Groq and OpenRouter are both OpenAI-compatible — one SDK, two clients |
| Agent model A (Bull) | Groq `llama-3.1-8b-instant` | Free, very fast, good for short focused output |
| Agent model B (Bear) | OpenRouter free model, e.g. `meta-llama/llama-3.2-3b-instruct:free` | Different provider = genuine model diversity |
| Agent model C (Judge) | Groq `llama-3.3-70b-versatile` | Best reasoning available free, used for the one call that matters most |
| Charts | Recharts | Sparkline price chart, score gauge |
| Validation | `zod` | Enforce JSON shape from LLM output, no silent garbage |
| XML parsing | `fast-xml-parser` | Parse the news RSS feed |
| State (stretch) | `localStorage` | Watchlist / compare, zero backend needed |
| DB (stretch only) | MongoDB | Only if Tier 1+2 are fully done with time to spare |

No API keys needed for financial data. Only `GROQ_API_KEY` and `OPENROUTER_API_KEY` — both free, both issued instantly on signup. Get these *before* the clock starts.

---

## 6. Folder Structure

```
thesisforge-ai/
├── app/
│   ├── page.tsx                     # Landing: ticker input + market toggle
│   ├── layout.tsx
│   ├── globals.css
│   └── api/
│       └── analyze/
│           └── route.ts             # Orchestrator — streams agent steps via SSE
├── lib/
│   ├── data/
│   │   ├── fetchFundamentals.ts     # yahoo-finance2 wrapper
│   │   ├── fetchNews.ts             # Google News RSS → headlines[]
│   │   └── resolveTicker.ts         # "RELIANCE" + India → "RELIANCE.NS"
│   ├── analysis/
│   │   ├── metrics.ts               # CAGR, margins, ROE, D/E, PEG, momentum
│   │   └── scoring.ts               # Growth Potential Score formula
│   ├── agents/
│   │   ├── llmClients.ts            # Groq + OpenRouter client instances
│   │   ├── bullAgent.ts
│   │   ├── bearAgent.ts
│   │   ├── judgeAgent.ts
│   │   ├── verifier.ts              # pure function, no LLM
│   │   └── orchestrator.ts          # runs the full pipeline, emits SSE events
│   └── prompts/
│       ├── bullPrompt.ts
│       ├── bearPrompt.ts
│       └── judgePrompt.ts
├── components/
│   ├── TickerInput.tsx
│   ├── AgentProgress.tsx            # live "🔍 Fetching… 🤖 Debating… ⚖️ Judging…" feed
│   ├── ScoreGauge.tsx
│   ├── MetricsTable.tsx
│   ├── BullBearPanel.tsx            # side-by-side debate cards
│   ├── ThesisSummary.tsx
│   ├── RiskFlags.tsx
│   ├── GroundingBadge.tsx           # "✅ 0 unverified figures"
│   └── PriceChart.tsx
├── types/index.ts
├── .env.local
└── data/demoCache/                  # ⚠️ see §14 — pre-fetched JSON fallback
    ├── NVDA.json
    └── RELIANCE_NS.json
```

---

## 7. Data Layer Spec

**Ticker resolution (`resolveTicker.ts`):**
- Market = "US" → use ticker as-is (`NVDA`, `TSLA`).
- Market = "India" → append `.NS` by default (NSE); show resolved symbol in UI so judges see it's real (`RELIANCE.NS`).

**Fundamentals (`fetchFundamentals.ts`):**
Pull via `yahooFinance.quoteSummary(symbol, { modules: [...] })` with:
```
['price', 'summaryDetail', 'financialData', 'defaultKeyStatistics',
 'incomeStatementHistory', 'earningsTrend']
```
Extract: `trailingPE`, `forwardPE`, `pegRatio`, `returnOnEquity`, `debtToEquity`,
`revenueGrowth`, `earningsGrowth`, `profitMargins`, `operatingMargins`,
`currentPrice`, `targetMeanPrice`, `recommendationKey`, `marketCap`,
`freeCashflow`, and 3-yr revenue series from `incomeStatementHistory` for CAGR.

**News (`fetchNews.ts`):**
```
GET https://news.google.com/rss/search?q={ticker}+stock&hl=en-IN&gl=IN&ceid=IN:en
```
Parse with `fast-xml-parser`, take top 5 `<item><title>` values as `headlines: string[]`. This is sentiment color for the agents, not a separate analysis subsystem — don't over-invest here.

**Price history for momentum/chart:**
`yahooFinance.historical(symbol, { period1: sixMonthsAgo })` → close prices for sparkline + 6-month momentum calc.

---

## 8. Deterministic Metrics & Growth Potential Score

**Non-negotiable rule: the LLM never calculates a number. Code does. The LLM only narrates pre-computed numbers.** This is your strongest engineering claim — say it explicitly in the demo.

Six weighted sub-scores, each normalized 0–100, then combined:

| Factor | Weight | Formula (clamp 0–100) |
|---|---|---|
| Revenue Growth | 25% | `revenueGrowth / 0.30 * 100` |
| Earnings Growth | 20% | `earningsGrowth / 0.25 * 100` |
| Profitability | 15% | `operatingMargins / 0.25 * 100` |
| Valuation (PEG) | 15% | `(3 - pegRatio) / 3 * 100` (fallback to forwardPE band if PEG missing) |
| Financial Health | 15% | `(150 - debtToEquity) / 150 * 100`, +10 bonus if `freeCashflow > 0` |
| Price Momentum | 10% | `(6moMomentum) / 0.20 * 100` |

```
GrowthPotentialScore = Σ (weight_i × subscore_i)   // rounded to nearest int, 0–100
```

**Verdict bands:**
| Score | Verdict |
|---|---|
| 80–100 | 🚀 Strong Growth Candidate |
| 60–79 | 📈 Promising Growth |
| 40–59 | ⚖️ Moderate / Mixed |
| 20–39 | 📉 Weak Growth Signal |
| 0–19 | ⚠️ High Risk / Avoid |

Show the six sub-scores as horizontal bars in the UI (`MetricsTable.tsx`) — a transparent, explainable score beats a black-box "AI says 73" every time a judge asks "how did you get that number?"

---

## 9. Multi-Agent Pipeline — Prompts & Schemas

All agent calls request **strict JSON only**, validated with `zod` before use. If validation fails, retry once with `"Return ONLY valid JSON, no markdown fences."` appended.

### 9a. Bull Agent — `llama-3.1-8b-instant` via Groq

```
SYSTEM:
You are a growth-focused equity analyst. You argue ONLY the bull case for
this stock, using ONLY the data given below. Never invent a number — if a
metric isn't provided, omit the point rather than guess. Reference at
least one specific figure from the data in each point.

Return ONLY this JSON shape, nothing else:
{
  "bullPoints": ["...", "...", "...", "..."],
  "topCatalyst": "...",
  "conviction": "high" | "medium" | "low"
}
Exactly 4 bullPoints, each one sentence.

USER:
Ticker: {ticker}
Computed metrics: {metricsJson}
Recent headlines: {headlines}
```

### 9b. Bear Agent — free model via OpenRouter

```
SYSTEM:
You are a skeptical risk analyst. You argue ONLY the bear case for this
stock, using ONLY the data given below. Never invent a number — if a
metric isn't provided, omit the point. Reference at least one specific
figure from the data in each point.

Return ONLY this JSON shape, nothing else:
{
  "bearPoints": ["...", "...", "...", "..."],
  "topRisk": "...",
  "conviction": "high" | "medium" | "low"
}
Exactly 4 bearPoints, each one sentence.

USER:
Ticker: {ticker}
Computed metrics: {metricsJson}
Recent headlines: {headlines}
```

### 9c. Judge Agent — `llama-3.3-70b-versatile` via Groq

```
SYSTEM:
You are the Chief Investment Strategist. Two junior analysts have just
debated this stock — one bull case, one bear case — based on the same
underlying computed metrics. Your job is to weigh both sides honestly,
NOT to default to the bull case, and produce one final thesis.
The Growth Potential Score below is pre-computed — use it to anchor your
verdict, do not recalculate or contradict it.

Return ONLY this JSON shape, nothing else:
{
  "verdict": "Strong Growth Candidate" | "Promising Growth" | "Moderate/Mixed" | "Weak Growth Signal" | "High Risk/Avoid",
  "thesisSummary": "3-4 sentence paragraph, written like a research note",
  "keyDrivers": ["...", "..."],
  "keyRisks": ["...", "..."],
  "confidence": 0-100
}

USER:
Ticker: {ticker}
Growth Potential Score: {score} ({verdictBand})
Computed metrics: {metricsJson}
Bull case: {bullJson}
Bear case: {bearJson}
```

### 9d. Verifier — pure function, NOT an LLM call

```ts
// lib/agents/verifier.ts
// Extracts every numeric token from the Judge's thesisSummary + keyDrivers +
// keyRisks, and checks each one appears (within ~5% tolerance) somewhere in
// the source metricsJson. Returns { unverifiedCount, flaggedClaims[] }.
```
Render as `GroundingBadge.tsx`: green "✅ 0 unverified figures" or amber "⚠️ N figures need review" with the flagged sentences listed. This costs zero LLM tokens and is one of your strongest talking points — say so out loud in the demo.

---

## 10. Frontend / UX Spec

**Single page, two states (no routing needed — saves time):**

1. **Input state:** Ticker text field, US/India toggle, "Generate Thesis" button. Disable button + show `AgentProgress` the moment it's clicked.
2. **Result state**, top to bottom:
   - `ScoreGauge` — big number 0–100, verdict band color-coded, animated fill.
   - `AgentProgress` — collapses into a small "pipeline trace" log judges can scroll (don't delete it, keep it visible — it's evidence of the architecture).
   - `MetricsTable` — the six sub-scores as bars, plus raw figures (P/E, ROE, D/E, etc).
   - `BullBearPanel` — two columns, bull (green) vs bear (red), bullet points.
   - `ThesisSummary` — the Judge's final paragraph + verdict badge + confidence.
   - `RiskFlags` — keyRisks as a short list.
   - `GroundingBadge` — the verifier result.
   - `PriceChart` — 6-month sparkline.

**`AgentProgress` is your single highest-leverage UI feature.** Stream SSE events from `/api/analyze` as each step starts/finishes (`"🔍 Fetching fundamentals for RELIANCE.NS…"`, `"🤖 Bull and Bear agents debating (parallel)…"`, `"⚖️ Judge synthesizing verdict…"`, `"🔎 Verifying claims against source data…"`). Watching this happen live is what separates "AI agent" from "we called an API."

---

## 11. Feature Tiers — what makes you stand out

**Tier 1 — MVP (must finish, ~70% of your time):**
- End-to-end pipeline for one US + one Indian ticker, no crashes.
- Six-factor transparent Growth Potential Score.
- Bull/Bear/Judge three-agent pipeline.
- Live agent progress feed.

**Tier 2 — Differentiators (do these if Tier 1 is solid, this is what wins):**
- Two different LLM providers for Bull vs Bear (state this explicitly in the pitch).
- Non-LLM grounding verifier with visible badge.
- Dual-market ticker resolver shown in UI (resolved symbol visible).
- Explainable score bars, not a black-box number.

**Tier 3 — Stretch (only with time to spare, do not start these before Tier 1+2 are done):**
- Compare two tickers side by side (`localStorage`, no DB).
- "Save thesis" to MongoDB for a history list.
- Browser-print CSS stylesheet for a clean PDF export.
- A 5th agent: lightweight "Devil's Advocate" that re-challenges the Judge's verdict once.

Do not attempt backtesting, alerting, or multi-day monitoring loops in this timebox — they sound impressive on a slide and are impossible to demo reliably in 90 minutes. Cut them from the pitch entirely rather than show a broken version.

---

## 12. Minute-by-Minute Build Plan

**Solo:**
| Time | Task |
|---|---|
| 0–10 | Scaffold (`create-next-app`, Tailwind, install `yahoo-finance2`, `openai`, `zod`, `fast-xml-parser`, `recharts`), set env keys |
| 10–25 | Data layer: `fetchFundamentals`, `fetchNews`, `resolveTicker` — test in a scratch script, not the UI yet |
| 25–30 | `metrics.ts` + `scoring.ts` — verify the score formula on 2 real tickers by hand |
| 30–50 | Agent layer: `llmClients.ts`, three prompts, `orchestrator.ts` with SSE streaming |
| 50–70 | Frontend: input, `AgentProgress`, result components |
| 70–80 | Wire end-to-end, test NVDA + RELIANCE.NS, fix breakage |
| 80–88 | Polish, pre-cache demo fallback JSON (see §14) |
| 88–90 | Rehearse the 60-second pitch |

**Team of 2–3 (parallel tracks, merge at minute 50):**
- **Person A:** §7 + §8 (data + deterministic scoring) — ships pure functions with no UI dependency.
- **Person B:** §9 (agent prompts, orchestrator, SSE) — can mock metrics with a static JSON until A is done.
- **Person C:** §10 (all components) — builds against a mocked API response shape agreed upon at minute 0.

Agree on the exact JSON contract between A/B/C **in the first 5 minutes** and write it down. That single step prevents 90% of last-minute integration breakage.

---

## 13. Demo Script (60–90 seconds)

1. "Most AI stock tools are one prompt in a trench coat. Ours is three agents on two different model providers, with a deterministic math layer the AI isn't allowed to touch."
2. Type `RELIANCE` → toggle India → resolved to `RELIANCE.NS` on screen. *("Same engine handles US and Indian markets.")*
3. Hit Generate — let the `AgentProgress` feed play out loud, narrate it: "Bull and Bear are running in parallel right now, on two different LLM providers."
4. Land on the result: point at the six-bar score breakdown — "every one of these numbers is computed in code, not guessed by the model."
5. Point at the Grounding Badge: "and this is checking the AI's own thesis against those numbers for hallucinated figures, before it ever reaches you."
6. Close: verdict + confidence + thesis paragraph.

---

## 14. Risk & Fallback Plan

The single biggest demo risk is a live API call failing in front of judges (rate limit, network blip, Yahoo throttling). Mitigation, done in the last 10 minutes:

- Pre-fetch and save full JSON responses for 2–3 demo tickers (one US, one Indian) to `data/demoCache/`.
- In `fetchFundamentals.ts`, wrap the live call in try/catch; on failure, silently fall back to the cached file for *those specific tickers only*. Never mention this fallback to judges unless asked — it's a safety net, not a feature.
- Test the full pipeline with wifi briefly disabled to confirm the fallback actually fires.

---

## 15. Environment Variables

```
GROQ_API_KEY=
OPENROUTER_API_KEY=
```
Get both before the clock starts — Groq Console and OpenRouter signup take under 2 minutes each, but doing it during your 90 minutes is wasted time.

---

## 16. Master Kickoff Prompt (paste into your AI coding agent)

```
Build a Next.js 14 (App Router, TypeScript, Tailwind) project called
ThesisForge AI. Single page app. Use yahoo-finance2 (no API key) to fetch
fundamentals for US tickers and Indian tickers (.NS suffix). Compute a
six-factor Growth Potential Score (0-100) in pure TypeScript — never via
an LLM — using this exact formula: [paste §8 table]. Then run three LLM
agents in this order: Bull and Bear in parallel (Bull via Groq
llama-3.1-8b-instant, Bear via OpenRouter free model), then a Judge agent
(Groq llama-3.3-70b-versatile) that synthesizes both into a final verdict.
Use these exact system prompts: [paste §9a/9b/9c]. Add a pure-function
verifier (no LLM) that checks every number in the Judge's output text
against the source metrics object and flags unsupported figures. Stream
each pipeline step to the frontend via Server-Sent Events from
/api/analyze so the user sees live agent progress, not a spinner. Build
the folder structure exactly as: [paste §6 tree].
```

---

**Bottom line:** ship the three-agent pipeline with the visible debate and the grounding badge, working end to end on two real tickers, before you touch anything in Tier 3. A narrow thing that works beats a broad thing that doesn't.