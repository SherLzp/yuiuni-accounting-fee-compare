import { compareVat } from "./vat-equipment.mjs";

const el = (id) => document.getElementById(id);
const amountFields = ["sales-tax", "regular-credit", "equipment-credit"];
const fmt = new Intl.NumberFormat("ja-JP", { maximumFractionDigits: 0 });
const instructions = el("script-status");
const actual = el("comparison-output");
const confirmation = el("confirmed");
const panel = el("check-panel");
const amounts = el("amount-fields");
const notes = {
  hold: "前提を確認するまで数値は出しません。下の資料欄から確認してください。",
  invalid: "業種区分を選び、金額を半角の整数で入れてください。売上税額は100円単位です。未確認を0円で埋めないでください。",
};
function clear(text = "") {
  actual.hidden = true;
  instructions.textContent = text;
}
function calculate() {
  const [salesTax, regularCredit, equipmentCredit] = amountFields.map((id) => {
    const input = el(id);
    return input.validity.valid ? input.valueAsNumber : NaN;
  });
  const result = compareVat({ confirmed: confirmation.checked, sector: Number(el("sector").value),
    salesTax, regularCredit, equipmentCredit });
  if (result.status !== "ready") {
    clear(notes[result.status]);
    return;
  }
  for (const [id, n] of [
    ["out-rate", result.rate], ["out-simplified", result.simplified], ["out-before", result.generalBefore],
    ["out-after", result.generalAfter], ["out-difference", result.difference],
  ]) el(id).textContent = fmt.format(n) + (id === "out-rate" ? "％" : "円");
  actual.hidden = false;
  instructions.textContent = result.generalAfter < 0
    ? "差引額が負です。これは比較上の数値で、還付を示すものではありません。"
    : "比較を表示しました。数値は国税部分のみ、申告・納付の金額ではありません。";
}
function enableAmounts() {
  amounts.disabled = !confirmation.checked;
  clear(confirmation.checked ? "3つの金額を入力し、比較を押してください。" : notes.hold);
}
panel.addEventListener("input", (event) => {
  if (event.target === confirmation) enableAmounts();
  else clear("入力を変更しました。再度比較してください。");
});
el("calculate").addEventListener("click", calculate);
el("load-example").addEventListener("click", () => {
  confirmation.checked = false;
  el("sector").value = "5";
  for (const [id, value] of amountFields.map((id, i) => [id, [780000, 234000, 234000][i]])) el(id).value = value;
  enableAmounts();
  instructions.textContent = "模擬値を入れました。模擬例の条件で確認欄を選ぶと比較できます。";
});
el("clear-fields").addEventListener("click", () => {
  confirmation.checked = false;
  el("sector").value = "";
  for (const id of amountFields) el(id).value = "";
  enableAmounts();
});
panel.disabled = false;
enableAmounts();
el("ready-controls").hidden = false;
