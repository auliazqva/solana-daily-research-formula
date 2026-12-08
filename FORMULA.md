# The Daily Solana Research Formula — expanded version

The submitted entry (`main.ts` → `/output/entry.txt`) is this formula
compressed to 593 characters for the bounty's 600-character gate. This
document is the same formula at full length: same sources, same
thresholds, same routing — with the reasoning behind each number.

## 0. What it is

A deterministic daily loop that turns Solana market data into at most a
handful of actionable alerts. One run per day at 06:00 UTC, plus a
15-minute "violent-day" fast loop that only arms when a tripwire fires.
Everything is logged; nothing is traded automatically. It is a research
instrument, not a signal service.

## 1. Data it reads (named sources, in priority order)

1. **Price & market structure** — Birdeye API for SOL and watchlist
   tokens; Jupiter Price API v3 as a second quote source; Dexscreener
   pair endpoints for DEX-only tokens with no CEX listing. Cross-check:
   if Birdeye and Jupiter disagree by more than 1.5% on SOL, flag
   "quote divergence" and distrust both until the next poll.
2. **On-chain activity** — Helius Enhanced Transactions + DAS API for
   watchlist wallets and token mints; Solscan public API as the fallback
   when Helius is down. Track daily active addresses on watchlist
   programs, new-token mints per hour, and top-holder concentration.
3. **Liquidity & DEX flow** — Dexscreener trending pairs; Birdeye token
   overview (liquidity, 24h volume, buy/sell counts). A token is "liquid
   enough to matter" only if liquidity is above $100k and 24h volume is
   above $250k.
4. **Derivatives & macro context** — Coinglass open interest and funding
   rates for SOL perps; BTC dominance and BTC 24h change (Binance public
   API) as the regime anchor. SOL rarely decouples from BTC for more
   than a day.
5. **Sentiment** — X API v2 (watchlist cashtags), LunarCrush social
   volume / galaxy score where available, and the Crypto Fear & Greed
   Index. Sentiment is a *confirming* input only — it never triggers an
   alert alone.
6. **Model outputs** — a local LLM summarises the day's numbers into one
   paragraph per watchlist token, instructed to quote only numbers
   present in the input JSON and never invent a price. The model output
   is stored verbatim; it is never allowed to change a threshold.

## 2. The daily run order (06:00 UTC, ~12 minutes)

1. **Ingest (06:00–06:03).** Pull all sources above. Any source that
   fails twice is marked DEGRADED and the run continues without it; a
   run with price + on-chain both DEGRADED aborts and pages the operator.
2. **Regime classification (06:03–06:05).** Compute the day type first —
   it changes every threshold downstream:
   - QUIET: SOL 24h |change| < 2% and 24h volume below the 30-day median.
   - NORMAL: everything else.
   - VIOLENT: SOL 24h |change| > 8%, or 1h change > 4%, or funding
     rate |x| > 0.10% per 8h.
3. **Token scan (06:05–06:08).** For each watchlist token (max 25,
   ranked weekly by liquidity), compute the signal score (see §3).
4. **Noise filter (06:08–06:10).** Apply §3 thresholds; discard the rest.
   On a QUIET day the bar rises (see §5), so a flat market produces
   zero alerts rather than invented ones.
5. **Alert build (06:10–06:11).** Compose at most 5 alerts, ranked by
   score, each with token, trigger, numbers, source links, and the
   *invalidation* condition (the price or event that would prove it
   wrong).
6. **Publish (06:11–06:12).** Write the daily digest (Markdown) to the
   notes repo, send alerts (see §4), and append a one-line run record:
   date, regime, sources OK/degraded, alerts sent, dedup hits.

## 3. Signal vs noise — the numeric thresholds

Score = 2×(price signal) + 2×(volume signal) + 1×(on-chain signal)
+ 1×(sentiment confirm). An alert requires a score above 5 and no veto.

- **Price signal (2 pts):** token 24h change minus SOL 24h change above
  +6% (or below −6% for a downside alert), on volume above 1.5× the
  token's own 30-day median daily volume.
- **Volume signal (2 pts):** 24h DEX volume above 2× the 30-day median
  and buy:sell transaction ratio above 1.6 (accumulation) or below 0.6
  (distribution).
- **On-chain signal (1 pt):** any one of: new-holder growth above 15%
  in 24h; top-10 holder share moved by 3+ points; a tracked smart-money
  wallet (Helius watchlist, 3+ profitable exits in 90 days) bought more
  than $25k.
- **Sentiment confirm (1 pt):** social volume above 2× the 7-day median
  and Fear & Greed moved 10+ points in the same direction. Never alone.
- **Vetoes (kill the alert even at score above 5):** liquidity below
  $100k; top-10 holders above 60% (honeypot/rug shape); token age under
  24h unless volume is above $1M (new-launch exception); quote
  divergence flag active; the same token alerted in the last 48h
  without a new trigger (§4).

## 4. Alerts — routing and dedup

- **Routes:** (a) Telegram bot to the research channel (primary, under
  30 s); (b) email digest at 06:15 UTC (all alerts plus a quiet-day
  "no signal" line); (c) a local `alerts.jsonl` append-only log — the
  audit trail. Severity: score 6 → channel only; score 7+ or VIOLENT
  regime → channel + DM ping to the operator.
- **Dedup rules:** same token + same direction within 48h is suppressed
  and logged as a "dedup-hit", unless the trigger price moved a further
  10% in the same direction (re-alert with an "escalation" tag). Same
  token, opposite direction within 24h = a "reversal" alert, allowed
  once. A global cap of 5 alerts/day: if the cap binds, keep the 5
  highest scores and log the rest as "capped".
- **Every alert carries its invalidation** — e.g. "Invalid if SOL closes
  back below $X or volume falls under 1× median." An alert without an
  invalidation is not sent.

## 5. Quiet days vs violent days

- **Quiet Sunday (QUIET regime):** raise the price gate to +8% relative
  and the volume gate to 2× median, and cap alerts at 2. If nothing
  clears the bar, the digest says exactly "NO SIGNAL — market quiet, no
  alerts. Next run 06:00 UTC." A system that cannot say "nothing" will
  eventually invent something.
- **Violent day (VIOLENT regime):** the 06:00 run still happens, then a
  fast loop every 15 minutes until SOL's 1h change is back under 2% for
  two consecutive polls. The fast loop checks ONLY: SOL price, funding,
  OI change, and the top-3 watchlist tokens — no sentiment, no LLM.
  Fast-loop alerts are capped at 1 per token per hour and always tagged
  `FAST-LOOP`. Funding |x| above 0.15% per 8h with OI up more than 20%
  in 24h = a "crowded trade" warning, not a buy signal.
- **Degraded-source rule:** if sentiment is down, sentiment points score
  0 (not estimated). If price is down, the whole run aborts — a formula
  that guesses prices is worse than one that stays silent.

## 6. Weekly review (Sunday 07:00 UTC, 20 minutes)

- Score every alert from the week: did the price move 5%+ in the
  alert's direction within 72h? Hit-rate target above 55%; below 45%
  for two weeks running → raise the score gate from 6 to 7 (the
  compressed entry states it as "gate 6" from its base of above 5).
- Re-rank the watchlist by liquidity; drop tokens below $100k liquidity
  for two consecutive weeks; add at most 3 new tokens/week.
- Review dedup hits and capped alerts: if the cap bound more than
  twice, raise it to 7; if dedup suppressed a move that later ran 20%,
  shorten the window to 36h for that token class.
- The formula itself is versioned; changes are logged with the reason
  and the week they take effect. Never tune thresholds on a single day.

## 7. What this formula deliberately does NOT do

- No automatic trading, no leverage, no copy-trading of wallets.
- No token younger than 24h (except the $1M-volume launch exception).
- No paid "alpha" groups or Telegram call channels as sources.
- No alert without a named source, a number, and an invalidation.
