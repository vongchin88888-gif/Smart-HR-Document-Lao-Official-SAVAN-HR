# Implementation Status & Phase 0 Discovery Audit

**Last Updated**: 2026-12-17  
**Current Phase**: **Phase 0 — Discovery, Architecture Audit & Foundation Planning**  
**Overall Runtime Mode**: Frontend Interactive Prototype (Client-side in-memory stores; no backend server or database provisioned yet)

---

## 1. Repository Inventory

### Root Configuration & Assets
- `/package.json`: React `19.0.1`, React DOM `19.0.1`, Vite `8.3.0`, TypeScript `7.0.2`, Tailwind CSS v4 (`@tailwindcss/vite` `4.3.3`), `lucide-react` `0.546.0`, `recharts` `3.11.3`, `docx` `9.17.0`, `@vis.gl/react-google-maps` `1.10.2`, `express` `4.21.2` (installed, unused), `dotenv` `17.2.3` (installed, unused), `tsx` `4.21.0` (installed, unused).
- `/vite.config.ts`: React + Tailwind v4 plugin setup, HMR conditional on `DISABLE_HMR`, unbundled asset copy plugin.
- `/tsconfig.json`: Strict `noEmit: true`, types `["vite/client", "google.maps"]`.
- `/index.html`, `/metadata.json`, `/.env.example`: Bilingual entry (`lang="lo"`), Google Fonts (`Noto Sans Lao`, `Plus Jakarta Sans`, `JetBrains Mono`), `GEMINI_API_KEY` & `APP_URL` placeholders.
- `/public/assets/aistudio/`: Attached specification markdown files and org-chart reference image.

### Source Code Inventory (`src/`)
- **Entry & Shell**:
  - `/src/main.tsx` — Mounts React root + Google Maps Platform demo-key quota/auth failure listener (`gmp-quota-exceeded`).
  - `/src/App.tsx` — Dual-module shell (`documents`: 5 screens; `hr`: 18 screens), role switcher UI (`UserRole`), LO/EN toggle, BE/CE toggle, offline simulator, per-page soft color theme system.
  - `/src/index.css` — Tailwind v4 import, Lao prose helpers, official A4 print rules, org chart expand/collapse & zoom CSS transitions.
  - `/src/types/index.ts` — Domain models for Official Documents, HR Employees, Org Chart, Leave Balances/Calendar/Overlaps, Attendance Logs, Approvals, and Payroll Runs.
  - `/src/i18n/dictionary.ts` — Full `lo` and `en` translation dictionary (`t(lang, key)`).
  - `/src/utils/format.ts` — BE/CE date formatters, Lao statutory holidays, date warning detector, LAK formatting, national ID masking, CSV export helper.
  - `/src/utils/docxExport.ts` — Official Lao A4 Word (`.docx`) generator.
- **Domain Engine & Prototype Services**:
  - `/src/engine/payroll.ts` — Pure BigInt LAK payslip & PIT calculator (`TEST_PAYROLL_CONFIG`, `calculatePIT`, `calculatePayslip`, `runPayrollEngineTests`).
  - `/src/services/documents.ts` — In-memory store for 8 official document types + editable lunar holidays + HR/Leave policy schedules.
  - `/src/services/hr.ts` — In-memory store for 18+ employees, LHSE org chart hierarchy, 2 geo-fenced branches (`VTE_HQ` 150m, `HONGSA_FAB` 200m), approvals, 9+ leave types (Lao Labor Law No. 43/NA), leave utilization analytics, team leave calendar & overlap warnings, attendance logs, and payroll run state.
- **UI Components (`src/components/`)**:
  - `common/`: `StateViews.tsx` (loading/empty/error/no-permission/demo-toolbar), `StatusBadges.tsx`.
  - `documents/`: `DocumentsDashboard.tsx`, `DocumentInputScreen.tsx`, `DocumentsRegisterScreen.tsx`, `DocumentsGraphicScreen.tsx`, `A4Preview.tsx`, `HrPolicyViewer.tsx`, `LeavePolicyQuiz.tsx` (persists best/attempt history in `localStorage`).
  - `hr/`: `RoleDashboardScreen.tsx`, `EmployeeHomeScreen.tsx`, `EmployeesScreen.tsx`, `EmployeeProfileScreen.tsx`, `OrgChartScreen.tsx`, `TeamLeaveCalendarScreen.tsx`, `OfficeGeofenceMap.tsx`, `ApprovalsScreen.tsx`, `PayslipScreen.tsx`, `PayrollRunScreen.tsx`, `ReportsScreen.tsx`, `AdminScreen.tsx`, `LeaveRequestModal.tsx`, `LeaveTypeDropdown.tsx`, `HrSettingsModal.tsx`.

---

## 2. Architecture & Gap Assessment (Target vs. Current)

| Layer | Current State (Prototype) | Target Phase 0+ Production Architecture |
|---|---|---|
| Frontend Shell | React 19 + TypeScript + Vite 8 + Tailwind v4 (`src/`) | Preserve existing UI; replace direct service imports with typed `/api/v1` client + auth session context |
| Backend API | None (`express` & `tsx` installed but no `server.ts`) | `server.ts` (Express on port 3000 + `vite.middlewares` in dev), `/api/v1/*`, rate limiting, validation, redacted audit logs |
| Database / Persistence | In-memory JS variables (`hr.ts`, `documents.ts`) + `localStorage` for quiz score | **Pending Choice**: PostgreSQL (Cloud SQL + Drizzle migrations) OR Firebase Firestore (`firestore.rules` + transactions) |
| Authentication & RBAC | Client-side role dropdown (`setRole`) — **NO security boundary** | Server-verified auth session (Firebase Auth or session/JWT), deny-default middleware, field-level salary/PII redaction |
| Testing | 4 inline payroll test functions in `src/engine/payroll.ts`; no test runner | `vitest` suite covering unit, API contract, RBAC cross-tenant/role denial, payroll golden tests, and CSV security |

### Dependency Map
- **UI → Services**: `src/components/hr/*` → `src/services/hr.ts` → `src/engine/payroll.ts` & `src/services/documents.ts`.
- **UI → Maps**: `OfficeGeofenceMap.tsx` → `@vis.gl/react-google-maps` (`VITE_GOOGLE_MAPS_API_KEY`).
- **UI → Charts & Exports**: `DocumentsGraphicScreen.tsx`, `ReportsScreen.tsx` → `recharts`; `A4Preview.tsx` / `HrPolicyViewer.tsx` → `docx` (`src/utils/docxExport.ts`); `utils/format.ts` (`downloadCsv`).

---

## 3. Route, Data & Permission Plan (Target `/api/v1`)

| Module | Target API Endpoints | Core Persistent Entities | Allowed Roles (Server-Enforced) |
|---|---|---|---|
| Auth & Session | `POST /api/v1/auth/session`, `DELETE /api/v1/auth/session`, `GET /api/v1/me` | `users`, `sessions`, `role_assignments` | Authenticated user; scoped role grants by `ADMIN` |
| Organization & Docs | `GET/POST /api/v1/org/units`, `GET /api/v1/org/chart`, `GET/POST/PATCH /api/v1/documents` | `organizations`, `branches`, `departments`, `official_documents`, `lunar_holidays` | Read: org members; Write org/settings: `ADMIN`/`HR_OFFICER`; Docs: authorized issuers |
| Employees | `GET/POST/PATCH /api/v1/employees`, `GET /api/v1/employees/:id` | `employees`, `employee_documents`, `employee_history` | `EMPLOYEE` (own only), `MANAGER` (team, **no salary**), `HR_OFFICER`/`ADMIN` (org, salary masked unless permitted) |
| Attendance & GPS | `POST /api/v1/attendance/punches` (idempotent), `GET /api/v1/attendance/logs` | `attendance_events` (append-only), `attendance_days`, `geofences` | `EMPLOYEE` (own punch), `MANAGER` (team exceptions), `HR_OFFICER` (org reconciliation) |
| Leave & Approvals | `GET/POST /api/v1/leave/requests`, `POST /api/v1/approvals/:id/act`, `GET /api/v1/leave/calendar` | `leave_types`, `leave_ledger`, `approval_requests`, `approval_timeline` | `EMPLOYEE` (own), `MANAGER`/`HR_OFFICER`/`ADMIN` (scoped approvals; self-approval blocked) |
| Payroll & Payslips | `GET/POST /api/v1/payroll/runs`, `POST /api/v1/payroll/runs/:id/{calculate,submit,approve,lock,reversal}` | `payroll_runs`, `payroll_items`, `payroll_rule_versions`, `payslips`, `payroll_audit` | `PAYROLL_OFFICER` (Maker), `FINANCE` (Checker/Approve), `EMPLOYEE` (own published slip only) |
| Admin & Audit | `GET/PATCH /api/v1/settings`, `GET /api/v1/audit-logs` | `system_settings`, `audit_events` | `ADMIN`, `AUDITOR` (read-only redacted audit) |

---

## 4. Missing Business Policies & Decisions Required Before Live Operation
1. **Persistence Infrastructure Choice (Phase 0 Blocker)**: Confirm whether backend storage should provision **Cloud SQL (PostgreSQL + Drizzle ORM)** or **Firebase (Firestore + Firebase Auth)**.
2. **Authentication Provider & Session Policy**: Confirm corporate login mechanism (email/password + MFA, Google Workspace SSO, password reset & session TTL).
3. **Lao Statutory Payroll Rates (Critical)**: `src/engine/payroll.ts` uses `TEST_PAYROLL_CONFIG` (`isTestOnly: true`: 5%/6% SS capped at 10M LAK; 0%/10%/15% PIT bands). Actual Lao NSSF contribution ceilings/rates and Lao Personal Income Tax brackets must be verified and configured by qualified local finance/legal reviewers.
4. **GPS Retention & Anti-Spoofing Policy**: Define retention window for punch coordinates, acceptable GPS accuracy threshold (e.g., `<= 100 m`), and whether out-of-geofence punches require photo/manager exception vs. hard block. Currently `OfficeGeofenceMap.tsx` runs `watchPosition` purely for live map preview UI; production must restrict coordinate submission strictly to explicit punch events with user consent.
5. **Leave Accrual & Proration Policy**: Clarify monthly vs. annual upfront accrual, probation leave eligibility, unpaid-leave salary proration divisor (`22` vs `26` vs calendar days), and half-day leave granularity.
6. **Overtime Multipliers & Cutoff Policy**: Define official Lao Labor Law OT multipliers (weekday evening, weekend, public holiday, night-shift cross-midnight) and monthly payroll attendance lock cutoff dates.
7. **Bank Transfer & Export Retention**: Define exact BCEL/LDB/JDB bank batch file format, masking rules, and download link expiration.

---

## 5. Verification Evidence (Actual Executed Commands)
- **`npm run lint` (`tsc --noEmit`)** — Executed 2026-12-17: **PASSED** (exit code `0`, 0 errors).
- **`npm run build` (`vite build`)** — Executed 2026-12-17: **PASSED** (exit code `0`, applet compiled).
- **Automated Unit/Integration Test Suite (`vitest`)** — **NOT RUN / NOT INSTALLED YET** (4 deterministic cases exist in `runPayrollEngineTests()` inside `src/engine/payroll.ts`, invoked in UI only).

---

## 6. Open Blockers & Phase 0 → Phase 1 Next Plan
- **Open Blockers**:
  - No database provisioned yet (awaiting selection between PostgreSQL/Cloud SQL vs. Firestore).
  - No Express API server (`server.ts`) or server-verified authentication yet (role switcher is demo-only).
  - No automated test runner configured in `package.json`.
- **Next-Phase Plan**:
  1. Confirm persistence provider (Cloud SQL PostgreSQL or Firebase Firestore) + add `vitest` test script.
  2. Scaffold Phase 0 backend (`server.ts`, `/api/v1/health`, authenticated session & deny-default RBAC middleware, initial DB schema/migrations or rules, and RBAC negative tests).
  3. Proceed to Phase 1 persistent Organization & Employee Foundation without breaking existing UI modules.
