import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { checkVatInterim } from "./vat-interim.mjs";

const scenario = { scopeConfirmed: true, prior: "600000", scheduled: "300000", provisional: "0" };
const run = (change) => checkVatInterim({ ...scenario, ...change });

test("only verified prior-year national tax sets the usual annual filing count", () => {
  for (const [prior, times] of [["0", 0], ["480000", 0], ["480001", 1], ["4000000", 1], ["4000001", 3], ["48000000", 3], ["48000001", 11]]) {
    const result = run({ prior });
    assert.equal(result.times, times, prior);
    assert.equal("difference" in result, times === 1, prior);
  }
  assert.deepEqual(run({ scopeConfirmed: false }), { status: "outside" });
  for (const prior of ["", " ", "-1", "1e6", "48万", "480,000", "1.5", "1000000001"]) {
    assert.deepEqual(run({ prior }), { status: "needsPrior" }, prior);
  }
});

test("unknown and verified zero are different; a negative provisional amount does not produce a refund", () => {
  for (const provisional of ["", "1.5", "-", "0e0", "-1000000001"]) {
    assert.deepEqual(run({ provisional }), { status: "needsAmounts", times: 1 }, provisional);
  }
  for (const scheduled of ["", "-1", "1e4", "1000000001"]) {
    assert.equal(run({ scheduled }).status, "needsAmounts", scheduled);
  }
  for (const provisional of ["0", "-12000"]) {
    assert.deepEqual(run({ provisional }), { status: "compared", times: 1, scheduledYen: 300000, provisionalPayment: 0, difference: 300000 });
  }
  assert.equal(run({ scheduled: "0", provisional: "0" }).difference, 0);
  assert.equal(run({ provisional: "400000" }).difference, -100000);
});

test("the static fallback remains accessible, and CSV formulas are quoted with CRLF", () => {
  const html = readFileSync(new URL("./vat-interim.html", import.meta.url), "utf8");
  assert.match(html, /<form[^>]* hidden>/);
  assert.match(html, /計算欄が表示されない場合も/);
  assert.match(html, /href="vat-interim-checklist.csv" download/);
  const csv = readFileSync(new URL("./vat-interim-checklist.csv", import.meta.url), "utf8");
  assert.doesNotMatch(csv, /(?<!\r)\n/);
  assert.ok(csv.endsWith("\r\n"));
  assert.match(csv, /,"=IF\(NOT\(AND\(A2=1,ISNUMBER\(B2\)\)\),"""",IF\(/);
});
