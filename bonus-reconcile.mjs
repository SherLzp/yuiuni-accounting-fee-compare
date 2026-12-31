const dayMs = 86_400_000;
const amountLimit = 1_000_000_000;

export function utcDay(text) {
  if (typeof text !== "string" || text.length !== 10) return NaN;
  const parts = /^(20[0-9]{2})-([0-9]{2})-([0-9]{2})$/.exec(text);
  if (!parts) return NaN;
  const [year, month, day] = parts.slice(1).map(Number);
  const ms = Date.UTC(year, month - 1, day);
  const date = new Date(ms);
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return NaN;
  return ms / dayMs;
}

const yen = n => Number.isSafeInteger(n) && n > 0 && n <= amountLimit;

// Compares recorded values, not evidence authenticity, a filing deadline or deductibility.
export function comparePayment({ confirmed, noticeDate, paidDate, noticeGross, paidGross } = {}) {
  if (confirmed !== true) return { status: "hold" };
  const notice = utcDay(noticeDate);
  const paid = utcDay(paidDate);
  if (!Number.isFinite(notice) || !Number.isFinite(paid) || !yen(noticeGross) || !yen(paidGross)) {
    return { status: "invalid" };
  }
  const dayDifference = paid - notice;
  const yenDifference = paidGross - noticeGross;
  return { status: dayDifference === 0 && yenDifference === 0 ? "match" : "difference", dayDifference, yenDifference };
}
