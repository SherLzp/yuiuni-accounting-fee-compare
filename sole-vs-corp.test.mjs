import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  basicDeduction2026,
  salaryIncome2026,
  salaryIncomeDeduction2026,
  nationalIncomeTax2026,
  smeCorporateNationalTax2026,
  yuiuniPublishedBand,
  compareSoleVsCorp2026,
} from './sole-vs-corp.mjs';

test('NTA No.1199 Reiwa 8 & 9 basic deduction brackets (all +-1 yen boundaries)', () => {
  assert.equal(basicDeduction2026(0), 1_040_000);
  assert.equal(basicDeduction2026(1_320_000), 1_040_000);
  assert.equal(basicDeduction2026(4_889_999), 1_040_000);
  assert.equal(basicDeduction2026(4_890_000), 1_040_000);
  assert.equal(basicDeduction2026(4_890_001), 670_000);
  assert.equal(basicDeduction2026(6_549_999), 670_000);
  assert.equal(basicDeduction2026(6_550_000), 670_000);
  assert.equal(basicDeduction2026(6_550_001), 620_000);
  assert.equal(basicDeduction2026(23_499_999), 620_000);
  assert.equal(basicDeduction2026(23_500_000), 620_000);
  assert.equal(basicDeduction2026(23_500_001), 480_000);
  assert.equal(basicDeduction2026(23_999_999), 480_000);
  assert.equal(basicDeduction2026(24_000_000), 480_000);
  assert.equal(basicDeduction2026(24_000_001), 320_000);
  assert.equal(basicDeduction2026(24_499_999), 320_000);
  assert.equal(basicDeduction2026(24_500_000), 320_000);
  assert.equal(basicDeduction2026(24_500_001), 160_000);
  assert.equal(basicDeduction2026(24_999_999), 160_000);
  assert.equal(basicDeduction2026(25_000_000), 160_000);
  assert.equal(basicDeduction2026(25_000_001), 0);
});

test('NTA No.1410 Reiwa 8 & 9 employment income deduction including Note 2 exact table', () => {
  assert.equal(salaryIncome2026(0).salaryIncome, 0);
  assert.equal(salaryIncome2026(740_999).salaryIncome, 0);
  assert.equal(salaryIncome2026(741_000).salaryIncome, 1_000);
  assert.equal(salaryIncome2026(2_191_000).salaryIncome, 1_451_000);
  assert.equal(salaryIncome2026(2_193_000).salaryIncome, 1_453_000);
  // Note 2 exact boundary: 2,199,999 -> salaryIncome 1,456,000 (not 1,459,999)
  assert.equal(salaryIncome2026(2_199_999).salaryIncome, 1_456_000);
  assert.equal(salaryIncome2026(2_199_999).usesAnnexTable5Approximation, false);
  assert.equal(salaryIncomeDeduction2026(2_200_000), 740_000);
  assert.equal(salaryIncome2026(4_800_000).usesAnnexTable5Approximation, true);
  assert.equal(salaryIncomeDeduction2026(4_800_000), 1_400_000);
  assert.equal(salaryIncome2026(6_600_000).usesAnnexTable5Approximation, false);
  assert.equal(salaryIncomeDeduction2026(6_600_000), 1_760_000);
  assert.equal(salaryIncomeDeduction2026(8_500_000), 1_950_000);
  assert.equal(salaryIncomeDeduction2026(12_000_000), 1_950_000);
});

test('NTA No.2260 income tax + 2.1% surtax + 100-yen statutory payable rounding', () => {
  const res = nationalIncomeTax2026(7_000_999);
  assert.equal(res.taxable, 7_000_000);
  assert.equal(res.baseTax, 974_000);
  assert.equal(res.surtax, 20_454);
  assert.equal(res.totalBefore100Rounding, 994_454);
  assert.equal(res.total, 994_400);
  assert.equal(res.marginalRate, 0.23);
});

test('NTA No.5759 SME corporate tax + 10.3% local corporate + 4% defense surtax statutory rounding', () => {
  // Statutory edge case: 5,001,000 -> corp raw 750,150 -> payable 750,100; local base 750,000 -> 77,250 -> payable 77,200; total 827,300
  const edge = smeCorporateNationalTax2026(5_001_000);
  assert.equal(edge.corporateTax, 750_100);
  assert.equal(edge.localCorporateTaxBase, 750_000);
  assert.equal(edge.localCorporateTax, 77_200);
  assert.equal(edge.defenseCorporateTax, 0);
  assert.equal(edge.total, 827_300);

  // At 30,000,000 taxable profit: corp raw 6,304,000 -> payable 6,304,000;
  // local base 6,304,000 * 10.3% = 649,312 -> payable 649,300;
  // defense base 1,304,000 * 4% = 52,160 -> payable 52,100; total 7,005,400
  const high = smeCorporateNationalTax2026(30_000_000);
  assert.equal(high.corporateTax, 6_304_000);
  assert.equal(high.localCorporateTax, 649_300);
  assert.equal(high.defenseCorporateTax, 52_100);
  assert.equal(high.total, 7_005_400);

  assert.equal(smeCorporateNationalTax2026(-500_000).total, 0);
  assert.throws(() => smeCorporateNationalTax2026(5_000_000, { fiscalYearMonths: 6 }));
  assert.throws(() => smeCorporateNationalTax2026(30_000_000, { fiscalYearStartDate: '2026-03-31' }));
  assert.throws(() => smeCorporateNationalTax2026(30_000_000, { fiscalYearStartDate: '2026-02-30' }));
  assert.equal(smeCorporateNationalTax2026(30_000_000, { fiscalYearStartDate: '2026-04-01' }).defenseCorporateTax, 52_100);
});

test('YUIUNI pricing bands match pricing.ts canonical schedule including 5M simple return and 10M corporate cutoff', () => {
  const b5 = yuiuniPublishedBand(5_000_000);
  assert.equal(b5.soleSimpleReturnEligibleRange, true);
  assert.equal(b5.soleSimpleReturnStart, 33_000);
  assert.equal(b5.soleUsesCorporateScheduleForOneOff, false);

  const b5plus = yuiuniPublishedBand(5_000_001);
  assert.equal(b5plus.soleSimpleReturnEligibleRange, false);
  assert.equal(b5plus.soleSimpleReturnStart, null);
  assert.equal(b5plus.soleOneOffBooksReadyStart, 84_000);
  assert.equal(b5plus.soleOneOffBooksIncludedStart, 168_000);

  const b10 = yuiuniPublishedBand(10_000_000);
  assert.equal(b10.soleUsesCorporateScheduleForOneOff, false);

  const b10plus = yuiuniPublishedBand(10_000_001);
  assert.equal(b10plus.soleUsesCorporateScheduleForOneOff, true);
  assert.equal(b10plus.corpStandalone, 150_000);
  assert.equal(b10plus.corpMonthlyAnnualTotal, 240_000);

  const b30 = yuiuniPublishedBand(30_000_000);
  assert.equal(b30.corpStandalone, 360_000);
  assert.equal(b30.corpMonthlyAnnualTotal, 360_000);

  const b60 = yuiuniPublishedBand(60_000_000);
  assert.equal(b60.corpStandalone, null);
  assert.equal(b60.corpMonthlyAnnualTotal, 580_000);

  const b500 = yuiuniPublishedBand(500_000_000);
  assert.equal(b500.corpMonthlyAnnualTotal, null);
});

test('accounting fees enter each tax base once, same-scope & period gate enforced, and per-year VAT check avoids false positives', () => {
  const base = {
    annualTurnover: 15_000_000,
    profitBeforeOwnerPayAndFees: 9_240_000,
    blueReturnDeduction: 650_000,
    officerSalary: 4_800_000,
    soleSocialInsurance: 1_100_000,
    soleLocalTaxEstimate: 950_000,
    corpSocialInsuranceEmployee: 720_000,
    corpSocialInsuranceEmployer: 740_000,
    corpLocalTaxEstimate: 620_000,
    soleAccountingFee: 240_000,
    corpAccountingFee: 240_000,
    soleFeeMonths: 12,
    corpFeeMonths: 12,
    sameScopeFees: false,
    invoiceStatus: 'unknown',
    base2025Status: 'unknown',
    base2026Status: 'unknown',
  };

  const unchecked = compareSoleVsCorp2026(base);
  assert.equal(unchecked.comparison.feeComparable, false);
  assert.equal(unchecked.comparison.feeDifferenceCorpMinusSole, null);
  assert.equal(unchecked.comparison.includedItemsDifferenceCorpMinusSole, null);
  // Accounting fees deducted ONCE from each tax base
  assert.equal(unchecked.sole.profitAfterFees, 9_000_000);
  assert.equal(unchecked.corp.corpProfitBeforeTax, 9_240_000 - 4_800_000 - 740_000 - 240_000);
  // Unknown never assumes eligible
  assert.equal(unchecked.consumptionTaxCheck.sole2027Rule30Status, 'pending_confirmation');
  assert.equal(unchecked.consumptionTaxCheck.sole2028Rule30Status, 'pending_confirmation');

  // Higher corp accounting fee MUST reduce corporate national tax
  const highCorpFee = compareSoleVsCorp2026({ ...base, corpAccountingFee: 1_000_000, sameScopeFees: true });
  assert.ok(highCorpFee.corp.corpNationalTax.total < unchecked.corp.corpNationalTax.total);
  assert.equal(highCorpFee.comparison.feeDifferenceCorpMinusSole, 760_000);

  // Mismatched months blocks fee comparison even if sameScopeFees is true
  const mismatchMonths = compareSoleVsCorp2026({ ...base, soleFeeMonths: 6, corpFeeMonths: 12, sameScopeFees: true });
  assert.equal(mismatchMonths.comparison.feeComparable, false);
  assert.equal(mismatchMonths.comparison.includedItemsDifferenceCorpMinusSole, null);

  // Per-year 2027 vs 2028 base period split
  const splitYears = compareSoleVsCorp2026({
    ...base,
    invoiceStatus: 'registered_from_exempt',
    base2025Status: 'lte_10m',
    base2026Status: 'gt_10m',
  });
  assert.equal(splitYears.consumptionTaxCheck.sole2027Rule30Status, 'candidate_verify_exclusions');
  assert.equal(splitYears.consumptionTaxCheck.sole2028Rule30Status, 'ineligible_base_over_10m');
});

test('sole-vs-corp-checklist.csv obeys 5-column RFC-4180 quoting and row-aligned formula references', () => {
  const raw = readFileSync(new URL('./sole-vs-corp-checklist.csv', import.meta.url), 'utf8').trim();
  const rows = [];
  for (const line of raw.split('\n')) {
    const cols = [];
    let cur = '';
    let inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (inQ) {
        if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
        else if (ch === '"') inQ = false;
        else cur += ch;
      } else if (ch === '"') {
        inQ = true;
      } else if (ch === ',') {
        cols.push(cur); cur = '';
      } else {
        cur += ch;
      }
    }
    assert.equal(inQ, false, `Unclosed quote in line: ${line}`);
    cols.push(cur);
    rows.push(cols);
  }
  assert.equal(rows.length, 20);
  for (const row of rows) assert.equal(row.length, 5);
  assert.equal(rows[10][2], '=C7+C8+C9+C10');
  assert.equal(rows[10][3], '=D7+D8+D9+D10');
  assert.equal(rows[17][2], '=C11+C17');
  assert.equal(rows[17][3], '=D11+D17');
  assert.equal(rows[18][2], '=IF(AND(C16="YES",D16="YES"),D18-C18,"同条件を確認後に表示")');
});

test('rejects invalid inputs', () => {
  assert.throws(() => basicDeduction2026(-1));
  assert.throws(() => salaryIncomeDeduction2026(1.5));
  assert.throws(() => nationalIncomeTax2026(NaN));
  assert.throws(() => compareSoleVsCorp2026({
    annualTurnover: 15_000_000,
    profitBeforeOwnerPayAndFees: 9_000_000,
    blueReturnDeduction: 300_000,
    officerSalary: 4_800_000,
    soleSocialInsurance: 0,
    soleLocalTaxEstimate: 0,
    corpSocialInsuranceEmployee: 0,
    corpSocialInsuranceEmployer: 0,
    corpLocalTaxEstimate: 0,
    soleAccountingFee: 0,
    corpAccountingFee: 0,
    sameScopeFees: true,
  }));
});
