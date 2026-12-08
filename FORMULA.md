# The Daily Solana Research Formula — full version

`main.ts` writes this formula compressed into 593 characters (the bounty's
600-character gate) as `/output/entry.txt`. This document is the same
formula unpacked: identical sources, thresholds, routing and failsafes,
with the reasoning behind each number so a research desk could build it
without guesswork.

## The loop at a glance

One run a day at 06:00 UTC, about twelve minutes end to end, plus a
15-minute fast loop that only arms on violent days. The run ingests data,
classifies the regime, scores the watchlist, filters noise, builds alerts
and publishes a digest. Nothing is traded automatically — this is a
research instrument, not a signal service — and every step is logged.

## Sources: what is read, and what each contributes

- **Birdeye** — price and volume for SOL and every watchlist token, plus
  token overview data (liquidity, 24h volume, buy/sell counts). The
  primary quote source.
- **Jupiter Price API v3** — a second SOL quote. If Birdeye and Jupiter
  disagree by more than 1.5%, the run flags "quote divergence" and
  distrusts both quotes until the next poll.
- **Helius** — on-chain activity via Enhanced Transactions and the DAS
  API: watchlist wallets, token mints, daily active addresses on
  watchlist programs, new-token mints per hour, top-holder
  concentration. Solscan's public API is the fallback when Helius is down.
- **Dexscreener** — pair endpoints for DEX-only tokens with no CEX
  listing, and trending pairs. A token counts as liquid enough to matter
  only above $100k liquidity and $250k 24h volume.
- **Coinglass** — open interest and funding rates for SOL perps, the
  derivatives view that spot data cannot give.
- **Binance public API** — BTC dominance and BTC 24h change as the regime
  anchor; SOL rarely decouples from BTC for more than a day.
- **X API v2, LunarCrush, Fear & Greed** — sentiment: watchlist cashtags,
  social volume / galaxy score where available, and the Crypto Fear &
  Greed Index. Sentiment is a confirming input only — it never triggers
  an alert by itself.
- **A local LLM** — summarises the day's numbers into one paragraph per
  watchlist token, instructed to quote only numbers present in its input
  JSON and never to invent a price. Its output is stored verbatim and is
  never allowed to change a threshold.

## Run order (06:00–06:12 UTC)

1. **Ingest, 06:00–06:03.** Pull every source above. A source that fails
   twice is marked DEGRADED and the run continues without it. If price
   and on-chain are both DEGRADED, the run aborts and pages the operator.
2. **Regime, 06:03–06:05.** Classify the day before anything else, because
   the regime changes every threshold downstream:
   - QUIET — SOL 24h |change| under 2% and 24h volume below its 30-day
     median.
   - NORMAL — everything else.
   - VIOLENT — SOL 24h |change| over 8%, or 1h change over 4%, or funding
     rate |x| over 0.10% per 8h.
3. **Token scan, 06:05–06:08.** Score each watchlist token (at most 25,
   re-ranked weekly by liquidity) using the scoring below.
4. **Noise filter, 06:08–06:10.** Apply the thresholds; discard the rest.
   On a QUIET day the bar rises, so a flat market yields zero alerts
   instead of invented ones.
5. **Alert build, 06:10–06:11.** Compose at most 5 alerts, ranked by
   score, each with token, trigger, numbers, source links and its
   invalidation — the price or event that would prove it wrong.
6. **Publish, 06:11–06:12.** Write the daily digest (Markdown) to the
   notes repo, send the alerts, and append a one-line run record: date,
   regime, sources OK/degraded, alerts sent, dedup hits.

## Scoring: signal vs noise

Score = 2 (price) + 2 (volume) + 1 (on-chain) + 1 (sentiment confirm).
An alert needs a score above 5 and no veto.

- **Price, 2 points.** Token 24h change minus SOL 24h change above +6%
  (or below −6% for a downside alert), on volume above 1.5× the token's
  own 30-day median daily volume. The +6% is relative to SOL, not
  absolute, so a rising tide does not score.
- **Volume, 2 points.** 24h DEX volume above 2× the 30-day median and a
  buy:sell transaction ratio above 1.6 (accumulation) or below 0.6
  (distribution).
- **On-chain, 1 point.** Any one of: new-holder growth above 15% in 24h;
  top-10 holder share moved by 3+ points; a tracked smart-money wallet
  (Helius watchlist, 3+ profitable exits in 90 days) bought more than
  $25k.
- **Sentiment confirm, 1 point.** Social volume above 2× its 7-day median
  and Fear & Greed moved 10+ points in the same direction. Never alone.

**Vetoes — they kill the alert even above score 5:** liquidity below
$100k; top-10 holders above 60% (a honeypot/rug shape); token age under
24h unless volume is above $1M (the new-launch exception); the quote
divergence flag active; the same token alerted in the last 48h without a
new trigger.

## Alerts: routing, dedup, suppression

- **Routes.** Telegram bot to the research channel (primary, under 30 s);
  an email digest at 06:15 UTC (all alerts, plus a quiet-day "no signal"
  line); and a local `alerts.jsonl` append-only log as the audit trail.
  Severity: score 6 goes to the channel only; score 7+ or a VIOLENT
  regime adds a DM ping to the operator.
- **Dedup.** Same token and same direction within 48h is suppressed and
  logged as a "dedup-hit", unless the trigger price moved a further 10%
  in the same direction — then it re-alerts with an "escalation" tag.
  Same token, opposite direction within 24h is a "reversal" alert,
  allowed once.
- **Caps.** A global cap of 5 alerts per day (the compressed entry states
  under 6 per day): if the cap binds, keep the 5 highest scores and log
  the rest as "capped". An alert without an invalidation is not sent.

## Quiet days and violent days

- **QUIET day.** Raise the price gate to +8% relative and the volume gate
  to 2× median, and cap alerts at 2. If nothing clears the bar, the
  digest says exactly "NO SIGNAL — market quiet, no alerts. Next run
  06:00 UTC." A system that cannot say "nothing" will eventually invent
  something.
- **VIOLENT day.** The 06:00 run still happens, then a fast loop every 15
  minutes until SOL's 1h change is back under 2% for two consecutive
  polls. The fast loop checks only SOL price, funding, OI change and the
  top-3 watchlist tokens — no sentiment, no LLM. Fast-loop alerts are
  capped at 1 per token per hour and always tagged `FAST-LOOP`. Funding
  |x| above 0.15% per 8h with OI up more than 20% in 24h is a "crowded
  trade" warning, not a buy signal.

## Failing safely and loudly

- A source failing twice is DEGRADED; if sentiment is down, sentiment
  points score 0 — never estimated.
- If the price feed is down, the whole run aborts and pages the operator.
  A formula that guesses prices is worse than one that stays silent.
- Rate limits and cost are bounded by design: one scheduled run a day,
  one fast loop only on violent days, cached 30-day medians instead of
  re-pulling history, and no LLM call in the fast loop.

## Weekly review (Sunday 07:00 UTC, 20 minutes)

- Score every alert from the week: did the price move 5%+ in the alert's
  direction within 72h? Hit-rate target above 55%. Below 45% for two
  weeks running raises the score gate from above 5 to above 6 (the
  compressed entry states this as "gate 6").
- Re-rank the watchlist by liquidity; drop tokens below $100k liquidity
  for two consecutive weeks; add at most 3 new tokens per week.
- Review dedup hits and capped alerts: if the cap bound more than twice,
  raise it to 7; if dedup suppressed a move that later ran 20%, shorten
  that token class's window to 36h.
- The formula itself is versioned; changes are logged with the reason and
  the week they take effect. Thresholds are never tuned on a single day.

## What this formula deliberately does not do

- No automatic trading, no leverage, no copy-trading of wallets.
- No token younger than 24h (except the $1M-volume launch exception).
- No paid "alpha" groups or Telegram call channels as sources.
- No alert without a named source, a number, and an invalidation.
