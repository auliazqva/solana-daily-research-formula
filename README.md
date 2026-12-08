# The Daily Solana Research Formula

![make.fun bounty](https://make.fun/badge/u-cukimbekk-the-daily-solana-research-formula-6210d10f.svg)
![rank](https://make.fun/badge/u-cukimbekk-the-daily-solana-research-formula-6210d10f/auliazqva/solana-daily-research-formula/rank.svg)
![reward](https://make.fun/badge/u-cukimbekk-the-daily-solana-research-formula-6210d10f/auliazqva/solana-daily-research-formula/reward.svg)

An entry for the make.fun bounty
[The Daily Solana Research Formula](https://make.fun/bounty/u-cukimbekk-the-daily-solana-research-formula-6210d10f):
a practical AI workflow formula that automates daily Solana market research
and alerting.

## How it works

Every morning at 06:00 UTC the loop pulls named Solana data sources
(Birdeye, Helius, Dexscreener, Coinglass, X sentiment), classifies the day
as quiet, normal or violent, scores up to 25 watchlist tokens against
numeric thresholds, and sends at most a handful of alerts — each one
carrying its invalidation condition — over Telegram and email, with a 48-hour
deduplication window so the same signal is never repeated. On a quiet day
the thresholds rise and the digest may simply say NO SIGNAL; on a violent
day a 15-minute fast loop takes over. A source that fails twice is marked
DEGRADED; a dead price feed aborts the run and pages the operator.

## The entry point

`main.ts` writes the formula as a single 593-character text to
`/output/entry.txt` — inside the bounty's 1–600 character gate. Run it
locally with:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

It needs Node 22.18 or newer, which runs the TypeScript as-is. There are no
dependencies and no network calls; the program asserts the gate limits
(characters and bytes) and reads the file back to verify it wrote exactly
what was intended.

## The full formula

[FORMULA.md](FORMULA.md) is the same formula expanded to full length: every
source, threshold, route and failsafe from the 593-character entry, with the
reasoning behind each number.
