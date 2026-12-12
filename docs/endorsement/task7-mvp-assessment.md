# Task 7: MVP and Prototype Assessment — CompliBridge AI

*Assessed 11 December 2026 against Business Plan v2.2 (99 pages). Page numbers are the plan's printed page numbers.*

## What was inspected

| Evidence | What it is | How it was checked |
|---|---|---|
| **A. Live prototype**, complibridge-ai-prototype.vercel.app (cited in the plan on pages 5, 16 and 18) | Founder-built app: a JavaScript front end with a server engine behind four endpoints: `/api/rules`, `/api/case`, `/api/reconcile`, `/api/scenarios` | Read the front-end source served by the site. Called every endpoint. Sent 17 of my own worker inputs to `/api/reconcile` to check that outputs are calculated, not stored. Re-ran the 161-scenario suite. |
| **B. This repository**, `complibridge-mvp` (TanStack/React, Lovable template) | A separate web app with sign-up, dashboard, workers, alerts, audit log, "AI coach" and worker portal | Read all source files. Ran the app locally. |
| Not available | The prototype's server-side (Python) source code, the field-mapping model, the replay test harness, the throughput test, screenshots and videos | **Cannot be independently verified** (see 7.6) |

**Most important finding.** These are two different products. The live prototype (A) is the one the business plan describes, and it does demonstrate the core innovation. This repository (B) does not: it is a conventional dashboard on hard-coded sample data. Before the next application, the team should decide which codebase is "the MVP" and submit evidence only from A. If an assessor was shown B, or both, a criticism that the MVP is "only a dashboard" would be correct about B.

---

## 7.1 Assessor's comments on the MVP

**I could not complete this section.** The text supplied is the assessment brief (the Task 7 instructions), not the endorsing body's rejection letter. It contains none of the assessor's actual comments, so I cannot:

- list which assessment points relate to the MVP,
- say whether the assessor acknowledged the prototype,
- judge whether they misunderstood its function or stage,
- say whether evidence was overlooked.

**What is needed:** the rejection letter or assessor feedback, word for word. Once supplied, each comment can be mapped against the evidence below. Until then, these facts are ready to use in a response:

- The plan names a live prototype URL three times (pages 5, 16 and 18) and gives a capability register on pages 22–23. An assessor who said "no prototype exists" overlooked this.
- The plan itself claims **TRL 4** (page 16), not higher. If an assessor criticised an over-claimed TRL, check whether they read page 16.
- Every test result in the plan uses founder-built synthetic data, and the plan says so (page 18). Criticism that there is "no real-world validation" is factually correct, and the plan already concedes it.

---

## 7.2 Existing MVP functionality

Status key: **Operational** = works on inputs I supplied · **Partial** = works but incomplete or limited · **Simulated** = the output is pre-computed or scripted · **Proposed** = described in the plan only.

| Function | A. Live prototype | B. This repository |
|---|---|---|
| Data collection and processing | **Partial.** The engine processes 2 built-in synthetic employers (24 and 15 workers; 288 and 180 pay periods; 6,059 shifts for employer 1) and single-worker inputs from the "Engine test lab" form. **No file upload exists**: the source has no file input, file reader or CSV parser, so a user cannot bring their own payroll or rota export. | **Simulated.** 8 hard-coded workers. "Add worker" holds the worker in page memory only, and it is lost on refresh. |
| Automated calculations | **Operational.** Annualised pay, pro-rata CoS salary, hourly rate, hours shortfall %, working-day deadlines excluding bank holidays. Verified with my own inputs. | **Not present.** |
| Rule-based decision-making | **Operational.** 14 versioned rule records (thresholds, CoS pay duty, reporting window, absence limits, 28-day start, hours tolerance, permission alerts). Each record has legal-effect dates and a recorded date. The rule is chosen per worker from the CoS dates. | **Not present.** |
| AI / machine learning | **Simulated in the live site.** The field-mapping "predictions" and confidence scores are fixed values in `content.js` (`MAPPING`), stored alongside the correct answer (`truth`). No endpoint runs a model. A model may exist offline; it cannot be verified. LLM rule drafting is **proposed** (planned for the production build, page 10). | **Simulated.** The "AI Onboarding Coach" matches keywords against 6 scripted answers after a 0.6-second delay. It is not AI. |
| Predictive analytics | **Proposed** (risk ranking: research from Month 6, build from Month 18; page 10). | **Simulated.** The "Workforce Stability", trend and retention charts use fixed numbers. |
| Risk identification and scoring | **Operational.** Findings carry a severity (critical, high, medium, review or task). The Health Score is computed from 5 weighted components (40/20/20/10/10) into green, amber or red bands. Verified: the score changes when the "known at" date changes (76.7 amber at 1 July 2025). | **Simulated.** The licence score of 82 and the worker "risk" labels are hard-coded. |
| Automated alerts and notifications | **Partial.** Findings and the 10-working-day clocks are generated automatically and shown in the app. No email or SMS delivery. | **Simulated.** 6 fixed alert cards. The "Email/SMS alerts" toggles do nothing. |
| Personalised recommendations | **Partial.** Each finding produces an action with an owner, priority and due date from rule-based templates (`ACTION_TPL`). | **Not present.** |
| Report generation | **Operational.** A printable Sponsor Licence Health Report (`/app/report/…`) built from computed findings. | **Simulated.** "Export report" shows a "Downloaded compliance-report.pdf" message but produces no file. CSV export of the mock worker and audit lists does work. |
| Third-party system integration | **Proposed** (connectors in Months 7–12; page 37). | **Not present.** Firestore is used only to store user accounts. |
| Continuous monitoring | **Not developed.** The engine runs on request against fixed data; nothing runs on a schedule. | **Not present.** |
| Dynamic decision-making | **Operational within its scope.** Different inputs give different findings, rules and deadlines (see 7.5). "What did we know on date X" queries change the result set (12 findings live, 8 when known at 1 July 2025). | **Not present.** |

---

## 7.3 Business plan vs MVP comparison

Status uses the brief's categories. "Prototype" means evidence A; "Repo" means evidence B.

| Proposed innovation | Plan page | Existing MVP functionality | Development status | Identified gap | Required improvement |
|---|---|---|---|---|---|
| CoS reconciliation engine: salary, hourly rate, CoS salary, hours, location, absence, start, permission | 8, 18 | Prototype: all 8 checks fire correctly on my inputs; each finding states the expected value, actual value, rule ID and source records. Repo: none. | Prototype: **Fully functional** (synthetic data). Repo: **Not developed** | Pay periods before 1 April 2026 are not checked against the CoS salary (by design, under rule PAY-COS-2026). Bad input returns a raw Python error (`invalid literal for int()`). | Validate inputs and return plain-English errors. Add scenarios for malformed data. |
| Effective-dated rule engine (two time dimensions) | 9, 13 | Prototype: 14 rule records, each with legal-effect dates, a recorded date and a superseded date. The "known at" query works. Repo: none. | Prototype: **Partially functional**. Repo: **Not developed** | **Defect:** a worker whose CoS was assigned before 4 April 2024 gets **no threshold rule** (`threshold_rule: null`) and **no salary-threshold check, without any warning**. Tested: CoS assigned 1 June 2023, paid £27,600 a year → no finding. None of the 161 scenarios cover CoS dates before 4 April 2024. All 14 rules are `status: draft` (not yet adviser-signed). Going rates by occupation code are not in the library. | Add rule records for CoS assigned before 4 April 2024, as confirmed by the adviser. Make "no rule resolved" produce a review finding, never silence. Add going-rate tables (SOC 2020). Add scenarios for each gap. |
| Rule library governance: LLM drafts rule changes, adviser signs off | 9 | None in either. | **Not developed** (the plan says production build) | No sign-off workflow. Rules are all draft. | Build the draft → regression run → adviser sign-off → release workflow. Record a sign-off ID on every finding. |
| Field-mapping model (classifier with confidence threshold) | 4, 7, 10, 19 | Prototype: the mapping screen shows predictions and confidence, but these are **fixed values in the front-end file**. No upload, no inference endpoint. | **Simulated functionality** (model unverifiable) | The plan says the model "runs in the prototype" (page 4). The live site does not run it. The 87.5% / 94.4% accuracy results cannot be reproduced. | Expose a `/api/map` endpoint that takes an uploaded CSV and returns predictions and confidence. Publish the evaluation script and the 240-column test set. |
| Data ingestion (secure file upload) | 7 | Prototype: none; 2 built-in cases only. Repo: none. | **Not developed** | An assessor cannot try their own data. | CSV upload for payroll, rota and CoS records → mapping → reconciliation. |
| 10-working-day reporting clock (bank holidays excluded) | 8, 22 | Prototype: deadlines are calculated (e.g. a site change in Nov 2025 → report by 17 Nov 2025); a bank-holiday table is included. Repo: none. | Prototype: **Fully functional**. Repo: **Not developed** | Bank-holiday table is hard-coded (needs a yearly update). | Load from the GOV.UK bank-holidays feed. |
| Sponsor Licence Health Score (5 published components) | 10, 21 | Prototype: computed, weights published, banded. Repo: a hard-coded "82". | Prototype: **Fully functional**. Repo: **UI demonstration only** | Weights are not yet validated against outcomes. | Record the rationale for the weights. Have the adviser review the bands. |
| Audit log and evidence register | 11, 18 | Prototype: append-only audit entries in browser storage; evidence attached to actions. Repo: a fixed list. | Prototype: **Partially functional**. Repo: **UI demonstration only** | Prototype log is stored in the browser, not on a server, so it is not tamper-evident. | Server-side append-only log (hash-chained or write-once storage). |
| Printable Health Report | 18, 21 | Prototype: yes. Repo: fake "download" message. | Prototype: **Fully functional**. Repo: **UI demonstration only** | — | Remove the fake export from the repo, or point to the prototype report. |
| Multi-tenant platform, MFA, role-based access, UK hosting | 11 | Prototype: demo "Log in" flag only. Repo: email and password stored in Firestore, no MFA, no tenant isolation. | **Not developed** (planned Months 1–4) | — | As planned; required before any employer data. |
| Direct payroll and rota connectors | 7, 37 | None. | **Not developed** (Months 7–12) | — | As planned. |
| Explainable risk ranking | 10 | None. | **Not developed** (Month 18) | — | As planned. |
| Free Sponsor Licence Compliance Check | 22, 36 | None. | **Not developed** (Month 5) | — | Simple public questionnaire producing a risk summary. Useful lead generation and easy to demonstrate. |
| Visa expiry and right-to-work recheck reminders (90/60/30/14 days) | 5, 8 | Prototype: `RECHECK_DUE` findings at the 14-day alert verified. Repo: static alert cards. | Prototype: **Fully functional**. Repo: **UI demonstration only** | — | — |
| AI onboarding coach, worker portal, workforce analytics | Not in v2.2 (plan defers onboarding and retention, page 36) | Repo only: scripted chat, static portal and charts. | **Simulated functionality** | Contradicts the plan's stated focus. Could be read as "AI chatbot = innovation". | Remove from anything submitted for endorsement. |

---

## 7.4 Technology Readiness Level

**Current level: TRL 4 for the prototype (A); TRL 2–3 for this repository (B).**

- **Prototype (A), TRL 4.** The core method (rule resolution by CoS date plus pay-period reconciliation) is integrated and validated in a laboratory environment, on synthetic data and through a working API. I reproduced the 161/161 scenario pass and checked dynamic outputs. It is **not** TRL 5: nothing has run on real payroll or rota exports, there is no upload path, and the mapping model is not live. This matches the plan's own claim (page 16).
- **Repository (B), TRL 2–3.** A UI concept. It holds no implementation of the core method.

| Stage | Meaning | Where CompliBridge is |
|---|---|---|
| Conceptual prototype | Screens that show the idea; no working logic | Repository B |
| Proof of concept | Core algorithm works on test data | **Prototype A** (its engines go somewhat beyond a bare proof of concept) |
| Functional MVP | A real user can bring their own data and get correct output end to end, securely | Not yet: needs upload, mapping, authentication and tenant isolation |
| Commercially deployable | Secure, multi-tenant, supported, validated on real customers | Planned, Months 6–12 |

**Is the assessor's TRL criticism justified?** Cannot be judged without the letter. If the assessor said the product is below TRL 5 or not validated in a relevant environment, that is **correct**, and the plan agrees. If they said there is no working technology, the prototype evidence contradicts that.

**To reach TRL 5** (component validation in a relevant environment), as set out on page 17:

1. CSV upload plus a live mapping endpoint.
2. Run on exports from at least 4 real payroll and rota systems not used in training, under a data-sharing agreement, with pseudonymised data.
3. Reach at least 95% of auto-mapped columns correct, with 100% of salary-test pay elements confirmed by the employer.
4. Security work (DPIA, Cyber Essentials, penetration test) must come first, Month 4.

---

## 7.5 Technical innovation validation

| Aspect | Assessment |
|---|---|
| Proprietary algorithms | **Present in A.** Bitemporal rule resolution keyed to the CoS assignment date, plus per-period reconciliation with tolerance bands (10–20% short = review; larger = finding). This is domain logic, not a standard library. |
| Technical architecture | **Demonstrated in A:** rule store → resolution → reconciliation → findings → clocks → actions → score, with source-record IDs on each finding. The production architecture (Azure, PostgreSQL, multi-tenant) is **proposed**. |
| Decision-making logic | **Deterministic and explainable.** Every finding lists the expected value, the actual value, the rule version and the source records. Verified on my inputs. |
| Data processing | Works on structured synthetic records. **Raw export parsing is not demonstrated.** |
| Automation | Calculation and deadline automation are real. Scheduling, notifications and connectors are not built. |
| AI implementation | **Weakest area.** The only AI component claimed as built (field mapping) is shown with pre-computed outputs on the live site. LLM drafting and risk ranking are planned. The innovation does not depend on AI, but the plan's wording on page 4 ("runs in the prototype") over-states what can be shown. |
| Competitive differentiation | Credible. Payroll and rota reconciliation against the individual CoS plus date-effective rules is not a dashboard feature. The plan (page 13) bases this on suppliers' published material, which cannot prove what competitors lack. |
| Barriers to replication | Moderate. The adviser-signed rule library, the scenario suite and the mapping training data are the real moat. The code alone could be replicated in months. |
| IP potential | Know-how and the trade mark are realistic. Patentability of the resolution method is uncertain; the plan correctly defers it to a patent attorney (page 23). |

**Verdict:** prototype A demonstrates the core innovation. Repository B is a conventional interface. Its "AI coach" and dashboard are **not** evidence of innovation and should not be presented as such.

---

## 7.6 Testing and validation evidence

| Area | Evidence | Verified? |
|---|---|---|
| Functional testing | 161 founder-written scenarios in 12 categories, all passing, re-run live in 22 ms. | **Verified** (re-run by me) |
| Algorithm accuracy | 85/85 and 89/90 planted breaches in synthetic 12-month replays (page 18). | **Not verifiable.** The replay harness is not exposed. |
| Real-world use cases | 2 synthetic employers (a care group and a restaurant group) | Verified as synthetic. **No real employer data.** |
| Input/output validation | The engine accepts bad values and returns a raw Python exception. | **Weak**: tested |
| Performance benchmarking | 1,000 workers, 12,000 pay periods in 0.76 s (page 19) | **Not verifiable** |
| Error handling | Front end shows an error box; the back end leaks exception text. | **Weak** |
| Edge cases | Covered: 22 July 2025 boundary, transitional workers with CoS from May 2024, four-weekly pay, bitemporal queries. **Missing:** CoS assigned before 4 April 2024 (a defect found), malformed files, part-time and zero-hours patterns, multiple CoS per worker, mid-period changes. | Partly |
| Customer usability testing | None reported. | — |
| Security testing | None yet (planned Month 4). Repo B stored plaintext passwords until this week's fix. | — |
| Stated limitations | The plan's capability register (pages 22–23) is honest and well structured. | — |

**Market validation vs product validation.** The 10-sponsor study (pages 5 and 32–35: 5.4 hours a week, 7.9/10 interest) is **demand** evidence. It does not validate that the product works. Product evidence consists only of the founder tests above. Every product test so far was designed and run by the founders on their own synthetic data. The independent test set (40 or more scenarios written outside the team) and the adviser review are both still in the future (Month 3).

---

## 7.7 Improvement roadmap (before the next application)

| # | Required functionality | Technical implementation | Expected output | Testing method | Priority |
|---|---|---|---|---|---|
| 1 | One evidence codebase | Retire repository B from submissions, or rebuild its screens on prototype A's API. Remove the AI coach, worker portal and fake exports. | An assessor sees only real, working features | Walk-through checklist: every visible feature traced to working code | **Critical** |
| 2 | Fix the pre-April-2024 CoS gap | Add rule records for CoS assigned before 4 April 2024 (values confirmed by an IAA adviser). If no rule resolves, raise a `NO_RULE_RESOLVED` review finding. | No worker is left unchecked without the employer knowing | New scenarios for CoS assigned in 2021, 2022, 2023 and March 2024, plus a "no rule" case | **Critical** |
| 3 | Bring-your-own-data upload | CSV upload for CoS records, payroll and rota → parse → mapping → reconciliation. Synthetic or pseudonymised data only until the security work is done. | An assessor can upload a sample file and get findings | Test files in 5 or more payroll formats, including malformed rows | **Critical** |
| 4 | Live field-mapping model | `/api/map` endpoint running the trained classifier; returns predictions and confidence; low-confidence columns go to the user | The AI claim becomes demonstrable | Publish the evaluation script; hold-out formats; report column-level accuracy as on page 22 | **High** |
| 5 | Independent test set | 40 or more scenarios written by someone outside the team (ideally the adviser), run against the API | Removes the "self-graded" objection | Publish the pass/fail report with each scenario | **High** |
| 6 | Reproducible replay and benchmark | Ship the replay generator and the timing script as a command or endpoint | The 85/85, 89/90 and 0.76 s claims become checkable | The assessor (or you, on a recording) runs it end to end | **High** |
| 7 | Input validation and error handling | Schema validation on every endpoint; plain-English errors; no stack text | Robustness evidence | Fuzz and malformed-input tests | **High** |
| 8 | Adviser sign-off on rule versions | Draft → regression → sign-off states; sign-off ID stored on each finding | Rule governance demonstrated, not just described | Change one rule; show the regression run and the sign-off record | **Medium** |
| 9 | Server-side audit log | Append-only table with hash chaining | Tamper-evident trail | Try to alter an entry; the check fails | **Medium** |
| 10 | Real authentication and tenant isolation | MFA, roles, per-employer data isolation | Security baseline before pilots | Access tests across two tenants; penetration test in Month 4 | **Medium** (before real data: critical) |
| 11 | Free Compliance Check | Public questionnaire → risk summary | Lead tool; easy to demo | Usability test with 3–5 sponsors | **Low** |
| 12 | Demo pack | 5-minute recorded walk-through: upload → mapping → findings → clock → report; a one-page capability register with links | An assessor can verify everything without help | — | **High** |

---

## 7.8 Final verdict

1. **Is the MVP technically functional?** The prototype (A): **yes**, for its engines on synthetic data. This repository (B): **no**; it is a front end on fixed data.
2. **Does it demonstrate the core innovation?** A: **largely yes** (rule resolution by CoS date, plus reconciliation, plus a traceable finding). Gaps: no live AI mapping, no upload, and the pre-April-2024 defect. B: **no**.
3. **Is it simply a data-entry or dashboard application?** A: **no**. B: **yes**.
4. **Does it independently process information and generate meaningful outputs?** A: **yes**. Verified with 17 of my own inputs giving different, correct findings, rules and deadlines. B: **no**.
5. **Is the assessor's MVP criticism justified?** **Cannot be answered without the assessor's comments.** Criticism of B, or of the lack of real-data validation, would be justified.
6. **Can it be challenged with existing evidence?** **Partly.** The live API, the reproducible 161/161 suite and the dynamic outputs rebut "no working technology". The AI and accuracy claims cannot be rebutted yet: they are not reproducible from the live site.
7. **What is missing?** File upload; a live mapping model; adviser-signed rules; going-rate tables; pre-April-2024 rules; independent testing; reproducible replay and benchmark; input validation; server-side audit; authentication and tenant isolation; scheduled monitoring; notifications; connectors; risk ranking; the free compliance check.
8. **What technical evidence should be submitted?**
   - The live URL with a step-by-step script.
   - The recorded demo.
   - The `/api/scenarios` output.
   - The independent test-set report.
   - The mapping evaluation script and results.
   - The replay and benchmark scripts.
   - The rule library export with legal-effect and recorded dates.
   - The capability register, marked "verified by" for each line.
   - An architecture diagram.
   - **Not** repository B, unless it is rebuilt on A.
9. **Is it developed enough for a fresh application?** **Borderline.** The engine is a strong TRL 4 proof of concept. Items 1–7 in the roadmap are needed for an assessor to verify it without trusting founder-reported numbers.
10. **Minor improvements, substantial development or complete redevelopment?**
    - Prototype A: **substantial development**. Upload, live mapping, the rule-gap fix and independent tests are real engineering, but the foundation is sound.
    - Repository B: **complete redevelopment or retirement**. Little of it carries into the plan's product beyond the login and settings screens.

---

### Items that could not be independently verified

- The field-mapping model's existence and its accuracy (87.5% / 94.4%).
- The 85/85 and 89/90 replay results.
- The 0.76-second throughput.
- The prototype's server source code.
- Any adviser review of the rules (all 14 rules are marked `draft`).
- The assessor's actual comments.
