# TaxSelf LK

**File your own Sri Lanka income tax return. Free.**

TaxSelf LK helps individuals prepare their own **Individual Income Tax return for the Year of Assessment 2025/2026**, the one filed on the Inland Revenue Department's **RAMIS** system, without paying a tax agent.

You answer simple questions in **English, Sinhala (සිංහල) or Tamil (தமிழ்)**. The site works out your tax, shows you every figure to confirm, and gives you a **filing pack**: every RAMIS field with its IRD cage number and the value to enter. You then log in to RAMIS yourself and press Submit yourself.

> **Deadline:** IRD has extended filing for Y/A 2025/2026 to **14 December 2026** (Notice SEC/PN/IT/2026-06).

---

## Features

- **Three languages.** English by default, with Sinhala and Tamil one tap away.
- **Guided questionnaire.** You only see the questions that apply to the income you tick.
- **Simplified or Standard return.** The site recommends the right return and lets you choose where both apply.
- **Live tax summary.** The receipt-style card updates as you type, showing assessable income, reliefs, taxable income, tax, credits, and the balance to pay or refund to claim.
- **Double confirmation.** Each section must be confirmed. If you change a figure afterwards, that section has to be confirmed again.
- **Checked twice.** Tax is calculated two independent ways on every change, and any mismatch is flagged.
- **Filing pack.** Each RAMIS field with its IRD cage number, a Copy button per value, a PDF download, and a data file (JSON) for the upcoming autofill extension.
- **Private by design.** Everything runs in your browser. Answers are saved only on your device (localStorage) and are never uploaded.

## What it covers

| Supported | Not supported (the tool stops and points you to IRD) |
|---|---|
| Salary: primary and secondary employment, APIT credit | Business or freelance income |
| Bank and finance company interest, with 10% AIT/WHT credit | Foreign income |
| Rent, with the 25% rent relief and WHT credit | Gratuity, pension commutation, other terminal benefits |
| Dividends (15% final WHT, declared but not taxed again) | Gains from selling land, shares or other investments |
| Solar panel relief (up to Rs. 600,000) | Non-resident individuals |
| Tax instalments paid directly to IRD | Qualifying payments (donations) |
| Statement of Assets and Liabilities | |

For anything not supported, IRD officers help free of charge at the head and regional offices, or call **1944**.

## Tax rules used (Y/A 2025/2026)

From the IRD forms Asmt_IIT_001/002/003/004 for 2025/2026:

- **Personal relief:** Rs. 1,800,000, capped at assessable income
- **Rent relief:** 25% of rent income
- **Solar relief:** up to Rs. 600,000
- **Progressive rates on taxable income:**

| Band | Rate |
|---|---|
| First Rs. 1,000,000 | 6% |
| Next Rs. 500,000 | 18% |
| Next Rs. 500,000 | 24% |
| Next Rs. 500,000 | 30% |
| Balance | 36% |

All money is handled as integer cents to avoid rounding errors.

**Verified against the IRD guide:** Example 1 (salary Rs. 2,880,000 + interest Rs. 140,000) gives tax Rs. 99,600 and a balance of Rs. 11,200, exactly as the guide shows. The tax figures from Examples 4, 5 and 6 also match.

## Project structure

```
public/index.html     The whole website, built and ready to deploy
vercel.json           Vercel settings (build, output folder, security headers)
package.json          npm scripts: test, build
src/
  engine.js           Tax calculation engine (cents, two independent checks)
  test.js             Tests, including IRD guide examples
  i18n.js             Questionnaire text: English, Sinhala, Tamil
  i18n_site.js        Website text: English, Sinhala, Tamil
  app.html            Page template (HTML, CSS, app logic)
  build.js            Combines src/ into index.html
```

## Development

Requires Node.js 18 or later. There are no dependencies to install.

```bash
npm test         # run the tax engine tests
npm run build    # rebuild public/index.html after editing anything in src/
```

To try it locally, open `public/index.html` in a browser, or run `npx serve public`

## Deploy to Vercel

1. On [vercel.com](https://vercel.com), choose **Add New → Project** and import this repository.
2. Set the framework preset to **Other**. The build command and output folder come from `vercel.json`.
3. Click **Deploy**. Every push to `main` redeploys automatically.

## Roadmap

- [ ] Chrome extension that fills RAMIS from the data file. The user still checks the values and presses Submit.
- [ ] Native-speaker review of the Sinhala and Tamil text
- [ ] Confirm the RAMIS field layout for the Simplified return and the dividend declaration
- [ ] More income types (business income, terminal benefits) for next year

## Disclaimer

TaxSelf LK is an independent, free self-help tool. It is **not affiliated with the Inland Revenue Department of Sri Lanka**. You are responsible for the return you submit. Check anything unusual with IRD before filing.
