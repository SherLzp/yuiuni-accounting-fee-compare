export const numeratorScale = 55_000;
export const maximumYen = 1_000_000_000;
const int = (n, min, max) => Number.isSafeInteger(n) && n >= min && n <= max;

export function areaHundredths(text) {
  if (typeof text !== "string") return NaN;
  const m = /^([0-9]{1,3})(?:\.([0-9]{1,2}))?$/.exec(text);
  return m ? Number(m[1]) * 100 + Number((m[2] || "").padEnd(2, "0")) : NaN;
}

// A comparison, not a determination of taxable pay. Only use confirmed data for
// one small, non-luxury Japanese home rented by the company and lent to its director.
export function compareHousing({ confirmed, life, privateArea, sharedArea, building, land, received } = {}) {
  if (confirmed !== true) return { status: "hold" };
  if (!int(life, 1, 100) || !int(privateArea, 1, 99_999) || !int(sharedArea, 0, 99_999)
      || ![building, land, received].every(n => int(n, 0, maximumYen))) return { status: "invalid" };

  const area = privateArea + sharedArea;
  const areaLimit = life <= 30 ? 13_200 : 9_900;
  if (area > areaLimit) return { status: "other" };

  // building/500 + 11*land/5000 + 2*area/55, with area in 0.01 m².
  // Numerator and every multiplication stay well below MAX_SAFE_INTEGER.
  const numerator = 110 * building + 121 * land + 2000 * area;
  const whole = Math.floor(numerator / numeratorScale);
  const guide = whole + Number(numerator % numeratorScale !== 0);
  return { status: "ready", area, areaLimit, numerator, guide, shortOfGuide: Math.max(0, guide - received) };
}
