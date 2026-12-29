import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { compareVat, deemedRates, limit } from "./vat-equipment.mjs";

const base = { confirmed: true, sector: 5, salesTax: 780000, regularCredit: 234000, equipmentCredit: 234000 };

test("the fictional equipment comparison separates existing and incremental credits", () => {
  assert.deepEqual(compareVat(base), { status: "ready", rate: 50, deemedCredit: 390000,
    simplified: 390000, generalBefore: 546000, generalAfter: 312000, difference: -78000 });
});
test("no arithmetic is emitted for a missing or non-boolean confirmation", () => {
  for (const confirmed of [false, undefined, "true", 1, null]) {
    assert.deepEqual(compareVat({ ...base, confirmed }), { status: "hold" });
  }
  assert.deepEqual(compareVat(), { status: "hold" });
});
test("0 yen is a valid comparison only after all inputs are explicit", () => {
  assert.equal(compareVat({ ...base, equipmentCredit: 156000 }).difference, 0);
  assert.equal(compareVat({ ...base, salesTax: 0, regularCredit: 0, equipmentCredit: 0 }).difference, 0);
  assert.deepEqual(compareVat({ ...base, equipmentCredit: undefined }), { status: "invalid" });
});
test("the negative signed difference is not truncated to a refund or zero", () => {
  const value = compareVat({ ...base, equipmentCredit: 600000 });
  assert.equal(value.generalAfter, -54000);
  assert.equal(value.difference, -444000);
  assert.equal(Object.hasOwn(value, "refund"), false);
});
test("the six standard rates produce their exact integer-zero-case edges", () => {
  assert.deepEqual(Object.values(deemedRates), [90, 80, 70, 60, 50, 40]);
  for (const [sector, rate] of Object.entries(deemedRates)) {
    const r = compareVat({ ...base, sector: Number(sector), salesTax: 100, regularCredit: rate, equipmentCredit: 0 });
    assert.equal(r.simplified, 100 - rate);
    assert.equal(r.difference, 0);
  }
});
test("invalid sectors, negative values, fractions, non-numbers and excess bounds are rejected", () => {
  for (const change of [{sector: 0}, {sector: 7}, {sector: "5"}, {sector: "__proto__"},
    {salesTax: 1001}, {salesTax: -100}, {salesTax: "780000"}, {regularCredit: Infinity},
    {regularCredit: 12.5}, {equipmentCredit: NaN}, {equipmentCredit: limit + 1}]) {
    assert.deepEqual(compareVat({ ...base, ...change }), { status: "invalid" });
  }
  assert.equal(compareVat({ ...base, salesTax: limit, regularCredit: limit, equipmentCredit: limit }).generalAfter, -limit);
});
test("the static template keeps CRLF and quotes formula fields", () => {
  const csv = readFileSync(new URL("./vat-equipment-checklist.csv", import.meta.url), "utf8");
  assert.match(csv, /\r\n$/u);
  assert.doesNotMatch(csv.replaceAll("\r\n", ""), /[\r\n]/u);
  assert.equal(csv.trimEnd().split("\r\n").length, 6);
  assert.match(csv, /"=IFERROR\(IF\(AND\(COUNT\(B2:F2\)=5,/u);
  assert.match(csv, /"=IF\(ISNUMBER\(G6\),I6-G6,""""\)"/u);
});
test("the page is navigable and has a useful static fallback without posting", () => {
  const page = readFileSync(new URL("./vat-equipment.html", import.meta.url), "utf8");
  assert.match(page, /<noscript>[\s\S]*手計算/u);
  assert.match(page, /id="check-panel" disabled/u);
  assert.match(page, /id="records"/u);
  assert.match(page, /href="vat-equipment-checklist\.csv" download/u);
  assert.doesNotMatch(page, /<form\b|<(?:script|iframe)\b[^>]+src="https?:/iu);
});
