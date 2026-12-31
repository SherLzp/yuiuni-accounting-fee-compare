import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { comparePayment, utcDay } from "./bonus-reconcile.mjs";

const good = { confirmed: true, noticeDate: "2026-12-25", paidDate: "2026-12-25", noticeGross: 600000, paidGross: 600000 };

test("0 yen must not mask a difference in date", () => {
  assert.deepEqual(comparePayment({...good, paidDate:"2026-12-28"}), {status:"difference", dayDifference:3, yenDifference:0});
  assert.deepEqual(comparePayment(good), {status:"match", dayDifference:0, yenDifference:0});
});
test("earlier and later dates keep their signs across the year boundary", () => {
  assert.equal(comparePayment({...good,noticeDate:"2026-12-31",paidDate:"2027-01-01"}).dayDifference,1);
  assert.equal(comparePayment({...good,noticeDate:"2027-01-01",paidDate:"2026-12-31"}).dayDifference,-1);
});
test("opposite differences never mark the two distinct payments as matched", () => {
  for (const [amount, expected] of [[500000,-100000],[700000,100000]]) {
    assert.deepEqual(comparePayment({...good, paidGross:amount}), {status:"difference", dayDifference:0, yenDifference:expected});
  }
});
test("strict Gregorian dates reject rollover, missing, timestamps and stray characters", () => {
  for (const input of ["",null,"2026-02-29","2026-04-31","2026-00-10","2026-12-00","2026-12-25\n","2026-2-10","2026-12-25T00:00:00Z","2100-01-01"]) {
    assert.ok(Number.isNaN(utcDay(input)), String(input));
  }
  assert.equal(utcDay("2028-03-01")-utcDay("2028-02-29"),1);
});
test("the confirmation gate cannot coerce false, truthy strings or numeric flags", () => {
  for (const confirmed of [false,"true",1,undefined,null]) assert.deepEqual(comparePayment({...good,confirmed}),{status:"hold"});
});
test("missing, zero, fractions and over-limit gross values are rejected explicitly", () => {
  for (const paidGross of [NaN,undefined,null,"1",0,-1,1.1,Infinity,1_000_000_001]) {
    assert.deepEqual(comparePayment({...good,paidGross}),{status:"invalid"});
  }
  assert.equal(comparePayment({...good,noticeGross:1,paidGross:1_000_000_000}).yenDifference,999_999_999);
});
test("RFC 4180 CRLF and fixed template fields remain intact", () => {
  const text=readFileSync(new URL("./bonus-reconcile-checklist.csv",import.meta.url),"utf8");
  const rows=text.split("\r\n");
  assert.equal(rows.pop(),"");
  assert.equal(rows.length,8);
  assert.doesNotMatch(rows.join(""),/[\r\n]/);
  for(const row of rows.slice(1)) assert.equal((row.match(/"=IFERROR\(IF\(/g)??[]).length,3);
});
test("static no-script fallback contains real examples and no form, script-CDN or upload", () => {
  const html = readFileSync(new URL("./bonus-reconcile.html",import.meta.url),"utf8");
  assert.match(html,/id="entry-panel" disabled/);
  assert.match(html,/<noscript>[\s\S]*手計算例/u);
  assert.match(html,/href="bonus-reconcile-checklist\.csv" download/);
  assert.doesNotMatch(html,/<form\b|<(?:iframe|script)[^>]+src="https?:|type="file"/i);
});
