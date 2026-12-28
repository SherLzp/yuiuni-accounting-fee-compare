import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  corporateNationalTax2026,
  yuiuniDeficitBand,
  simulateDeficitLossCarryforward2026,
  statutoryCarryforwardYearsForOrigin,
  fiscalYearEndDate12m,
} from './deficit-loss.mjs';
import { smeCorporateNationalTax2026 } from './sole-vs-corp.mjs';

test('bundled calculators agree on 2026-04-01 (15%) and 2027-04-01 (statutory 19%) and both reject Feb 29 start', () => {
  assert.equal(
    smeCorporateNationalTax2026(3_000_000, { fiscalYearStartDate: '2026-04-01' }).total,
    corporateNationalTax2026(3_000_000, { corpType: 'sme_general', fiscalYearStartDate: '2026-04-01' }).total,
  );
  assert.equal(
    smeCorporateNationalTax2026(3_000_000, { fiscalYearStartDate: '2027-04-01' }).total,
    628_700,
  );
  assert.equal(
    smeCorporateNationalTax2026(3_000_000, { fiscalYearStartDate: '2027-04-01' }).total,
    corporateNationalTax2026(3_000_000, { corpType: 'sme_general', fiscalYearStartDate: '2027-04-01' }).total,
  );
  assert.throws(() => smeCorporateNationalTax2026(3_000_000, { fiscalYearStartDate: '2028-02-29' }));
});

test('corporateNationalTax2026 enforces >= 2026-04-01, 12m scope, rejects Feb 29 start, effective-dated 15%->19% rate, and 適用除外事業者 19%', () => {
  assert.throws(() => corporateNationalTax2026(10_000_000, { fiscalYearStartDate: '2026-03-31' }));
  assert.throws(() => corporateNationalTax2026(10_000_000, { fiscalYearStartDate: '2026-02-30' }));
  assert.throws(() => corporateNationalTax2026(10_000_000, { fiscalYearStartDate: '2028-02-29' }));
  assert.throws(() => corporateNationalTax2026(10_000_000, { fiscalYearMonths: 6 }));

  // SME general starting 2026-04-01 (<= 2027-03-31): 15% on <= 8M -> 3M = 450,000 + 46,300 = 496,300
  const sme2026 = corporateNationalTax2026(3_000_000, { corpType: 'sme_general', fiscalYearStartDate: '2026-04-01' });
  assert.equal(sme2026.lowBracketRate, 0.15);
  assert.equal(sme2026.isHypotheticalExtension, false);
  assert.equal(sme2026.total, 496_300);

  // SME general starting 2027-04-01 (default statutory law): 19% on <= 8M -> 3M = 570,000 + 58,700 = 628,700
  const sme2027Stat = corporateNationalTax2026(3_000_000, { corpType: 'sme_general', fiscalYearStartDate: '2027-04-01' });
  assert.equal(sme2027Stat.lowBracketRate, 0.19);
  assert.equal(sme2027Stat.isHypotheticalExtension, false);
  assert.equal(sme2027Stat.corporateTax, 570_000);
  assert.equal(sme2027Stat.localCorporateTax, 58_700);
  assert.equal(sme2027Stat.total, 628_700);

  // SME general starting 2027-04-01 with explicit hypothetical frozen 15% policy
  const sme2027Hyp = corporateNationalTax2026(3_000_000, {
    corpType: 'sme_general',
    fiscalYearStartDate: '2027-04-01',
    smeLowRatePolicy: 'hypothetical_frozen_15',
  });
  assert.equal(sme2027Hyp.lowBracketRate, 0.15);
  assert.equal(sme2027Hyp.isHypotheticalExtension, true);
  assert.equal(sme2027Hyp.total, 496_300);

  // 適用除外事業者 (sme_excluded_business): 19% even in 2026-04-01!
  const excl2026 = corporateNationalTax2026(3_000_000, {
    corpType: 'sme_excluded_business',
    fiscalYearStartDate: '2026-04-01',
    smeLowRatePolicy: 'hypothetical_frozen_15',
  });
  assert.equal(excl2026.lowBracketRate, 0.19);
  assert.equal(excl2026.isHypotheticalExtension, false);
  assert.equal(excl2026.total, 628_700);

  // SME 30M in 2027-04-01 statutory 19% + 23.2% + 10.3% + 4% defense
  const sme30m2027 = corporateNationalTax2026(30_000_000, { corpType: 'sme_general', fiscalYearStartDate: '2027-04-01' });
  assert.equal(sme30m2027.corporateTax, 6_624_000);
  assert.equal(sme30m2027.localCorporateTax, 682_200);
  assert.equal(sme30m2027.defenseCorporateTax, 64_900);
  assert.equal(sme30m2027.total, 7_371_100);

  // Non-SME flat 23.2%
  const large3m = corporateNationalTax2026(3_000_000, { corpType: 'non_sme_50pct' });
  assert.equal(large3m.corporateTax, 696_000);
  assert.equal(large3m.localCorporateTax, 71_600);
  assert.equal(large3m.total, 767_600);
});

test('simulateDeficitLossCarryforward2026 statutory default (19% from 2027-04-01) vs hypothetical 15% extension', () => {
  const baseInput = {
    fiscalYearStartDate: '2026-04-01',
    corpType: 'sme_general',
    companyStatus: 'active_deficit',
    annualTurnover: 12_000_000,
    annualIncomes: [-4_500_000, 3_000_000, 6_000_000, 9_000_000, 10_000_000],
    perCapitaLocalTaxAnnual: 70_000,
    quoteAMonths: 12,
    quoteAFee: 150_000,
    quoteBMonths: 12,
    quoteBFee: 360_000,
    sameScopeFees: false,
  };

  // Current statutory law: FY2 (2027-04-01) saved 628,700 + FY3 (2028-04-01) saved 314,400 = 943,100
  const statOut = simulateDeficitLossCarryforward2026(baseInput);
  assert.equal(statOut.scope.usesHypotheticalFrozen15Rate, false);
  assert.equal(statOut.years[1].nationalTaxSaved, 628_700);
  assert.equal(statOut.years[2].taxWithoutCarryforward.total, 1_257_400);
  assert.equal(statOut.years[2].taxWithCarryforward.total, 943_000);
  assert.equal(statOut.years[2].nationalTaxSaved, 314_400);
  assert.equal(statOut.totals.totalNationalTaxSaved, 943_100);
  assert.equal(statOut.totals.totalPerCapitaLocalTax, 350_000);
  assert.equal(statOut.feeComparison.feeComparable, false);
  assert.equal(statOut.feeComparison.feeDifferenceBMinusA, null);

  // Explicit hypothetical frozen-15% extension: saved 496,300 + 248,200 = 744,500
  const hypOut = simulateDeficitLossCarryforward2026({ ...baseInput, smeLowRatePolicy: 'hypothetical_frozen_15' });
  assert.equal(hypOut.scope.usesHypotheticalFrozen15Rate, true);
  assert.ok(hypOut.eligibility.warnings.includes('hypothetical_frozen_15pct_rate_post_20270331'));
  assert.equal(hypOut.totals.totalNationalTaxSaved, 744_500);
});

test('historical loss carryforward regime is strictly derived/validated against actual origin date (P1-1)', () => {
  assert.equal(statutoryCarryforwardYearsForOrigin('2017-04-01'), 9);
  assert.equal(statutoryCarryforwardYearsForOrigin('2018-03-31'), 9);
  assert.equal(statutoryCarryforwardYearsForOrigin('2018-04-01'), 10);

  // Reject unlawful 10-year regime on 2016-04-01 origin (2026-04-01 - 10y)
  assert.throws(() =>
    simulateDeficitLossCarryforward2026({
      fiscalYearStartDate: '2026-04-01',
      priorLosses: [{ originYearIndex: -10, amount: 2_000_000, carryforwardYears: 10 }],
      annualIncomes: [3_000_000],
    }),
  );

  // Legally valid 9-year boundary: start 2026-04-01 -> origin -10 (2016-04-01) already expired (10 > 9);
  // origin -9 (2017-04-01) usable in FY1 (9 <= 9), remaining expires in FY2 (10 > 9)!
  const nineYr = simulateDeficitLossCarryforward2026({
    fiscalYearStartDate: '2026-04-01',
    corpType: 'non_sme_50pct',
    priorLosses: [
      { originYearIndex: -10, amount: 500_000 }, // 2016-04-01 -> 9yr -> expired in 2026-04-01
      { originYearIndex: -9, amount: 2_000_000 }, // 2017-04-01 -> 9yr -> usable in 2026, expires in 2027
      { originYearIndex: -2, amount: 3_000_000 }, // 2024-04-01 -> 10yr
    ],
    annualIncomes: [3_000_000, 4_000_000],
  });
  assert.equal(nineYr.years[0].expiredLoss, 500_000);
  assert.equal(nineYr.years[0].appliedLoss, 1_500_000);
  assert.equal(nineYr.years[1].expiredLoss, 500_000);
  assert.equal(nineYr.years[1].appliedLoss, 2_000_000);
  assert.equal(nineYr.years[1].endingCarryforwardBalance, 1_000_000);

  // Legally valid 10-year boundary: start 2028-04-01 -> origin -10 (2018-04-01, first day of 10yr regime!)
  // Usable in 2028-04-01 (diff=10 <= 10), expires in 2029-04-01 (diff=11 > 10)
  const tenYr = simulateDeficitLossCarryforward2026({
    fiscalYearStartDate: '2028-04-01',
    corpType: 'non_sme_50pct',
    priorLosses: [{ originYearIndex: -10, amount: 2_000_000 }],
    annualIncomes: [3_000_000, 4_000_000],
  });
  assert.equal(tenYr.years[0].expiredLoss, 0);
  assert.equal(tenYr.years[0].appliedLoss, 1_500_000);
  assert.equal(tenYr.years[1].expiredLoss, 500_000);
  assert.equal(tenYr.years[1].appliedLoss, 0);
});

test('specific-control rule forfeits only losses from business years BEFORE applicable year, preserving new FY+ losses (P1-2)', () => {
  const out = simulateDeficitLossCarryforward2026({
    fiscalYearStartDate: '2026-04-01',
    corpType: 'sme_general',
    controlChangeApplicableYear: 2, // FY2 is applicable year -> FY1 loss forfeited, new FY2 loss preserved!
    annualIncomes: [-4_000_000, -1_500_000, 2_000_000],
  });
  assert.equal(out.years[0].newLossAdded, 4_000_000);
  assert.equal(out.years[1].forfeitedByControlChange, 4_000_000);
  assert.equal(out.years[1].newLossAdded, 1_500_000);
  assert.equal(out.years[2].appliedLoss, 1_500_000);
  assert.equal(out.totals.totalForfeitedByControlChange, 4_000_000);
});

test('2 consecutive late filings revokes blue status from FY2 onward while keeping FY1 blue loss under continuous filing', () => {
  const out = simulateDeficitLossCarryforward2026({
    fiscalYearStartDate: '2026-04-01',
    corpType: 'sme_general',
    consecutiveLateFilings: 2,
    annualIncomes: [-2_000_000, -1_500_000, 4_000_000],
  });
  assert.equal(out.years[0].newLossAdded, 2_000_000);
  assert.equal(out.years[1].newLossAdded, 0);
  assert.equal(out.years[1].newLossDisallowed, 1_500_000);
  assert.equal(out.years[2].appliedLoss, 2_000_000);
  assert.ok(out.eligibility.warnings.includes('two_consecutive_late_revocation_from_fy2'));
});

test('No.5763 carryback checks timely return, prior blue continuity, and non-SME FY end date vs 2028-03-31 (P1-3)', () => {
  assert.equal(fiscalYearEndDate12m('2026-04-01'), '2027-03-31');
  assert.equal(fiscalYearEndDate12m('2027-04-01'), '2028-03-31');
  assert.equal(fiscalYearEndDate12m('2028-04-01'), '2029-03-31');

  // 1 late filing disqualifies ordinary carryback
  const late = simulateDeficitLossCarryforward2026({
    corpType: 'sme_general',
    priorYearBlueStatus: 'paid_tax_blue_continuous',
    consecutiveLateFilings: 1,
    annualIncomes: [-1_000_000, 2_000_000],
  });
  assert.equal(late.eligibility.carrybackStatus, 'ineligible_late_loss_year_return');

  // Unverified prior blue continuity is withheld
  const unv = simulateDeficitLossCarryforward2026({
    corpType: 'sme_general',
    priorYearBlueStatus: 'paid_tax_unverified_blue',
    annualIncomes: [-1_000_000, 2_000_000],
  });
  assert.equal(unv.eligibility.carrybackStatus, 'unverified_prior_blue_continuity');

  // Confirmed prior blue + timely return -> candidate requiring simultaneous claim
  const cand = simulateDeficitLossCarryforward2026({
    corpType: 'sme_general',
    priorYearBlueStatus: 'paid_tax_blue_continuous',
    annualIncomes: [-1_000_000, 2_000_000],
  });
  assert.equal(cand.eligibility.carrybackStatus, 'candidate_requires_simultaneous_claim');

  // Non-SME FY ending 2028-03-31 -> suspended; FY starting 2028-04-01 (ending 2029-03-31) -> post-suspension verify
  const nonSmeSusp = simulateDeficitLossCarryforward2026({
    fiscalYearStartDate: '2027-04-01',
    corpType: 'non_sme_50pct',
    priorYearBlueStatus: 'paid_tax_blue_continuous',
    annualIncomes: [-1_000_000, 2_000_000],
  });
  assert.equal(nonSmeSusp.eligibility.carrybackStatus, 'suspended_non_sme_through_20280331');

  const nonSmePost = simulateDeficitLossCarryforward2026({
    fiscalYearStartDate: '2028-04-01',
    corpType: 'non_sme_50pct',
    priorYearBlueStatus: 'paid_tax_blue_continuous',
    annualIncomes: [-1_000_000, 2_000_000],
  });
  assert.equal(nonSmePost.eligibility.carrybackStatus, 'non_sme_post_suspension_verify_legislation');
});

test('disqualifying blockers zero out carryforward and dormant status rejects nonzero turnover (P1-7)', () => {
  for (const override of [
    { blueReturnApprovedAtLoss: false },
    { continuousFiling: false },
    { booksRetained10Yr: false },
  ]) {
    const out = simulateDeficitLossCarryforward2026({
      annualIncomes: [-4_000_000, 4_000_000],
      ...override,
    });
    assert.equal(out.totals.totalAppliedLoss, 0);
    assert.equal(out.totals.totalNationalTaxSaved, 0);
  }

  assert.throws(() => yuiuniDeficitBand(12_000_000, 'dormant_zero_ops'));
  assert.throws(() =>
    simulateDeficitLossCarryforward2026({
      companyStatus: 'dormant_zero_ops',
      annualTurnover: 12_000_000,
      annualIncomes: [-1_000_000],
    }),
  );
  const dormant = yuiuniDeficitBand(0, 'dormant_zero_ops');
  assert.equal(dormant.dormantAnnualFee, 40_000);
  assert.equal(dormant.vatFilingIncluded, false);
  assert.equal(dormant.dormantVatNoteRequired, true);
});

test('same-scope fee gate requires BOTH matching billed months and sameScopeFees === true', () => {
  const mismatched = simulateDeficitLossCarryforward2026({
    annualIncomes: [-1_000_000],
    quoteAMonths: 12,
    quoteAFee: 150_000,
    quoteBMonths: 6,
    quoteBFee: 180_000,
    sameScopeFees: true,
  });
  assert.equal(mismatched.feeComparison.feeComparable, false);
  assert.equal(mismatched.feeComparison.feeDifferenceBMinusA, null);

  const matched = simulateDeficitLossCarryforward2026({
    annualIncomes: [-1_000_000],
    quoteAMonths: 12,
    quoteAFee: 150_000,
    quoteBMonths: 12,
    quoteBFee: 360_000,
    sameScopeFees: true,
  });
  assert.equal(matched.feeComparison.feeComparable, true);
  assert.equal(matched.feeComparison.feeDifferenceBMinusA, 210_000);
});

test('deficit-loss-checklist.csv has valid 5-column RFC-4180 rows, FY2 loss accumulation, and guarded same-scope formula (P1-5)', () => {
  const raw = fs.readFileSync(new URL('./deficit-loss-checklist.csv', import.meta.url), 'utf8').trim();
  const lines = raw.split(/\r?\n/);
  assert.equal(lines.length, 22);

  function parseCsvRow(line) {
    const out = [];
    let cur = '';
    let inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (inQ) {
        if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
        else if (ch === '"') inQ = false;
        else cur += ch;
      } else {
        if (ch === '"') inQ = true;
        else if (ch === ',') { out.push(cur); cur = ''; }
        else cur += ch;
      }
    }
    assert.equal(inQ, false, `Unclosed quote in row: ${line}`);
    out.push(cur);
    return out;
  }

  for (let i = 0; i < lines.length; i++) {
    const cols = parseCsvRow(lines[i]);
    assert.equal(cols.length, 5, `Row ${i + 1} expected 5 columns, got ${cols.length}`);
  }
  // Row 6 (index 5) must accumulate FY2 deficits (IF(C3<0,-C3,0))
  const fy2BalRow = parseCsvRow(lines[5]);
  assert.match(fy2BalRow[2], /IF\(C3<0,-C3,0\)/);
  // Row 21 (index 20) must gate fee difference on C19="YES" and D19="YES"
  const diffRow = parseCsvRow(lines[20]);
  assert.match(diffRow[2], /IF\(AND\(C19="YES",D19="YES"\),D20-C20,/);
});
