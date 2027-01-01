export const firstDate = "2026-09-01";
export const lastDate = "2027-12-31";

function checkedDate(raw) {
  if (typeof raw !== "string" || !/^20\d{2}-\d{2}-\d{2}$/.test(raw)) return false;
  if (raw < firstDate || raw > lastDate) return false;
  const parsed = new Date(raw + "T00:00:00Z");
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === raw;
}

function checkedGross(raw) {
  if (typeof raw !== "string" || !/^[1-9]\d{0,7}$/.test(raw)) return null;
  return Number(raw);
}

export function checkPurchase(input) {
  const gross = checkedGross(input.gross);
  if (!checkedDate(input.date)) return { state: "hold", reason: "date" };
  if (gross === null) return { state: "hold", reason: "gross" };
  if (input.ledger !== true) return { state: "hold", reason: "ledger" };

  let method;
  let ratePercent;
  // When a valid invoice is saved, the buyer's small-purchase status is irrelevant.
  if (input.seller === "registered" && input.document === true) {
    method = "invoice";
    ratePercent = 100;
  } else if (gross < 10_000 && input.smallBusiness === "yes") {
    method = "small";
    ratePercent = 100;
  } else {
    if (gross < 10_000 && input.smallBusiness !== "no") {
      return { state: "hold", reason: "small" };
    }
    if (input.seller !== "registered" && input.seller !== "unregistered") {
      return { state: "hold", reason: "seller" };
    }
    if (input.document !== true) return { state: "hold", reason: "document" };
    if (input.capChecked !== true) return { state: "hold", reason: "cap" };
    method = "transition";
    ratePercent = input.date < "2026-10-01" ? 80 : 70;
  }

  // One-line comparison at standard 10%; not statutory return rounding.
  const fullCreditYen = Math.floor(gross * 10 / 110);
  const creditYen = Math.floor(gross * 10 * ratePercent / 11_000);
  return { state: "estimated", method, ratePercent, creditYen, deltaYen: fullCreditYen - creditYen };
}
