import { comparePayment } from "./bonus-reconcile.mjs";

const by = id => document.getElementById(id);
const panel = by("entry-panel");
const state = by("script-status");
const money = new Intl.NumberFormat("ja-JP");
const cases = [1, 2, 3];
const fields = ["notice-date", "notice-gross", "paid-date", "paid-gross"];
const cell = (n, f) => by(`row-${n}-${f}`);
const values = n => fields.map(f => cell(n, f).value);
const asYen = s => /^[0-9]{1,10}$/.test(s) ? Number(s) : NaN;
const signed = (n, unit) => (n > 0 ? "+" : "") + money.format(n) + unit;
const messages = {
  hold: "証憑確認待ち",
  invalid: "空欄や入力形式を見直す",
  match: "日付と額が一致（この行のみ）",
  difference: "日付または額に差あり",
};
function clear(message) {
  for (const n of cases) {
    cell(n, "status").textContent = "未照合";
    cell(n, "days").textContent = "";
    cell(n, "yen").textContent = "";
  }
  state.textContent = message;
}
function compare() {
  let matches = 0, differences = 0, holds = 0, unused = 0;
  for (const n of cases) {
    const [noticeDate, noticeGross, paidDate, paidGross] = values(n);
    const confirmed = cell(n, "confirm").checked;
    cell(n, "days").textContent = "";
    cell(n, "yen").textContent = "";
    if (!confirmed && values(n).every(v => v === "")) {
      cell(n, "status").textContent = "未入力";
      unused++;
      continue;
    }
    const out = comparePayment({ confirmed, noticeDate, paidDate, noticeGross: asYen(noticeGross), paidGross: asYen(paidGross) });
    cell(n, "status").textContent = messages[out.status];
    if (out.status === "match" || out.status === "difference") {
      cell(n, "days").textContent = signed(out.dayDifference, "日");
      cell(n, "yen").textContent = signed(out.yenDifference, "円");
      if (out.status === "match") matches++; else differences++;
    } else holds++;
  }
  state.textContent = `照合結果：一致${matches}行、差あり${differences}行、保留・要入力${holds}行、未入力${unused}行。税務判定ではありません。`;
}
panel.addEventListener("input", () => clear("入力を変更しました。再度、支給を照合してください。"));
by("calculate").addEventListener("click", compare);
by("load-example").addEventListener("click", () => {
  const data = [
    ["2026-12-25", "600000", "2026-12-28", "600000"],
    ["2026-12-25", "600000", "2026-12-25", "500000"],
    ["2026-12-25", "400000", "2026-12-25", "400000"],
  ];
  for (const n of cases) {
    fields.forEach((field, j) => { cell(n, field).value = data[n - 1][j]; });
    cell(n, "confirm").checked = false;
  }
  clear("模擬値を入れました。模擬の前提を確認して照合します。");
});
by("reset").addEventListener("click", () => {
  for (const n of cases) {
    fields.forEach(field => { cell(n, field).value = ""; });
    cell(n, "confirm").checked = false;
  }
  clear("入力を消去しました。");
});
panel.disabled = false;
by("ready-controls").hidden = false;
