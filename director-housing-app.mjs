import { areaHundredths, compareHousing } from "./director-housing.mjs";

const el = id => document.getElementById(id);
const fmt = new Intl.NumberFormat("ja-JP");
const ids = ["life", "private-area", "shared-area", "building", "land", "received"];
const main = el("inputs-panel");
const values = el("value-fields");
const confirm = el("confirmed");
const state = el("script-status");
const output = el("output");
const messages = {
  hold: "前提と資料を確認するまでは試算しません。下のチェック欄を使ってください。",
  invalid: "空欄、入力形式、金額の上限を確認してください。金額はカンマなしの整数、面積は小数第2位まで。分からない額を0にしないでください。",
  other: "確認した床面積が小規模住宅の範囲を超えています。この試算の対象外です。資料をそろえて税理士に確認してください。",
};
function clear(message) {
  state.textContent = message;
  output.hidden = true;
}
function setGate() {
  values.disabled = !confirm.checked;
  clear(confirm.checked ? "入力後に試算を押してください。" : messages.hold);
}
function digits(id) {
  const x = el(id).value;
  return /^[0-9]{1,10}$/.test(x) ? Number(x) : NaN;
}
function run() {
  const o = compareHousing({ confirmed: confirm.checked, life: digits("life"),
    privateArea: areaHundredths(el("private-area").value), sharedArea: areaHundredths(el("shared-area").value),
    building: digits("building"), land: digits("land"), received: digits("received") });
  if (o.status !== "ready") return clear(messages[o.status]);
  el("out-area").textContent = (o.area / 100).toFixed(2) + "㎡";
  el("out-guide").textContent = fmt.format(o.guide) + "円";
  el("out-short").textContent = fmt.format(o.shortOfGuide) + "円";
  state.textContent = "試算を表示しました。1円未満を切り上げた比較用の目安で、給与課税額や源泉税額ではありません。";
  output.hidden = false;
}
main.addEventListener("input", e => {
  if (e.target === confirm) setGate();
  else clear("入力を変更しました。もう一度試算してください。");
});
el("calculate").addEventListener("click", run);
el("load-example").addEventListener("click", () => {
  const ex = ["47", "62.00", "4.00", "6000000", "4000000", "18000"];
  ids.forEach((id, i) => { el(id).value = ex[i]; });
  confirm.checked = false;
  setGate();
  state.textContent = "模擬値を入れました。模擬例の前提を確認してから試算できます。";
});
el("reset").addEventListener("click", () => {
  ids.forEach(id => { el(id).value = ""; });
  confirm.checked = false;
  setGate();
});
main.disabled = false;
setGate();
el("ready-controls").hidden = false;
