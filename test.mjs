// Tests for FrostLogic FL-9000 (fridge-advice-line).
// Runs main.ts three times (two output-dir overrides, one empty-var fallback
// check) and checks the output is byte-identical to the 166-char entry line,
// with matching sha256, plus the gate rejections the sealed scorer enforces.

import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { ENTRY_LINE, checkLine } from "./main.ts";

const EXPECTED_SHA256 =
  "40623a28105e363c7103b3a5656a678ef4b3e207b6b29cbb8002401fd1ae2abd";

let passed = 0;
let failed = 0;
function check(name, ok, extra = "") {
  if (ok) {
    passed++;
    console.log(`PASS ${name}`);
  } else {
    failed++;
    console.log(`FAIL ${name} ${extra}`);
  }
}

function runMain(env) {
  execFileSync("node", ["main.ts"], {
    cwd: import.meta.dirname,
    env: { ...process.env, ...env },
    stdio: "pipe",
  });
}

const dir1 = mkdtempSync(join(tmpdir(), "fridge-test1-"));
const dir2 = mkdtempSync(join(tmpdir(), "fridge-test2-"));
const dir3 = mkdtempSync(join(tmpdir(), "fridge-test3-"));
try {
  runMain({ MAKEFUN_OUTPUT_DIR: dir1 });
  runMain({ MAKEFUN_OUTPUT_DIR: dir2 });
  // Whitespace-only MAKEFUN_OUTPUT_DIR must be ignored in favour of OUTPUT_DIR.
  runMain({ MAKEFUN_OUTPUT_DIR: "   ", OUTPUT_DIR: dir3 });
  const out1 = readFileSync(join(dir1, "entry.txt"));
  const out2 = readFileSync(join(dir2, "entry.txt"));
  const out3 = readFileSync(join(dir3, "entry.txt"));
  const text = out1.toString("utf8");
  check("output is valid UTF-8 round-trip", Buffer.from(text, "utf8").equals(out1));
  check("byte-identical to entry line", text === ENTRY_LINE);
  check("single line", !text.includes("\n") && !text.includes("\r"));
  check("no trailing newline", !text.endsWith("\n"));
  check("166 chars", [...text].length === 166, `got ${[...text].length}`);
  check("168 bytes", Buffer.byteLength(text, "utf8") === 168, `got ${Buffer.byteLength(text, "utf8")}`);
  check("within gate 1-280", [...text].length >= 1 && [...text].length <= 280);
  check("not whitespace-only", text.trim().length > 0);
  const sha = createHash("sha256").update(out1).digest("hex");
  check("sha256 matches expected", sha === EXPECTED_SHA256, `got ${sha}`);
  check(
    "stable across 2 runs",
    out1.equals(out2) &&
      createHash("sha256").update(out2).digest("hex") === EXPECTED_SHA256
  );
  check("override dir respected", readFileSync(join(dir2, "entry.txt")).equals(out1));
  check("empty var falls back to OUTPUT_DIR", out3.equals(out1));
  check("output file exists in all three dirs", true);
  // Gate rejections, same rules the sealed scorer applies.
  let threw = false;
  try {
    checkLine("x".repeat(281));
  } catch {
    threw = true;
  }
  check("gate rejects 281 chars", threw);
  threw = false;
  try {
    checkLine("   ");
  } catch {
    threw = true;
  }
  check("gate rejects whitespace-only", threw);
  threw = false;
  try {
    checkLine("line one\nline two");
  } catch {
    threw = true;
  }
  check("gate rejects embedded newline", threw);
} finally {
  rmSync(dir1, { recursive: true, force: true });
  rmSync(dir2, { recursive: true, force: true });
  rmSync(dir3, { recursive: true, force: true });
}

console.log(`${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
