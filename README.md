# YUIUNI Accounting Fee Compare

無料の会計費用比較・法人成り3軸比較ローカルツール集（日本語・English対応）。
Free local calculators for comparing accounting quotes and estimating 2026 sole-proprietor vs incorporation trade-offs in your browser.

- No sign-up, backend, telemetry, persistent storage or browser permissions.
- Figures are neither stored nor sent. External links do not contain input amounts.
- Made by YUIUNI (operated by 株式会社 AIRAX). Commercial relationship is disclosed; this is not an independent market ranking or formal tax advice.

## Two included local tools (different scope & limits)

1. **Annual Accounting Fee Compare — [`index.html`](https://sherlzp.github.io/yuiuni-accounting-fee-compare/) + `quote-comparison-template.csv`**
   - Pure arithmetic quote comparator (`monthly × billed months + closing + necessary extras`). **Not a tax calculator.**
   - Only shows a difference when billed periods match and the user checks the same-scope confirmation box.
   - Contains no copied competitor quotes or auto-selected YUIUNI prices.
2. **2026 Sole Proprietor (>¥10M) vs Incorporation 3-Axis Tool — [`sole-vs-corp.html`](https://sherlzp.github.io/yuiuni-accounting-fee-compare/sole-vs-corp.html) + `sole-vs-corp-checklist.csv`**
   - Mechanical national-tax estimate for a full 12-month fiscal year starting on or after 2026-04-01 (eligible SME, no tax credits or interim payments), using NTA primary tables verified Dec 2026 ([No.1199](https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1199.htm), [No.1410](https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1410.htm) with Note 2 table and quick-formula approximation for ¥2.2M to under ¥6.6M, [No.2260](https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/2260.htm), [No.2072](https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/2072.htm), [No.5759](https://www.nta.go.jp/taxes/shiraberu/taxanswer/hojin/5759.htm), [No.6501](https://www.nta.go.jp/taxes/shiraberu/taxanswer/shohi/6501.htm), [No.6531](https://www.nta.go.jp/taxes/shiraberu/taxanswer/shohi/6531.htm), [Reiwa 8 Invoice revisions](https://www.nta.go.jp/taxes/shiraberu/zeimokubetsu/shohi/keigenzeiritsu/invoice-review/index.htm)).
   - Local taxes (resident/business/per-capita taxes) and social insurance (National Health Insurance / Employees' Health Insurance & Pension) are user-entered rather than auto-guessed. Compared accounting fees enter each option's tax base once; fee and combined differences stay hidden unless billed months match and same-scope confirmation is checked.
   - Excludes short-FY proration, tax credits, consumption-tax cash payable, incorporation disbursements and capital expenditure. Individual tax decisions and filings require an engaged licensed tax accountant (zeirishi).

## Run locally & test

Serve this directory using a local HTTP server and open `index.html` or `sole-vs-corp.html`. No build or dependencies.

```sh
python3 -m http.server 8190 --bind 127.0.0.1
node --test compare.test.mjs sole-vs-corp.test.mjs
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
- [新設法人1期目の税理士選び：月次 vs 単独決算と初年度節税・届出7選](https://yuiuni.co.jp/ja/insights/new-company-first-year-tax-saving-and-fee-guide/)
- [freee・マネーフォワード・弥生の入力停滞からの丸投げ移行ガイド](https://yuiuni.co.jp/ja/insights/cloud-accounting-stalled-marunage-tax-saving/)
- [税理士紹介サイトと料金公開事務所への直接依頼の違い・見積り比較5軸](https://yuiuni.co.jp/ja/insights/tax-referral-site-vs-direct-fixed-fee-comparison/)
- [個人事業主だけのインボイス3割特例（令和9・10年分）ガイド](https://yuiuni.co.jp/ja/insights/sole-proprietor-invoice-30-percent-special-rule-2027-2028/)

## Privacy and support

Read [privacy.html](privacy.html). Questions: [YUIUNI contact](https://yuiuni.co.jp/ja/consultation/).

Licensed under MIT. No customer information is included.
