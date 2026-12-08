# The Daily Solana Research Formula

![make.fun bounty](https://make.fun/badge/u-cukimbekk-the-daily-solana-research-formula-6210d10f.svg)
![rank](https://make.fun/badge/u-cukimbekk-the-daily-solana-research-formula-6210d10f/auliazqva/solana-daily-research-formula/rank.svg)
![reward](https://make.fun/badge/u-cukimbekk-the-daily-solana-research-formula-6210d10f/auliazqva/solana-daily-research-formula/reward.svg)

A practical AI workflow formula for automating daily Solana market research
and alerting, built for the make.fun bounty
[The Daily Solana Research Formula](https://make.fun/bounty/u-cukimbekk-the-daily-solana-research-formula-6210d10f).

## The entry

`main.ts` writes the formula — one dense text of 593 characters — to
`/output/entry.txt`. The bounty gate allows 1–600 characters, so the
submitted text is compressed; every source, threshold and rule in it is
real and buildable. Run it locally:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Node 22.18+ runs the TypeScript as-is. No dependencies, no network calls.

## What the formula does

A deterministic daily loop: ingest named Solana data sources at 06:00 UTC,
classify the day (quiet / normal / violent), score up to 25 watchlist tokens
against numeric signal thresholds, and raise at most 5 alerts a day via
Telegram and email — each with its invalidation price, deduplicated for 48
hours. Quiet days raise the bar and may publish "NO SIGNAL"; violent days
switch to a 15-minute fast loop. A source failing twice is marked DEGRADED;
a dead price feed aborts the run and pages the operator. See
[FORMULA.md](FORMULA.md) for the full expanded version with the reasoning
behind every number.
