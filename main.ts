// The Daily Solana Research Formula — make.fun entry
// Bounty: u-cukimbekk-the-daily-solana-research-formula-6210d10f
//
// What this program does: it emits the formula — one dense 593-character
// text — as /output/entry.txt (or $MAKEFUN_OUTPUT_DIR/entry.txt). The
// bounty gate accepts 1-600 characters, so the formula is packed tight:
// named sources, a daily loop in order, numeric signal thresholds, alert
// routing with dedup, and failure behaviour, all in six numbered steps.
// The same formula at full length, with the reasoning behind every
// threshold, lives in FORMULA.md. This program needs no network and no
// dependencies; it only writes a file and proves it wrote it correctly.
//
// Run it:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// (Node 22.18+ executes this TypeScript directly.)

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

// --- the formula, as six numbered steps joined by single spaces --------
const STEPS = [
  'SOLANA RESEARCH FORMULA, 0600 UTC. 1 INGEST: Birdeye price/vol, Helius on-chain, Dexscreener pairs, Coinglass OI/funding, X sentiment; Birdeye/Jupiter >1.5%=flag.',
  '2 REGIME: QUIET |24h|<2%; VIOLENT |24h|>8%, 1h>4%.',
  '3 SCORE <25: +2 +6% vs SOL @>1.5x vol; +2 vol>2x, B/S>1.6; +1 holders+15% or whale buy>$25k; +1 social>2x. Alert>5; veto liq<$100k, top10>60%.',
  '4 ALERTS: Telegram+mail <6/day w/ invalidation; dedup 48h same token/dir unless +10%.',
  '5 QUIET: gates +8%/2x, <3, else NO SIGNAL. VIOLENT: 15m loop SOL/funding/OI.',
  '6 FAIL: 2x fail=DEGRADED; price down=abort+page. Sun: hit<45% 2wk=gate 6.',
] as const;

const FORMULA = STEPS.join(' ');

// --- the gate -----------------------------------------------------------
const GATE_MIN_CHARS = 1;
const GATE_MAX_CHARS = 600;
const GATE_MAX_BYTES = 600;

function die(message: string): never {
  throw new Error(message);
}

function checkGate(text: string): { chars: number; bytes: number } {
  const chars = [...text].length; // code points, the way the gate counts
  const bytes = Buffer.byteLength(text, 'utf8');
  if (chars < GATE_MIN_CHARS || chars > GATE_MAX_CHARS) {
    die(`formula is ${chars} characters, gate allows ${GATE_MIN_CHARS}-${GATE_MAX_CHARS}`);
  }
  if (bytes > GATE_MAX_BYTES) {
    die(`formula is ${bytes} bytes, limit is ${GATE_MAX_BYTES}`);
  }
  if (text.trim().length === 0) {
    die('formula must not be only whitespace');
  }
  // A trailing newline would silently add a character the gate counts,
  // so refuse it here rather than discovering it at grading time.
  if (text.endsWith('\n') || text.startsWith('\n')) {
    die('formula must not start or end with a newline');
  }
  return { chars, bytes };
}

// --- main ---------------------------------------------------------------
function main(): void {
  const { chars, bytes } = checkGate(FORMULA);

  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  const outFile = resolve(outDir, 'entry.txt');
  mkdirSync(outDir, { recursive: true });
  writeFileSync(outFile, FORMULA, 'utf8');

  // Prove the graded file is exactly the formula: read it back and compare
  // both the text and its byte length, so a partial write cannot slip by.
  const onDisk = readFileSync(outFile, 'utf8');
  if (onDisk !== FORMULA) {
    die('entry.txt does not match the formula after writing');
  }
  if (Buffer.byteLength(onDisk, 'utf8') !== bytes) {
    die('entry.txt byte length changed after writing');
  }

  console.log(`wrote ${outFile} (${chars} characters, ${bytes} bytes)`);
}

main();
