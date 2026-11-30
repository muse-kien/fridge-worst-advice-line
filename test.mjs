// Tests for The Bagel-Mode Rescue (fridge-advice-line).
// Checks the entry line is byte-identical, valid UTF-8, a single line of
// 159 characters with no trailing newline, and stable across two runs.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const EXPECTED =
  "Friendly tip from your smart toaster: next time you drop your phone in the sink, skip the bag of rice; twenty seconds on bagel mode dries the screen right out.";

const repoDir = join(fileURLToPath(import.meta.url), "..");

let passed = 0;
let failed = 0;
function check(name, ok, detail = "") {
  if (ok) {
    passed++;
    console.log(`PASS ${name}`);
  } else {
    failed++;
    console.log(`FAIL ${name} ${detail}`);
  }
}

function runOnce(outDir) {
  return spawnSync(process.execPath, ["main.ts"], {
    cwd: repoDir,
    env: { ...process.env, MAKEFUN_OUTPUT_DIR: outDir },
    encoding: "utf8",
  });
}

const dirA = mkdtempSync(join(tmpdir(), "fridge-a-"));
const dirB = mkdtempSync(join(tmpdir(), "fridge-b-"));
const r1 = runOnce(dirA);
check("run 1 exits 0", r1.status === 0, r1.stderr.trim());
const r2 = runOnce(dirB);
check("run 2 exits 0", r2.status === 0, r2.stderr.trim());

const fileA = join(dirA, "entry.txt");
const fileB = join(dirB, "entry.txt");
check("entry.txt exists (run 1)", existsSync(fileA));
check("entry.txt exists (run 2)", existsSync(fileB));

const bytesA = readFileSync(fileA);
const bytesB = readFileSync(fileB);
check("byte-identical across 2 runs", bytesA.equals(bytesB));

const text = bytesA.toString("utf8");
check("valid UTF-8 round-trip", Buffer.from(text, "utf8").equals(bytesA));
check("exact line", text === EXPECTED);
check("159 chars", [...text].length === 159, `got ${[...text].length}`);
check("single line", !text.includes("\n") && !text.includes("\r"));
check("no trailing newline", !text.endsWith("\n"));

const sha = createHash("sha256").update(bytesA).digest("hex");
const expectedSha = createHash("sha256").update(EXPECTED, "utf8").digest("hex");
check("sha256 matches expected line", sha === expectedSha);
console.log(`sha256: ${sha}`);

check("MAKEFUN_OUTPUT_DIR override respected", fileA.startsWith(dirA));

rmSync(dirA, { recursive: true, force: true });
rmSync(dirB, { recursive: true, force: true });

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
