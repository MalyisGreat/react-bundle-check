import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { measure, report } from "./compare.mjs";

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), "compare-js-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return (path, content) => {
    const file = join(dir, path);
    writeFileSync(file, content);
    return file;
  };
}

test("count one shared chunk once and separate responses independently", (t) => {
  const write = fixture(t);
  const data = 'const value = "猫";';
  write("a.mjs", data);
  write("b.js", data);
  const r = measure(
    write("before.txt", "# route\r\na.mjs\r\n./a.mjs\r\nb.js\r\n"),
  );
  assert.equal(r.files, 2);
  assert.equal(r.raw, Buffer.byteLength(data) * 2);
  assert.equal(r.gzip, gzipSync(data, { level: 9 }).length * 2);
  assert.ok(r.brotli > 0);
});

test("same sizes produce zero change, growth is signed", (t) => {
  const write = fixture(t);
  write("one.js", "x()");
  write("two.js", "x();y()");
  const a = measure(write("a.txt", "one.js"));
  const b = measure(write("b.txt", "two.js"));
  assert.match(report(a, a), /Raw bytes \| 3 \| 3 \| 0/);
  assert.match(report(a, b), /Raw bytes \| 3 \| 7 \| \+4/);
  assert.match(report(b, a), /Raw bytes \| 7 \| 3 \| -4/);
});

test("empty manifests, source maps and missing files fail loudly", (t) => {
  const write = fixture(t);
  assert.throws(() => measure(write("a.txt", "# no inputs")), /No JavaScript/);
  assert.throws(
    () => measure(write("b.txt", "bundle.js.map")),
    /Expected a JS/,
  );
  assert.throws(() => measure(write("c.txt", "gone.js")), /ENOENT/);
});

test("CLI works from a different directory and never executes the bundles", (t) => {
  const write = fixture(t);
  write("bundle.js", 'throw Error("bundle ran")');
  const list = write("manifest.txt", "bundle.js");
  const cli = fileURLToPath(new URL("./compare.mjs", import.meta.url));
  const run = spawnSync(process.execPath, [cli, list, list], {
    cwd: tmpdir(),
    encoding: "utf8",
  });
  assert.equal(run.status, 0, run.stderr);
  assert.match(run.stdout, /Brotli bytes/);
});
