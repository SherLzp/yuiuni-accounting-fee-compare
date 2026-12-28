import { simulateDeficitLossCarryforward2026 } from './deficit-loss.mjs';

const form = document.querySelector('#deficit-form');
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
    'annual-turnover': 12000000,
    'fy1-income': -4500000,
    'fy2-income': 3000000,
    'fy3-income': 6000000,
    'fy4-income': 9000000,
    'fy5-income': 10000000,
    'per-capita-tax': 70000,
    'quote-a-months': 12,
    'quote-a-fee': 150000,
    'quote-b-months': 12,
    'quote-b-fee': 360000,
  };
  for (const [id, val] of Object.entries(sample)) {
    const el = document.querySelector(`#${id}`);
    el.value = String(val);
    el.setAttribute('aria-invalid', 'false');
  }
  document.querySelector('#fy-start-date').value = '2026-04-01';
  document.querySelector('#corp-type').value = 'sme_general';
  document.querySelector('#sme-rate-policy').value = 'statutory_19_from_20270401';
  document.querySelector('#company-status').value = 'active_deficit';
  document.querySelector('#blue-approved').value = 'yes';
  document.querySelector('#continuous-filing').value = 'yes';
  document.querySelector('#books-10yr').value = 'yes';
  document.querySelector('#late-filings').value = '0';
  document.querySelector('#control-change-year').value = 'none';
  document.querySelector('#prior-blue-status').value = 'no_prior_tax';
  document.querySelector('#same-scope').checked = false;
  clearResult();
});

form.addEventListener('submit', event => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  const lang = language.value;

  const companyStatus = document.querySelector('#company-status').value;
  const annualTurnover = readInt('annual-turnover');
  if (companyStatus === 'dormant_zero_ops' && annualTurnover > 0) {
    document.querySelector('#annual-turnover').setAttribute('aria-invalid', 'true');
    result.textContent = lang === 'ja'
      ? '入力矛盾：完全休業法人（事業取引ゼロ）を選択した場合、年間売上高は0円にしてください。売上がある赤字法人は「売上・経費取引のある赤字・創業法人」を選択してください。'
      : 'Input mismatch: dormant zero-operations status requires ¥0 annual turnover. For active deficit companies with sales, select the active deficit corporation option.';
    return;
  }

  const controlVal = document.querySelector('#control-change-year').value;
  const controlChangeApplicableYear = controlVal === 'none' ? null : Number(controlVal);

  try {
    const out = simulateDeficitLossCarryforward2026({
      fiscalYearStartDate: document.querySelector('#fy-start-date').value,
      fiscalYearMonths: 12,
      corpType: document.querySelector('#corp-type').value,
      smeLowRatePolicy: document.querySelector('#sme-rate-policy').value,
      companyStatus,
      annualTurnover,
      blueReturnApprovedAtLoss: document.querySelector('#blue-approved').value === 'yes',
      continuousFiling: document.querySelector('#continuous-filing').value === 'yes',
      booksRetained10Yr: document.querySelector('#books-10yr').value === 'yes',
      consecutiveLateFilings: Number(document.querySelector('#late-filings').value),
      controlChangeApplicableYear,
      priorYearBlueStatus: document.querySelector('#prior-blue-status').value,
      annualIncomes: [
        readInt('fy1-income'),
        readInt('fy2-income'),
        readInt('fy3-income'),
        readInt('fy4-income'),
        readInt('fy5-income'),
      ],
      perCapitaLocalTaxAnnual: readInt('per-capita-tax'),
      quoteAMonths: readInt('quote-a-months'),
      quoteAFee: readInt('quote-a-fee'),
      quoteBMonths: readInt('quote-b-months'),
      quoteBFee: readInt('quote-b-fee'),
      sameScopeFees: document.querySelector('#same-scope').checked,
    });

    const y = v => fmtYen(v, lang);
    const lines = [];

    if (lang === 'ja') {
      const rateModeNote = out.scope.usesHypotheticalFrozen15Rate
        ? '【仮定税率モード】令和9年（2027年）4月1日以後開始年度も中小年800万円以下15%特例が延長されたと仮定した参考試算です（現行公布法令の特例期限は2027-03-31開始まで）。'
        : '【現行法令ベース】中小法人（適用除外事業者以外）の年800万円以下15%特例は2027-03-31開始年度まで適用し、2027-04-01以後開始年度は法人税法本則19%で算定しています。';
      lines.push(`【前提範囲】令和8年（2026年）4月1日以後開始の連続した完全12か月事業年度・年所得10億円以下（税額控除・中間納付・短期事業年度月割なし）。各期の入力所得は通常経費・会計費用控除後の税務所得（赤字はマイナス）として扱い、会計費用を二重控除しません。`);
      lines.push(rateModeNote);
      lines.push('');
      lines.push(`【1. 5期間の青色欠損金10年繰越シミュレーション（国税3税：法人税＋地方法人税10.3%＋防衛特別法人税4%）】`);
      lines.push(`・繰越控除なしの場合の国税累計：${y(out.totals.totalTaxWithoutCarryforward)}`);
      lines.push(`・繰越控除ありの場合の国税累計：${y(out.totals.totalTaxWithCarryforward)}`);
      lines.push(`・繰越保全で軽減される国税合計（5期間）：${y(out.totals.totalNationalTaxSaved)}（使用欠損金 ${y(out.totals.totalAppliedLoss)} ／ 5期末繰越残高 ${y(out.totals.endingCarryforwardBalance)} ／ 失効 ${y(out.totals.totalExpiredLoss)}${out.totals.totalForfeitedByControlChange > 0 ? ` ／ 支配変更制限 ${y(out.totals.totalForfeitedByControlChange)}` : ''}）`);
      lines.push(`・赤字でも毎年発生する入力均等割（5期間計）：${y(out.totals.totalPerCapitaLocalTax)}（1期 ${y(out.years[0].perCapitaLocalTax)}×5期）`);
      lines.push(`※国税3税のみの機械試算です。実務上は法人住民税（法人税割）・法人事業税（所得割）の軽減も別途生じ得ますが、自治体・超過課税により異なるため自動推計していません。`);

      lines.push('');
      lines.push(`【年度別明細（FIFO古い年度順・1,000円／100円未満切捨て反映）】`);
      for (const yr of out.years) {
        const extra = [];
        if (yr.forfeitedByControlChange > 0) extra.push(`支配変更制限で適用前欠損失効 ${y(yr.forfeitedByControlChange)}`);
        if (yr.newLossAdded > 0) extra.push(`青色欠損発生 +${y(yr.newLossAdded)}`);
        if (yr.newLossDisallowed > 0) extra.push(`繰越対象外欠損 ${y(yr.newLossDisallowed)}`);
        if (yr.appliedLoss > 0) extra.push(`繰越控除 -${y(yr.appliedLoss)}`);
        if (yr.expiredLoss > 0) extra.push(`期限切れ ${y(yr.expiredLoss)}`);
        const ratePct = Math.round(yr.taxWithCarryforward.lowBracketRate * 1000) / 10;
        lines.push(`第${yr.yearNumber}期（${yr.fyStartDate}〜${yr.fyEndDate}・800万以下帯${ratePct}%）：控除前所得 ${y(yr.preLossIncome)} ／ ${extra.join('・') || '増減なし'} ／ 国税 ${y(yr.taxWithCarryforward.total)}（軽減 ${y(yr.nationalTaxSaved)}） ／ 期末残高 ${y(yr.endingCarryforwardBalance)}`);
      }

      lines.push('');
      lines.push(`【2. 青色要件・取消リスク・繰戻し還付（No.5762／No.5763／No.5930／事務運営指針）】`);
      if (out.eligibility.blockers.length === 0) {
        lines.push(`・繰越適用前提：青色承認・連続申告・10年帳簿保存の基本要件を充足前提で試算。`);
      } else {
        const map = {
          not_blue_return: '赤字発生期に青色申告書を提出していない（白色）ため繰越控除不可（No.5762）',
          broken_continuous_filing: 'その後の事業年度で連続して確定申告書を提出していないため繰越控除不可（No.5762）',
          missing_10yr_book_retention: '青色欠損金発生年度の確定申告期限翌日から10年間の帳簿書類保存を満たさないため繰越控除を停止計上（No.5930）',
        };
        for (const b of out.eligibility.blockers) lines.push(`・【適用不可要因】${map[b]}`);
      }
      if (out.eligibility.controlChangeApplicableYear !== null) {
        lines.push(`・【特定支配関係制限（No.5762）】第${out.eligibility.controlChangeApplicableYear}期を適用事業年度として、同事業年度より前に生じた欠損金（${y(out.totals.totalForfeitedByControlChange)}）のみ繰越制限を適用しました（適用事業年度以降に新たに生じた青色欠損金は別扱い）。`);
      }
      if (out.eligibility.warnings.includes('one_late_filing_risk')) {
        lines.push(`・【注意】1期のみの期限後申告は事務運営指針上直ちに自動取消ではありませんが、無申告加算税等のリスクがあり、欠損金の繰戻し還付（No.5763）は期限内申告要件を満たせず利用不可となります。次期も遅れて2期連続になると、その2期目以後の青色承認が取り消されます。`);
      }
      if (out.eligibility.warnings.includes('two_consecutive_late_revocation_from_fy2')) {
        lines.push(`・【重要警告】国税庁事務運営指針 記4（令和8年6月30日改正）により、2事業年度連続の期限後・無申告は「その連続2期目の事業年度以後」の青色承認が取り消されます。本試算では第1・2期連続遅延を想定し、第2期以降の新規欠損金を繰越対象外としました（取消前の第1期青色欠損金は、連続申告と法定保存を維持する前提で残存）。`);
      }

      const cbMap = {
        candidate_requires_simultaneous_claim: '【繰戻し還付の検討対象（No.5763）】適格中小企業者等かつ前期からの連続青色・第1期期限内申告前提のため候補。適用には確定申告書と同時に「欠損金の繰戻しによる還付請求書」の提出が必須です（還付充当分は繰越残高から減額）。',
        unverified_prior_blue_continuity: '【繰戻し還付（No.5763）判定留保】前期（還付所得事業年度）から連続して青色申告書を提出していることが未確認のため適用可否を留保しています。',
        ineligible_late_loss_year_return: '【繰戻し還付不可（No.5763）】通常の繰戻し還付は欠損事業年度の青色確定申告書を提出期限までに提出することが必須要件のため、期限後申告では適用できません。',
        suspended_non_sme_through_20280331: '【繰戻し還付停止期間（No.5763）】中小企業者等以外の法人は令和10年（2028年）3月31日までに終了する事業年度の欠損金について原則不適用です（解散・清算・災害損失等を除く）。',
        non_sme_post_suspension_verify_legislation: '【繰戻し還付（No.5763）要法改正確認】第1期終了日が2028-03-31より後のため、現行の不適用期間終了後の税制改正・延長有無を個別にご確認ください。',
        ineligible_white_return: '【繰戻し還付不可（No.5763）】白色申告のため欠損金の繰戻し還付も適用できません。',
      };
      if (cbMap[out.eligibility.carrybackStatus]) {
        lines.push(`・${cbMap[out.eligibility.carrybackStatus]}`);
      }
      lines.push(`・【帳簿保存・令和8年新要件（No.5930）】確定申告書の提出期限の翌日から原則7年間（青色繰越欠損金または白色災害損失金額の生じた事業年度は10年間）保存が必要です。さらに令和8年4月1日以後開始年度では、関連者間取引の証憑に対価算定明細がない場合「特定事項記載書類」を申告期限までに作成・取得し7年間保存が必要です。`);

      lines.push('');
      lines.push(`【3. 同条件の年間会計見積り比較（税抜等同一基準・二重計上なし）】`);
      lines.push(`・見積りA（例：単独決算）：${y(out.feeComparison.quoteAFee)}（対象 ${out.feeComparison.quoteAMonths}か月）`);
      lines.push(`・見積りB（例：月額顧問計）：${y(out.feeComparison.quoteBFee)}（対象 ${out.feeComparison.quoteBMonths}か月）`);
      if (out.feeComparison.feeComparable) {
        lines.push(`・同条件・同期間確認済みの見積差額（B − A）：${y(out.feeComparison.feeDifferenceBMinusA)}`);
      } else {
        lines.push(`・見積差額非表示：同じ対象月数かつ同じ年度・税別・記帳範囲・消費税申告有無の確認チェックが入るまで差額は表示しません。`);
      }
      lines.push(`・参考対比（5期間の繰越保全による国税軽減額 − 初年度見積A）：${y(out.feeComparison.horizonNationalTaxSavedMinusYear1QuoteA)}（※見積Aは初年度1期分のみ。2期目以降も連続申告の費用および毎年の均等割が別途必要です。）`);

      const b = out.yuiuniBand;
      lines.push('');
      lines.push(`【参考：YUIUNI公開料金区分（すべて税抜・自社公開基準であり独立比較順位ではありません）】`);
      if (b.isDormant) {
        lines.push(`完全休業法人（事業取引ゼロ・売上0円・維持費のみ）：休業法人の年度申告 ${y(b.dormantAnnualFee)}（税抜・1社1休業年度）。※消費税申告や追加作業が必要な場合は事前確認のうえ別対応となります。`);
      } else if (b.corpMonthlyAnnualTotal === null) {
        lines.push(`年商5億円以上は個別見積りです。公式料金表をご確認ください。`);
      } else {
        const standaloneText = b.corpStandalone !== null ? `単独決算・申告 ${y(b.corpStandalone)}（12か月顧問縛りなし・申告完了後後払い） ／ ` : '単独決算対象外 ／ ';
        lines.push(`実働のある赤字・創業法人（料金は税抜・該当する消費税申告業務を含む）：${standaloneText}月次記帳・経営管理サポート年額 ${y(b.corpMonthlyAnnualTotal)}（月${y(b.corpMonthly)}×12${b.corpClosingExtra > 0 ? `＋決算料${y(b.corpClosingExtra)}` : '・追加決算料0円'}）。※月次サポートは独立の税務顧問契約ではなく、税務判断・電子申告は提携の辻 尚之税理士事務所（第43865号）が担当します。`);
      }
    } else {
      const rateModeNote = out.scope.usesHypotheticalFrozen15Rate
        ? '[Hypothetical Rate Mode] Assumes the 15% SME rate (<= JPY 8M) is hypothetically extended beyond FYs starting 2027-03-31 (not enacted under current published law).'
        : '[Current Statutory Law] Applies the 15% SME rate (non-excluded businesses) to FYs starting through 2027-03-31, and statutory 19% for FYs starting >= 2027-04-01 (excluded businesses: 19% throughout).';
      lines.push(`[Scope] Consecutive full 12-month fiscal years starting >= 2026-04-01, annual taxable income <= JPY 1B (no tax credits, interim payments, or short-FY proration). Entered figures are taxable income/loss AFTER ordinary expenses and accounting fees (no double deduction).`);
      lines.push(rateModeNote);
      lines.push('');
      lines.push(`[1. 5-Year Blue-Return 10-Year Loss Carryforward Simulation (National Corp Taxes: Corp + 10.3% Local Corp + 4% Defense)]`);
      lines.push(`- Cumulative national tax WITHOUT carryforward: ${y(out.totals.totalTaxWithoutCarryforward)}`);
      lines.push(`- Cumulative national tax WITH carryforward: ${y(out.totals.totalTaxWithCarryforward)}`);
      lines.push(`- 5-year national tax preserved by carryforward: ${y(out.totals.totalNationalTaxSaved)} (Applied ${y(out.totals.totalAppliedLoss)} / Ending balance ${y(out.totals.endingCarryforwardBalance)} / Expired ${y(out.totals.totalExpiredLoss)}${out.totals.totalForfeitedByControlChange > 0 ? ` / Control-change forfeited ${y(out.totals.totalForfeitedByControlChange)}` : ''})`);
      lines.push(`- User-entered mandatory per-capita local tax (5 years): ${y(out.totals.totalPerCapitaLocalTax)} (${y(out.years[0].perCapitaLocalTax)}/yr x 5)`);
      lines.push(`Note: National corporate taxes only. Local income-based taxes vary by municipality and are not auto-estimated.`);

      lines.push('');
      lines.push(`[Year-by-Year FIFO Schedule (1,000-yen taxable floor / 100-yen payable floor)]`);
      for (const yr of out.years) {
        const ratePct = Math.round(yr.taxWithCarryforward.lowBracketRate * 1000) / 10;
        lines.push(`FY${yr.yearNumber} (${yr.fyStartDate}~${yr.fyEndDate}, <=8M rate ${ratePct}%): Pre-loss ${y(yr.preLossIncome)} | Applied -${y(yr.appliedLoss)} | New blue +${y(yr.newLossAdded)} | Disallowed ${y(yr.newLossDisallowed)} | Forfeited ${y(yr.forfeitedByControlChange)} | Nat. tax ${y(yr.taxWithCarryforward.total)} (Saved ${y(yr.nationalTaxSaved)}) | End bal ${y(yr.endingCarryforwardBalance)}`);
      }

      lines.push('');
      lines.push(`[2. Eligibility, Revocation Risk & Carryback (NTA No.5762 / No.5763 / No.5930 / Guideline)]`);
      if (out.eligibility.blockers.length === 0) {
        lines.push(`- Basic carryforward prerequisites met in inputs (blue return, continuous filing, 10-year retention).`);
      } else {
        lines.push(`- Disqualifying factors active: ${out.eligibility.blockers.join(', ')}.`);
      }
      if (out.eligibility.controlChangeApplicableYear !== null) {
        lines.push(`- Specific-control rule (No.5762): FY${out.eligibility.controlChangeApplicableYear} treated as applicable year; only losses from prior years (${y(out.totals.totalForfeitedByControlChange)}) are forfeited.`);
      }
      if (out.eligibility.warnings.includes('one_late_filing_risk')) {
        lines.push(`- Warning: One late filing does not automatically revoke blue status on its own, but disqualifies ordinary carryback (No.5763) and risks revocation if the next FY is also late.`);
      }
      if (out.eligibility.warnings.includes('two_consecutive_late_revocation_from_fy2')) {
        lines.push(`- Critical: Under NTA Guideline §4 (updated Jun 30, 2026), 2 consecutive late/unfiled FYs revoke blue approval from the 2nd consecutive late FY onward. Assuming FY1 & FY2 are consecutive late years, new FY2+ losses are excluded while prior FY1 blue losses remain eligible if continuous filing & statutory retention continue.`);
      }
      if (out.eligibility.carrybackStatus !== 'not_applicable') {
        lines.push(`- Carryback status (No.5763): ${out.eligibility.carrybackStatus} (ordinary carryback requires continuous blue returns, timely loss-year filing, and simultaneous refund claim).`);
      }

      lines.push('');
      lines.push(`[3. Same-Scope Annual Accounting Quote Comparison (Excl. Tax)]`);
      lines.push(`- Quote A (e.g. standalone): ${y(out.feeComparison.quoteAFee)} (${out.feeComparison.quoteAMonths} mo)`);
      lines.push(`- Quote B (e.g. monthly total): ${y(out.feeComparison.quoteBFee)} (${out.feeComparison.quoteBMonths} mo)`);
      if (out.feeComparison.feeComparable) {
        lines.push(`- Confirmed same-scope difference (B - A): ${y(out.feeComparison.feeDifferenceBMinusA)}`);
      } else {
        lines.push(`- Fee difference withheld: match billed months and confirm identical fiscal year, tax basis, bookkeeping and VAT filing scope first.`);
      }
      lines.push(`- Reference only (5-year national tax saved minus Year-1 Quote A): ${y(out.feeComparison.horizonNationalTaxSavedMinusYear1QuoteA)} (Note: Quote A covers Year 1 only; Years 2–5 still require continuous filing and annual per-capita local tax.)`);

      const b = out.yuiuniBand;
      lines.push('');
      lines.push(`[Reference: YUIUNI Published Bands (JPY excl. tax; disclosed company schedule, not an independent ranking)]`);
      if (b.isDormant) {
        lines.push(`Dormant zero-operations company (¥0 turnover, maintenance only): ${y(b.dormantAnnualFee)} per dormant FY (excl. tax). Separate consumption-tax filing, if required, is assessed and confirmed beforehand.`);
      } else if (b.corpMonthlyAnnualTotal === null) {
        lines.push(`Turnover JPY 500M+: custom quote. Check YUIUNI official pricing.`);
      } else {
        const standaloneText = b.corpStandalone !== null ? `Standalone closing ${y(b.corpStandalone)} / ` : 'No standalone / ';
        lines.push(`Active deficit/startup corp (excl. tax; applicable VAT filing included): ${standaloneText}Monthly bookkeeping & management support ${y(b.corpMonthlyAnnualTotal)}/yr (${y(b.corpMonthly)} x 12${b.corpClosingExtra > 0 ? ` + ${y(b.corpClosingExtra)} closing` : ', JPY 0 extra closing'}). Monthly support is not a standalone tax advisory retainer; tax judgment & e-filing are handled by engaged licensed zeirishi Naoyuki Tsuji (#43865).`);
      }
    }

    result.textContent = lines.join('\n');
  } catch {
    result.textContent = lang === 'ja'
      ? '入力値を確認してください。所得・欠損は-1,000,000,000〜1,000,000,000円の整数、費用は0〜1,000,000,000円の整数、対象月数は1〜12の整数、開始日は2026-04-01以降を入力してください。'
      : 'Check inputs: enter integer yen in [-1,000,000,000, 1,000,000,000] for income/loss, [0, 1,000,000,000] for fees, 1–12 billed months, and start date on or after 2026-04-01.';
  }
});

language.addEventListener('change', () => {
  const lang = language.value;
  document.documentElement.lang = lang;
  for (const el of document.querySelectorAll('[data-ja][data-en]')) {
    el.textContent = el.dataset[lang];
  }
  const source = location.protocol === 'chrome-extension:' ? 'chrome-extension' : 'github';
  document.querySelector('#pricing-link').href = `https://yuiuni.co.jp/${lang}/pricing/?utm_source=${source}&utm_medium=tool&utm_campaign=deficit-loss`;
  clearResult();
});

language.dispatchEvent(new Event('change'));
