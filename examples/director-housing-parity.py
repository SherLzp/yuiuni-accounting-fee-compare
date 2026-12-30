#!/usr/bin/env python3
"""Check the Japanese director-housing teaching workbook without filing data."""
from fractions import Fraction
from math import ceil
import json
from pathlib import Path
import subprocess


def reference(confirmed, life, private_area, shared_area, building, land, received):
    if confirmed is not True:
        return {"status": "hold"}

    def bounded(n, low, high):
        return type(n) is int and low <= n <= high

    if not (bounded(life, 1, 100) and bounded(private_area, 1, 99999) and bounded(shared_area, 0, 99999)
            and all(bounded(n, 0, 1_000_000_000) for n in (building, land, received))):
        return {"status": "invalid"}
    area = private_area + shared_area
    limit = 13200 if life <= 30 else 9900
    if area > limit:
        return {"status": "other"}

    rent = building * Fraction(2, 1000) + 12 * Fraction(area, 100) / Fraction(33, 10) + land * Fraction(22, 10000)
    guide = ceil(rent)
    return {"status":"ready", "area":area, "areaLimit":limit, "numerator":int(rent * 55000),
            "guide":guide, "shortOfGuide":max(0, guide - received)}


def main():
    cases = [
        (True, 47, 6200, 400, 6000000, 4000000, 18000),
        (True, 47, 6200, 400, 6000000, 4000000, 21040),
        (True, 47, 6200, 401, 6000000, 4000000, 21040),
        (False, 47, 6200, 400, 6000000, 4000000, 0),
        (True, 31, 9900, 1, 6000000, 4000000, 21040),
        (True, 31, 9850, 50, 6000000, 4000000, 21160),
        (True, 30, 13100, 100, 6000000, 4000000, 21280),
        (True, 30, 13100, 101, 6000000, 4000000, 21280),
        (True, 30, 6600, 0, 1_000_000_000, 1_000_000_000, 1_000_000_000),
        (True, 30, 6600, None, 6000000, 4000000, 0),
        (True, 30, 6600, 0, -1, 4000000, 0),
        (True, 30, 6600, 0, 0, 0, 0),
    ]
    module = (Path(__file__).resolve().parents[1] / "director-housing.mjs").as_uri()
    source = """import { readFileSync } from 'node:fs';
        const { compareHousing } = await import(process.argv[1]);
        const cases = JSON.parse(readFileSync(0, 'utf8'));
        console.log(JSON.stringify(cases.map(([confirmed, life, privateArea, sharedArea, building, land, received]) =>
            compareHousing({confirmed, life, privateArea, sharedArea, building, land, received}))));"""
    r = subprocess.run(["node", "--input-type=module", "-e", source, module],
                       input=json.dumps(cases), text=True, check=True, capture_output=True)
    js = json.loads(r.stdout)
    py = [reference(*c) for c in cases]
    assert js == py
    assert [o["shortOfGuide"] for o in py[:3]] == [3040, 0, 1]
    gap = max(abs(a["guide"]-b["guide"]) for a,b in zip(js,py) if a["status"]=="ready")
    print(f"{len(cases)} cases; maximum difference = {gap} JPY")


if __name__=="__main__":
    main()
