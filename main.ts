const fs = require("fs");
const path = require("path");

const inDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const name = fs.readdirSync(inDir).find((n) => n.endsWith(".in"));
if (!name) throw new Error(`no .in file found in input directory: ${inDir}`);
const buf = fs.readFileSync(path.join(inDir, name));

// Byte scanner: only LF (10), comma (44) and double-quote (34) matter.
// UTF-8 multibyte bytes are all >= 128, so they never alias these, and
// BOM / NUL / unicode separators are ordinary bytes inside a line.
// A line ends at LF only; every line in the file ends with one LF, and
// an empty last line means the file ends with two LFs. Counting per
// line: fields = outside-quote commas + 1, so an empty line gives 1.
const out = [];
const len = buf.length;
let commas = 0;
let inQuotes = false;
for (let i = 0; i < len; i++) {
  const c = buf[i];
  if (c === 10) {
    // LF: end of line, flag resets for the next line.
    out.push(commas + 1);
    commas = 0;
    inQuotes = false;
  } else if (c === 34) {
    // Double-quote toggles, except a doubled quote inside quotes is
    // one literal quote and leaves the flag on.
    if (inQuotes && i + 1 < len && buf[i + 1] === 34) i++;
    else inQuotes = !inQuotes;
  } else if (c === 44 && !inQuotes) {
    commas++;
  }
}
// Defensive: if a file ever lacked the final LF, its last partial line
// still counts. Per the rules this never happens (and an empty file
// has no lines), so only emit when bytes remain after the last LF.
if (len > 0 && buf[len - 1] !== 10) out.push(commas + 1);

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(
  path.join(outDir, name.replace(/\.in$/, ".out")),
  out.length ? out.join("\n") + "\n" : ""
);
