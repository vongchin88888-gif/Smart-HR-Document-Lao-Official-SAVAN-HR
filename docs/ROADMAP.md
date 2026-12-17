# Implementation Roadmap — Smart HR-Lao · SAVAN HR

Execution proceeds sequentially through gated phases. Cross-cutting skills (`architecture`, `security-privacy`, `ui-ux`, `quality-testing`) apply to every phase. Do not advance past a phase gate with unresolved blockers or failing tests.

## Phase 0: Discovery, Governance & Foundation (Current Gate)
- **Skills**: `architecture`, `identity-access`, `security-privacy`, `ui-ux`, `settings-localization`
- **Objectives**:
  - Inventory existing React + Vite + TypeScript codebase and dependencies.
  - Establish `docs/DEVELOPMENT_CONTRACT.md`, `docs/ROADMAP.md`, `docs/IMPLEMENTATION_STATUS.md`, and `docs/FUNCTION_MATRIX.csv`.
  - Define target backend architecture (`server.ts` Express `/api/v1`), persistence strategy (Cloud SQL PostgreSQL vs. Firebase Firestore), auth/session model, and RBAC enforcement plan.
  - Document missing statutory, tax, NSSF, retention, and privacy policies requiring human sign-off.
  - Add automated test runner (`vitest`) and verify baseline `tsc --noEmit` + `vite build`.
- **Gate**: Persistence & auth infrastructure selected by stakeholder; baseline build/typecheck verified; foundation server & auth boundaries scaffolded.

## Phase 1: Organization, Identity & Employee Foundation
- **Skills**: `organization`, `employee-directory`, `onboarding-offboarding`, `integrations-import`, `documents`
- **Objectives**:
  - Persist organization structure (`LHSE` branches: Vientiane HQ & Hongsa), 5 departments, positions, and cycle-free reporting lines.
  - Persist employee master records (separating PII from compensation), employment history, contracts/expiry reminders, and official Lao document A4 workflows.
  - Add onboarding checklists, offboarding clearance workflows, and dry-run/idempotent spreadsheet import with row-level error reporting.

## Phase 2: Time, Attendance & Requests
- **Skills**: `scheduling`, `attendance-gps`, `attendance-timesheet`, `approval-workflow`, `leave`, `overtime`
- **Objectives**:
  - Add shift templates, roster assignments, and cross-midnight handling (`Asia/Vientiane`).
  - Move GPS punch validation (`150 m` VTE HQ / `200 m` Hongsa), timestamp trust, and idempotency keys to server-side endpoints (`attendance_events` append-only).
  - Persist timesheet reconciliation & period locking, transactional leave ledger (`ANNUAL`, `SICK`, `PERSONAL`, `MATERNITY`, `PATERNITY`, `MARRIAGE`, `BEREAVEMENT`, `ORDINATION`, `UNPAID`, custom), overtime requests, and versioned approval workflows.

## Phase 3: Payroll Engine & Payment Preparation
- **Skills**: `payroll`, `payslips-payments`
- **Objectives**:
  - Replace `TEST_PAYROLL_CONFIG` with effective-dated configurable statutory rate tables verified by Lao finance/legal reviewers.
  - Persist payroll runs (`DRAFT` → `CALCULATED` → `REVIEW` → `APPROVED` → `LOCKED` → `PAID` → `CLOSED`), Maker-Checker enforcement, negative reversal adjustments, and authorized short-lived payslip & bank batch exports.

## Phase 4: Portals, Analytics, Reports & Notifications
- **Skills**: `employee-self-service`, `manager-portal`, `analytics-dashboard`, `reports-export`, `notifications`
- **Objectives**:
  - Enforce server-side scoping for Employee self-service and Manager team portals (masking compensation unless explicitly permitted).
  - Persist report job snapshots, CSV formula-injection protection (`=`, `+`, `-`, `@`), PDF print views, and transactional outbox notifications.

## Phase 5: Optional HR Extensions
- **Skills**: `performance-kpi`, `recruitment`
- **Objectives**:
  - Add goal/KPI review cycles with configurable weights and scoped visibility.
  - Add vacancy pipeline, candidate consent/retention controls, interview scheduling, and hire conversion to `employees`.

## Phase 6: Release Readiness & Operations
- **Skills**: `quality-testing`, `operations-deployment`
- **Objectives**:
  - Execute full unit, integration, RBAC cross-tenant/privilege-escalation, payroll golden-case, and mobile 360px regression suites.
  - Verify backup/restore, redacted audit logging, health checks, and staging smoke tests before any authorized production deployment.
