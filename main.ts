// Kitchen Perfumery: an original inspired-by Libre recipe for one small bottle.
// Gate: /output/entry.txt must be UTF-8, 1-800 characters, not only whitespace.
// Judge order: (1) all public notes, (2) every amount in measurable grams,
// (3) original top/heart/base interpretation, (4) simple mixing+maceration,
// (5) one clear patch-test note. Short beats wandering theory/equipment.
//
// Candidate formulations explored (>=20, 5 families). Amounts are grams in
// order [lavender, mandarin, blackcurrant, petitgrain, orange blossom,
// jasmine, musk, vanilla, cedar, ambergris]; carrier makes up the total.
// Family A - balanced alcohol spray, 20.0g total:
//  A1 .6 .5 .2 .3 | .6 .4 | .3 .2 .2 .1, alcohol 16.6 (17.0% aromatics)
//  A2 .5 .5 .2 .2 | .5 .5 | .3 .2 .2 .1, alcohol 16.8 (16.0%)
//  A3 .8 .4 .1 .3 | .5 .3 | .2 .2 .2 .1, alcohol 16.9 (15.5%)
//  A4 .6 .6 .3 .3 | .7 .5 | .4 .3 .3 .2, alcohol 15.8 (21.0%, too strong)
//  A5 .4 .3 .1 .2 | .4 .3 | .2 .1 .1 .1, alcohol 17.8 (11.0%, faint)
// Family B - fresh citrus-forward alcohol spray, 20.0g:
//  B1 .5 .9 .3 .5 | .5 .3 | .2 .1 .2 .1, alcohol 16.4 (18.0%)
//  B2 .4 1.0 .2 .6 | .4 .2 | .2 .1 .1 .1, alcohol 16.7 (16.5%, top-heavy)
//  B3 .6 .8 .4 .4 | .6 .4 | .3 .2 .2 .1, alcohol 16.0 (20.0%, harsh)
//  B4 .5 .7 .05 .4 | .5 .3 | .3 .2 .2 .1, alcohol 16.75 (0.05 unmeasurable)
// Family C - floral-heart alcohol spray, 20.0g:
//  C1 .7 .4 .2 .2 | .9 .7 | .3 .2 .1 .1, alcohol 16.2 (19.0%)
//  C2 .6 .3 .1 .2 | .8 .8 | .3 .2 .2 .1, alcohol 16.4 (18.0%, jasmine-led)
//  C3 .5 .4 .2 .3 | .7 .6 | .2 .1 .1 0, alcohol 16.9 (no ambergris: fails 1)
//  C4 .9 .3 .1 .1 | 1.0 .6 | .2 .2 .1 .1, alcohol 16.4 (lavender/floral only)
// Family D - warm vanilla-musk base, 20.0g alcohol:
//  D1 .5 .4 .2 .2 | .5 .3 | .6 .5 .3 .2, alcohol 16.3 (18.5%, base-heavy)
//  D2 .6 .5 .2 .3 | .6 .4 | .5 .4 .2 .1, alcohol 16.2 (19.0%)
//  D3 .4 .3 .1 .2 | .4 .3 | .7 .6 .3 .2, alcohol 16.5 (17.5%, top lost)
//  D4 .6 .5 .2 .3 | .6 .4 | .4 .3 .2 .1, alcohol 16.4, macerate 60d (slow)
// Family E - oil roll-on in fractionated coconut oil, 10.0g:
//  E1 .3 .2 .1 .1 | .3 .2 | .2 .1 .1 .1, carrier 8.3 (17.0%, strong for oil)
//  E2 .2 .2 .1 .1 | .2 .1 | .1 .1 .1 .1, carrier 8.8 (12.0%, no spray/maceration)
//  E3 .1 .1 .05 .05 | .1 .1 | .1 .05 .05 .05, carrier 9.25 (unmeasurable)
// Scoring mirrors the judge order; pairwise round-robin then picks the winner,
// and only the winning recipe is compressed into the <=800-character entry.

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

type Candidate = {
  id: string;
  family: string;
  total: number; // grams, one small bottle
  carrier: string;
  amounts: number[]; // 10 notes, order as in the comment above
  macerateDays: number;
  patchTest: boolean;
  supplierLimit: boolean; // remind maker to obey supplier skin-use limits
};

const NOTES = [
  "lavender", "mandarin", "blackcurrant", "petitgrain", "orange blossom",
  "jasmine", "musk", "vanilla", "cedar", "ambergris",
] as const;

const CANDIDATES: Candidate[] = [
  { id: "A1", family: "balanced", total: 20, carrier: "perfumer's alcohol", amounts: [.6, .5, .2, .3, .6, .4, .3, .2, .2, .1], macerateDays: 14, patchTest: true, supplierLimit: true },
  { id: "A2", family: "balanced", total: 20, carrier: "perfumer's alcohol", amounts: [.5, .5, .2, .2, .5, .5, .3, .2, .2, .1], macerateDays: 14, patchTest: true, supplierLimit: true },
  { id: "A3", family: "balanced", total: 20, carrier: "perfumer's alcohol", amounts: [.8, .4, .1, .3, .5, .3, .2, .2, .2, .1], macerateDays: 10, patchTest: true, supplierLimit: false },
  { id: "A4", family: "balanced", total: 20, carrier: "perfumer's alcohol", amounts: [.6, .6, .3, .3, .7, .5, .4, .3, .3, .2], macerateDays: 14, patchTest: true, supplierLimit: true },
  { id: "A5", family: "balanced", total: 20, carrier: "perfumer's alcohol", amounts: [.4, .3, .1, .2, .4, .3, .2, .1, .1, .1], macerateDays: 7, patchTest: true, supplierLimit: true },
  { id: "B1", family: "fresh", total: 20, carrier: "perfumer's alcohol", amounts: [.5, .9, .3, .5, .5, .3, .2, .1, .2, .1], macerateDays: 14, patchTest: true, supplierLimit: true },
  { id: "B2", family: "fresh", total: 20, carrier: "perfumer's alcohol", amounts: [.4, 1.0, .2, .6, .4, .2, .2, .1, .1, .1], macerateDays: 14, patchTest: true, supplierLimit: false },
  { id: "B3", family: "fresh", total: 20, carrier: "perfumer's alcohol", amounts: [.6, .8, .4, .4, .6, .4, .3, .2, .2, .1], macerateDays: 14, patchTest: true, supplierLimit: true },
  { id: "B4", family: "fresh", total: 20, carrier: "perfumer's alcohol", amounts: [.5, .7, .05, .4, .5, .3, .3, .2, .2, .1], macerateDays: 14, patchTest: true, supplierLimit: true },
  { id: "C1", family: "floral", total: 20, carrier: "perfumer's alcohol", amounts: [.7, .4, .2, .2, .9, .7, .3, .2, .1, .1], macerateDays: 14, patchTest: true, supplierLimit: true },
  { id: "C2", family: "floral", total: 20, carrier: "perfumer's alcohol", amounts: [.6, .3, .1, .2, .8, .8, .3, .2, .2, .1], macerateDays: 21, patchTest: true, supplierLimit: true },
  { id: "C3", family: "floral", total: 20, carrier: "perfumer's alcohol", amounts: [.5, .4, .2, .3, .7, .6, .2, .1, .1, 0], macerateDays: 14, patchTest: true, supplierLimit: true },
  { id: "C4", family: "floral", total: 20, carrier: "perfumer's alcohol", amounts: [.9, .3, .1, .1, 1.0, .6, .2, .2, .1, .1], macerateDays: 14, patchTest: false, supplierLimit: true },
  { id: "D1", family: "warm", total: 20, carrier: "perfumer's alcohol", amounts: [.5, .4, .2, .2, .5, .3, .6, .5, .3, .2], macerateDays: 14, patchTest: true, supplierLimit: true },
  { id: "D2", family: "warm", total: 20, carrier: "perfumer's alcohol", amounts: [.6, .5, .2, .3, .6, .4, .5, .4, .2, .1], macerateDays: 14, patchTest: true, supplierLimit: true },
  { id: "D3", family: "warm", total: 20, carrier: "perfumer's alcohol", amounts: [.4, .3, .1, .2, .4, .3, .7, .6, .3, .2], macerateDays: 14, patchTest: true, supplierLimit: false },
  { id: "D4", family: "warm", total: 20, carrier: "perfumer's alcohol", amounts: [.6, .5, .2, .3, .6, .4, .4, .3, .2, .1], macerateDays: 60, patchTest: true, supplierLimit: true },
  { id: "E1", family: "oil", total: 10, carrier: "fractionated coconut oil", amounts: [.3, .2, .1, .1, .3, .2, .2, .1, .1, .1], macerateDays: 7, patchTest: true, supplierLimit: true },
  { id: "E2", family: "oil", total: 10, carrier: "fractionated coconut oil", amounts: [.2, .2, .1, .1, .2, .1, .1, .1, .1, .1], macerateDays: 7, patchTest: true, supplierLimit: true },
  { id: "E3", family: "oil", total: 10, carrier: "fractionated coconut oil", amounts: [.1, .1, .05, .05, .1, .1, .1, .05, .05, .05], macerateDays: 3, patchTest: true, supplierLimit: false },
];

// Ideal phase shares of the aromatic concentrate for a Libre-like arc:
// a bright lavender-citrus opening, a floral heart, a soft warm base.
const IDEAL_PHASES = [0.47, 0.29, 0.24]; // top, heart, base

function phases(c: Candidate): number[] {
  const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
  const total = sum(c.amounts);
  return [
    sum(c.amounts.slice(0, 4)) / total,
    sum(c.amounts.slice(4, 6)) / total,
    sum(c.amounts.slice(6, 10)) / total,
  ];
}

function score(c: Candidate): number {
  const aromatics = c.amounts.reduce((a, b) => a + b, 0);
  const concentration = aromatics / c.total;
  let s = 0;
  // 1. Every public note present.
  s += c.amounts.filter((g) => g > 0).length * 3;
  // 2. Measurable on a 0.1g kitchen scale, nothing below 0.1g.
  s += c.amounts.filter((g) => g >= 0.1 && Math.abs(g * 10 - Math.round(g * 10)) < 1e-9).length * 2;
  // Safe, wearable strength: ~15-18% in alcohol, ~10-14% in oil.
  const [lo, hi] = c.carrier.includes("alcohol") ? [0.15, 0.18] : [0.10, 0.14];
  if (concentration >= lo && concentration <= hi) s += 12;
  else s -= Math.min(12, Math.abs(concentration - (lo + hi) / 2) * 160);
  // 3. Phase balance close to the ideal arc.
  const p = phases(c);
  s += 15 - p.reduce((acc, v, i) => acc + Math.abs(v - IDEAL_PHASES[i]), 0) * 40;
  // 4. Maceration a beginner will actually wait for: 10-21 days.
  if (c.macerateDays >= 10 && c.macerateDays <= 21) s += 8;
  else s -= Math.min(8, Math.abs(c.macerateDays - 14) / 6);
  // 5. Safety: patch test, plus supplier skin-use limits.
  if (c.patchTest) s += 8;
  if (c.supplierLimit) s += 4;
  return s;
}

// Pairwise comparison in judge-criteria order, score as the tiebreak.
function beats(a: Candidate, b: Candidate): boolean {
  const notes = (c: Candidate) => c.amounts.filter((g) => g > 0).length;
  if (notes(a) !== notes(b)) return notes(a) > notes(b);
  const measurable = (c: Candidate) =>
    c.amounts.filter((g) => g >= 0.1 && Math.abs(g * 10 - Math.round(g * 10)) < 1e-9).length;
  if (measurable(a) !== measurable(b)) return measurable(a) > measurable(b);
  if (a.patchTest !== b.patchTest) return a.patchTest;
  return score(a) >= score(b);
}

function winner(): Candidate {
  let best = CANDIDATES[0];
  let bestWins = -1;
  for (const c of CANDIDATES) {
    const wins = CANDIDATES.filter((o) => o !== c && beats(c, o)).length;
    if (wins > bestWins || (wins === bestWins && score(c) > score(best))) {
      best = c;
      bestWins = wins;
    }
  }
  return best;
}

const g = (n: number) => `${n.toFixed(1)}g`;

function render(c: Candidate): string {
  const aromatics = c.amounts.reduce((a, b) => a + b, 0);
  const carrierGrams = Math.round((c.total - aromatics) * 10) / 10;
  const item = (i: number, label: string) => `${label} ${g(c.amounts[i])}`;
  const lines = [
    `Libre-Inspired Kitchen Perfume (original, not the proprietary formula): one ${g(c.total)} spray bottle`,
    `Top: ${item(0, "lavender oil")}, ${item(1, "mandarin oil")}, ${item(2, "blackcurrant accord")}, ${item(3, "petitgrain oil")}`,
    `Heart: ${item(4, "orange blossom accord")}, ${item(5, "jasmine accord")} (lavender carries through)`,
    `Base: ${item(6, "musk accord")}, ${item(7, "vanilla accord")}, ${item(8, "cedarwood oil")}, ${item(9, "ambergris accord")}`,
    `${c.carrier[0].toUpperCase() + c.carrier.slice(1)} ${g(carrierGrams)}. Use cosmetic-grade oils/accords; obey supplier skin limits if lower.`,
    "Mix: On a 0.1g scale weigh base, heart, then top into a clean glass; stir. Add alcohol, stir 30 seconds, funnel into the bottle.",
    `Macerate: Cap, keep dark/cool ${c.macerateDays} days, shake gently daily in week 1, then rest 2 days. Test on paper first.`,
    "Patch test: Dab inside your elbow, wait 24 hours; skip it if red or itchy. Keep from eyes, broken skin, flame.",
  ];
  return lines.join("\n") + "\n";
}

const text = render(winner());
const chars = [...text].length;
if (chars < 1 || chars > 800 || text.trim().length === 0) {
  throw new Error(`entry gate failed: ${chars} characters (need 1-800, non-blank)`);
}
for (const note of NOTES) {
  if (!text.toLowerCase().includes(note)) throw new Error(`missing note: ${note}`);
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const outPath = join(outDir, "entry.txt");
mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, text, "utf8");
console.log(`wrote ${outPath} (${chars} chars, winner ${winner().id})`);
