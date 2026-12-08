// The Daily Solana Research Formula — make.fun entry
// (u-cukimbekk-the-daily-solana-research-formula-6210d10f)
//
// A practical AI workflow formula for automating daily Solana market
// research and alerting. The program writes the formula as one text to
// /output/entry.txt. The gate allows 1-600 characters, so the formula is
// written dense: every word earns its place. The full, expanded version
// of the same formula — same sources, thresholds, routing and failsafes,
// with the reasoning behind each number — is in FORMULA.md.
//
// Run locally: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// (Node 22.18+ runs this TypeScript as-is; no dependencies, no network.)

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The formula. 593 characters, no trailing newline: the gate counts the
// file's characters, so the text is written exactly as counted.
const ENTRY =
  'SOLANA RESEARCH FORMULA, 0600 UTC. ' +
  '1 INGEST: Birdeye price/vol, Helius on-chain, Dexscreener pairs, ' +
  'Coinglass OI/funding, X sentiment; Birdeye/Jupiter >1.5%=flag. ' +
  '2 REGIME: QUIET |24h|<2%; VIOLENT |24h|>8%, 1h>4%. ' +
  '3 SCORE <25: +2 +6% vs SOL @>1.5x vol; +2 vol>2x, B/S>1.6; ' +
  '+1 holders+15% or whale buy>$25k; +1 social>2x. ' +
  'Alert>5; veto liq<$100k, top10>60%. ' +
  '4 ALERTS: Telegram+mail <6/day w/ invalidation; ' +
  'dedup 48h same token/dir unless +10%. ' +
  '5 QUIET: gates +8%/2x, <3, else NO SIGNAL. ' +
  'VIOLENT: 15m loop SOL/funding/OI. ' +
  '6 FAIL: 2x fail=DEGRADED; price down=abort+page. ' +
  'Sun: hit<45% 2wk=gate 6.';

if ([...ENTRY].length > 600 || ENTRY.trim().length === 0) {
  throw new Error(`entry is ${[...ENTRY].length} characters, gate allows 1-600`);
}

mkdirSync(OUTPUT_DIR, { recursive: true });
writeFileSync(join(OUTPUT_DIR, 'entry.txt'), ENTRY, 'utf8');
// Read back what was written: the graded file must be exactly this text.
const written = readFileSync(join(OUTPUT_DIR, 'entry.txt'), 'utf8');
if (written !== ENTRY) {
  throw new Error('entry.txt round-trip mismatch');
}
console.log(`wrote entry.txt (${[...ENTRY].length} characters) to ${OUTPUT_DIR}`);
