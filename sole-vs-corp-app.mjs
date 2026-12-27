import { compareSoleVsCorp2026 } from './sole-vs-corp.mjs';

const form = document.querySelector('#sole-corp-form');
const language = document.querySelector('#language');
const result = document.querySelector('#result');
const loadSampleBtn = document.querySelector('#load-sample');
const numberFields = [...form.querySelectorAll('input[type=number]')];
document.querySelector('#js-load-warning')?.remove();

function clearResult() {
  result.textContent = '';
}

function fmtYen(value, lang) {
  return new Intl.NumberFormat(lang === 'ja' ? 'ja-JP' : 'en-US', {
    style: 'currency',
    currency: 'JPY',
  }).format(value);
}

function readInt(id) {
  return document.querySelector(`#${id}`).valueAsNumber;
}

function describe30Pct(status, yearLabel, lang) {
  const ja = {
    candidate_verify_exclusions: `${yearLabel}：基準期間1,000万円以下・免税からの登録として個人限定3割特例の候補（特定期間1〜6月の売上・給与判定や高額特定資産取得等の除外要件を個別確認）。法人は対象外。`,
    ineligible_base_over_10m: `${yearLabel}：基準期間1,000万円超のため個人でも3割特例は対象外（基準期間5,000万円以下なら簡易課税の検討対象）。`,
    not_applicable_no_invoice: `${yearLabel}：インボイス登録なし前提のため3割特例の対象外（基準期間・特定期間による通常の免税・課税判定を確認）。`,
    pending_confirmation: `${yearLabel}：未確認（基準期間の課税売上高・登録日・特定期間・資産取得要件を確認するまで判定留保）。`,
  };
  const en = {
    candidate_verify_exclusions: `${yearLabel}: Candidate for sole-proprietor-only 30% rule (verify specific-period Jan–Jun and high-value asset exclusions). Corporations are ineligible.`,
    ineligible_base_over_10m: `${yearLabel}: Base period exceeded ¥10M, so the 30% rule does not apply (check simplified taxation if base period <= ¥50M).`,
    not_applicable_no_invoice: `${yearLabel}: No Invoice registration selected; evaluate standard exemption / taxable status.`,
    pending_confirmation: `${yearLabel}: Pending confirmation (confirm base-period taxable turnover, registration date, specific period, and asset exclusions).`,
  };
  return (lang === 'ja' ? ja : en)[status];
}

form.addEventListener('input', event => {
  clearResult();
  if (event.target.validity?.valid) event.target.setAttribute('aria-invalid', 'false');
});

form.addEventListener('invalid', event => {
  event.target.setAttribute('aria-invalid', 'true');
}, true);

form.addEventListener('reset', () => {
  clearResult();
  for (const field of numberFields) field.setAttribute('aria-invalid', 'false');
});

loadSampleBtn.addEventListener('click', () => {
  const sample = {
    'annual-turnover': 15000000,
    'profit-before-pay': 9240000,
    'officer-salary': 4800000,
    'sole-social': 1100000,
    'sole-local': 950000,
    'corp-social-emp': 720000,
    'corp-social-comp': 740000,
    'corp-local': 620000,
    'sole-fee': 240000,
    'corp-fee': 240000,
    'sole-months': 12,
    'corp-months': 12,
  };
  for (const [id, val] of Object.entries(sample)) {
    const el = document.querySelector(`#${id}`);
    el.value = String(val);
    el.setAttribute('aria-invalid', 'false');
  }
  document.querySelector('#fy-start-date').value = '2026-04-01';
  document.querySelector('#blue-deduction').value = '650000';
  document.querySelector('#invoice-status').value = 'required_for_new_corp';
  document.querySelector('#base-2025-status').value = 'lte_10m';
  document.querySelector('#base-2026-status').value = 'gt_10m';
  document.querySelector('#same-scope').checked = false;
  clearResult();
});

form.addEventListener('submit', event => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  const lang = language.value;
  try {
    const out = compareSoleVsCorp2026({
      annualTurnover: readInt('annual-turnover'),
      profitBeforeOwnerPayAndFees: readInt('profit-before-pay'),
      blueReturnDeduction: Number(document.querySelector('#blue-deduction').value),
      officerSalary: readInt('officer-salary'),
      soleSocialInsurance: readInt('sole-social'),
      soleLocalTaxEstimate: readInt('sole-local'),
      corpSocialInsuranceEmployee: readInt('corp-social-emp'),
      corpSocialInsuranceEmployer: readInt('corp-social-comp'),
      corpLocalTaxEstimate: readInt('corp-local'),
      soleAccountingFee: readInt('sole-fee'),
      corpAccountingFee: readInt('corp-fee'),
      soleFeeMonths: readInt('sole-months'),
      corpFeeMonths: readInt('corp-months'),
      sameScopeFees: document.querySelector('#same-scope').checked,
      invoiceStatus: document.querySelector('#invoice-status').value,
      base2025Status: document.querySelector('#base-2025-status').value,
      base2026Status: document.querySelector('#base-2026-status').value,
      fiscalYearMonths: 12,
      fiscalYearStartDate: document.querySelector('#fy-start-date').value,
    });

    const y = v => fmtYen(v, lang);
    const lines = [];

    if (lang === 'ja') {
      lines.push(`【前提範囲】令和8年4月1日以後開始の完全12か月事業年度・適格中小法人（税額控除・中間納付なし・入力会計費用は税抜経理等の同一会計基準で各税基に1回のみ算入）`);
      lines.push('');
      lines.push(`【軸1・2：2026年国税（100円未満切捨て）＋入力済み地方税・社会保険】`);
      lines.push(`個人事業主継続：税・社保小計 ${y(out.sole.taxAndSocialTotal)}（会計費用控除後利益 ${y(out.sole.profitAfterFees)}／青色 ${y(out.sole.appliedBlueDeduction)}／基礎控除 ${y(out.sole.basicDeduction)}／国税所得税等 ${y(out.sole.nationalIncomeTax.total)}／入力地方税 ${y(out.sole.localTaxEstimate)}／入力国保年金 ${y(out.sole.socialInsurance)}）`);
      lines.push(`法人成り（個人＋法人合算）：税・社保小計 ${y(out.corp.taxAndSocialTotal)}（役員国税 ${y(out.corp.officerNationalTax.total)}・給与所得控除 ${y(out.corp.salaryDeduction)}／法人税前利益 ${y(out.corp.corpProfitBeforeTax)}／法人国税 ${y(out.corp.corpNationalTax.total)}［法人税 ${y(out.corp.corpNationalTax.corporateTax)}＋地方法人税 ${y(out.corp.corpNationalTax.localCorporateTax)}＋防衛特別法人税 ${y(out.corp.corpNationalTax.defenseCorporateTax)}］／入力地方税 ${y(out.corp.localTaxEstimate)}／入力社保計 ${y(out.corp.socialInsuranceTotal)}）`);
      lines.push(`税・社保のみの差額（法人 − 個人）：${y(out.comparison.taxAndSocialDifferenceCorpMinusSole)}（マイナスは入力仮定上で法人側が小さい試算値）`);
      if (out.sole.inDeficit) {
        lines.push(`注意：個人側で会計費用が事業利益を上回り赤字（${y(out.sole.profitAfterFees)}）です。`);
      }
      if (out.corp.corpInDeficit) {
        lines.push(`注意：役員報酬・社保会社負担・法人会計費用の合計が利益を上回り法人側が赤字（${y(out.corp.corpProfitBeforeTax)}）です。赤字でも法人住民税均等割は発生します。`);
      }
      if (out.corp.usesAnnexTable5Approximation) {
        lines.push(`注記：役員報酬220万円以上660万円未満の給与所得は、法定の所得税法別表第五（4,000円刻み）ではなく速算式による概算値です。`);
      }

      lines.push('');
      lines.push(`【軸3：消費税・インボイス（2026〜2028）分年確認ポイント】`);
      lines.push(`・${describe30Pct(out.consumptionTaxCheck.sole2027Rule30Status, '令和9年分（2027年分・基準期間2025年）', 'ja')}`);
      lines.push(`・${describe30Pct(out.consumptionTaxCheck.sole2028Rule30Status, '令和10年分（2028年分・基準期間2026年）', 'ja')}`);
      if (out.consumptionTaxCheck.invoiceStatus === 'required_for_new_corp') {
        lines.push(`・新設法人でインボイス登録を行う場合、登録日以後に行った課税資産の譲渡等から課税事業者となります（登録日が期中の場合は登録日以後のみ対象）。設立日から登録する場合は1期目通期が課税対象です。`);
      } else if (out.consumptionTaxCheck.invoiceStatus === 'not_registered') {
        lines.push(`・資本金1,000万円未満・インボイス登録なしの新設法人は原則1〜2期目免税ですが、特定新規設立法人や特定期間（通常は前事業年度開始後6か月、前事業年度が1年未満の短期事業年度は判定期間が異なる場合あり）の売上・給与判定、高額特定資産取得に注意が必要です。`);
      } else {
        lines.push(`・新設法人の免税可否は、資本金、インボイス登録日、特定新規設立法人、特定期間（短期事業年度例外あり）を個別に確認してください。`);
      }
      lines.push(`・簡易課税への円滑な移行措置：2割特例・3割特例の翌課税期間は原則その申告期限までに届出可（ただし2割特例の翌課税期間が令和8年9月30日以前に終了する場合はその課税期間の末日まで）。`);

      lines.push('');
      lines.push(`【軸3：入力・算定対象項目の年間合計（消費税納付・設立登記実費・設備投資等を除く）】`);
      lines.push(`入力した会計費用（税抜等同一基準）：個人 ${y(out.sole.accountingFee)} ／ 法人 ${y(out.corp.accountingFee)}`);
      lines.push(`入力・算定対象項目の合計：個人 ${y(out.sole.includedItemsTotal)} ／ 法人 ${y(out.corp.includedItemsTotal)}`);
      if (out.comparison.feeComparable) {
        lines.push(`同条件・同期間確認済みの会計費用差額（法人 − 個人）：${y(out.comparison.feeDifferenceCorpMinusSole)}`);
        lines.push(`入力・算定対象項目の合算差額（法人 − 個人）：${y(out.comparison.includedItemsDifferenceCorpMinusSole)}`);
      } else {
        lines.push(`差額非表示：同じ対象月数かつ同じ年度・税別・記帳範囲・消費税申告有無の確認チェックが入るまで、会計費用差額および合算差額は算出しません。`);
      }

      const b = out.yuiuniBand;
      lines.push('');
      lines.push(`【参考：YUIUNI公開料金区分（すべて税抜・自社公開基準であり独立比較順位ではありません）】`);
      if (b.corpMonthlyAnnualTotal === null) {
        lines.push(`年商5億円以上は個別見積りです。公式料金表をご確認ください。`);
      } else if (b.soleUsesCorporateScheduleForOneOff) {
        const standaloneText = b.corpStandalone !== null ? `単独決算・申告 ${y(b.corpStandalone)} ／ ` : '単独決算不可 ／ ';
        lines.push(`年商1,000万円超の個人事業主および同区分法人は同じ法人料金表を適用（料金は税抜・該当する消費税申告業務を含む）：${standaloneText}月次記帳・経営管理サポート年額 ${y(b.corpMonthlyAnnualTotal)}（月${y(b.corpMonthly)}×12${b.corpClosingExtra > 0 ? `＋決算料${y(b.corpClosingExtra)}` : '・追加決算料0円'}）`);
      } else {
        const simpleNote = b.soleSimpleReturnEligibleRange
          ? `年商500万円以下で通常の国内単一事業所得・月次契約なし等の要件を満たす場合は簡易申告 ${y(b.soleSimpleReturnStart)}〜が優先対象（契約前に要件確認）。`
          : '';
        lines.push(`${simpleNote}年商1,000万円以下の個人（単発確定申告の基礎価格・税抜）：記帳済み ${y(b.soleOneOffBooksReadyStart)}〜／記帳込み ${y(b.soleOneOffBooksIncludedStart)}〜（消費税申告加算：簡易・特例 ${y(b.soleVatAddOnSimplifiedStart)}〜、原則 ${y(b.soleVatAddOnStandardStart)}〜）。同区分法人または月次サポート：単独 ${y(b.corpStandalone)}／月次年額 ${y(b.corpMonthlyAnnualTotal)}（料金は税抜・該当する消費税申告業務を含む）。`);
      }
    } else {
      lines.push(`[Scope] Full 12-month fiscal year starting on/after 2026-04-01, eligible SME corp, no tax credits/interim payments. Accounting fees are deducted once inside each tax base on an identical tax-treatment basis.`);
      lines.push('');
      lines.push(`[Axes 1 & 2: 2026 National Tax (100-yen floored) + User-Entered Local Tax & Social Insurance]`);
      lines.push(`Stay Sole Proprietor: Tax & Social subtotal ${y(out.sole.taxAndSocialTotal)} (Profit after fee ${y(out.sole.profitAfterFees)}, blue ${y(out.sole.appliedBlueDeduction)}, basic ${y(out.sole.basicDeduction)}, national income tax ${y(out.sole.nationalIncomeTax.total)}, local ${y(out.sole.localTaxEstimate)}, Kokuho/pension ${y(out.sole.socialInsurance)})`);
      lines.push(`Incorporate (Owner + Corp): Tax & Social subtotal ${y(out.corp.taxAndSocialTotal)} (Officer national tax ${y(out.corp.officerNationalTax.total)}, salary deduction ${y(out.corp.salaryDeduction)}, corp pre-tax profit ${y(out.corp.corpProfitBeforeTax)}, corp national tax ${y(out.corp.corpNationalTax.total)} [corp ${y(out.corp.corpNationalTax.corporateTax)} + local corp ${y(out.corp.corpNationalTax.localCorporateTax)} + defense ${y(out.corp.corpNationalTax.defenseCorporateTax)}], local ${y(out.corp.localTaxEstimate)}, social ${y(out.corp.socialInsuranceTotal)})`);
      lines.push(`Tax & Social difference (Corp - Sole): ${y(out.comparison.taxAndSocialDifferenceCorpMinusSole)}`);
      if (out.corp.corpInDeficit) {
        lines.push(`Note: Corp pre-tax loss (${y(out.corp.corpProfitBeforeTax)}). Corporate per-capita local tax still applies.`);
      }
      if (out.corp.usesAnnexTable5Approximation) {
        lines.push(`Note: Salary from ¥2.2M to under ¥6.6M uses formula approximation rather than statutory NTA Annex Table 5.`);
      }
      lines.push('');
      lines.push(`[Axis 3: 2026–2028 Consumption Tax & Invoice Checkpoint]`);
      lines.push(`- ${describe30Pct(out.consumptionTaxCheck.sole2027Rule30Status, '2027 (Base 2025)', 'en')}`);
      lines.push(`- ${describe30Pct(out.consumptionTaxCheck.sole2028Rule30Status, '2028 (Base 2026)', 'en')}`);
      lines.push('');
      lines.push(`[Axis 3: Included Items Annual Total (excludes VAT payable, incorporation fees, capex)]`);
      lines.push(`Entered fees: Sole ${y(out.sole.accountingFee)} / Corp ${y(out.corp.accountingFee)}`);
      lines.push(`Included items total: Sole ${y(out.sole.includedItemsTotal)} / Corp ${y(out.corp.includedItemsTotal)}`);
      if (out.comparison.feeComparable) {
        lines.push(`Comparable fee difference (Corp - Sole): ${y(out.comparison.feeDifferenceCorpMinusSole)}`);
        lines.push(`Combined included-items difference (Corp - Sole): ${y(out.comparison.includedItemsDifferenceCorpMinusSole)}`);
      } else {
        lines.push(`Differences withheld: match billed months and confirm identical fiscal year, tax basis, bookkeeping and VAT filing scope first.`);
      }
    }

    result.textContent = lines.join('\n');
  } catch {
    result.textContent = lang === 'ja'
      ? '入力値を確認してください。金額は0〜1,000,000,000円の整数、対象月数は1〜12の整数、事業年度開始日は2026-04-01以降を入力してください。'
      : 'Check inputs: enter whole yen between 0 and 1,000,000,000, 1–12 billed months, and fiscal year start date on or after 2026-04-01.';
  }
});

language.addEventListener('change', () => {
  const lang = language.value;
  document.documentElement.lang = lang;
  for (const el of document.querySelectorAll('[data-ja][data-en]')) {
    el.textContent = el.dataset[lang];
  }
  const source = location.protocol === 'chrome-extension:' ? 'chrome-extension' : 'github';
  document.querySelector('#pricing-link').href = `https://yuiuni.co.jp/${lang}/pricing/?utm_source=${source}&utm_medium=tool&utm_campaign=sole-vs-corp`;
  clearResult();
});

language.dispatchEvent(new Event('change'));
