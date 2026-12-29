export const deemedRates = Object.freeze({ 1: 90, 2: 80, 3: 70, 4: 60, 5: 50, 6: 40 });
export const limit = 100_000_000;

const isYen = (n) => Number.isSafeInteger(n) && n >= 0 && n <= limit;

// Educational comparison for the national portion of the same taxable period.
// The caller confirms evidence and scope. This function never classifies or elects a tax method.
export function compareVat({ confirmed = false, sector, salesTax, regularCredit, equipmentCredit } = {}) {
  if (confirmed !== true) return { status: "hold" };
  if (!Number.isInteger(sector) || !Object.hasOwn(deemedRates, sector)
      || ![salesTax, regularCredit, equipmentCredit].every(isYen) || salesTax % 100 !== 0) {
    return { status: "invalid" };
  }
  const rate = deemedRates[sector];
  const deemedCredit = (salesTax / 100) * rate;
  const simplified = salesTax - deemedCredit;
  const generalBefore = salesTax - regularCredit;
  const generalAfter = generalBefore - equipmentCredit;
  return {
    status: "ready", rate, deemedCredit, simplified, generalBefore, generalAfter,
    difference: generalAfter - simplified,
  };
}
