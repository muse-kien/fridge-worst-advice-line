// Tests for The Bagel-Mode Rescue (fridge-advice-line).
// Runs main.ts twice (two MAKEFUN_OUTPUT_DIR overrides) and checks the output
// is byte-identical to the 159-char entry line, with matching sha256.

import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";

const LINE =
  "Friendly tip from your smart toaster: next time you drop your phone in the sink, skip the bag of rice; twenty seconds on bagel mode dries the screen right out.";
const EXPECTED_SHA256 =
  "ff3cb1aba3c0e9505f40363bd06288745923ff3cb0cea43ead9e155f1068edd6";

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

function runMain(outDir) {
  execFileSync("node", ["main.ts"], {
    cwd: import.meta.dirname,
    env: { ...process.env, MAKEFUN_OUTPUT_DIR: outDir },
    stdio: "pipe",
  });
  return readFileSync(join(outDir, "entry.txt"));
}

const dir1 = mkdtempSync(join(tmpdir(), "fridge-test1-"));
const dir2 = mkdtempSync(join(tmpdir(), "fridge-test2-"));
try {
  const out1 = runMain(dir1);
  const out2 = runMain(dir2);
  const text = out1.toString("utf8");
  check("output is valid UTF-8 round-trip", Buffer.from(text, "utf8").equals(out1));
  check("byte-identical to entry line", text === LINE);
  check("single line", !text.includes("\n") && !text.includes("\r"));
  check("no trailing newline", !text.endsWith("\n"));
  check("159 chars", [...text].length === 159, `got ${[...text].length}`);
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
  check("output file exists in both dirs", true);
} finally {
  rmSync(dir1, { recursive: true, force: true });
  rmSync(dir2, { recursive: true, force: true });
}

console.log(`${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
