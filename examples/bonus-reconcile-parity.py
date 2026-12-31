#!/usr/bin/env python3
"""Reconcile sample notice and actual records independently of the JS runtime."""
from datetime import date
import json
from pathlib import Path
import re
import subprocess


def compare(confirmed, notice, paid, plan, actual):
    if confirmed is not True:
        return {"status": "hold"}
    if not all(type(v) is int and 0 < v <= 1_000_000_000 for v in (plan, actual)):
        return {"status": "invalid"}
    if not all(isinstance(v, str) and re.fullmatch(r"20[0-9]{2}-[0-9]{2}-[0-9]{2}", v) for v in (notice, paid)):
        return {"status": "invalid"}
    try:
        days = (date.fromisoformat(paid) - date.fromisoformat(notice)).days
    except ValueError:
        return {"status": "invalid"}
    yen = actual - plan
    return {"status": "match" if (days, yen) == (0, 0) else "difference",
            "dayDifference": days, "yenDifference": yen}


def main():
    cases = [
        (True, "2026-12-25", "2026-12-28", 600000, 600000),
        (True, "2026-12-25", "2026-12-25", 600000, 500000),
        (True, "2026-12-25", "2026-12-25", 400000, 400000),
        (True, "2026-12-25", "2026-12-25", 400000, 500000),
        (True, "2026-02-28", "2026-02-29", 400000, 400000),
        (True, "2028-02-29", "2028-03-01", 1, 1),
        (True, "2026-12-31", "2027-01-01", 1, 1_000_000_000),
        (True, "2026-12-31", "2026-12-30", 1_000_000_000, 1),
        (True, "2026-12-25", "2026-12-25", 1, 0),
        (True, "2026-12-25", "", 1, 1),
        (True, "2026-12-25\n", "2026-12-25", 1, 1),
        (False, "2026-12-25", "2026-12-25", 1, 1),
    ]
    module = (Path(__file__).resolve().parents[1] / "bonus-reconcile.mjs").as_uri()
    program = """import { readFileSync } from 'node:fs';
        const { comparePayment } = await import(process.argv[1]);
        const rows = JSON.parse(readFileSync(0, 'utf8'));
        console.log(JSON.stringify(rows.map(([confirmed, noticeDate, paidDate, noticeGross, paidGross]) =>
           comparePayment({confirmed, noticeDate, paidDate, noticeGross, paidGross}))));"""
    result = subprocess.run(["node", "--input-type=module", "-e", program, module], input=json.dumps(cases),
                            text=True, capture_output=True, check=True)
    js = json.loads(result.stdout)
    py = [compare(*c) for c in cases]
    assert js == py
    assert [x["yenDifference"] for x in py[:4]] == [0, -100000, 0, 100000]
    assert [x["dayDifference"] for x in py[:4]] == [3, 0, 0, 0]
    gap = max(abs(a["yenDifference"] - b["yenDifference"]) for a,b in zip(js,py) if "yenDifference" in a)
    print(f"{len(cases)} cases; maximum difference = {gap} JPY")


if __name__=="__main__":
    main()
