# Shared Development Contract — Smart HR-Lao · SAVAN HR

## 1. Source and Scope
This document governs the evolution of **Smart HR-Lao · SAVAN HR** from its existing client-side React/TypeScript prototype into a production-ready, TimeFlow-inspired HRM, Official Documents, Attendance, Leave, and Payroll platform.
- No external proprietary vendor repository, database, or internal APIs were supplied; all specifications represent an original HRM architecture tailored for **Lao PDR operations** (`Asia/Vientiane`, `LAK`).
- Existing working UI modules, Lao Official Documents A4 workflows, and the integer/BigInt payroll calculation engine (`src/engine/payroll.ts`) must be preserved and connected incrementally to authenticated backend persistence.

## 2. Target Architecture & AI Studio Runtime Rules
- **Frontend**: React 19 + TypeScript + Vite 8 + Tailwind CSS v4 (`src/`).
- **Backend (Target Upgrade)**: Node.js + Express + TypeScript (`server.ts`, `"dev": "tsx server.ts"` with `vite.middlewares` mounted on port 3000), exposing versioned `/api/v1/*` routes.
- **Persistence & Auth (Pending Phase 0 Decision)**:
  - Either **PostgreSQL (Cloud SQL + Drizzle ORM)** with versioned SQL migrations, or **Firebase Firestore + Firebase Authentication** with strict role-scoped security rules (`firestore.rules`).
  - **Strict Rule**: Real payroll, employee PII, attendance coordinates, and workflow ledgers must **never** rely on `localStorage` or client-only in-memory arrays in production. Currently, `src/services/hr.ts` and `src/services/documents.ts` are **PROTOTYPE** in-memory stores.
- **Environment & Secrets**:
  - `.env.example` holds placeholder keys only (`GEMINI_API_KEY`, `APP_URL`, database/auth variables).
  - Secrets remain server-side; client env vars use `VITE_` prefix strictly for public configuration (such as `VITE_GOOGLE_MAPS_API_KEY` with HTTP referrer restrictions).
- **No Unnecessary AI Calls**: Do not introduce Gemini API calls unless an explicit AI feature is requested.

## 3. API & Domain Conventions
- Derive `organizationId`, `userId`, `employeeId`, and `role` strictly from validated server-side session tokens—never trust client-supplied tenant or role headers.
- Standardize HTTP semantics: `400/422` validation errors with field maps, `401` unauthenticated, `403` denied (or safe `404`), `409` state/idempotency conflicts.
- Use **idempotency keys** for attendance punches, spreadsheet imports, and payroll run generation.
- Use UTC timestamps paired with explicit IANA timezone (`Asia/Vientiane`) for calendar and payroll cut-off operations.
- Store monetary amounts in integer LAK (`BigInt` / exact minor units) with documented rounding (`divRoundHalfUp` in `src/engine/payroll.ts`).
- Execute leave ledger deductions, workflow state transitions, and payroll finalizations inside atomic database transactions.
- Never hardcode statutory tax or social security rates as production truth (`TEST_PAYROLL_CONFIG` must remain flagged `isTestOnly` until verified rates are loaded from effective-dated policy tables).

## 4. Permission & RBAC Model (Deny by Default)
- **EMPLOYEE**: Self-service own profile, own punches, own leave/OT requests, own payslips.
- **MANAGER**: Assigned team directory, team leave calendar, attendance exceptions, scoped approvals; **no salary/bank data by default**.
- **HR_OFFICER**: Organization personnel directory, org chart, documents/policies, attendance, leave management, onboarding/offboarding; compensation restricted unless granted.
- **PAYROLL_OFFICER**: Payroll calculations, adjustments, tax/SS reports (Maker role).
- **FINANCE**: Final payroll review/approval, payment batch authorization, audit exports (Checker role—cannot silently edit calculations; Maker ≠ Checker enforced).
- **ADMIN**: System configuration, holiday schedules, leave policy setup, role assignments, audit logs—not automatically granted individual payroll access.
- **AUDITOR** (Planned extension): Read-only compliance & redacted audit log scope.

## 5. Localization & Common UX
- **Bilingual UI**: Full Lao (`lo`) and English (`en`) support via `src/i18n/dictionary.ts` with Buddhist Era (`BE / ພ.ສ`) and Common Era (`CE / ຄ.ສ`) date formatting (`src/utils/format.ts`).
- **Typography**: `Phetsarath OT` / `Noto Sans Lao` + `Plus Jakarta Sans` + `JetBrains Mono` (`tabular-nums`).
- **Resilience**: Every screen handles loading, empty, error, retry, and unauthorized states (`src/components/common/StateViews.tsx`).
- **No Fake Production Claims**: Any non-persisted feature remains clearly labeled as test/prototype (`TEST DATA, not official`, `TEST ONLY`).

## 6. State Machines & Audit Rules
- **Requests (Leave / OT / Corrections)**: `DRAFT` → `PENDING` (`submitted`/`in_review`) → `APPROVED` / `REJECTED` / `RETURNED` → resubmission or policy-governed cancellation.
- **Payroll Run**: `DRAFT` → `CALCULATED` → `REVIEW` → `APPROVED` → `LOCKED` → `PAID` → `CLOSED`. Post-lock edits require negative reversal lines (`addReversalLine`).
- **Attendance**: Append-only raw punch events; derived daily summaries; versioned correction workflow; locked periods reject silent edits.
- **Security & Privacy**: Explicit consent for punch-time GPS coordinates; no covert continuous location tracking in production; mask National IDs and bank accounts in non-privileged exports; escape CSV formula prefixes (`=`, `+`, `-`, `@`).

## 7. Definition of Done
A module or phase is marked `DONE` only when:
1. UI is connected to authorized backend endpoints and persistent database storage (or explicitly scoped as prototype if infrastructure is pending).
2. Schema/migrations, server-side RBAC checks, business validations, and audit events are implemented.
3. Edge cases and negative paths are covered by automated tests.
4. `npm run lint`, `npm run build`, and test suites execute with recorded actual output.
5. `docs/IMPLEMENTATION_STATUS.md` and `docs/FUNCTION_MATRIX.csv` are updated.
