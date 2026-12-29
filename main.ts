// CSV column count: for each input line, write how many fields it holds.
//
// A field boundary is a comma (U+002C) that stands outside double quotes.
// A double-quote (U+0022) toggles the inside-quotes flag wherever it stands.
// A doubled double-quote inside quotes is one literal quote and leaves the
// flag on; toggling twice for that pair has the same net effect, and no
// comma can fall between two adjacent quotes, so a plain toggle per quote
// gives the same flag at every comma as the brief's scanner.
//
// The scan runs on raw bytes. Only three bytes matter: LF (10) ends a line,
// '"' (34) toggles the flag and ',' (44) may end a field. UTF-8 encodes
// every other character (BOM, NUL, U+0085, U+2028, wide commas, emoji, ...)
// with bytes that are none of these three, so no decoding is needed and no
// other character can be mistaken for a separator. A line ends at an LF and
// nowhere else; the flag resets at each new line.

const fs = require("node:fs");
const path = require("node:path");

const LF = 10;
const QUOTE = 34;
const COMMA = 44;

function countFields(data) {
  const answers = [];
  let fields = 1;
  let insideQuotes = false;
  for (let i = 0; i < data.length; i++) {
    const byte = data[i];
    if (byte === LF) {
      answers.push(fields);
      fields = 1;
      insideQuotes = false;
    } else if (byte === QUOTE) {
      insideQuotes = !insideQuotes;
    } else if (byte === COMMA && !insideQuotes) {
      fields += 1;
    }
  }
  // The brief ends every line with an LF, the last one too, so a trailing
  // partial line should not occur; count it anyway rather than drop it.
  if (data.length > 0 && data[data.length - 1] !== LF) {
    answers.push(fields);
  }
  return answers;
}

function main() {
  const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  const names = fs
    .readdirSync(inputDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(".in"))
    .map((entry) => entry.name)
    .sort();
  fs.mkdirSync(outputDir, { recursive: true });
  for (const name of names) {
    const data = fs.readFileSync(path.join(inputDir, name));
    const answers = countFields(data);
    const text = answers.length === 0 ? "" : answers.join("\n") + "\n";
    const outName = name.slice(0, -".in".length) + ".out";
    fs.writeFileSync(path.join(outputDir, outName), text);
  }
}

main();
