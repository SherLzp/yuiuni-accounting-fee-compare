# YUIUNI Accounting Fee Compare

無料の会計費用比較・法人成り3軸比較ローカルツール集（日本語・English対応）。
Free local calculators for comparing accounting quotes and estimating 2026 sole-proprietor vs incorporation trade-offs in your browser.

- No sign-up, backend, telemetry, persistent storage or browser permissions.
- Figures are neither stored nor sent. External links do not contain input amounts.
- Provided by YUIUNI, not an independent market ranking. Formal tax advice and filing are handled by the licensed tax professional you engage; YUIUNI works with 辻 尚之税理士事務所 (registration no. 43865).

## Eight local tools and their scope

1. **Annual Accounting Fee Compare: [`index.html`](https://sherlzp.github.io/yuiuni-accounting-fee-compare/) + `quote-comparison-template.csv`**
   - Pure arithmetic quote comparator (`monthly × billed months + closing + necessary extras`). **Not a tax calculator.**
   - Only shows a difference when billed periods match and the user checks the same-scope confirmation box.
   - Contains no copied competitor quotes or auto-selected YUIUNI prices.
2. **2026 Sole Proprietor (>¥10M) vs Incorporation 3-Axis Tool: [`sole-vs-corp.html`](https://sherlzp.github.io/yuiuni-accounting-fee-compare/sole-vs-corp.html) + `sole-vs-corp-checklist.csv`**
   - Mechanical national-tax estimate for a full 12-month fiscal year starting on or after 2026-04-01 (eligible SME, no tax credits or interim payments), using NTA primary tables verified Dec 2026 ([No.1199](https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1199.htm), [No.1410](https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1410.htm) with Note 2 table and quick-formula approximation for ¥2.2M to under ¥6.6M, [No.2260](https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/2260.htm), [No.2072](https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/2072.htm), [No.5759](https://www.nta.go.jp/taxes/shiraberu/taxanswer/hojin/5759.htm), [No.6501](https://www.nta.go.jp/taxes/shiraberu/taxanswer/shohi/6501.htm), [No.6531](https://www.nta.go.jp/taxes/shiraberu/taxanswer/shohi/6531.htm), [Reiwa 8 Invoice revisions](https://www.nta.go.jp/taxes/shiraberu/zeimokubetsu/shohi/keigenzeiritsu/invoice-review/index.htm)).
   - Local taxes (resident/business/per-capita taxes) and social insurance (National Health Insurance / Employees' Health Insurance & Pension) are user-entered rather than auto-guessed. Compared accounting fees enter each option's tax base once; fee and combined differences stay hidden unless billed months match and same-scope confirmation is checked.
   - Excludes short-FY proration, tax credits, consumption-tax cash payable, incorporation disbursements and capital expenditure. Individual tax decisions and filings require an engaged licensed tax accountant (zeirishi).
3. **2026 Deficit Corp 10-Year Blue-Return Loss Carryforward & Quote Tool: [`deficit-loss.html`](https://sherlzp.github.io/yuiuni-accounting-fee-compare/deficit-loss.html) + `deficit-loss-checklist.csv`**
   - Consecutive full 12-month fiscal year FIFO loss carryforward simulator starting on or after 2026-04-01 (annual taxable income <= ¥1B), verified Dec 28, 2026 against primary government rules: [NTA No.5762](https://www.nta.go.jp/taxes/shiraberu/taxanswer/hojin/5762.htm) (10-year FIFO carryforward for FYs >= 2018-04-01 / 9 years prior; SME 100% vs non-SME 50% cap; continuous filing; specific-control restriction for prior-year losses), [NTA No.5763](https://www.nta.go.jp/taxes/shiraberu/taxanswer/hojin/5763.htm) (SME carryback requiring continuous prior blue returns, timely loss-year return & simultaneous claim; non-SME suspended for FYs ending through 2028-03-31), [NTA No.5100](https://www.nta.go.jp/taxes/shiraberu/taxanswer/hojin/5100.htm) (new-company blue return due the day before the earlier of the 3-month elapsed date and FY1 end), [NTA No.5930](https://www.nta.go.jp/taxes/shiraberu/taxanswer/hojin/5930.htm) (7-year ordinary / 10-year blue-loss & white disaster-loss retention from day after filing deadline, plus R8.4.1+ 7-year related-party docs), [NTA No.5759](https://www.nta.go.jp/taxes/shiraberu/taxanswer/hojin/5759.htm) & [MOF corporate tax guidance](https://www.mof.go.jp/tax_policy/summary/corporation/c01.htm) (15% SME measure through 2027-03-31 starts, statutory 19% from 2027-04-01 unless extended, 19% excluded SME, 23.2% over ¥8M & non-SME), Local Corporate Tax Act (10.3%), [NTA Defense Special Corporate Tax leaflet](https://www.nta.go.jp/publication/pamph/pdf/0025004-109_1.pdf) (4% over ¥5M base), [NTA Guideline](https://www.nta.go.jp/law/jimu-unei/hojin/000703-3/01.htm) (updated Jun 30, 2026, revoking blue approval from the 2nd consecutive late/unfiled FY onward), and [MIC corporate inhabitant tax](https://www.soumu.go.jp/main_sosiki/jichi_zeisei/czaisei/czaisei_seido/150790_08.html) / [Tokyo Metropolitan Tax Bureau](https://www.tax.metro.tokyo.lg.jp/kazei/work/houjinji).
   - Separates active deficit companies (published bands excl. tax, applicable VAT filing included) from dormant zero-operations filings (¥40,000 excl. tax, ¥0 turnover required, separate pre-confirmed VAT handling), guards quote differences behind matching billed months + same-scope confirmation, and keeps per-capita local tax user-entered.

4. **Corporate consumption tax before an equipment purchase ([Japanese comparison and checklist](https://sherlzp.github.io/yuiuni-accounting-fee-compare/vat-equipment.html))**
   - Compares the national portion for one period using previously verified ordinary and additional equipment input credits. It does not determine eligibility, file returns, calculate local tax, or promise refunds. Includes a worked example and an editable local CSV.
   - References: [NTA No.6505](https://www.nta.go.jp/taxes/shiraberu/taxanswer/shohi/6505.htm), [NTA No.6401](https://www.nta.go.jp/taxes/shiraberu/taxanswer/shohi/6401.htm) and [2026 invoice updates](https://www.nta.go.jp/taxes/shiraberu/zeimokubetsu/shohi/keigenzeiritsu/invoice-review/index.htm). The comparison stays offline after the page loads.

5. **Director housing before the lease ([Japanese checklist and comparison](https://sherlzp.github.io/yuiuni-accounting-fee-compare/director-housing.html))**
   - Small, non-luxury homes rented by the Japanese company and lent to a director. Separates private and confirmed apportioned shared area, and leaves results blank for incomplete input or a different housing category. Arithmetic only; never determines payroll tax or tax savings.
   - Inputs stay in the browser and the CSV is editable locally. Rule sources: [NTA No.2600](https://www.nta.go.jp/taxes/shiraberu/taxanswer/gensen/2600.htm), [common areas](https://www.nta.go.jp/law/shitsugi/gensen/03/28.htm) and [fixed asset tax basis](https://www.nta.go.jp/law/shitsugi/gensen/03/04.htm).

6. **Director bonus notice and payment ([Japanese reconciliation sheet](https://sherlzp.github.io/yuiuni-accounting-fee-compare/bonus-reconcile.html))**
   - Compares confirmed records per payment, using actual versus notified calendar dates and gross yen. Dates and amounts are not inferred from bank net deposits. No filing, withholding calculation, deadline determination, or deductibility finding.
   - An editable CSV and script-free examples remain usable offline. [NTA No.5211](https://www.nta.go.jp/taxes/shiraberu/taxanswer/hojin/5211.htm) provides the rule context.

7. **Invoice purchase check ([Japanese comparison and CSV](https://sherlzp.github.io/yuiuni-accounting-fee-compare/invoice-purchase-check.html))**
   - Compares one standard-rate domestic taxable purchase for a company applying the general scheme. Covers September 2026 through December 2027. Separates an eligible purchase under ¥10,000, a stored valid invoice, and the 80%/70% transitional comparison for non-registered suppliers.
   - A missing record, unknown registration/eligibility, or unconfirmed transitional requirements is not ¥0. The model is not a statutory filing computation. References: [NTA Q111](https://www.nta.go.jp/taxes/shiraberu/zeimokubetsu/shohi/keigenzeiritsu/pdf/qa/111.pdf), [Q112](https://www.nta.go.jp/taxes/shiraberu/zeimokubetsu/shohi/keigenzeiritsu/pdf/qa/112.pdf), and [Q113](https://www.nta.go.jp/taxes/shiraberu/zeimokubetsu/shohi/keigenzeiritsu/pdf/qa/113.pdf).
   - The CSV uses UTF-8, comma separation and quoted formulas. To recalculate in LibreOffice, choose UTF-8 and comma, and enable Evaluate formulas. Use the sample rows to check whether the import is working before entering your own numeric values.

8. **Corporate consumption tax interim filing ([comparison and CSV](https://sherlzp.github.io/yuiuni-accounting-fee-compare/vat-interim.html))**
   - Shows the standard filing count for domestic corporations with full-year taxable periods, using prior-year final national consumption tax without the local portion. Compares the two confirmed national amounts only when the standard count is one.
   - Separates missing figures from a verified ¥0. It neither determines a payment deadline nor calculates the final liability. Uses [NTA No.6609](https://www.nta.go.jp/taxes/shiraberu/taxanswer/shohi/6609.htm). The static table and the downloadable CSV remain available without JavaScript.

## Run locally & test

Serve this directory using a local HTTP server and open `index.html`, `sole-vs-corp.html`, `deficit-loss.html`, `vat-equipment.html`, `director-housing.html`, `bonus-reconcile.html`, `invoice-purchase-check.html` or `vat-interim.html`. No build or dependencies.

```sh
python3 -m http.server 8190 --bind 127.0.0.1
node --test ./*.test.mjs
```

## Load as an unpacked Chrome extension

Open `chrome://extensions`, enable Developer mode, choose Load unpacked, and select this directory.
The toolbar popup opens `index.html`. No page reading, host permissions, service worker or remote code.
This repository is not a claim that Chrome Web Store review or listing has been completed.

## Reference pricing and scope

For current published fees and service boundaries, visit [YUIUNI pricing](https://yuiuni.co.jp/ja/pricing/) (all amounts are in JPY excluding tax; corporate turnover bands and sole proprietors >¥10M or on monthly support include applicable consumption-tax filing work, while ongoing monthly bookkeeping and management support is not a standalone tax advisory retainer). Corporate annual-only closing includes the covered year's bookkeeping preparation; confirm each quote and scope before comparing.

## Online Japanese simulator, Excel handover kit & practical guides (no sign-up)

- [YUIUNI 税理士費用の年間総額比較・節税体制シミュレーター](https://yuiuni.co.jp/ja/tools/zeirishi-fee-comparison/)
- [YUIUNI 丸投げ引継ぎ・初年度節税チェックExcelキット](https://yuiuni.co.jp/ja/tools/zeirishi-handover-kit/)
- [赤字法人の単独決算・繰越欠損金引継ぎガイド（年商2,000万以下15万円・税抜）](https://yuiuni.co.jp/ja/insights/fee-closing15-deficits-red-ink-closing/)
- [新設法人1期目の税理士選び：月次 vs 単独決算と初年度節税・届出7選](https://yuiuni.co.jp/ja/insights/new-company-first-year-tax-saving-and-fee-guide/)
- [freee・マネーフォワード・弥生の入力停滞からの丸投げ移行ガイド](https://yuiuni.co.jp/ja/insights/cloud-accounting-stalled-marunage-tax-saving/)
- [税理士紹介サイトと料金公開事務所への直接依頼の違い・見積り比較5軸](https://yuiuni.co.jp/ja/insights/tax-referral-site-vs-direct-fixed-fee-comparison/)
- [個人事業主だけのインボイス3割特例（令和9・10年分）ガイド](https://yuiuni.co.jp/ja/insights/sole-proprietor-invoice-30-percent-special-rule-2027-2028/)

## Privacy and support

Read [privacy.html](privacy.html). Questions: [YUIUNI contact](https://yuiuni.co.jp/ja/consultation/).

Licensed under MIT. No customer information is included.
