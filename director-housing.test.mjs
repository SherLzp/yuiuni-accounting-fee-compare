import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { areaHundredths, compareHousing, numeratorScale } from "./director-housing.mjs";

const base = { confirmed: true, life: 47, privateArea: 6200, sharedArea: 400, building: 6000000, land: 4000000, received: 18000 };
test("small director housing example combines documented areas and all three formula terms", () => {
  assert.deepEqual(compareHousing(base), { status: "ready", area: 6600, areaLimit: 9900,
    numerator: 21040 * numeratorScale, guide: 21040, shortOfGuide: 3040 });
});
test("no numeric comparison before confirmation or when inputs are missing", () => {
  for (const confirmed of [false, "true", 1, null, undefined]) {
    assert.deepEqual(compareHousing({...base,confirmed}), {status:"hold"});
  }
  for (const key of ["life","privateArea","sharedArea","building","land","received"]) {
    assert.deepEqual(compareHousing({...base,[key]:undefined}), {status:"invalid"});
  }
});
test("statutory lifespan boundary and apportioned area limits are inclusive", () => {
  assert.equal(compareHousing({...base,life:30,privateArea:13000,sharedArea:200}).status,"ready");
  assert.equal(compareHousing({...base,life:30,privateArea:13000,sharedArea:201}).status,"other");
  assert.equal(compareHousing({...base,life:31,privateArea:9800,sharedArea:100}).status,"ready");
  assert.equal(compareHousing({...base,life:31,privateArea:9800,sharedArea:101}).status,"other");
});
test("zero difference is a real output, and the fractional case is not rounded down", () => {
  assert.equal(compareHousing({...base,received:21040}).shortOfGuide,0);
  assert.equal(compareHousing({...base,received:22000}).shortOfGuide,0);
  const fractional = compareHousing({...base,sharedArea:401,received:21040});
  assert.equal(fractional.numerator, 21040*numeratorScale + 2000);
  assert.equal(fractional.guide,21041);
  assert.equal(fractional.shortOfGuide,1);
});
test("invalid inputs cannot become numeric from JS coercion", () => {
  for (const x of [{life:0},{life:101},{life:1.5},{privateArea:0},{sharedArea:-1},{building:"6000000"},
    {land:NaN},{received:Infinity},{building:1_000_000_001},{received:-1}]) {
    assert.equal(compareHousing({...base,...x}).status,"invalid");
  }
  assert.equal(compareHousing({...base,building:0,land:0,received:0,sharedArea:0}).guide,226);
});
test("area converts decimal digits to integer hundredths and won't silently round", () => {
  assert.deepEqual(["62","62.0","62.01","0","0.01"].map(areaHundredths),[6200,6200,6201,0,1]);
  for (const x of [""," 62","6.2e1","62.003","foo","０.２","Infinity",62]) assert.ok(Number.isNaN(areaHundredths(x)),x);
});
test("the CSV is CRLF-terminated and guards against text errors in every calculated row", () => {
  const body = readFileSync(new URL("./director-housing-checklist.csv",import.meta.url),"utf8");
  const rows = body.split("\r\n");
  assert.equal(rows.pop(),"");
  assert.equal(rows.length,7);
  assert.doesNotMatch(rows.join(""),/[\r\n]/);
  for (const row of rows.slice(1)) assert.equal((row.match(/"=IFERROR\(IF\(/g) ?? []).length,3);
});
test("HTML has a no-script fallback with source links, static examples and no form", () => {
  const html = readFileSync(new URL("./director-housing.html",import.meta.url),"utf8");
  assert.match(html,/<noscript>[\s\S]+手計算/u);
  assert.match(html,/id="inputs-panel" disabled/u);
  assert.match(html,/href="director-housing-checklist\.csv" download/);
  assert.doesNotMatch(html,/<form\b|<(?:iframe|script)\b[^>]+src="https?:/i);
});
