#!/usr/bin/env python3
"""Compare an independent integer-yen implementation with the JS module."""
import json
import subprocess
from pathlib import Path

RATES = (90, 80, 70, 60, 50, 40)
LIMIT = 100_000_000


def compare(confirmed, sector, sales, regular, equipment):
    if confirmed is not True:
        return {"status": "hold"}
    if (
        type(sector) is not int
        or not 1 <= sector <= len(RATES)
        or any(type(n) is not int or not 0 <= n <= LIMIT for n in (sales, regular, equipment))
        or sales % 100
    ):
        return {"status": "invalid"}
    rate = RATES[sector - 1]
    deemed = sales * rate // 100
    simplified = sales - deemed
    before = sales - regular
    after = before - equipment
    return dict(status="ready", rate=rate, deemedCredit=deemed, simplified=simplified,
                generalBefore=before, generalAfter=after, difference=after - simplified)


def main():
    cases = [
        (True, 5, 780000, 234000, 234000),
        (True, 5, 780000, 234000, 156000),
        (True, 5, 780000, 234000, 600000),
        (False, 5, 780000, 234000, 234000),
        (True, 5, 780001, 234000, 234000),
        (True, 5, 0, 0, 0),
    ] + [(True, i, 100, r, 0) for i, r in enumerate(RATES, 1)]
    module = (Path(__file__).resolve().parents[1] / "vat-equipment.mjs").as_uri()
    node = """import { readFileSync } from 'node:fs';
        const { compareVat } = await import(process.argv[1]);
        const cases = JSON.parse(readFileSync(0, 'utf8'));
        console.log(JSON.stringify(cases.map(([confirmed, sector, salesTax, regularCredit, equipmentCredit]) =>
            compareVat({confirmed, sector, salesTax, regularCredit, equipmentCredit}))));"""
    result = subprocess.run(["node", "--input-type=module", "-e", node, module],
                            input=json.dumps(cases), text=True, check=True, capture_output=True)
    js = json.loads(result.stdout)
    independent = [compare(*c) for c in cases]
    assert js == independent
    assert [x["difference"] for x in independent[:3]] == [-78000, 0, -444000]
    max_gap = max(abs(a["difference"] - b["difference"]) for a, b in zip(js, independent) if a["status"] == "ready")
    print(f"{len(cases)} cases; maximum difference = {max_gap} JPY")


if __name__ == "__main__":
    main()
