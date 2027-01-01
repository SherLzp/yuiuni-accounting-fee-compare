import assert from "node:assert/strict";
import { test } from "node:test";
import { checkPurchase } from "./invoice-purchase-check.mjs";

const base = {
  date: "2026-10-01", gross: "11000", ledger: true, smallBusiness: "yes",
  seller: "unregistered", document: true, capChecked: true,
};
const evalRow = (patch = {}) => checkPurchase({ ...base, ...patch });
const hold = (reason) => ({ state: "hold", reason });
const estimate = (method, ratePercent, creditYen, deltaYen) => ({
  state: "estimated", method, ratePercent, creditYen, deltaYen,
});

test("purchase date, not payout or billing date, selects 80 then 70", () => {
  assert.deepEqual(evalRow({ date: "2026-09-30" }), estimate("transition", 80, 800, 200));
  assert.deepEqual(evalRow(), estimate("transition", 70, 700, 300));
  assert.deepEqual(evalRow({ date: "2027-12-31" }), estimate("transition", 70, 700, 300));
});
test("a confirmed small purchase uses 100%, but 10,000 yen is not below threshold", () => {
  assert.deepEqual(evalRow({ gross: "9900", seller: "", document: false, capChecked: false }),
    estimate("small", 100, 900, 0));
  assert.deepEqual(evalRow({ gross: "10000" }), estimate("transition", 70, 636, 273));
  assert.deepEqual(evalRow({ gross: "9900", smallBusiness: "no" }), estimate("transition", 70, 630, 270));
});
test("a stored valid invoice takes precedence; unknown eligibility alone doesn't block it", () => {
  assert.deepEqual(evalRow({ gross: "9900", smallBusiness: "", seller: "registered", capChecked: false }),
    estimate("invoice", 100, 900, 0));
  assert.deepEqual(evalRow({ seller: "registered", document: false }), hold("document"));
});
test("unknown data and invalid gross values never produce a 0-yen result", () => {
  for (const raw of ["", "0", "-1", "1e3", "10,000", "020", "１１０００", "100000000"]) {
    assert.deepEqual(evalRow({ gross: raw }), hold("gross"), raw);
  }
  for (const day of ["", "2026-08-31", "2026-09-31", "2027-02-29", "2028-01-01", "2026-10-1"]) {
    assert.deepEqual(evalRow({ date: day }), hold("date"), day);
  }
  assert.deepEqual(evalRow({ ledger: false }), hold("ledger"));
  assert.deepEqual(evalRow({ gross: "9900", smallBusiness: "" }), hold("small"));
  assert.deepEqual(evalRow({ seller: "" }), hold("seller"));
  assert.deepEqual(evalRow({ capChecked: false }), hold("cap"));
  assert.deepEqual(evalRow({ gross: "1", seller: "registered" }), estimate("invoice", 100, 0, 0));
});
