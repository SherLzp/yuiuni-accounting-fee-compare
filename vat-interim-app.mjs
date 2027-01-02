import { checkVatInterim } from "./vat-interim.mjs";

const form = document.querySelector("#interim-form");
const output = document.querySelector("#interim-result");
const byId = (id) => document.getElementById(id);
const yen = (value) => `${value.toLocaleString("ja-JP")}円`;

function show(result) {
  switch (result.status) {
    case "outside":
      return "対象条件が確認できていません。回数や金額は表示しません。";
    case "needsPrior":
      return "前期の確定消費税額（国税）を、0～10億円の半角整数で入力してください。空欄は0円とは別です。";
    case "noRequired":
      return "原則、義務による中間申告は年0回。任意の中間申告はこの表の対象外です。";
    case "otherFrequency":
      return `中間申告は年${result.times}回。金額比較は年1回の場合に限ります。`;
    case "needsAmounts":
      return "中間申告は年1回。比較する場合は予定申告の国税額と仮決算の国税差引額を半角整数で入力してください。確認済みの0円は0と入力します。";
    case "compared": {
      const { scheduledYen, provisionalPayment, difference } = result;
      return `年1回。予定申告 ${yen(scheduledYen)}、仮決算の納付見込み ${yen(provisionalPayment)}。国税の差（予定申告から仮決算を引いた額） ${yen(difference)}。年税額や節税額ではありません。`;
    }
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  output.textContent = show(checkVatInterim({
    scopeConfirmed: byId("interim-scope").checked,
    prior: byId("interim-prior").value,
    scheduled: byId("interim-scheduled").value,
    provisional: byId("interim-provisional").value,
  }));
});
form.addEventListener("input", () => { output.textContent = ""; });
form.addEventListener("reset", () => { output.textContent = ""; });
form.hidden = false;
byId("interim-static").hidden = true;
