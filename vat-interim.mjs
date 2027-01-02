const limit = 1_000_000_000;

function readYen(raw, signed = false) {
  const pattern = signed ? /^-?\d{1,10}$/ : /^\d{1,10}$/;
  if (typeof raw !== "string" || !pattern.test(raw)) return null;
  const amount = Number(raw);
  return Math.abs(amount) <= limit ? amount : null;
}

// National consumption tax only. No return, local tax or filing date is calculated.
export function checkVatInterim({ scopeConfirmed, prior, scheduled, provisional }) {
  if (scopeConfirmed !== true) return { status: "outside" };
  const national = readYen(prior);
  if (national === null) return { status: "needsPrior" };

  const times = national <= 480_000 ? 0 : national <= 4_000_000 ? 1 : national <= 48_000_000 ? 3 : 11;
  if (times === 0) return { status: "noRequired", times };
  if (times !== 1) return { status: "otherFrequency", times };

  const scheduledYen = readYen(scheduled);
  const provisionalYen = readYen(provisional, true);
  if (scheduledYen === null || provisionalYen === null) return { status: "needsAmounts", times };

  const provisionalPayment = Math.max(0, provisionalYen);
  return { status: "compared", times, scheduledYen, provisionalPayment, difference: scheduledYen - provisionalPayment };
}
