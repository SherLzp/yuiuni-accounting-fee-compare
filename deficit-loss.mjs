// Pure offline 2026 (Reiwa 8) Japanese corporate blue-return 10-year loss carryforward
// & same-scope accounting fee comparison engine.
//
// Scope: Consecutive full 12-month fiscal years starting on or after 2026-04-01,
// taxable income <= JPY 1,000,000,000 (excludes >JPY 1B 17% SME rule), without
// tax credits, interim payments, group tax relief, or short-FY proration.
// Mechanical national-tax estimate only (corporate tax + local corporate tax 10.3%
// + defense special corporate tax 4% over JPY 5M base); municipal/prefectural
// income-based local taxes vary by municipality and are not auto-estimated.
// Per-capita inhabitant tax (均等割) is user-entered.
//
// Primary government sources verified live 2026-12-28 JST:
// - NTA No.5762 Blue-return loss carryforward (10 years for FY >= 2018-04-01; 9 years before;
//   SME 100% / non-SME 50%; continuous filing; No.5930 retention; specific-control rule
//   disallowing losses from years BEFORE the applicable year) [令和8年4月1日現在法令等]
// - NTA No.5763 Loss carryback refund (SMEs; requires continuous blue returns through prior FY,
//   timely loss-year return, and simultaneous refund claim; non-SME suspended through FYs ending 2028-03-31)
// - NTA No.5100 New-corp notifications (blue approval due day before earlier of 3-month date and FY1 end)
// - NTA No.5930 Statutory retention (from day after filing deadline: 7 years ordinary; 10 years for
//   blue-loss FY or qualifying white disaster-loss FY [9 years pre-H30.4.1]; R8.4.1+ related-party docs 7 years)
// - NTA No.5759 Corporate tax rates & MOF c01.htm (SME non-excluded <=8M: 15% special measure for FYs
//   starting through 2027-03-31, statutory 19% from 2027-04-01 unless extended; 適用除外事業者 19%;
//   over 8M & non-SME 23.2%)
// - Local Corporate Tax Act (地方法人税 10.3% on 1,000-yen floored base corporate tax, 100-yen floored)
// - NTA Defense Special Corporate Tax leaflet 0025004-109_1.pdf (4% over JPY 5M base for FYs starting >= 2026-04-01)
// - NTA Administrative Guideline 000703-3/01.htm (updated 令和8年6月30日): 2 consecutive late/non-filed FYs
//   revoke blue approval from the 2nd consecutive late/non-filed FY onward
// - MIC 150790_08.html & Tokyo Metropolitan Tax Bureau houjinji (per-capita inhabitant tax)
// - YUIUNI pricing bands synced with proenter-site/app/content/pricing.ts (active bands excl. tax + applicable VAT filing;
//   dormant 40,000 JPY excl. tax requires 0 operating turnover and separate pre-confirmed VAT handling if needed).

const MAX_JPY = 1_000_000_000;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const VALID_CORP_TYPES = new Set(['sme_general', 'sme_excluded_business', 'non_sme_50pct']);
const VALID_COMPANY_STATUS = new Set(['active_deficit', 'dormant_zero_ops']);
const VALID_RATE_POLICIES = new Set(['statutory_19_from_20270401', 'hypothetical_frozen_15']);
const VALID_PRIOR_BLUE_STATUS = new Set(['no_prior_tax', 'paid_tax_blue_continuous', 'paid_tax_unverified_blue']);

function assertInt(value, name, min = 0, max = MAX_JPY) {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new RangeError(`Invalid ${name}: expected integer in [${min}, ${max}]`);
  }
}

function parseIsoDateUtc(isoDate, label = 'date') {
  if (typeof isoDate !== 'string' || !ISO_DATE_RE.test(isoDate)) {
    throw new RangeError(`Invalid ${label}: expected YYYY-MM-DD`);
  }
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
    throw new RangeError(`Invalid calendar date for ${label}`);
  }
  return { y, m, d, dt };
}

function assertFiscalYearStartOnOrAfter20260401(fyStartDate) {
  const { m, d } = parseIsoDateUtc(fyStartDate, 'fiscalYearStartDate');
  if (fyStartDate < '2026-04-01') {
    throw new RangeError('Only fiscal years starting on or after 2026-04-01 are supported (defense corporate tax scope)');
  }
  if (m === 2 && d === 29) {
    throw new RangeError('Feb 29 start dates cannot form uniform consecutive 12-month fiscal years across non-leap years; use a non-leap-day start date (e.g. 03-01)');
  }
}

export function addYearsIso(isoDate, yearsToAdd) {
  const { y, m, d } = parseIsoDateUtc(isoDate, 'isoDate');
  const dt = new Date(Date.UTC(y + yearsToAdd, m - 1, d));
  if (dt.getUTCMonth() !== m - 1) {
    return `${String(y + yearsToAdd).padStart(4, '0')}-${String(m).padStart(2, '0')}-28`;
  }
  return dt.toISOString().slice(0, 10);
}

export function fiscalYearEndDate12m(fyStartDate) {
  const nextStart = addYearsIso(fyStartDate, 1);
  const { dt } = parseIsoDateUtc(nextStart, 'nextStart');
  dt.setUTCDate(dt.getUTCDate() - 1);
  return dt.toISOString().slice(0, 10);
}

export function statutoryCarryforwardYearsForOrigin(originFyStartDate) {
  parseIsoDateUtc(originFyStartDate, 'originFyStartDate');
  // NTA No.5762 Note 1: 10 years for FYs starting on/after 2018-04-01 (H30.4.1); 9 years before.
  return originFyStartDate >= '2018-04-01' ? 10 : 9;
}

export function resolveSmeLowBracketRate(corpType, fyStartDate, smeLowRatePolicy = 'statutory_19_from_20270401') {
  if (!VALID_CORP_TYPES.has(corpType)) throw new RangeError(`Invalid corpType: ${corpType}`);
  if (!VALID_RATE_POLICIES.has(smeLowRatePolicy)) throw new RangeError(`Invalid smeLowRatePolicy: ${smeLowRatePolicy}`);
  parseIsoDateUtc(fyStartDate, 'fyStartDate');
  if (corpType === 'non_sme_50pct') return { rate: 0.232, isHypotheticalExtension: false };
  if (corpType === 'sme_excluded_business') return { rate: 0.19, isHypotheticalExtension: false };
  // Eligible SME (not 適用除外事業者): MOF c01.htm / No.5759 special 15% applies to FYs starting through 2027-03-31
  if (fyStartDate <= '2027-03-31') return { rate: 0.15, isHypotheticalExtension: false };
  if (smeLowRatePolicy === 'hypothetical_frozen_15') {
    return { rate: 0.15, isHypotheticalExtension: true };
  }
  return { rate: 0.19, isHypotheticalExtension: false };
}

export function corporateNationalTax2026(
  taxableRaw,
  {
    corpType = 'sme_general',
    fiscalYearMonths = 12,
    fiscalYearStartDate = '2026-04-01',
    smeLowRatePolicy = 'statutory_19_from_20270401',
  } = {},
) {
  if (!VALID_CORP_TYPES.has(corpType)) throw new RangeError(`Invalid corpType: ${corpType}`);
  if (!VALID_RATE_POLICIES.has(smeLowRatePolicy)) throw new RangeError(`Invalid smeLowRatePolicy: ${smeLowRatePolicy}`);
  if (fiscalYearMonths !== 12) {
    throw new RangeError('Only full 12-month fiscal years starting on or after 2026-04-01 are supported');
  }
  assertFiscalYearStartOnOrAfter20260401(fiscalYearStartDate);
  if (!Number.isInteger(taxableRaw) || taxableRaw < -MAX_JPY || taxableRaw > MAX_JPY) {
    throw new RangeError('Invalid taxableRaw');
  }

  const { rate: lowBracketRate, isHypotheticalExtension } = resolveSmeLowBracketRate(
    corpType,
    fiscalYearStartDate,
    smeLowRatePolicy,
  );

  if (taxableRaw <= 0) {
    return {
      taxable: 0,
      lowBracketRate,
      isHypotheticalExtension,
      corporateTaxRaw: 0,
      corporateTax: 0,
      localCorporateTaxBase: 0,
      localCorporateTax: 0,
      defenseTaxBase: 0,
      defenseCorporateTax: 0,
      total: 0,
    };
  }

  const taxable = Math.floor(taxableRaw / 1000) * 1000;
  let corporateTaxRaw;
  if (corpType === 'non_sme_50pct') {
    corporateTaxRaw = Math.floor((taxable * 232) / 1000);
  } else {
    const lowPart = Math.min(taxable, 8_000_000);
    const highPart = Math.max(0, taxable - 8_000_000);
    const lowPctInt = Math.round(lowBracketRate * 100);
    corporateTaxRaw = Math.floor((lowPart * lowPctInt) / 100) + Math.floor((highPart * 232) / 1000);
  }

  const corporateTax = Math.floor(corporateTaxRaw / 100) * 100;
  const localCorporateTaxBase = Math.floor(corporateTaxRaw / 1000) * 1000;
  const localCorporateTax = Math.floor(Math.floor((localCorporateTaxBase * 103) / 1000) / 100) * 100;
  const defenseTaxBase = Math.floor(Math.max(0, corporateTaxRaw - 5_000_000) / 1000) * 1000;
  const defenseCorporateTax = Math.floor(Math.floor((defenseTaxBase * 4) / 100) / 100) * 100;

  return {
    taxable,
    lowBracketRate,
    isHypotheticalExtension,
    corporateTaxRaw,
    corporateTax,
    localCorporateTaxBase,
    localCorporateTax,
    defenseTaxBase,
    defenseCorporateTax,
    total: corporateTax + localCorporateTax + defenseCorporateTax,
  };
}

export function yuiuniDeficitBand(annualTurnoverJpy, companyStatus = 'active_deficit') {
  assertInt(annualTurnoverJpy, 'annualTurnoverJpy');
  if (!VALID_COMPANY_STATUS.has(companyStatus)) {
    throw new RangeError(`Invalid companyStatus: ${companyStatus}`);
  }
  if (companyStatus === 'dormant_zero_ops') {
    if (annualTurnoverJpy > 0) {
      throw new RangeError('Dormant zero-operations filing requires 0 annual operating turnover');
    }
    return {
      bandCode: 'dormant-zero-ops',
      isDormant: true,
      dormantAnnualFee: 40_000,
      corpStandalone: null,
      corpMonthly: null,
      corpMonthlyAnnualTotal: null,
      corpClosingExtra: null,
      vatFilingIncluded: false,
      dormantVatNoteRequired: true,
    };
  }
  if (annualTurnoverJpy <= 20_000_000) {
    return {
      bandCode: 'up-to-20m',
      isDormant: false,
      dormantAnnualFee: null,
      corpStandalone: 150_000,
      corpMonthly: 20_000,
      corpMonthlyAnnualTotal: 240_000,
      corpClosingExtra: 0,
      vatFilingIncluded: true,
      dormantVatNoteRequired: false,
    };
  }
  if (annualTurnoverJpy <= 50_000_000) {
    return {
      bandCode: 'over-20m-to-50m',
      isDormant: false,
      dormantAnnualFee: null,
      corpStandalone: 360_000,
      corpMonthly: 30_000,
      corpMonthlyAnnualTotal: 360_000,
      corpClosingExtra: 0,
      vatFilingIncluded: true,
      dormantVatNoteRequired: false,
    };
  }
  if (annualTurnoverJpy <= 100_000_000) {
    return {
      bandCode: 'over-50m-to-100m',
      isDormant: false,
      dormantAnnualFee: null,
      corpStandalone: null,
      corpMonthly: 40_000,
      corpMonthlyAnnualTotal: 580_000,
      corpClosingExtra: 100_000,
      vatFilingIncluded: true,
      dormantVatNoteRequired: false,
    };
  }
  if (annualTurnoverJpy <= 300_000_000) {
    return {
      bandCode: 'over-100m-to-300m',
      isDormant: false,
      dormantAnnualFee: null,
      corpStandalone: null,
      corpMonthly: 60_000,
      corpMonthlyAnnualTotal: 920_000,
      corpClosingExtra: 200_000,
      vatFilingIncluded: true,
      dormantVatNoteRequired: false,
    };
  }
  if (annualTurnoverJpy < 500_000_000) {
    return {
      bandCode: 'over-300m-below-500m',
      isDormant: false,
      dormantAnnualFee: null,
      corpStandalone: null,
      corpMonthly: 100_000,
      corpMonthlyAnnualTotal: 1_500_000,
      corpClosingExtra: 300_000,
      vatFilingIncluded: true,
      dormantVatNoteRequired: false,
    };
  }
  return {
    bandCode: '500m-and-over',
    isDormant: false,
    dormantAnnualFee: null,
    corpStandalone: null,
    corpMonthly: null,
    corpMonthlyAnnualTotal: null,
    corpClosingExtra: null,
    vatFilingIncluded: true,
    dormantVatNoteRequired: false,
  };
}

export function simulateDeficitLossCarryforward2026(input) {
  const {
    fiscalYearStartDate = '2026-04-01',
    fiscalYearMonths = 12,
    corpType = 'sme_general',
    smeLowRatePolicy = 'statutory_19_from_20270401',
    companyStatus = 'active_deficit',
    annualTurnover = 0,
    blueReturnApprovedAtLoss = true,
    continuousFiling = true,
    booksRetained10Yr = true,
    consecutiveLateFilings = 0,
    controlChangeApplicableYear = null,
    priorYearBlueStatus = 'no_prior_tax',
    annualIncomes = [],
    priorLosses = [],
    perCapitaLocalTaxAnnual = 0,
    quoteAMonths = 12,
    quoteAFee = 0,
    quoteBMonths = 12,
    quoteBFee = 0,
    sameScopeFees = false,
  } = input;

  if (fiscalYearMonths !== 12) {
    throw new RangeError('Only full 12-month fiscal years starting on or after 2026-04-01 are supported');
  }
  assertFiscalYearStartOnOrAfter20260401(fiscalYearStartDate);
  if (!VALID_CORP_TYPES.has(corpType)) throw new RangeError('Invalid corpType');
  if (!VALID_RATE_POLICIES.has(smeLowRatePolicy)) throw new RangeError('Invalid smeLowRatePolicy');
  if (!VALID_COMPANY_STATUS.has(companyStatus)) throw new RangeError('Invalid companyStatus');
  if (!VALID_PRIOR_BLUE_STATUS.has(priorYearBlueStatus)) throw new RangeError('Invalid priorYearBlueStatus');
  assertInt(annualTurnover, 'annualTurnover');
  if (typeof blueReturnApprovedAtLoss !== 'boolean') throw new RangeError('Invalid blueReturnApprovedAtLoss');
  if (typeof continuousFiling !== 'boolean') throw new RangeError('Invalid continuousFiling');
  if (typeof booksRetained10Yr !== 'boolean') throw new RangeError('Invalid booksRetained10Yr');
  assertInt(consecutiveLateFilings, 'consecutiveLateFilings', 0, 10);
  if (!Array.isArray(annualIncomes) || annualIncomes.length < 1 || annualIncomes.length > 12) {
    throw new RangeError('annualIncomes must be an array of 1 to 12 integers');
  }
  for (let i = 0; i < annualIncomes.length; i++) {
    assertInt(annualIncomes[i], `annualIncomes[${i}]`, -MAX_JPY, MAX_JPY);
  }
  if (controlChangeApplicableYear !== null) {
    assertInt(controlChangeApplicableYear, 'controlChangeApplicableYear', 1, annualIncomes.length);
  }
  if (!Array.isArray(priorLosses)) throw new RangeError('priorLosses must be an array');
  assertInt(perCapitaLocalTaxAnnual, 'perCapitaLocalTaxAnnual', 0, 10_000_000);
  assertInt(quoteAMonths, 'quoteAMonths', 1, 12);
  assertInt(quoteAFee, 'quoteAFee');
  assertInt(quoteBMonths, 'quoteBMonths', 1, 12);
  assertInt(quoteBFee, 'quoteBFee');

  // Validate YUIUNI operating status / turnover coherence upfront (P1-7)
  const band = yuiuniDeficitBand(annualTurnover, companyStatus);

  // Initialize FIFO pool from validated prior losses; derive and strictly enforce statutory 9yr/10yr regime from actual origin FY start date (P1-1)
  const pool = [];
  for (let i = 0; i < priorLosses.length; i++) {
    const tr = priorLosses[i];
    if (!tr || !Number.isInteger(tr.originYearIndex) || tr.originYearIndex >= 0 || tr.originYearIndex < -15) {
      throw new RangeError(`Invalid priorLosses[${i}].originYearIndex: expected integer in [-15, -1]`);
    }
    assertInt(tr.amount, `priorLosses[${i}].amount`, 1, MAX_JPY);
    const originFyStartDate = addYearsIso(fiscalYearStartDate, tr.originYearIndex);
    const statutoryYears = statutoryCarryforwardYearsForOrigin(originFyStartDate);
    if (tr.carryforwardYears !== undefined && tr.carryforwardYears !== statutoryYears) {
      throw new RangeError(
        `Invalid priorLosses[${i}].carryforwardYears=${tr.carryforwardYears} for origin ${originFyStartDate}: statutory regime is ${statutoryYears} years`,
      );
    }
    pool.push({
      originYearIndex: tr.originYearIndex,
      originFyStartDate,
      remaining: tr.amount,
      carryforwardYears: statutoryYears,
    });
  }
  pool.sort((a, b) => a.originYearIndex - b.originYearIndex);

  const isSmeLossCap100 = corpType === 'sme_general' || corpType === 'sme_excluded_business';
  const carryforwardAllowedGlobally = blueReturnApprovedAtLoss && continuousFiling && booksRetained10Yr;
  // Models consecutive late filings occurring in FY1 and FY2 of this simulation -> blue approval revoked from FY2 (idx >= 1) onward
  const blueRevokedFromYear2Onward = consecutiveLateFilings >= 2;

  const years = [];
  let totalTaxWithCarryforward = 0;
  let totalTaxWithoutCarryforward = 0;
  let totalAppliedLoss = 0;
  let totalExpiredLoss = 0;
  let totalForfeitedByControlChange = 0;
  let totalNewBlueLossGenerated = 0;
  let totalDisallowedNewLoss = 0;
  let usesHypotheticalFrozen15Rate = false;

  for (let idx = 0; idx < annualIncomes.length; idx++) {
    const preLossIncome = annualIncomes[idx];
    const fyStart = addYearsIso(fiscalYearStartDate, idx);
    const fyEnd = fiscalYearEndDate12m(fyStart);

    // Specific-control anti-abuse rule (No.5762, P1-2): in the applicable business year and onward,
    // losses originating in business years BEFORE the applicable year are disallowed; new losses in/after are not.
    let forfeitedByControlChangeThisYear = 0;
    if (controlChangeApplicableYear !== null && idx === controlChangeApplicableYear - 1) {
      for (const tr of pool) {
        if (tr.remaining > 0 && tr.originYearIndex < idx) {
          forfeitedByControlChangeThisYear += tr.remaining;
          tr.remaining = 0;
        }
      }
      totalForfeitedByControlChange += forfeitedByControlChangeThisYear;
    }

    // Expire any FIFO tranches outside their statutory carryforward window (No.5762)
    let expiredThisYear = 0;
    for (const tr of pool) {
      if (tr.remaining > 0 && idx - tr.originYearIndex > tr.carryforwardYears) {
        expiredThisYear += tr.remaining;
        tr.remaining = 0;
      }
    }
    totalExpiredLoss += expiredThisYear;

    const taxWithout = corporateNationalTax2026(preLossIncome, {
      corpType,
      fiscalYearMonths: 12,
      fiscalYearStartDate: fyStart,
      smeLowRatePolicy,
    });
    if (taxWithout.isHypotheticalExtension) usesHypotheticalFrozen15Rate = true;

    let deductionCap = 0;
    let appliedLoss = 0;
    let newLossAdded = 0;
    let newLossDisallowed = 0;

    if (preLossIncome > 0) {
      deductionCap = isSmeLossCap100 ? preLossIncome : Math.floor((preLossIncome * 50) / 100);
      if (carryforwardAllowedGlobally) {
        let capLeft = deductionCap;
        for (const tr of pool) {
          if (capLeft <= 0) break;
          if (tr.remaining <= 0) continue;
          const use = Math.min(tr.remaining, capLeft);
          tr.remaining -= use;
          appliedLoss += use;
          capLeft -= use;
        }
      }
    } else if (preLossIncome < 0) {
      const lossAmt = -preLossIncome;
      const yearIsBlueEligible = carryforwardAllowedGlobally && !(blueRevokedFromYear2Onward && idx >= 1);
      if (yearIsBlueEligible) {
        pool.push({
          originYearIndex: idx,
          originFyStartDate: fyStart,
          remaining: lossAmt,
          carryforwardYears: statutoryCarryforwardYearsForOrigin(fyStart),
        });
        newLossAdded = lossAmt;
        totalNewBlueLossGenerated += lossAmt;
      } else {
        newLossDisallowed = lossAmt;
        totalDisallowedNewLoss += lossAmt;
      }
    }

    const postLossIncome = preLossIncome > 0 ? preLossIncome - appliedLoss : preLossIncome;
    const taxWith = corporateNationalTax2026(postLossIncome, {
      corpType,
      fiscalYearMonths: 12,
      fiscalYearStartDate: fyStart,
      smeLowRatePolicy,
    });
    if (taxWith.isHypotheticalExtension) usesHypotheticalFrozen15Rate = true;

    const endingBalance = carryforwardAllowedGlobally
      ? pool.reduce((sum, tr) => sum + tr.remaining, 0)
      : 0;

    const nationalTaxSaved = taxWithout.total - taxWith.total;
    totalTaxWithCarryforward += taxWith.total;
    totalTaxWithoutCarryforward += taxWithout.total;
    totalAppliedLoss += appliedLoss;

    years.push({
      yearNumber: idx + 1,
      fyStartDate: fyStart,
      fyEndDate: fyEnd,
      preLossIncome,
      deductionCap,
      appliedLoss,
      expiredLoss: expiredThisYear,
      forfeitedByControlChange: forfeitedByControlChangeThisYear,
      newLossAdded,
      newLossDisallowed,
      endingCarryforwardBalance: endingBalance,
      taxWithoutCarryforward: taxWithout,
      taxWithCarryforward: taxWith,
      nationalTaxSaved,
      perCapitaLocalTax: perCapitaLocalTaxAnnual,
    });
  }

  const totalNationalTaxSaved = totalTaxWithoutCarryforward - totalTaxWithCarryforward;
  const totalPerCapitaLocalTax = perCapitaLocalTaxAnnual * annualIncomes.length;
  const endingCarryforwardBalance = years[years.length - 1].endingCarryforwardBalance;

  const feeComparable = sameScopeFees === true && quoteAMonths === quoteBMonths;
  const feeDifferenceBMinusA = feeComparable ? quoteBFee - quoteAFee : null;

  // Carryback refund eligibility evaluation (No.5763, P1-3):
  // Requires: FY1 loss, prior FY corporate tax paid, continuous blue returns from prior FY,
  // timely FY1 blue return (consecutiveLateFilings === 0), simultaneous refund claim,
  // and FY1 end date check against non-SME suspension window (through 2028-03-31).
  const fy1EndDate = years[0].fyEndDate;
  let carrybackStatus = 'not_applicable';
  if (annualIncomes[0] < 0 && priorYearBlueStatus !== 'no_prior_tax') {
    if (!blueReturnApprovedAtLoss) {
      carrybackStatus = 'ineligible_white_return';
    } else if (consecutiveLateFilings >= 1) {
      carrybackStatus = 'ineligible_late_loss_year_return';
    } else if (corpType === 'non_sme_50pct') {
      carrybackStatus =
        fy1EndDate <= '2028-03-31'
          ? 'suspended_non_sme_through_20280331'
          : 'non_sme_post_suspension_verify_legislation';
    } else if (priorYearBlueStatus === 'paid_tax_unverified_blue') {
      carrybackStatus = 'unverified_prior_blue_continuity';
    } else {
      carrybackStatus = 'candidate_requires_simultaneous_claim';
    }
  }

  const blockers = [];
  const warnings = [];
  if (!blueReturnApprovedAtLoss) blockers.push('not_blue_return');
  if (!continuousFiling) blockers.push('broken_continuous_filing');
  if (!booksRetained10Yr) blockers.push('missing_10yr_book_retention');
  if (controlChangeApplicableYear !== null) warnings.push('specific_control_prior_losses_forfeited');
  if (consecutiveLateFilings === 1) warnings.push('one_late_filing_risk');
  if (consecutiveLateFilings >= 2) warnings.push('two_consecutive_late_revocation_from_fy2');
  if (usesHypotheticalFrozen15Rate) warnings.push('hypothetical_frozen_15pct_rate_post_20270331');

  return {
    scope: {
      fiscalYearStartDate,
      fiscalYearMonths: 12,
      corpType,
      smeLowRatePolicy,
      usesHypotheticalFrozen15Rate,
      companyStatus,
      horizonYears: annualIncomes.length,
    },
    eligibility: {
      carryforwardAllowedGlobally,
      blueRevokedFromYear2Onward,
      controlChangeApplicableYear,
      carrybackStatus,
      blockers,
      warnings,
    },
    years,
    totals: {
      totalTaxWithoutCarryforward,
      totalTaxWithCarryforward,
      totalNationalTaxSaved,
      totalAppliedLoss,
      totalExpiredLoss,
      totalForfeitedByControlChange,
      totalNewBlueLossGenerated,
      totalDisallowedNewLoss,
      endingCarryforwardBalance,
      totalPerCapitaLocalTax,
    },
    feeComparison: {
      quoteAMonths,
      quoteAFee,
      quoteBMonths,
      quoteBFee,
      feeComparable,
      feeDifferenceBMinusA,
      horizonNationalTaxSavedMinusYear1QuoteA: totalNationalTaxSaved - quoteAFee,
      horizonNationalTaxSavedMinusYear1QuoteB: totalNationalTaxSaved - quoteBFee,
    },
    yuiuniBand: band,
  };
}
