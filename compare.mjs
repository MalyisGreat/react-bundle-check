import { readFileSync, realpathSync, statSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { gzipSync, brotliCompressSync, constants } from "node:zlib";

// Supply the files a single page actually loads, one path per line.
// Keep separate HTTP responses separate when compressing.
export function measure(manifest) {
  const seen = new Set();
  const sum = { files: 0, raw: 0, gzip: 0, brotli: 0 };
  for (const line of readFileSync(manifest, "utf8").split(/\r?\n/)) {
    const item = line.trim();
    if (!item || item.startsWith("#")) continue;
    if (!/\.(?:js|mjs|cjs)$/i.test(item))
      throw new Error(
        "Expected a JS file in " + manifest + " on line containing " + item,
      );
    const file = realpathSync(resolve(dirname(manifest), item));
    if (seen.has(file)) continue;
    if (!statSync(file).isFile()) throw new Error("Not a regular file " + item);
    seen.add(file);
    const data = readFileSync(file);
    sum.files++;
    sum.raw += data.length;
    sum.gzip += gzipSync(data, { level: 9 }).length;
    sum.brotli += brotliCompressSync(data, {
      params: { [constants.BROTLI_PARAM_QUALITY]: 6 },
    }).length;
  }
  if (!sum.files) throw new Error("No JavaScript files listed in " + manifest);
  return sum;
}

export function report(before, after) {
  const lines = [
    "| Measure | Before | After | Change |",
    "|---|---:|---:|---:|",
  ];
  for (const [key, label] of Object.entries({
    files: "Files",
    raw: "Raw bytes",
    gzip: "Gzip bytes",
    brotli: "Brotli bytes",
  })) {
    const delta = after[key] - before[key];
    lines.push(
      "| " +
        [label, before[key], after[key], (delta > 0 ? "+" : "") + delta].join(
          " | ",
        ) +
        " |",
    );
  }
  return lines.join("\n");
}

if (
  process.argv[1] &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url
) {
  try {
    if (process.argv.length !== 4)
      throw new Error("Usage: node compare.mjs before.txt after.txt");
    console.log(report(measure(process.argv[2]), measure(process.argv[3])));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
