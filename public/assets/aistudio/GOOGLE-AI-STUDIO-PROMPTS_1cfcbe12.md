# Smart HR-Lao · Google AI Studio Prompt Pack

Front-end prototype prompts for Smart HR-Lao (SAVAN HR). The prompts produce a clickable prototype with mock data. They are not the production system. The production build follows `SMART-HR-LAO-System-Design.md` and the Antigravity kit.

## How to use

1. Open Google AI Studio and start a new app (Build mode). Use the default model.
2. Paste **Prompt A** into a new chat. Let it finish, then run the app and check it.
3. Paste **Prompt B** in the same chat. It adds the HR screens to the existing app.
4. Paste **Prompt C** in the same chat. It adds the payroll run and dashboards.
5. Paste **Prompt D** last. It checks quality and fixes issues without adding features.

If the output is cut off, reply with: `Continue exactly from where you stopped. Do not restart.`

If a prompt is too big for one reply, ask for one screen at a time and keep the same names and file structure.

---

## Prompt A: Official Documents module (start a new app)

```
Build a single-page web app called "ເອກະສານທາງການ · Official Documents" for Smart HR-Lao, a Lao HR system. This is a front-end prototype only. There is no backend and no login. All data comes from a mock service layer that will later be replaced by a real API.

## Language and typography
- Default language is Lao (lo). Add a LO / EN toggle in the header. Every visible string comes from one dictionary file with `lo` and `en` keys. Do not hardcode text in components.
- Font stack: "Phetsarath OT", "Noto Sans Lao", system-ui, sans-serif. Load Noto Sans Lao from Google Fonts in index.html. If Phetsarath OT is installed on the machine, use it first.
- Lao text uses line-height of at least 1.6. Never truncate Lao names with an ellipsis.
- Dates: DD/MM/YYYY, with a Buddhist Era toggle (2026 CE = 2569 BE). Lao month names: ມັງກອນ, ກຸມພາ, ມີນາ, ເມສາ, ພຶດສະພາ, ມິຖຸນາ, ກໍລະກົດ, ສິງຫາ, ກັນຍາ, ຕຸລາ, ພະຈິກ, ທັນວາ.
- Money, where shown: `1,500,000 ₭`, no decimals.

## Layout
- Top bar: app name, LO / EN toggle, a placeholder user name.
- Side navigation with four items, Lao label first and English second in smaller text:
  - ໜ້າຫຼັກ · Dashboard
  - ປ້ອນຂໍ້ມູນ · Input data
  - ລາຍງານ · Report
  - ກຣາຟ · Graphic
- Content area maximum width 1280 px. Below 768 px, the side navigation becomes a top tab bar.
- Colours: primary teal `#0F7C80`; headings navy `#0B2A4A`; body text dark grey; amber `#B7791F` for draft status; green `#2E9E5B` for issued status; red `#C62828` for errors only.
- Every screen has loading, empty, and error states.

## Document types
Implement these seven types. Each has its own form fields.
1. LETTER (ໜັງສື): ຮຽນ (to), ເລື່ອງ (subject), ອ້າງອີງ (references, optional list), body (paragraphs, plus an optional numbered list), closing, signer, copy-to list.
2. INVITATION (ໜັງສືເຊີນ): same as LETTER, with event date, time, and place inside a body list.
3. NOTICE (ແຈ້ງການ): title, body, effective date, signer. No ຮຽນ field.
4. DECISION (ຂໍ້ຕົກລົງ): title `ຂໍ້ຕົກລົງ`, subject line starting with `ວ່າດ້ວຍ`, legal basis lines (list), articles `ມາດຕາ 1`, `ມາດຕາ 2`, and so on, each with text, signer. No ຮຽນ field.
5. CERTIFICATE (ໃບຢັ້ງຢືນ): holder full name, position, certified statement, start date, end date, issue date, signer. No ຮຽນ or ເລື່ອງ. The closing sentence is fixed: `ຈຶ່ງອອກໃບຢັ້ງຢືນນີ້ໃຫ້ ເພື່ອນຳໃຊ້ຕາມຄວາມເໝາະສົມ.`
6. REPORT (ບົດລາຍງານ): title, period, author, summary (at most 3 sentences, with a sentence counter), results, problems, next steps, signer.
7. MINUTES (ບົດບັນທຶກກອງປະຊຸມ): date, time, place, chair, attendees (list), agenda (list), discussion summary, decisions (list), action items table (who, what, by when), signature blocks for chair and secretary.

## Official layout of every document (A4 preview)
Follow this order exactly.
1. National header, centred and bold: `ສາທາລະນະລັດ ປະຊາທິປະໄຕ ປະຊາຊົນລາວ`, then `ສັນຕິພາບ ເອກະລາດ ປະຊາທິປະໄຕ ເອກະພາບ ວັດທະນະຖາວອນ`, then the centred ornament line `-----------ooo0ooo-----------`. Every type shows this header unless its template sets `hasNationalHeader: false`.
2. Organisation name on the left, bold. Document number on the right, for example `ເລກທີ 012/ຫກ`. Dateline on the right, for example `ນະຄອນຫຼວງວຽງຈັນ, ວັນທີ 18 ພະຈິກ 2026`.
3. Optional centred title. Then the lines ຮຽນ, ເລື່ອງ, ອ້າງອີງ, where the label is bold and the value is normal weight.
4. Body: justified paragraphs with a first-line indent of about 1.25 cm. Numbered lists are indented 1 cm.
5. Closing courtesy line `ຂໍສະແດງຄວາມນັບຖືຢ່າງສູງ.` (not used for CERTIFICATE).
6. Signature block on the right half: signer title in bold, four blank lines for signature and stamp, then the signer's full name in bold.
7. `ສຳເນົາສົ່ງ:` and the copy-to list at the bottom left, 11 pt.

Page setup: A4 (210 × 297 mm). Margins: top 20 mm, bottom 20 mm, right 20 mm, left 30 mm. Body text 12 pt, titles 14 pt bold, line spacing about 1.15. The preview is a white sheet with a subtle shadow, scaled to fit the screen width. Draft documents show a large diagonal watermark `ຮ່າງ · DRAFT`. Issued documents show no watermark.

## Screen 1: Dashboard
- Four KPI cards: drafts, in review, issued this month, cancelled. Clicking a card opens the Report screen with that status filter applied.
- A "New document" grid with one card per document type, showing its Lao name and an icon. Clicking a card starts a new draft.
- A table of the 10 most recent documents: number (or `—` for drafts), type, subject, status badge, last updated.

## Screen 2: Input data
- Left: the form for the selected type. Required fields are marked. Validation is inline. Drafts save to state every few seconds and show `ບັນທຶກແລ້ວ · Saved`.
- Right: a live A4 preview that updates as the user types.
- Date fields use a date picker with the BE toggle. If the dateline falls on a Saturday or Sunday, or on a fixed Lao public holiday (1 January, 8 March, 14 to 16 April, 1 May, 2 December), show a warning that states the weekday. Lunar holidays come from an editable list in the mock data.
- The signer is chosen from the signer list (title and name).
- Reference lists, copy-to lists, and numbered body items can be added and removed.
- Never invent names, numbers, or dates. An empty required field shows `[TO CONFIRM]` in the preview, and the Issue button stays disabled until every required field is filled.
- Action buttons: Save draft · Submit for review · Issue · Export PDF · Export Word · Print.

## Status and numbering
- Status flow: DRAFT → IN_REVIEW → ISSUED. Any draft or in-review document can be CANCELLED with a reason. Issued documents are read-only.
- Issue assigns the next number from a sequence for the current year, using the pattern `ເລກທີ {seq}/{officeCode}`. The sequence is padded to three digits (for example `012`). Numbers are never reused. A failed issue does not consume a number.
- Mock settings: officeCode `ຫກ`, and the sequence starts at 12 for the current year.

## Export and print
- Print: `window.print()`. Use `@media print` to hide everything except the A4 sheet, and `@page { size: A4; margin: 20mm 20mm 20mm 30mm; }`.
- Export PDF: uses the same print path. Show a short instruction to choose "Save as PDF" in the print dialog.
- Export Word: generate a .docx with the `docx` package. The content, margins, and fonts must match the preview. If the package cannot be loaded in this environment, keep the button visible but disabled, with a tooltip that explains why. The PDF and print paths must keep working.

## Screen 3: Report (register)
- A table of all documents: number, date, type, subject, signer, status.
- Filters: date range (CE or BE), type, status, and free-text search.
- Export the filtered table to CSV.

## Screen 4: Graphic
- For REPORT documents and for the register: a bar chart of documents by type, and a bar chart of documents issued by month. Use recharts.
- Every chart has a data table beside it and a one-sentence text description.

## Mock data and service layer
- Three signers. Use placeholder names only, such as `ທ່ານ ຕົວຢ່າງ ກ`. Do not use real personal data.
- Eight sample documents across the seven types, with mixed statuses.
- Create `services/documents.ts`. It exports functions named like the real API: `listTemplates`, `createDraft`, `updateDraft`, `issueDocument`, `cancelDocument`, `getRegister`, `getDashboard`. Components call only these functions. The real backend will replace this file later.

## Quality checks before you finish
- Every string exists in both `lo` and `en`.
- Lao text shows correct tone marks and vowel signs.
- The app runs with no backend and shows no console errors.
- The A4 preview matches the margins and the element order above.
- The layout works at 360 px wide.

End with a short summary: the screens built, which parts are mock, and anything you could not build.
```

---

## Prompt B: HR core screens (paste in the same chat after Prompt A)

```
Extend the existing app. Do not remove the Official Documents module. Add a second top-level section called "ລະບົບ HR · HR System" with a module switcher at the top: Official Documents, HR System.

Keep the same language toggle, typography, colours, and service-layer pattern from the existing app. Add the new services in `services/hr.ts` with the same style of function names.

## Role switcher (demo only)
Add a role selector in the top bar with six roles: Employee (ພະນັກງານ), Manager (ຫົວໜ້າ), HR officer (ເຈົ້າໜ້າທີ່ HR), Payroll officer (ເຈົ້າໜ້າທີ່ເງິນເດືອນ), Finance (ການເງິນ), System admin (ຜູ້ດູແລລະບົບ). The side menu and screens change with the role:
- Employee: Home, My profile, Attendance, Leave, Payslip, My requests.
- Manager: Employee menu, plus My team and Approvals.
- HR officer: Manager menu, plus All employees.
- Payroll officer and Finance: Payroll tab only, plus Reports.
- System admin: Users and roles, Audit log, Settings.
If a user opens a screen their role cannot access, show the no-permission state: `ບໍ່ມີສິດເຂົ້າເຖິງ · No permission`.

## Screen 5: All employees (HR officer, Manager sees own team only)
- Table columns: avatar with initials, Lao name, staff ID, department, position, status badge, national ID.
- National ID is always masked, showing only the last four digits, for example `***-***-1234`.
- Search box. Filters for status and department. "Load more" for pagination.
- Select rows, and show a count preview for bulk actions.
- Export the list to CSV.
- Use 12 sample employees with placeholder names.

## Screen 6: Employee profile
- Header: avatar, name, status badge, and key facts (staff ID, department, position, hire date).
- Tabs: ທົ່ວໄປ · General, ສັນຍາ · Contract, ໂຄງສ້າງ · Organization, ການເຂົ້າວຽກ ແລະ ການລາ · Attendance and Leave, ເງິນເດືອນ · Payroll, ເອກະສານ · Documents, ປະຫວັດ · History.
- The Payroll tab is visible only to the Payroll officer and Finance roles. Other roles see the no-permission state.
- Documents tab: each document shows an expiry badge. Amber within 60 days, red when expired.
- History tab: a timeline of changes, each with date, actor, and action.

## Screen 7: Payslip (employee view, desktop and mobile)
Use this sample data for the employee's latest payslip:
- Base salary (ເງິນເດືອນພື້ນຖານ): 4,000,000
- Allowance (ເງິນອຸດໜູນ): 1,000,000
- Overtime (ລ່ວງເວລາ): 200,000
- Gross pay: 5,200,000
- Social security, employee share (ປະກັນສັງຄົມ): 200,000
- Personal income tax (ອາກອນລາຍໄດ້): 500,000
- Total deductions: 700,000
- Net pay (ເງິນຮັບສຸດທິ): 4,500,000

Layout:
- Header: company name, pay period, employee photo, Lao name, staff ID, position, department.
- A section titled ລາຍຮັບ · Earnings listing the earnings rows.
- A section titled ລາຍຫັກ · Deductions listing the deduction rows. Use amber or slate for deductions. Do not use red.
- Totals for gross pay and total deductions.
- Net pay as a highlighted gold box at the bottom.
- Buttons: ດາວໂຫຼດ PDF · Download PDF (use the same print path as Prompt A), and ພິມ · Print.
- A banner at the top: `ຂໍ້ມູນທົດສອບ · TEST DATA, not official`.
- Mobile: a single column. Desktop: two columns for earnings and deductions.

## Screen 8: Approvals inbox (Manager and HR officer)
- A list of pending requests. Each row shows the request type (leave, overtime, salary change, attendance correction), the requester, the submitted date, an SLA countdown in working hours (default 2 working days), and the name of the person currently waiting.
- Actions: ອະນຸມັດ · Approve, ປະຕິເສດ · Reject, ສົ່ງກັບແກ້ໄຂ · Return.
- Reject needs a reason. If the reason is empty, show an inline error in Lao.
- Clicking a row opens a right-side drawer with the request details and a timeline of steps.
- A requester cannot approve their own request. Show the message `ບໍ່ສາມາດອະນຸມັດຄຳຮ້ອງຂອງຕົນເອງ · You cannot approve your own request`.

## Screen 9: Employee home (mobile first)
- Bottom navigation with five items: ໜ້າຫຼັກ Home, ການເຂົ້າວຽກ Attendance, ການລາ Leave, ເງິນເດືອນ Payslip, ໂປຣໄຟລ໌ Profile.
- Home shows: a leave balance card by leave type, days until the next payday, the latest payslip card (link to Screen 7), and a large check-in button.
- Add a toggle called "Offline" in a debug menu. When it is on, the check-in button shows a `ລໍຖ້າສົ່ງຂໍ້ມູນ · Pending sync` badge.
- Touch targets are at least 44 px. Each screen has one primary action.

## Quality checks
- Every new string exists in both `lo` and `en`.
- Each screen has the loading, empty, error, and no-permission states.
- Works at 360 px wide.
- No console errors.

End with a short summary: the new screens, the roles and what each role can see, and which parts are mock.
```

---

## Prompt C: Payroll run and dashboards (paste in the same chat after Prompt B)

```
Extend the existing app with the payroll run, the payroll calculation, and role dashboards. Keep all earlier features working.

## Calculation engine (pure TypeScript, no UI)
Create `engine/payroll.ts` with a pure function `calculatePayslip(input, config)`. It has no side effects and no clock access.

Use this TEST-ONLY configuration. These numbers are not Lao rates and must be labelled as test values:
- Social security: employee rate 5% and employer rate 6% of the base salary, capped at a salary ceiling of 10,000,000. The base is the base salary only.
- Personal income tax: taxable income = gross pay minus the employee social security share. Bands on taxable income: 0 to 1,000,000 at 0%; 1,000,000 to 3,000,000 at 10%; above 3,000,000 at 15%. Progressive, band by band.
- Amounts are whole kip. Round once, at the end, with half-up rounding. Do not use floating-point money. Use integers or BigInt.
- Output: lines (each with a code and an amount), gross pay, employee social security, employer social security, personal income tax, net pay, and a list of exceptions.
- Exception `NEGATIVE_NET` when net pay is below zero. Exception `MISSING_BANK_ACCOUNT` when the account is empty.

Add a Test results panel in the UI that runs these checks and shows pass or fail:
1. Base 4,000,000 + allowance 1,000,000 + overtime 200,000 → gross 5,200,000, employee SS 200,000, employer SS 240,000, PIT 500,000, net 4,500,000.
2. Base 12,000,000 → employee SS 500,000, employer SS 600,000, PIT 1,475,000, net 10,025,000.
3. Taxable income 1,000,000 gives tax 0. Taxable income 3,000,000 gives tax 200,000. Taxable income 4,000,000 gives tax 350,000.
4. Base 1,000,000 with a loan repayment of 1,500,000 gives exception `NEGATIVE_NET`.

Show a banner on every payroll screen: `ກົດ TEST ONLY · ອັດຕາທົດສອບ ບໍ່ແມ່ນອັດຕາທາງການ`.

## Screen 10: Payroll run wizard (Payroll officer and Finance)
A stepper with eight steps:
1. ງວດ · Period: choose a month.
2. ກວດຂໍ້ມູນ · Cut-off check: show checklist items (attendance confirmed, leave confirmed, adjustments approved). Items that block the run are highlighted. Use sample data where one item is still open.
3. ຄິດໄລ່ · Calculate: a simulated background job with a progress bar. The user can leave the page and come back, and the job continues. Show "ສາມາດປິດໜ້າໄດ້ · You can leave this page".
4. ຂໍ້ຍົກເວັ້ນ · Exceptions: a list of flagged items. Each needs an acknowledgement with a reason before the run can continue.
5. ສົ່ງ · Submit (maker): status moves to REVIEW.
6. ອະນຸມັດ · Approve (checker): status moves to APPROVED. A return to CALCULATED needs a reason.
7. ລັອກ · Lock: status moves to LOCKED. After this, the screen shows a locked notice and the lines cannot be edited. Corrections are made with a reversal button, which adds a negative line in the lines table.
8. ຜົນລັບ · Outputs: payslips list, bank file preview (CSV-like table), personal income tax report, social security report. Each output can be downloaded as a CSV mock.

Rules:
- Status flow: DRAFT → CALCULATED → REVIEW → APPROVED → LOCKED → PAID → CLOSED. Enable only the buttons that are valid for the current status.
- Separation of duties: the person who submitted the run cannot approve it. Use the role switcher to show the maker (Payroll officer) and the checker (Finance). If the same person tries to approve, show `ຜູ້ສົ່ງ ແລະ ຜູ້ອະນຸມັດຕ້ອງເປັນຄົນລະຄົນ · Maker and checker must be different people`.
- Every step records an entry in a visible audit list: time, actor, action.
- Buttons are disabled during calculation to prevent double submission. Show the Idempotency key in the audit list, for example `key: run-2026-12-…`.

Use a sample run with 8 employees. Generate their payslips with the engine. Include the sample employee from the Payslip screen with the exact numbers above.

## Dashboards by role
Add a Dashboard page that changes with the role:
- HR operations: pending requests, probations ending within 30 days, contracts expiring within 60 days, open onboarding tasks, and a document expiry list.
- Payroll and Finance: run status, exception count, net pay total, personal income tax total, social security total, a run timeline, and bank file status.
- Executive: headcount, turnover rate, monthly personnel cost, absence rate, trend charts, and a distribution by department. Show no individual salary.
- Manager: present today, absent, on leave, pending approvals, and a simple team heat map (days by people).
- Employee: covered by Screen 9.

Each KPI card shows its formula in a tooltip. For example, turnover rate = leavers ÷ average headcount × 100. Every chart has a table next to it and a one-sentence description.

## Reports
- A reports list with the report name, category, formats, and who can run it.
- Each report can be previewed. The print preview has a footer `ລັບ — ໃຊ້ພາຍໃນເທົ່ານັ້ນ · Confidential, internal use only`, page numbers in the form `ໜ້າ 1/3`, and a generation timestamp.

## Quality checks
- The four calculation tests pass and show green.
- Each role sees only its own menu and dashboard. Payroll data is never shown to the Manager, Employee, or Executive dashboards.
- Every new string exists in `lo` and `en`.
- No console errors. Works at 360 px wide.

End with a short summary: the payroll steps, the test results, which roles see which dashboards, and what is mock.
```

---

## Prompt D: Quality pass (paste last)

```
Review the whole app and fix problems. Do not add new features.

Check every item below and fix each failure:

1. Language
- Every visible string exists in both `lo` and `en`. List any string that is missing in either language and add it.
- The Lao UI shows no English-only labels. English appears only as the second label.
- Lao names are never truncated.

2. Typography and layout
- Lao text has a line-height of at least 1.6.
- The layout works at 360 px, 768 px, and 1280 px. No horizontal scrolling on any page.
- Touch targets on mobile screens are at least 44 px.

3. A4 print
- Open the Official Documents preview and print. The output is one A4 page per document, with the margins 20/20/20/30 mm, and no navigation or buttons in the print output.
- A long document flows onto a second page with the page number, and the header does not repeat.
- The payslip prints on one A4 page.
- The confidential footer and page numbers appear on printed reports.

4. Colour and status
- Red appears only for errors, rejections, and expired items. Deductions use amber or slate.
- Draft documents show the watermark. Issued documents do not.

5. Permissions and data
- The Payroll tab is hidden from roles that are not Payroll officer or Finance.
- The Executive dashboard shows no individual salary.
- National IDs are masked everywhere except the profile page of a user who has permission.
- Only placeholder names and sample numbers are used.

6. States
- Every list and form screen has loading, empty, error, and no-permission states. Test each one.

7. Engine tests
- The four calculation tests still pass.

8. Errors
- No console errors and no unhandled promise rejections.

When you finish, reply with:
- A list of routes and screens.
- The results of each check above: pass, or fixed.
- A list of what is mock and what would need a real API.
- Any known gaps.
```
