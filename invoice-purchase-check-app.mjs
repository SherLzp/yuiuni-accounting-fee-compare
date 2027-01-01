import { checkPurchase, firstDate, lastDate } from "./invoice-purchase-check.mjs";

const by = (id) => document.getElementById(id);
const controls = by("purchase-controls");
const result = by("result");
const date = by("purchase-date");
date.min = firstDate;
date.max = lastDate;
const yen = new Intl.NumberFormat("ja-JP");
const reasons = {
  date: "対象期間内で、確認済みの課税仕入れの日を入力してください。",
  gross: "税込の取引額を、1円から99,999,999円の半角整数で入力してください。",
  ledger: "先に帳簿の必要事項を確認してください。",
  small: "少額特例の対象か未確認です。有効なインボイスがなければ、先に確認してください。",
  seller: "取引日時点の仕入先の登録状況を確認してください。",
  document: "適用に必要な請求書等の保存を確認してください。",
  cap: "取引先ごとの経過措置の上限を確認してください。",
};
const labels = { invoice: "インボイス保存", small: "少額特例", transition: "未登録先の経過措置" };

function show() {
  const answer = checkPurchase({
    date: date.value,
    gross: by("gross").value,
    ledger: by("ledger").checked,
    smallBusiness: by("small").value,
    seller: by("seller").value,
    document: by("document").checked,
    capChecked: by("cap").checked,
  });
  result.textContent = answer.state === "hold"
    ? `保留。${reasons[answer.reason]} 金額は表示しません。`
    : `${labels[answer.method]}：${answer.ratePercent}%を目安に比較。控除相当 ${yen.format(answer.creditYen)}円、全額控除相当との差 ${yen.format(answer.deltaYen)}円。`;
}

by("calculate").addEventListener("click", show);
controls.addEventListener("input", () => { result.textContent = "入力が変わりました。もう一度、試算してください。"; });
by("sample").addEventListener("click", () => {
  date.value = "2026-10-01";
  by("gross").value = "11000";
  by("small").value = "yes";
  by("seller").value = "unregistered";
  for (const id of ["ledger", "document", "cap"]) by(id).checked = true;
  show();
});
controls.disabled = false;
by("script-status").hidden = true;
