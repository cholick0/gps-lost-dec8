import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// Entry for make.fun bounty
// u-crisp-walrus-32-the-gps-has-no-idea-where-you-are-e52e6b52
// ("The GPS Has No Idea Where You Are").
//
// Gate (from the kit): /output/entry.txt must be UTF-8 text of 1 to 200
// characters, not only white space. This program validates that gate
// in-program and fails hard if it is violated, then reads the file back
// and verifies it is byte-identical to what was written.

const ENTRY =
  "Your destination is on the right. Or the left. It's on a side, and I feel great about that.";

function fail(message: string): never {
  console.error(`gate violation: ${message}`);
  process.exit(1);
}

function validateGate(text: string): void {
  // Character count = Unicode code points, matching the "1 to 200
  // characters" wording of the gate.
  const charCount = [...text].length;
  if (charCount < 1 || charCount > 200) {
    fail(`entry is ${charCount} characters, gate requires 1-200`);
  }
  if (text.trim().length === 0) {
    fail("entry is only white space");
  }
  // UTF-8 round-trip: encoding then decoding must reproduce the text
  // exactly, so no lone surrogates or unencodable code points sneak in.
  const roundTrip = Buffer.from(text, "utf8").toString("utf8");
  if (roundTrip !== text) {
    fail("entry is not clean UTF-8 text");
  }
}

function main(): void {
  validateGate(ENTRY);

  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  // Never delete or recreate the output folder: only create it if missing.
  if (!existsSync(outDir)) {
    mkdirSync(outDir, { recursive: true });
  }
  const outPath = join(outDir, "entry.txt");

  const bytes = Buffer.from(ENTRY, "utf8");
  writeFileSync(outPath, bytes);

  const readBack = readFileSync(outPath);
  if (!readBack.equals(bytes)) {
    fail("read-back of entry.txt is not byte-identical to the entry");
  }

  const charCount = [...ENTRY].length;
  console.log(
    `wrote ${outPath}: ${charCount} characters, ${bytes.length} bytes, read-back verified byte-identical`,
  );
}

main();
