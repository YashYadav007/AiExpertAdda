# Project state

## Available

- Local Windows-oriented installation and single-origin startup.
- Administrator-managed student accounts, local sessions, reset and activation controls.
- A personalized homepage, the four cores and the four AI Foundation learning areas. Only Statistics has learning material.
- All 20 Statistics skills in English and Hinglish, plus the original guide’s formula reference.
- Personal reading completion, recent visits, bookmarks, notes and language preference.
- Local test delivery, 1,000 Statistics questions, practice checks, exam review, resume, history and skill estimates. See the [coverage and review report](QUESTION_BANK.md).

## Interactive lab inventory

| Skills | Available labs |
|---|---|
| 1.1.1–1.1.3 | Conditional Venn diagram, Bayes/base-rate detector, draws with and without replacement |
| 1.2.1–1.2.3 | PMF/PDF/CDF explorer with Normal, Bernoulli, Binomial, Poisson and Uniform variants |
| 1.3.1–1.3.2 | Set operations Venn diagram and total-probability tree |
| 2.1.1–2.1.2 | Editable descriptive statistics with outlier, covariance and correlation scatter |
| 2.2.1–2.2.3 | Six-method population sampling, CLT simulation, sample size/standard error |
| 2.3.1–2.3.3 | Z, t and chi-square reference curves, rejection tails, p-values and power |
| 3.1.1–3.1.2 | Fitted predictions and residuals, negative R², editable confusion matrix, ROC and precision–recall |
| 3.2.1–3.2.2 | Residual vs fitted, Q–Q and time order, response outlier/leverage/Cook’s distance, threshold and error costs |

## Boundaries of the current release

The English guide is a derived companion. Labs use shared English control labels. The progress screen groups the most recent 50 lesson visits into sessions, with a new session after 30 minutes of inactivity. Regular learning works offline after setup. Tests are in English. Written answers support self-review and remain ungraded. There is no Gemini connector. Windows execution and internal network deployment require verification on the target laptop and company network.

## Verification and release

The final Linux production build passed. Twelve backend, bank and assessment tests cover authentication, CSRF, authorization, record isolation, reset/deactivation/revocation, throttling, importer validation and backup restoration. Five numerical test groups check examples from the guide. Chromium passes the end-to-end suite and inspects both language variants for all 20 skills, plus responsive captures at 1920×1080, 1366×768 and 390×844. Reviewable screenshots are in `screenshots/`.

The project repository is [YashYadav007/AiExpertAdda](https://github.com/YashYadav007/AiExpertAdda). See TEST_REPORT.md for the current verification results.

Assessment checks cover all six formats, three levels, scoring, refresh recovery, submission locks, history, ownership and deterministic adaptation. See QUESTION_BANK.md for review limits.
