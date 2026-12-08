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
  // The entry must be one spoken line: no line breaks, no control
  // characters, and no leading/trailing white space that could shift how
  // the judge reads it.
  if (/[\r\n]/.test(text)) {
    fail("entry contains a line break; it must be a single line");
  }
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    if (code < 0x20 || code === 0x7f) {
      fail(`entry contains control character U+${code.toString(16)}`);
    }
  }
  if (text !== text.trim()) {
    fail("entry has leading or trailing white space");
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
  // Also verify at the text level: the file must decode as UTF-8 to
  // exactly the entry string, with no BOM and no trailing newline added.
  const decoded = readBack.toString("utf8");
  if (decoded !== ENTRY) {
    fail("entry.txt does not decode to exactly the entry text");
  }
  if (readBack.length >= 3 && readBack[0] === 0xef && readBack[1] === 0xbb && readBack[2] === 0xbf) {
    fail("entry.txt starts with a UTF-8 BOM");
  }

  const charCount = [...ENTRY].length;
  console.log(
    `wrote ${outPath}: ${charCount} characters, ${bytes.length} bytes, read-back verified byte-identical`,
  );
}

main();
