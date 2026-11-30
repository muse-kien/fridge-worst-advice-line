// The Bagel-Mode Rescue — Your Fridge's Worst Advice
// make.fun competition: u-ronigrv-your-fridge-s-worst-advice-b9bd3a6d
// Writes one line of terrible advice from a smart toaster to /output/entry.txt.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";

const ENTRY_LINE =
  "Friendly tip from your smart toaster: next time you drop your phone in the sink, skip the bag of rice; twenty seconds on bagel mode dries the screen right out.";

function validateLine(line: string): void {
  const chars = [...line].length;
  if (chars < 1 || chars > 280) {
    throw new Error(`entry line must be 1-280 chars, got ${chars}`);
  }
  if (line.trim().length === 0) {
    throw new Error("entry line must not be whitespace-only");
  }
  if (line.includes("\n") || line.includes("\r")) {
    throw new Error("entry line must be a single line");
  }
}

function sha256Hex(data: string): string {
  return createHash("sha256").update(data, "utf8").digest("hex");
}

function validateOutput(path: string): string {
  const back = readFileSync(path, "utf8");
  if (back !== ENTRY_LINE) {
    throw new Error("output file does not match the entry line byte-for-byte");
  }
  return sha256Hex(back);
}

const charCount = [...ENTRY_LINE].length;
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
mkdirSync(outDir, { recursive: true });
validateLine(ENTRY_LINE);
const outPath = `${outDir}/entry.txt`;
writeFileSync(outPath, ENTRY_LINE, "utf8");
const digest = validateOutput(outPath);
console.log(`wrote ${outPath} (${charCount} chars, sha256 ${digest})`);
