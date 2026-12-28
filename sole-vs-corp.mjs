// Pure offline 2026 (Reiwa 8) national-tax & 3-axis sole-proprietor vs incorporation model.
// Scope: Full 12-month fiscal year starting on or after 2026-04-01 for an eligible SME corporation
// (capital <= JPY 100M, no 100% large-corp control, not excluded business, taxable income <= JPY 1B),
// without tax credits or interim tax payments. Mechanical estimate only; not formal tax advice.
//
// Statutory references verified 2026-12-27 against NTA [令和8年4月1日現在法令等]:
// - No.1199 Basic deduction (Reiwa 8 & 9, enforced 2026-12-01)
// - No.1410 Employment income deduction (Reiwa 8 & 9, enforced 2026-12-01; Note 2 exact table implemented;
//   2.2M..6.6M uses quick formula approximation instead of statutory Annex Table 5 4,000-yen steps)
// - No.2260 Income tax progressive brackets + 2.1% reconstruction/defense surtax (1,000-yen taxable floor, 100-yen payable floor)
// - No.2072 Blue return special deduction (650k / 550k / 100k / 0 for Reiwa 8)
// - No.5759 SME corporate tax (15% up to 8M / 23.2% over 8M, 100-yen payable floor)
//   + Local corporate tax (10.3% on 1,000-yen floored base, 100-yen payable floor)
//   + Defense special corporate tax (4% on 1,000-yen floored base exceeding 5M, 100-yen payable floor; FY starting >= 2026-04-01)
// - YUIUNI pricing bands synced verbatim with proenter-site/app/content/pricing.ts (updated 2026-12-21, JPY excl. tax).

const MAX_JPY = 1_000_000_000;
const VALID_INVOICE_STATUS = new Set(['unknown', 'registered_from_exempt', 'required_for_new_corp', 'not_registered']);
const VALID_BASE_STATUS = new Set(['unknown', 'lte_10m', 'gt_10m']);

function assertInt(value, name, min = 0, max = MAX_JPY) {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new RangeError(`Invalid ${name}: expected integer in [${min}, ${max}]`);
  }
}

export function basicDeduction2026(totalIncome) {
  assertInt(totalIncome, 'totalIncome');
  if (totalIncome <= 4_890_000) return 1_040_000;
  if (totalIncome <= 6_550_000) return 670_000;
  if (totalIncome <= 23_500_000) return 620_000;
  if (totalIncome <= 24_000_000) return 480_000;
  if (totalIncome <= 24_500_000) return 320_000;
  if (totalIncome <= 25_000_000) return 160_000;
  return 0;
}

export function salaryIncome2026(salary) {
  assertInt(salary, 'salary');
  // NTA No.1410 Note 2 exact table for 691,000 <= salary < 2,200,000
  if (salary < 741_000) {
    return { salaryIncome: 0, salaryDeduction: salary, usesAnnexTable5Approximation: false };
  }
  if (salary < 2_191_000) {
    const income = salary - 740_000;
    return { salaryIncome: income, salaryDeduction: 740_000, usesAnnexTable5Approximation: false };
  }
  if (salary < 2_193_000) {
    return { salaryIncome: 1_451_000, salaryDeduction: salary - 1_451_000, usesAnnexTable5Approximation: false };
  }
  if (salary < 2_196_000) {
    return { salaryIncome: 1_453_000, salaryDeduction: salary - 1_453_000, usesAnnexTable5Approximation: false };
  }
  if (salary < 2_200_000) {
    return { salaryIncome: 1_456_000, salaryDeduction: salary - 1_456_000, usesAnnexTable5Approximation: false };
  }
  if (salary === 2_200_000) {
    return { salaryIncome: 1_460_000, salaryDeduction: 740_000, usesAnnexTable5Approximation: true };
  }
  let deduction;
  if (salary <= 3_600_000) {
    deduction = Math.floor(salary * 0.3) + 80_000;
  } else if (salary <= 6_600_000) {
    deduction = Math.floor(salary * 0.2) + 440_000;
  } else if (salary <= 8_500_000) {
    deduction = Math.floor(salary * 0.1) + 1_100_000;
  } else {
    deduction = 1_950_000;
  }
  return {
    salaryIncome: Math.max(0, salary - deduction),
    salaryDeduction: deduction,
    usesAnnexTable5Approximation: salary < 6_600_000,
  };
}

export function salaryIncomeDeduction2026(salary) {
  return salaryIncome2026(salary).salaryDeduction;
}

export function nationalIncomeTax2026(taxableIncomeRaw) {
  assertInt(taxableIncomeRaw, 'taxableIncomeRaw');
  const taxable = Math.floor(taxableIncomeRaw / 1000) * 1000;
  if (taxable <= 0) {
    return { taxable: 0, baseTax: 0, surtax: 0, totalBefore100Rounding: 0, total: 0, marginalRate: 0 };
  }

  let rate = 0.45;
  let deduction = 4_796_000;
  if (taxable <= 1_949_000) {
    rate = 0.05;
    deduction = 0;
  } else if (taxable <= 3_299_000) {
    rate = 0.10;
    deduction = 97_500;
  } else if (taxable <= 6_949_000) {
    rate = 0.20;
    deduction = 427_500;
  } else if (taxable <= 8_999_000) {
    rate = 0.23;
    deduction = 636_000;
  } else if (taxable <= 17_999_000) {
    rate = 0.33;
    deduction = 1_536_000;
  } else if (taxable <= 39_999_000) {
    rate = 0.40;
    deduction = 2_796_000;
  }

  const baseTax = Math.max(0, Math.floor(taxable * rate - deduction));
  const surtax = Math.floor(baseTax * 0.021);
  const totalBefore100Rounding = baseTax + surtax;
  const total = Math.floor(totalBefore100Rounding / 100) * 100;
  return { taxable, baseTax, surtax, totalBefore100Rounding, total, marginalRate: rate };
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function assertFiscalYearStartOnOrAfter20260401(fyStartDate) {
  if (typeof fyStartDate !== 'string' || !ISO_DATE_RE.test(fyStartDate)) {
    throw new RangeError('Invalid fiscalYearStartDate: expected YYYY-MM-DD');
  }
  const [y, m, d] = fyStartDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
    throw new RangeError('Invalid calendar date for fiscalYearStartDate');
  }
  if (fyStartDate < '2026-04-01') {
    throw new RangeError('Only fiscal years starting on or after 2026-04-01 are supported (defense corporate tax scope)');
  }
  if (m === 2 && d === 29) {
    throw new RangeError('Feb 29 start dates are excluded for uniform 12-month fiscal year modeling; use a non-leap-day start date');
  }
}

export function smeCorporateNationalTax2026(profitRaw, { fiscalYearMonths = 12, fiscalYearStartDate = '2026-04-01' } = {}) {
  if (fiscalYearMonths !== 12) {
    throw new RangeError('Only full 12-month fiscal years starting on or after 2026-04-01 are supported');
  }
  assertFiscalYearStartOnOrAfter20260401(fiscalYearStartDate);
  if (!Number.isInteger(profitRaw) || profitRaw < -MAX_JPY || profitRaw > MAX_JPY) {
    throw new RangeError('Invalid profitRaw');
  }
  // Effective-dated statutory rate (NTA No.5759 & MOF c01.htm):
  // 15% special SME rate applies to FYs starting through 2027-03-31; statutory default is 19% from 2027-04-01.
  const lowBracketPctInt = fiscalYearStartDate <= '2027-03-31' ? 15 : 19;
  if (profitRaw <= 0) {
    return {
      taxable: 0,
      lowBracketRate: lowBracketPctInt / 100,
      corporateTaxRaw: 0,
      corporateTax: 0,
      localCorporateTaxBase: 0,
      localCorporateTax: 0,
      defenseTaxBase: 0,
      defenseCorporateTax: 0,
      total: 0,
    };
  }
  const taxable = Math.floor(profitRaw / 1000) * 1000;
  const lowPart = Math.min(taxable, 8_000_000);
  const highPart = Math.max(0, taxable - 8_000_000);
  const corporateTaxRaw = Math.floor((lowPart * lowBracketPctInt) / 100) + Math.floor((highPart * 232) / 1000);
  const corporateTax = Math.floor(corporateTaxRaw / 100) * 100;

  const localCorporateTaxBase = Math.floor(corporateTaxRaw / 1000) * 1000;
  const localCorporateTax = Math.floor(Math.floor((localCorporateTaxBase * 103) / 1000) / 100) * 100;

  const defenseTaxBase = Math.floor(Math.max(0, corporateTaxRaw - 5_000_000) / 1000) * 1000;
  const defenseCorporateTax = Math.floor(Math.floor((defenseTaxBase * 4) / 100) / 100) * 100;

  return {
    taxable,
    lowBracketRate: lowBracketPctInt / 100,
    corporateTaxRaw,
    corporateTax,
    localCorporateTaxBase,
    localCorporateTax,
    defenseTaxBase,
    defenseCorporateTax,
    total: corporateTax + localCorporateTax + defenseCorporateTax,
  };
}

export function yuiuniPublishedBand(annualTurnoverJpy) {
  assertInt(annualTurnoverJpy, 'annualTurnoverJpy');
  if (annualTurnoverJpy <= 10_000_000) {
    return {
      bandCode: annualTurnoverJpy <= 5_000_000 ? 'up-to-5m' : 'over-5m-to-10m',
      soleSimpleReturnEligibleRange: annualTurnoverJpy <= 5_000_000,
      soleSimpleReturnStart: annualTurnoverJpy <= 5_000_000 ? 33_000 : null,
      soleUsesCorporateScheduleForOneOff: false,
      soleOneOffBooksReadyStart: 84_000,
      soleOneOffBooksIncludedStart: 168_000,
      soleVatAddOnSimplifiedStart: 23_000,
      soleVatAddOnStandardStart: 47_000,
      corpStandalone: 150_000,
      corpMonthly: 20_000,
      corpMonthlyAnnualTotal: 240_000,
      corpClosingExtra: 0,
      vatFilingIncludedInCorporateSchedule: true,
    };
  }
  if (annualTurnoverJpy <= 20_000_000) {
    return {
      bandCode: 'over-10m-to-20m',
      soleSimpleReturnEligibleRange: false,
      soleSimpleReturnStart: null,
      soleUsesCorporateScheduleForOneOff: true,
      soleOneOffBooksReadyStart: null,
      soleOneOffBooksIncludedStart: null,
      soleVatAddOnSimplifiedStart: 0,
      soleVatAddOnStandardStart: 0,
      corpStandalone: 150_000,
      corpMonthly: 20_000,
      corpMonthlyAnnualTotal: 240_000,
      corpClosingExtra: 0,
      vatFilingIncludedInCorporateSchedule: true,
    };
  }
  if (annualTurnoverJpy <= 50_000_000) {
    return {
      bandCode: 'over-20m-to-50m',
      soleSimpleReturnEligibleRange: false,
      soleSimpleReturnStart: null,
      soleUsesCorporateScheduleForOneOff: true,
      soleOneOffBooksReadyStart: null,
      soleOneOffBooksIncludedStart: null,
      soleVatAddOnSimplifiedStart: 0,
      soleVatAddOnStandardStart: 0,
      corpStandalone: 360_000,
      corpMonthly: 30_000,
      corpMonthlyAnnualTotal: 360_000,
      corpClosingExtra: 0,
      vatFilingIncludedInCorporateSchedule: true,
    };
  }
  if (annualTurnoverJpy <= 100_000_000) {
    return {
      bandCode: 'over-50m-to-100m',
      soleSimpleReturnEligibleRange: false,
      soleSimpleReturnStart: null,
      soleUsesCorporateScheduleForOneOff: true,
      soleOneOffBooksReadyStart: null,
      soleOneOffBooksIncludedStart: null,
      soleVatAddOnSimplifiedStart: 0,
      soleVatAddOnStandardStart: 0,
      corpStandalone: null,
      corpMonthly: 40_000,
      corpMonthlyAnnualTotal: 580_000,
      corpClosingExtra: 100_000,
      vatFilingIncludedInCorporateSchedule: true,
    };
  }
  if (annualTurnoverJpy <= 300_000_000) {
    return {
      bandCode: 'over-100m-to-300m',
      soleSimpleReturnEligibleRange: false,
      soleSimpleReturnStart: null,
      soleUsesCorporateScheduleForOneOff: true,
      soleOneOffBooksReadyStart: null,
      soleOneOffBooksIncludedStart: null,
      soleVatAddOnSimplifiedStart: 0,
      soleVatAddOnStandardStart: 0,
      corpStandalone: null,
      corpMonthly: 60_000,
      corpMonthlyAnnualTotal: 920_000,
      corpClosingExtra: 200_000,
      vatFilingIncludedInCorporateSchedule: true,
    };
  }
  if (annualTurnoverJpy < 500_000_000) {
    return {
      bandCode: 'over-300m-below-500m',
      soleSimpleReturnEligibleRange: false,
      soleSimpleReturnStart: null,
      soleUsesCorporateScheduleForOneOff: true,
      soleOneOffBooksReadyStart: null,
      soleOneOffBooksIncludedStart: null,
      soleVatAddOnSimplifiedStart: 0,
      soleVatAddOnStandardStart: 0,
      corpStandalone: null,
      corpMonthly: 100_000,
      corpMonthlyAnnualTotal: 1_500_000,
      corpClosingExtra: 300_000,
      vatFilingIncludedInCorporateSchedule: true,
    };
  }
  return {
    bandCode: '500m-and-over',
    soleSimpleReturnEligibleRange: false,
    soleSimpleReturnStart: null,
    soleUsesCorporateScheduleForOneOff: true,
    soleOneOffBooksReadyStart: null,
    soleOneOffBooksIncludedStart: null,
    soleVatAddOnSimplifiedStart: 0,
    soleVatAddOnStandardStart: 0,
    corpStandalone: null,
    corpMonthly: null,
    corpMonthlyAnnualTotal: null,
    corpClosingExtra: null,
    vatFilingIncludedInCorporateSchedule: true,
  };
}

function evaluate30PctYearStatus(invoiceStatus, baseStatus) {
  if (invoiceStatus === 'not_registered') return 'not_applicable_no_invoice';
  if (invoiceStatus === 'unknown' || baseStatus === 'unknown') return 'pending_confirmation';
  if (baseStatus === 'gt_10m') return 'ineligible_base_over_10m';
  if (invoiceStatus === 'registered_from_exempt') return 'candidate_verify_exclusions';
  return 'pending_confirmation';
}

export function compareSoleVsCorp2026(input) {
  const {
    annualTurnover,
    profitBeforeOwnerPayAndFees,
    blueReturnDeduction,
    officerSalary,
    soleSocialInsurance,
    soleLocalTaxEstimate,
    corpSocialInsuranceEmployee,
    corpSocialInsuranceEmployer,
    corpLocalTaxEstimate,
    soleAccountingFee,
    corpAccountingFee,
    soleFeeMonths = 12,
    corpFeeMonths = 12,
    sameScopeFees,
    invoiceStatus = 'unknown',
    base2025Status = 'unknown',
    base2026Status = 'unknown',
    fiscalYearMonths = 12,
    fiscalYearStartDate = '2026-04-01',
  } = input;

  assertInt(annualTurnover, 'annualTurnover');
  assertInt(profitBeforeOwnerPayAndFees, 'profitBeforeOwnerPayAndFees');
  if (![0, 100_000, 550_000, 650_000].includes(blueReturnDeduction)) {
    throw new RangeError('Invalid blueReturnDeduction');
  }
  assertInt(officerSalary, 'officerSalary');
  assertInt(soleSocialInsurance, 'soleSocialInsurance');
  assertInt(soleLocalTaxEstimate, 'soleLocalTaxEstimate');
  assertInt(corpSocialInsuranceEmployee, 'corpSocialInsuranceEmployee');
  assertInt(corpSocialInsuranceEmployer, 'corpSocialInsuranceEmployer');
  assertInt(corpLocalTaxEstimate, 'corpLocalTaxEstimate');
  assertInt(soleAccountingFee, 'soleAccountingFee');
  assertInt(corpAccountingFee, 'corpAccountingFee');
  assertInt(soleFeeMonths, 'soleFeeMonths', 1, 12);
  assertInt(corpFeeMonths, 'corpFeeMonths', 1, 12);
  if (fiscalYearMonths !== 12) {
    throw new RangeError('Only full 12-month fiscal years starting on or after 2026-04-01 are supported');
  }
  assertFiscalYearStartOnOrAfter20260401(fiscalYearStartDate);
  if (!VALID_INVOICE_STATUS.has(invoiceStatus)) throw new RangeError('Invalid invoiceStatus');
  if (!VALID_BASE_STATUS.has(base2025Status)) throw new RangeError('Invalid base2025Status');
  if (!VALID_BASE_STATUS.has(base2026Status)) throw new RangeError('Invalid base2026Status');

  // Axis 1 (Sole proprietor): accounting fee enters deductible business expenses ONCE before blue deduction
  const soleProfitAfterFees = profitBeforeOwnerPayAndFees - soleAccountingFee;
  const solePositiveProfit = Math.max(0, soleProfitAfterFees);
  const soleAppliedBlue = Math.min(solePositiveProfit, blueReturnDeduction);
  const soleTotalIncome = Math.max(0, solePositiveProfit - soleAppliedBlue);
  const soleBasicDeduction = basicDeduction2026(soleTotalIncome);
  const soleTaxableRaw = Math.max(0, soleTotalIncome - soleSocialInsurance - soleBasicDeduction);
  const soleNationalTax = nationalIncomeTax2026(soleTaxableRaw);
  const soleTaxAndSocialTotal = soleNationalTax.total + soleLocalTaxEstimate + soleSocialInsurance;
  const soleIncludedItemsTotal = soleTaxAndSocialTotal + soleAccountingFee;

  // Axis 1 & 2 (Corporation): officer salary + employer social insurance + corp accounting fee all enter corporate tax base ONCE
  const salaryCalc = salaryIncome2026(officerSalary);
  const officerTotalIncome = salaryCalc.salaryIncome;
  const officerBasicDeduction = basicDeduction2026(officerTotalIncome);
  const officerTaxableRaw = Math.max(0, officerTotalIncome - corpSocialInsuranceEmployee - officerBasicDeduction);
  const officerNationalTax = nationalIncomeTax2026(officerTaxableRaw);

  const corpProfitBeforeTax =
    profitBeforeOwnerPayAndFees - officerSalary - corpSocialInsuranceEmployer - corpAccountingFee;
  const corpNationalTax = smeCorporateNationalTax2026(corpProfitBeforeTax, { fiscalYearMonths, fiscalYearStartDate });
  const corpSocialTotal = corpSocialInsuranceEmployee + corpSocialInsuranceEmployer;
  const corpTaxAndSocialTotal =
    officerNationalTax.total + corpNationalTax.total + corpLocalTaxEstimate + corpSocialTotal;
  const corpIncludedItemsTotal = corpTaxAndSocialTotal + corpAccountingFee;

  // Axis 3: strict same-scope & same-period gate (both scope checkbox AND matching 12-month fee period)
  const feeComparable = sameScopeFees === true && soleFeeMonths === corpFeeMonths;
  const feeDifference = feeComparable ? corpAccountingFee - soleAccountingFee : null;
  const combinedDifference = feeComparable ? corpIncludedItemsTotal - soleIncludedItemsTotal : null;

  // Axis 3b: Per-year 2027/2028 consumption-tax status (never infer eligibility from 'unknown')
  const sole2027Rule30Status = evaluate30PctYearStatus(invoiceStatus, base2025Status);
  const sole2028Rule30Status = evaluate30PctYearStatus(invoiceStatus, base2026Status);

  return {
    sole: {
      profitAfterFees: soleProfitAfterFees,
      inDeficit: soleProfitAfterFees < 0,
      appliedBlueDeduction: soleAppliedBlue,
      totalIncome: soleTotalIncome,
      basicDeduction: soleBasicDeduction,
      nationalIncomeTax: soleNationalTax,
      localTaxEstimate: soleLocalTaxEstimate,
      socialInsurance: soleSocialInsurance,
      taxAndSocialTotal: soleTaxAndSocialTotal,
      accountingFee: soleAccountingFee,
      includedItemsTotal: soleIncludedItemsTotal,
    },
    corp: {
      salaryDeduction: salaryCalc.salaryDeduction,
      officerTotalIncome,
      officerBasicDeduction,
      officerNationalTax,
      corpProfitBeforeTax,
      corpInDeficit: corpProfitBeforeTax < 0,
      corpNationalTax,
      localTaxEstimate: corpLocalTaxEstimate,
      socialInsuranceEmployee: corpSocialInsuranceEmployee,
      socialInsuranceEmployer: corpSocialInsuranceEmployer,
      socialInsuranceTotal: corpSocialTotal,
      taxAndSocialTotal: corpTaxAndSocialTotal,
      accountingFee: corpAccountingFee,
      includedItemsTotal: corpIncludedItemsTotal,
      usesAnnexTable5Approximation: salaryCalc.usesAnnexTable5Approximation,
    },
    comparison: {
      taxAndSocialDifferenceCorpMinusSole: corpTaxAndSocialTotal - soleTaxAndSocialTotal,
      feeComparable,
      feeDifferenceCorpMinusSole: feeDifference,
      includedItemsDifferenceCorpMinusSole: combinedDifference,
    },
    consumptionTaxCheck: {
      invoiceStatus,
      base2025Status,
      base2026Status,
      sole2027Rule30Status,
      sole2028Rule30Status,
    },
    yuiuniBand: yuiuniPublishedBand(annualTurnover),
  };
}
