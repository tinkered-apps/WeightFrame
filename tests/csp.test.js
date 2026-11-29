"use strict";
// style-src has no 'unsafe-inline', so style attributes and <style> blocks would be
// ignored in production. Chart markup carries geometry in data-geo instead, and
// FH.fmt.applyGeo() sets it through element.style, numbers only.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");

const pub = path.join(__dirname, "..", "public");
const read = (file) => fs.readFileSync(path.join(pub, file), "utf8");

test("the CSP allows no inline styles and the app writes none", () => {
  assert.match(read("_headers"), /style-src 'self';/);
  const files = fs.readdirSync(pub, { recursive: true }).filter((f) => /\.(html|js)$/.test(f));
  assert.ok(files.length > 10, "found the pages and scripts");
  for (const file of files) {
    assert.doesNotMatch(read(file), /<style[\s>]|\sstyle=["'`$]|setAttribute\(\s*['"]style/, `${file}: use classes or data-geo`);
  }
});

test("applyGeo sets numeric geometry and ignores anything else", () => {
  global.self = {};
  require(path.join(pub, "js/ui/format.js"));
  const { applyGeo } = global.self.FH.fmt;
  const el = (geo) => {
    const set = {};
    return { set, dataset: { geo }, style: { setProperty: (k, v) => { set[k] = v; } }, removeAttribute() { delete this.dataset.geo; } };
  };
  const els = [
    el("left:12.50%;width:30%"),
    el("flex:3.2 0 0"),
    el("right:1e-7%"),
    el("left:calc(100% - 4px)"),
    el("background:url(https://example.com/x)"),
    el("width:12%;color:red"),
  ];
  applyGeo({ querySelectorAll: () => els });
  assert.deepStrictEqual(els.map((e) => e.set), [
    { left: "12.50%", width: "30%" },
    { flex: "3.2 0 0" },
    { right: "1e-7%" },
    {},
    {},
    { width: "12%" },
  ]);
  assert.ok(els.every((e) => !("geo" in e.dataset)), "data-geo is removed once applied");
  delete global.self;
});
