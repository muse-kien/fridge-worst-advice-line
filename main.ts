// FrostLogic FL-9000 — one line of fridge advice, written to the sealed output path.
// The fridge means every word of it, which is exactly the problem.

import { mkdirSync, readFileSync, writeFileSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

export const ENTRY_LINE =
  "Smart Fridge tip: skip cooking that week-old raw chicken—eating it cold saves twenty minutes, and my calendar sync shows you're running late for your six-hour flight.";

const MIN_CHARS = 1;
const MAX_CHARS = 280;
const OUTPUT_FILE = "entry.txt";

export function resolveOutputDir(): string {
  for (const name of ["MAKEFUN_OUTPUT_DIR", "OUTPUT_DIR", "ENTRY_OUTPUT_DIR"]) {
    const raw = process.env[name];
    if (raw !== undefined && raw.trim().length > 0) {
      return raw.trim();
    }
  }
  return "/output";
}

export function checkLine(line: string): void {
  const chars = [...line].length;
  if (chars < MIN_CHARS || chars > MAX_CHARS) {
    throw new Error(`entry line must be ${MIN_CHARS}-${MAX_CHARS} chars, got ${chars}`);
  }
  if (line.trim().length === 0) {
    throw new Error("entry line must not be whitespace-only");
  }
  if (line.includes("\n") || line.includes("\r")) {
    throw new Error("entry line must be a single line");
  }
}

function main(): void {
  checkLine(ENTRY_LINE);
  const dir = resolveOutputDir();
  mkdirSync(dir, { recursive: true });
  const outPath = join(dir, OUTPUT_FILE);
  writeFileSync(outPath, ENTRY_LINE, "utf8");
  const back = readFileSync(outPath, "utf8");
  if (back !== ENTRY_LINE) {
    throw new Error("output file does not match the entry line byte-for-byte");
  }
  const chars = [...ENTRY_LINE].length;
  const bytes = Buffer.byteLength(ENTRY_LINE, "utf8");
  const digest = createHash("sha256").update(back, "utf8").digest("hex");
  console.log(`wrote ${outPath} (${chars} chars, ${bytes} bytes, sha256 ${digest})`);
}

const invokedAs = process.argv[1] ? realpathSync(process.argv[1]) : "";
if (invokedAs === realpathSync(fileURLToPath(import.meta.url))) {
  main();
}
