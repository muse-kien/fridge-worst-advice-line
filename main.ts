// The Bagel-Mode Rescue — "Your Fridge's Worst Advice" (make.fun)
// A smart toaster gives its owner terrible advice, in an honest-help voice.
// The program writes exactly one line to $MAKEFUN_OUTPUT_DIR/entry.txt.
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ENTRY_LINE =
  "Friendly tip from your smart toaster: next time you drop your phone in the sink, skip the bag of rice; twenty seconds on bagel mode dries the screen right out.";

function validateLine(line: string): void {
  const chars = [...line].length;
  if (chars < 1 || chars > 280) {
    throw new Error(`entry must be 1-280 characters, got ${chars}`);
  }
  if (line.trim().length === 0) {
    throw new Error("entry must not be whitespace-only");
  }
  if (line.includes("\n") || line.includes("\r")) {
    throw new Error("entry must be a single line");
  }
}

// Re-read what was written and prove it is byte-for-byte ENTRY_LINE.
function validateOutput(outPath: string): string {
  const written = readFileSync(outPath, "utf8");
  if (written !== ENTRY_LINE) {
    throw new Error("output file does not match ENTRY_LINE byte-for-byte");
  }
  return createHash("sha256").update(written, "utf8").digest("hex");
}

function main(): void {
  validateLine(ENTRY_LINE);
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, "entry.txt");
  // No trailing newline: the gate counts the exact characters.
  writeFileSync(outPath, ENTRY_LINE, "utf8");
  const sha256 = validateOutput(outPath);
  console.log(`wrote ${outPath} (${[...ENTRY_LINE].length} chars, sha256 ${sha256})`);
}

main();
