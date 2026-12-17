# Consolidated coding skills for Google AI Studio

# Shared development contract

## Source and scope
The supplied 9.85-second TimeFlow promotional video shows mobile GPS check-in/out, a desktop dashboard with attendance/leave/reporting elements, and automated payroll. The actual repository, database, internal APIs, detailed workflow rules and complete vendor feature catalog were not supplied. This is an original proposed HRM product specification, not a verified clone. Employee records are a necessary proposed foundation; modules marked optional are extensions, not verified vendor features. Do not use proprietary logos or assets without permission.

## Architecture
Existing repository takes priority. For a new production-oriented build propose React + TypeScript frontend, Node.js + TypeScript backend, PostgreSQL with migrations, private object storage, and an established authentication provider. In Google AI Studio Build use its supported runtime; keep domain contracts portable, use a real database connector or Firebase with carefully tested security rules and transactional semantics, and document any persistence differences. If persistence or permissions cannot be implemented, explicitly label the feature as prototype and block production. Never store real payroll data in localStorage. Environment variables and secrets server-side; `.env.example` contains placeholders. Use modular services, typed contracts, migrations, test fixtures, and separation between UI, business logic, and persistence. No Gemini API dependency unless an actual AI feature requires it.

## API conventions
Use `/api/v1` or existing convention; derive organization and identity from validated session, never trust client tenant IDs. List filters: search, date range, branch/department, pagination, sort whitelist. Use consistent error codes and field errors (400/422), unauthenticated 401, denied 403 or safe 404, conflicts 409. Mutations validate payload; use idempotency keys for punches, imports and payroll generation. Use UTC instants plus explicit IANA zone for calendar operations. Store money as exact decimal or minor units with currency and documented rounding. Use transactions for approval, leave ledger and payroll locks. Do not hardcode statutory rates or legal policy.

## Suggested permission model
Employee: self-service own records only. Manager: assigned team and approvals; no salary by default. HR Officer: personnel, attendance and leave within organization. Payroll Officer: compensation and calculation only with explicit permissions. Finance Approver: final review/payment batch, cannot silently edit calculations. Auditor: restricted read/audit scope. Organization Admin: configuration and scoped user administration, not automatically payroll access. Platform Administrator (only if multi-tenant SaaS is required): operational metadata, no blanket access to employee data. Enforce row/object and field-level authorization on backend/storage; explicit delegation and maker-checker for sensitive operations. Test all scopes.

## Common UX
Original blue-white design; responsive desktop navigation and mobile self-service. Dashboard cards, charts with accessible table equivalents, data tables, filter toolbar, status chips, detail views, clear confirmation dialogs. Lao and English translations; use a legally available Lao font, default timezone Asia/Vientiane and LAK, both configurable. No placeholder buttons or fake charts for completed features. User feedback for loading, empty, failure, validation, permissions, and retry.

## State rules
Leave/OT/corrections: draft -> submitted -> in_review -> approved/rejected/returned; returned -> resubmitted; cancellation follows policy. Workflow instance snapshots its policy. Payroll: draft -> calculated -> reviewed -> approved -> finalized -> published; payment status is tracked separately; corrections after finalization require reversal/adjustment and approval. Attendance: immutable raw events, derived daily records and versioned corrections; a locked period requires authorized reopen and audit.

## Security and production gates
Treat payroll, employee identity and precise GPS as sensitive. Consent and minimization for location; collect only punch-time position, limited accuracy metadata and policy-defined retention; no covert continuous tracking. Use HTTPS, secure sessions, access controls, redacted audit and backups, rate limiting, file validation, dependency checks. Use synthetic data only until policy and security approval. Confirm labor, tax, contribution, privacy, retention, and payroll rules with qualified local reviewers before live operation. No real salary transfer, production deployment, destructive migration or external message without explicit authorization.

## Definition of done
Every implemented module has connected UI and real service/persistence when applicable, migration, permission checks, business validations, audit, documented edge cases, tests, accessible mobile layout, and actual evidence of build/test outcome. Update implementation status with DONE/PARTIAL/BLOCKED/NOT STARTED, exact file paths and test outputs. Unknown rules must be documented, not guessed.

# Development roadmap

Execute sequentially; quality, security and UI skills apply in every phase. Stop for unresolved policy or infrastructure decisions; otherwise complete the selected phase and show evidence.

## Phase 0: Discovery and foundation
- `architecture`
- `identity-access`
- `security-privacy`
- `ui-ux`
- `settings-localization`

Gate: all selected skills acceptance checks pass or unresolved blockers are explicitly recorded; build, migration and permission tests run before proceeding.

## Phase 1: Organization and employee foundation
- `organization`
- `employee-directory`
- `onboarding-offboarding`
- `integrations-import`
- `documents`

Gate: all selected skills acceptance checks pass or unresolved blockers are explicitly recorded; build, migration and permission tests run before proceeding.

## Phase 2: Time and requests
- `scheduling`
- `attendance-gps`
- `attendance-timesheet`
- `approval-workflow`
- `leave`
- `overtime`

Gate: all selected skills acceptance checks pass or unresolved blockers are explicitly recorded; build, migration and permission tests run before proceeding.

## Phase 3: Payroll and payment preparation
- `payroll`
- `payslips-payments`

Gate: all selected skills acceptance checks pass or unresolved blockers are explicitly recorded; build, migration and permission tests run before proceeding.

## Phase 4: Portals and reporting
- `employee-self-service`
- `manager-portal`
- `analytics-dashboard`
- `reports-export`
- `notifications`

Gate: all selected skills acceptance checks pass or unresolved blockers are explicitly recorded; build, migration and permission tests run before proceeding.

## Phase 5: Optional HR extensions
- `performance-kpi`
- `recruitment`

Gate: all selected skills acceptance checks pass or unresolved blockers are explicitly recorded; build, migration and permission tests run before proceeding.

## Phase 6: Release readiness
- `quality-testing`
- `operations-deployment`

Gate: all selected skills acceptance checks pass or unresolved blockers are explicitly recorded; build, migration and permission tests run before proceeding.


---
name: architecture
description: "Use when designing, implementing, debugging, reviewing, or testing system architecture in the TimeFlow-inspired HRM system. Scope: repository discovery, modular boundaries, configuration, migrations, health checks."
---
# System architecture

## When to use
repository discovery, modular boundaries, configuration, migrations, health checks.

## Prerequisites
Read `docs/DEVELOPMENT_CONTRACT.md` first (repository root). Inspect current code and existing tests before modifying anything. Reuse existing architecture and working features; if there is no code, implement only the selected phase. Record decisions, assumptions and blockers in `docs/IMPLEMENTATION_STATUS.md`. Never mark a function complete merely because a UI exists.

Check dependencies and permissions in the implementation roadmap. Reuse identity, organization, audit, and workflow services rather than duplicating them.

## Data model
Suggested entities (adapt to existing names and storage): `organizations`, `system_settings`. For persistent business records define tenant scope, primary/foreign keys, indexes, lifecycle/status, timestamps and migration. Version policies and immutable financial/attendance evidence where applicable. For non-business artifacts use files/config instead of unnecessary database tables.

## Function checklist
- [ ] Inspect repo: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Plan incremental changes: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Implement modular api: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Configure environments: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Document adrs: implement real behavior, server-side validation and authorization when applicable, and a success/error path.

## Implementation procedure
1. Identify affected routes, UI states, data entities, permissions and dependencies. Propose an incremental change and document any unknown policy.
2. Implement domain service and persistence with transactions or atomic operations where required; add migrations and synthetic fixtures.
3. Define typed API contracts for supported operations, including field errors, pagination, scope and conflict handling where relevant. Keep business rules outside UI; for non-API tasks use documented scripts or config.
4. Connect real UI interactions to the service; include loading, empty, error, disabled and permission states as appropriate. Use Lao/English translation keys.
5. Add audit events for sensitive actions, with minimal/redacted details. Run the acceptance checks below and regression tests.

## Domain rules
- Preserve working stack.
- Default react typescript + node typescript api + postgresql when greenfield.
- Use explicit adapters for ai studio runtime.
- Never substitute browser storage for production persistence.

## Acceptance checks
- [ ] Fresh clone boots with documented setup.
- [ ] Migration and rollback tested.
- [ ] No secrets in client.

## Completion report
List changed files, migration/API/UI effects, commands executed and actual test outcomes; list unfinished work, security concerns and any required human policy approval. Do not deploy or publish without authorization.


---

---
name: identity-access
description: "Use when designing, implementing, debugging, reviewing, or testing authentication and authorization in the TimeFlow-inspired HRM system. Scope: login, logout, account invitation, password reset, MFA, sessions, role scopes."
---
# Authentication and authorization

## When to use
login, logout, account invitation, password reset, MFA, sessions, role scopes.

## Prerequisites
Read `docs/DEVELOPMENT_CONTRACT.md` first (repository root). Inspect current code and existing tests before modifying anything. Reuse existing architecture and working features; if there is no code, implement only the selected phase. Record decisions, assumptions and blockers in `docs/IMPLEMENTATION_STATUS.md`. Never mark a function complete merely because a UI exists.

Check dependencies and permissions in the implementation roadmap. Reuse identity, organization, audit, and workflow services rather than duplicating them.

## Data model
Suggested entities (adapt to existing names and storage): `users`, `identities`, `sessions`, `roles`, `permissions`, `role_assignments`. For persistent business records define tenant scope, primary/foreign keys, indexes, lifecycle/status, timestamps and migration. Version policies and immutable financial/attendance evidence where applicable. For non-business artifacts use files/config instead of unnecessary database tables.

## Function checklist
- [ ] Invite: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Sign in: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Sign out: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Reset password: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Revoke session: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Grant scoped roles: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Enroll mfa: implement real behavior, server-side validation and authorization when applicable, and a success/error path.

## Implementation procedure
1. Identify affected routes, UI states, data entities, permissions and dependencies. Propose an incremental change and document any unknown policy.
2. Implement domain service and persistence with transactions or atomic operations where required; add migrations and synthetic fixtures.
3. Define typed API contracts for supported operations, including field errors, pagination, scope and conflict handling where relevant. Keep business rules outside UI; for non-API tasks use documented scripts or config.
4. Connect real UI interactions to the service; include loading, empty, error, disabled and permission states as appropriate. Use Lao/English translation keys.
5. Add audit events for sensitive actions, with minimal/redacted details. Run the acceptance checks below and regression tests.

## Domain rules
- Use established auth provider or secure password hashing.
- Rate limit.
- Enforce permissions server side on every object.
- Deny default.

## Acceptance checks
- [ ] Expired session rejected.
- [ ] Cross-tenant and unauthorized salary access blocked.
- [ ] Reset token single-use.

## Completion report
List changed files, migration/API/UI effects, commands executed and actual test outcomes; list unfinished work, security concerns and any required human policy approval. Do not deploy or publish without authorization.


---

---
name: organization
description: "Use when designing, implementing, debugging, reviewing, or testing organization and branches in the TimeFlow-inspired HRM system. Scope: company profile, branches, departments, teams, positions, reporting lines, work locations, calendar."
---
# Organization and branches

## When to use
company profile, branches, departments, teams, positions, reporting lines, work locations, calendar.

## Prerequisites
Read `docs/DEVELOPMENT_CONTRACT.md` first (repository root). Inspect current code and existing tests before modifying anything. Reuse existing architecture and working features; if there is no code, implement only the selected phase. Record decisions, assumptions and blockers in `docs/IMPLEMENTATION_STATUS.md`. Never mark a function complete merely because a UI exists.

Check dependencies and permissions in the implementation roadmap. Reuse identity, organization, audit, and workflow services rather than duplicating them.

## Data model
Suggested entities (adapt to existing names and storage): `organizations`, `branches`, `departments`, `positions`, `org_units`, `reporting_lines`, `work_locations`. For persistent business records define tenant scope, primary/foreign keys, indexes, lifecycle/status, timestamps and migration. Version policies and immutable financial/attendance evidence where applicable. For non-business artifacts use files/config instead of unnecessary database tables.

## Function checklist
- [ ] Create and edit organization units: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Move employee: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] View org chart: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Configure timezone: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Assign manager: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Archive unit: implement real behavior, server-side validation and authorization when applicable, and a success/error path.

## Implementation procedure
1. Identify affected routes, UI states, data entities, permissions and dependencies. Propose an incremental change and document any unknown policy.
2. Implement domain service and persistence with transactions or atomic operations where required; add migrations and synthetic fixtures.
3. Define typed API contracts for supported operations, including field errors, pagination, scope and conflict handling where relevant. Keep business rules outside UI; for non-API tasks use documented scripts or config.
4. Connect real UI interactions to the service; include loading, empty, error, disabled and permission states as appropriate. Use Lao/English translation keys.
5. Add audit events for sensitive actions, with minimal/redacted details. Run the acceptance checks below and regression tests.

## Domain rules
- Prevent reporting cycles.
- Effective-date changes.
- Preserve history.
- Tenant-scoped identifiers.

## Acceptance checks
- [ ] Tree changes without cycles.
- [ ] Historical reports retain former department.
- [ ] Invalid tenant references fail.

## Completion report
List changed files, migration/API/UI effects, commands executed and actual test outcomes; list unfinished work, security concerns and any required human policy approval. Do not deploy or publish without authorization.


---

---
name: employee-directory
description: "Use when designing, implementing, debugging, reviewing, or testing employee directory and records in the TimeFlow-inspired HRM system. Scope: employee list, personal profile, employment history, contacts, contracts, documents, search, import."
---
# Employee directory and records

## When to use
employee list, personal profile, employment history, contacts, contracts, documents, search, import.

## Prerequisites
Read `docs/DEVELOPMENT_CONTRACT.md` first (repository root). Inspect current code and existing tests before modifying anything. Reuse existing architecture and working features; if there is no code, implement only the selected phase. Record decisions, assumptions and blockers in `docs/IMPLEMENTATION_STATUS.md`. Never mark a function complete merely because a UI exists.

Check dependencies and permissions in the implementation roadmap. Reuse identity, organization, audit, and workflow services rather than duplicating them.

## Data model
Suggested entities (adapt to existing names and storage): `employees`, `employment_periods`, `employee_contacts`, `employee_documents`, `employee_changes`. For persistent business records define tenant scope, primary/foreign keys, indexes, lifecycle/status, timestamps and migration. Version policies and immutable financial/attendance evidence where applicable. For non-business artifacts use files/config instead of unnecessary database tables.

## Function checklist
- [ ] Create: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Edit: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Archive: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Transfer: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Upload document: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Search/filter: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Import preview: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Export permitted fields: implement real behavior, server-side validation and authorization when applicable, and a success/error path.

## Implementation procedure
1. Identify affected routes, UI states, data entities, permissions and dependencies. Propose an incremental change and document any unknown policy.
2. Implement domain service and persistence with transactions or atomic operations where required; add migrations and synthetic fixtures.
3. Define typed API contracts for supported operations, including field errors, pagination, scope and conflict handling where relevant. Keep business rules outside UI; for non-API tasks use documented scripts or config.
4. Connect real UI interactions to the service; include loading, empty, error, disabled and permission states as appropriate. Use Lao/English translation keys.
5. Add audit events for sensitive actions, with minimal/redacted details. Run the acceptance checks below and regression tests.

## Domain rules
- Unique employee code per tenant.
- Field-level permissions.
- Separate pii and compensation.
- No hard delete of referenced records.

## Acceptance checks
- [ ] Duplicate import rejected with row errors.
- [ ] Managers see allowed reports only.
- [ ] Transfers retain history.

## Completion report
List changed files, migration/API/UI effects, commands executed and actual test outcomes; list unfinished work, security concerns and any required human policy approval. Do not deploy or publish without authorization.


---

---
name: onboarding-offboarding
description: "Use when designing, implementing, debugging, reviewing, or testing employee lifecycle in the TimeFlow-inspired HRM system. Scope: new hire checklist, probation, assignment, resignation, clearance, final settlement handoff."
---
# Employee lifecycle

## When to use
new hire checklist, probation, assignment, resignation, clearance, final settlement handoff.

## Prerequisites
Read `docs/DEVELOPMENT_CONTRACT.md` first (repository root). Inspect current code and existing tests before modifying anything. Reuse existing architecture and working features; if there is no code, implement only the selected phase. Record decisions, assumptions and blockers in `docs/IMPLEMENTATION_STATUS.md`. Never mark a function complete merely because a UI exists.

Check dependencies and permissions in the implementation roadmap. Reuse identity, organization, audit, and workflow services rather than duplicating them.

## Data model
Suggested entities (adapt to existing names and storage): `onboarding_cases`, `checklist_items`, `offboarding_cases`, `clearance_tasks`. For persistent business records define tenant scope, primary/foreign keys, indexes, lifecycle/status, timestamps and migration. Version policies and immutable financial/attendance evidence where applicable. For non-business artifacts use files/config instead of unnecessary database tables.

## Function checklist
- [ ] Open case: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Assign task: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Complete task: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Record resignation: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Approve clearance: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Revoke access: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Handoff final payroll: implement real behavior, server-side validation and authorization when applicable, and a success/error path.

## Implementation procedure
1. Identify affected routes, UI states, data entities, permissions and dependencies. Propose an incremental change and document any unknown policy.
2. Implement domain service and persistence with transactions or atomic operations where required; add migrations and synthetic fixtures.
3. Define typed API contracts for supported operations, including field errors, pagination, scope and conflict handling where relevant. Keep business rules outside UI; for non-API tasks use documented scripts or config.
4. Connect real UI interactions to the service; include loading, empty, error, disabled and permission states as appropriate. Use Lao/English translation keys.
5. Add audit events for sensitive actions, with minimal/redacted details. Run the acceptance checks below and regression tests.

## Domain rules
- Effective dates and role changes audited.
- Do not delete payroll history.
- Credentials revoked at approved departure date.

## Acceptance checks
- [ ] Incomplete required clearance blocks closure.
- [ ] Departure revokes access without deleting historical records.

## Completion report
List changed files, migration/API/UI effects, commands executed and actual test outcomes; list unfinished work, security concerns and any required human policy approval. Do not deploy or publish without authorization.


---

---
name: scheduling
description: "Use when designing, implementing, debugging, reviewing, or testing shift and roster management in the TimeFlow-inspired HRM system. Scope: shift templates, schedules, rotation, night shifts, holidays, rest periods, swap requests."
---
# Shift and roster management

## When to use
shift templates, schedules, rotation, night shifts, holidays, rest periods, swap requests.

## Prerequisites
Read `docs/DEVELOPMENT_CONTRACT.md` first (repository root). Inspect current code and existing tests before modifying anything. Reuse existing architecture and working features; if there is no code, implement only the selected phase. Record decisions, assumptions and blockers in `docs/IMPLEMENTATION_STATUS.md`. Never mark a function complete merely because a UI exists.

Check dependencies and permissions in the implementation roadmap. Reuse identity, organization, audit, and workflow services rather than duplicating them.

## Data model
Suggested entities (adapt to existing names and storage): `shift_templates`, `roster_assignments`, `holidays`, `shift_swap_requests`. For persistent business records define tenant scope, primary/foreign keys, indexes, lifecycle/status, timestamps and migration. Version policies and immutable financial/attendance evidence where applicable. For non-business artifacts use files/config instead of unnecessary database tables.

## Function checklist
- [ ] Create shift: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Assign roster: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Publish: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Swap: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Copy schedule: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Manage holiday: implement real behavior, server-side validation and authorization when applicable, and a success/error path.

## Implementation procedure
1. Identify affected routes, UI states, data entities, permissions and dependencies. Propose an incremental change and document any unknown policy.
2. Implement domain service and persistence with transactions or atomic operations where required; add migrations and synthetic fixtures.
3. Define typed API contracts for supported operations, including field errors, pagination, scope and conflict handling where relevant. Keep business rules outside UI; for non-API tasks use documented scripts or config.
4. Connect real UI interactions to the service; include loading, empty, error, disabled and permission states as appropriate. Use Lao/English translation keys.
5. Add audit events for sensitive actions, with minimal/redacted details. Run the acceptance checks below and regression tests.

## Domain rules
- Prevent incompatible overlaps.
- Local timezone.
- Cross-midnight shifts anchored to roster start.
- Published versions tracked.

## Acceptance checks
- [ ] Overnight and holiday shift tested.
- [ ] Overlapping assignment blocked.
- [ ] Approved swap updates roster.

## Completion report
List changed files, migration/API/UI effects, commands executed and actual test outcomes; list unfinished work, security concerns and any required human policy approval. Do not deploy or publish without authorization.


---

---
name: attendance-gps
description: "Use when designing, implementing, debugging, reviewing, or testing gps attendance and time clock in the TimeFlow-inspired HRM system. Scope: mobile check-in/out, geofence, location accuracy, exceptions, offline pending, attendance history."
---
# GPS attendance and time clock

## When to use
mobile check-in/out, geofence, location accuracy, exceptions, offline pending, attendance history.

## Prerequisites
Read `docs/DEVELOPMENT_CONTRACT.md` first (repository root). Inspect current code and existing tests before modifying anything. Reuse existing architecture and working features; if there is no code, implement only the selected phase. Record decisions, assumptions and blockers in `docs/IMPLEMENTATION_STATUS.md`. Never mark a function complete merely because a UI exists.

Check dependencies and permissions in the implementation roadmap. Reuse identity, organization, audit, and workflow services rather than duplicating them.

## Data model
Suggested entities (adapt to existing names and storage): `attendance_events`, `attendance_days`, `geofences`, `location_exceptions`. For persistent business records define tenant scope, primary/foreign keys, indexes, lifecycle/status, timestamps and migration. Version policies and immutable financial/attendance evidence where applicable. For non-business artifacts use files/config instead of unnecessary database tables.

## Function checklist
- [ ] Capture check-in: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Capture check-out: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Validate geofence: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Show status: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Request correction: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Reconcile events: implement real behavior, server-side validation and authorization when applicable, and a success/error path.

## Implementation procedure
1. Identify affected routes, UI states, data entities, permissions and dependencies. Propose an incremental change and document any unknown policy.
2. Implement domain service and persistence with transactions or atomic operations where required; add migrations and synthetic fixtures.
3. Define typed API contracts for supported operations, including field errors, pagination, scope and conflict handling where relevant. Keep business rules outside UI; for non-API tasks use documented scripts or config.
4. Connect real UI interactions to the service; include loading, empty, error, disabled and permission states as appropriate. Use Lao/English translation keys.
5. Add audit events for sensitive actions, with minimal/redacted details. Run the acceptance checks below and regression tests.

## Domain rules
- Https and explicit location consent.
- Server receives coordinates and accuracy only at punch.
- Compute distance server-side.
- Trust server timestamp.
- Device location not proof of presence.
- No continuous tracking.
- Idempotency.
- Flag suspicious/imprecise readings for review.

## Acceptance checks
- [ ] Inside/outside boundary and poor accuracy tested.
- [ ] Denied gps has clear fallback.
- [ ] Duplicate punches do not double count.
- [ ] Overnight shift correct.

## Completion report
List changed files, migration/API/UI effects, commands executed and actual test outcomes; list unfinished work, security concerns and any required human policy approval. Do not deploy or publish without authorization.


---

---
name: attendance-timesheet
description: "Use when designing, implementing, debugging, reviewing, or testing timesheets and attendance reconciliation in the TimeFlow-inspired HRM system. Scope: daily weekly monthly hours, late arrival, early departure, absences, corrections, approvals, lock."
---
# Timesheets and attendance reconciliation

## When to use
daily weekly monthly hours, late arrival, early departure, absences, corrections, approvals, lock.

## Prerequisites
Read `docs/DEVELOPMENT_CONTRACT.md` first (repository root). Inspect current code and existing tests before modifying anything. Reuse existing architecture and working features; if there is no code, implement only the selected phase. Record decisions, assumptions and blockers in `docs/IMPLEMENTATION_STATUS.md`. Never mark a function complete merely because a UI exists.

Check dependencies and permissions in the implementation roadmap. Reuse identity, organization, audit, and workflow services rather than duplicating them.

## Data model
Suggested entities (adapt to existing names and storage): `timesheets`, `timesheet_entries`, `attendance_corrections`, `attendance_periods`. For persistent business records define tenant scope, primary/foreign keys, indexes, lifecycle/status, timestamps and migration. Version policies and immutable financial/attendance evidence where applicable. For non-business artifacts use files/config instead of unnecessary database tables.

## Function checklist
- [ ] Generate timesheet: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Edit via correction: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Approve: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Reject: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Lock: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Reopen with authority: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Export: implement real behavior, server-side validation and authorization when applicable, and a success/error path.

## Implementation procedure
1. Identify affected routes, UI states, data entities, permissions and dependencies. Propose an incremental change and document any unknown policy.
2. Implement domain service and persistence with transactions or atomic operations where required; add migrations and synthetic fixtures.
3. Define typed API contracts for supported operations, including field errors, pagination, scope and conflict handling where relevant. Keep business rules outside UI; for non-API tasks use documented scripts or config.
4. Connect real UI interactions to the service; include loading, empty, error, disabled and permission states as appropriate. Use Lao/English translation keys.
5. Add audit events for sensitive actions, with minimal/redacted details. Run the acceptance checks below and regression tests.

## Domain rules
- Raw events append-only.
- Distinguish missing data from zero hours.
- Approved leave and holidays applied.
- Locked period cannot silently change.

## Acceptance checks
- [ ] Missing punch flagged.
- [ ] Approved correction versioned.
- [ ] Locked period rejects edits.
- [ ] Totals match raw events and approved adjustments.

## Completion report
List changed files, migration/API/UI effects, commands executed and actual test outcomes; list unfinished work, security concerns and any required human policy approval. Do not deploy or publish without authorization.


---

---
name: overtime
description: "Use when designing, implementing, debugging, reviewing, or testing overtime and allowances in the TimeFlow-inspired HRM system. Scope: OT request, eligibility, multipliers, weekend and holiday rules, approvals, payroll inputs."
---
# Overtime and allowances

## When to use
OT request, eligibility, multipliers, weekend and holiday rules, approvals, payroll inputs.

## Prerequisites
Read `docs/DEVELOPMENT_CONTRACT.md` first (repository root). Inspect current code and existing tests before modifying anything. Reuse existing architecture and working features; if there is no code, implement only the selected phase. Record decisions, assumptions and blockers in `docs/IMPLEMENTATION_STATUS.md`. Never mark a function complete merely because a UI exists.

Check dependencies and permissions in the implementation roadmap. Reuse identity, organization, audit, and workflow services rather than duplicating them.

## Data model
Suggested entities (adapt to existing names and storage): `overtime_requests`, `overtime_rules`, `approved_overtime`. For persistent business records define tenant scope, primary/foreign keys, indexes, lifecycle/status, timestamps and migration. Version policies and immutable financial/attendance evidence where applicable. For non-business artifacts use files/config instead of unnecessary database tables.

## Function checklist
- [ ] Request: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Review: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Approve: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Reject: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Cancel: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Calculate eligible minutes: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Export approved inputs: implement real behavior, server-side validation and authorization when applicable, and a success/error path.

## Implementation procedure
1. Identify affected routes, UI states, data entities, permissions and dependencies. Propose an incremental change and document any unknown policy.
2. Implement domain service and persistence with transactions or atomic operations where required; add migrations and synthetic fixtures.
3. Define typed API contracts for supported operations, including field errors, pagination, scope and conflict handling where relevant. Keep business rules outside UI; for non-API tasks use documented scripts or config.
4. Connect real UI interactions to the service; include loading, empty, error, disabled and permission states as appropriate. Use Lao/English translation keys.
5. Add audit events for sensitive actions, with minimal/redacted details. Run the acceptance checks below and regression tests.

## Domain rules
- Effective-dated policy.
- Avoid double counting overlaps.
- Only approved eligible hours reach payroll.
- Rates configured not guessed.

## Acceptance checks
- [ ] Holiday and cross-midnight cases.
- [ ] Duplicate request conflict.
- [ ] Rejected ot excluded from payroll.

## Completion report
List changed files, migration/API/UI effects, commands executed and actual test outcomes; list unfinished work, security concerns and any required human policy approval. Do not deploy or publish without authorization.


---

---
name: leave
description: "Use when designing, implementing, debugging, reviewing, or testing leave management in the TimeFlow-inspired HRM system. Scope: types, balances, accrual, carryover, half day, requests, attachments, approvals, cancellation."
---
# Leave management

## When to use
types, balances, accrual, carryover, half day, requests, attachments, approvals, cancellation.

## Prerequisites
Read `docs/DEVELOPMENT_CONTRACT.md` first (repository root). Inspect current code and existing tests before modifying anything. Reuse existing architecture and working features; if there is no code, implement only the selected phase. Record decisions, assumptions and blockers in `docs/IMPLEMENTATION_STATUS.md`. Never mark a function complete merely because a UI exists.

Check dependencies and permissions in the implementation roadmap. Reuse identity, organization, audit, and workflow services rather than duplicating them.

## Data model
Suggested entities (adapt to existing names and storage): `leave_types`, `leave_policies`, `leave_ledger`, `leave_requests`, `leave_attachments`. For persistent business records define tenant scope, primary/foreign keys, indexes, lifecycle/status, timestamps and migration. Version policies and immutable financial/attendance evidence where applicable. For non-business artifacts use files/config instead of unnecessary database tables.

## Function checklist
- [ ] Configure policy: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Request leave: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Calculate available days: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Approve: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Reject: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Cancel: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] View balance: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Calendar: implement real behavior, server-side validation and authorization when applicable, and a success/error path.

## Implementation procedure
1. Identify affected routes, UI states, data entities, permissions and dependencies. Propose an incremental change and document any unknown policy.
2. Implement domain service and persistence with transactions or atomic operations where required; add migrations and synthetic fixtures.
3. Define typed API contracts for supported operations, including field errors, pagination, scope and conflict handling where relevant. Keep business rules outside UI; for non-API tasks use documented scripts or config.
4. Connect real UI interactions to the service; include loading, empty, error, disabled and permission states as appropriate. Use Lao/English translation keys.
5. Add audit events for sensitive actions, with minimal/redacted details. Run the acceptance checks below and regression tests.

## Domain rules
- Ledger-based balance.
- Reserve pending days according to policy.
- Atomic approvals.
- Exclude holidays by policy.
- No negative balance unless allowed.

## Acceptance checks
- [ ] Concurrent requests cannot overspend balance.
- [ ] Cancelled leave restores balance once.
- [ ] Half day and holiday tested.

## Completion report
List changed files, migration/API/UI effects, commands executed and actual test outcomes; list unfinished work, security concerns and any required human policy approval. Do not deploy or publish without authorization.


---

---
name: approval-workflow
description: "Use when designing, implementing, debugging, reviewing, or testing workflow and approvals in the TimeFlow-inspired HRM system. Scope: multi-step routes, delegation, escalation, request inbox, decisions, resubmission."
---
# Workflow and approvals

## When to use
multi-step routes, delegation, escalation, request inbox, decisions, resubmission.

## Prerequisites
Read `docs/DEVELOPMENT_CONTRACT.md` first (repository root). Inspect current code and existing tests before modifying anything. Reuse existing architecture and working features; if there is no code, implement only the selected phase. Record decisions, assumptions and blockers in `docs/IMPLEMENTATION_STATUS.md`. Never mark a function complete merely because a UI exists.

Check dependencies and permissions in the implementation roadmap. Reuse identity, organization, audit, and workflow services rather than duplicating them.

## Data model
Suggested entities (adapt to existing names and storage): `workflow_definitions`, `workflow_versions`, `workflow_instances`, `workflow_steps`, `approval_actions`, `delegations`. For persistent business records define tenant scope, primary/foreign keys, indexes, lifecycle/status, timestamps and migration. Version policies and immutable financial/attendance evidence where applicable. For non-business artifacts use files/config instead of unnecessary database tables.

## Function checklist
- [ ] Configure route: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Submit: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Approve: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Reject: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Return: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Delegate: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Escalate: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Cancel: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] View timeline: implement real behavior, server-side validation and authorization when applicable, and a success/error path.

## Implementation procedure
1. Identify affected routes, UI states, data entities, permissions and dependencies. Propose an incremental change and document any unknown policy.
2. Implement domain service and persistence with transactions or atomic operations where required; add migrations and synthetic fixtures.
3. Define typed API contracts for supported operations, including field errors, pagination, scope and conflict handling where relevant. Keep business rules outside UI; for non-API tasks use documented scripts or config.
4. Connect real UI interactions to the service; include loading, empty, error, disabled and permission states as appropriate. Use Lao/English translation keys.
5. Add audit events for sensitive actions, with minimal/redacted details. Run the acceptance checks below and regression tests.

## Domain rules
- Snapshot workflow version at submission.
- Separation of duties.
- Guard transitions.
- Atomic finalization.
- Prevent self-approval unless policy explicitly allows.

## Acceptance checks
- [ ] Parallel approvers race safely.
- [ ] Unauthorized action denied.
- [ ] Reject/return state visible.
- [ ] Duplicate approvals harmless.

## Completion report
List changed files, migration/API/UI effects, commands executed and actual test outcomes; list unfinished work, security concerns and any required human policy approval. Do not deploy or publish without authorization.


---

---
name: payroll
description: "Use when designing, implementing, debugging, reviewing, or testing payroll engine in the TimeFlow-inspired HRM system. Scope: pay periods, salary structure, proration, allowances, overtime, deductions, taxes, contributions, adjustments, payroll preview."
---
# Payroll engine

## When to use
pay periods, salary structure, proration, allowances, overtime, deductions, taxes, contributions, adjustments, payroll preview.

## Prerequisites
Read `docs/DEVELOPMENT_CONTRACT.md` first (repository root). Inspect current code and existing tests before modifying anything. Reuse existing architecture and working features; if there is no code, implement only the selected phase. Record decisions, assumptions and blockers in `docs/IMPLEMENTATION_STATUS.md`. Never mark a function complete merely because a UI exists.

Check dependencies and permissions in the implementation roadmap. Reuse identity, organization, audit, and workflow services rather than duplicating them.

## Data model
Suggested entities (adapt to existing names and storage): `payroll_periods`, `salary_components`, `employee_compensation`, `payroll_runs`, `payroll_items`, `payroll_adjustments`, `payroll_rule_versions`. For persistent business records define tenant scope, primary/foreign keys, indexes, lifecycle/status, timestamps and migration. Version policies and immutable financial/attendance evidence where applicable. For non-business artifacts use files/config instead of unnecessary database tables.

## Function checklist
- [ ] Configure components: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Generate draft: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Calculate: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Review exceptions: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Approve: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Finalize: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Reopen via reversal: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Reconcile: implement real behavior, server-side validation and authorization when applicable, and a success/error path.

## Implementation procedure
1. Identify affected routes, UI states, data entities, permissions and dependencies. Propose an incremental change and document any unknown policy.
2. Implement domain service and persistence with transactions or atomic operations where required; add migrations and synthetic fixtures.
3. Define typed API contracts for supported operations, including field errors, pagination, scope and conflict handling where relevant. Keep business rules outside UI; for non-API tasks use documented scripts or config.
4. Connect real UI interactions to the service; include loading, empty, error, disabled and permission states as appropriate. Use Lao/English translation keys.
5. Add audit events for sensitive actions, with minimal/redacted details. Run the acceptance checks below and regression tests.

## Domain rules
- Decimal arithmetic or integer minor units.
- Explicit rounding.
- Snapshot inputs and rules.
- Never invent tax or social security rates.
- Review verified effective-dated jurisdiction rules before production.
- No edits to finalized records.

## Acceptance checks
- [ ] Same snapshot produces identical totals.
- [ ] Gross minus deductions equals net.
- [ ] Missing rule blocks finalization.
- [ ] Duplicate run blocked.
- [ ] Zero/negative/termination cases tested.

## Completion report
List changed files, migration/API/UI effects, commands executed and actual test outcomes; list unfinished work, security concerns and any required human policy approval. Do not deploy or publish without authorization.


---

---
name: payslips-payments
description: "Use when designing, implementing, debugging, reviewing, or testing payslips and payment preparation in the TimeFlow-inspired HRM system. Scope: individual payslips, restricted PDF, payment batches, bank export, status reconciliation."
---
# Payslips and payment preparation

## When to use
individual payslips, restricted PDF, payment batches, bank export, status reconciliation.

## Prerequisites
Read `docs/DEVELOPMENT_CONTRACT.md` first (repository root). Inspect current code and existing tests before modifying anything. Reuse existing architecture and working features; if there is no code, implement only the selected phase. Record decisions, assumptions and blockers in `docs/IMPLEMENTATION_STATUS.md`. Never mark a function complete merely because a UI exists.

Check dependencies and permissions in the implementation roadmap. Reuse identity, organization, audit, and workflow services rather than duplicating them.

## Data model
Suggested entities (adapt to existing names and storage): `payslips`, `payment_batches`, `payment_items`, `payment_reconciliations`. For persistent business records define tenant scope, primary/foreign keys, indexes, lifecycle/status, timestamps and migration. Version policies and immutable financial/attendance evidence where applicable. For non-business artifacts use files/config instead of unnecessary database tables.

## Function checklist
- [ ] Publish payslip: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Download own slip: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Prepare payment file: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Authorize batch: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Record payment: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Reconcile: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Correct via adjustment: implement real behavior, server-side validation and authorization when applicable, and a success/error path.

## Implementation procedure
1. Identify affected routes, UI states, data entities, permissions and dependencies. Propose an incremental change and document any unknown policy.
2. Implement domain service and persistence with transactions or atomic operations where required; add migrations and synthetic fixtures.
3. Define typed API contracts for supported operations, including field errors, pagination, scope and conflict handling where relevant. Keep business rules outside UI; for non-API tasks use documented scripts or config.
4. Connect real UI interactions to the service; include loading, empty, error, disabled and permission states as appropriate. Use Lao/English translation keys.
5. Add audit events for sensitive actions, with minimal/redacted details. Run the acceptance checks below and regression tests.

## Domain rules
- No real transfer by default.
- Maker-checker approval.
- Mask bank details.
- Short-lived authorized downloads.
- Reconcile batch totals.
- Audit access.

## Acceptance checks
- [ ] Employee cannot read another slip.
- [ ] Batch total equals final net pay.
- [ ] Repeated export identified.
- [ ] Payment failure remains unresolved.

## Completion report
List changed files, migration/API/UI effects, commands executed and actual test outcomes; list unfinished work, security concerns and any required human policy approval. Do not deploy or publish without authorization.


---

---
name: employee-self-service
description: "Use when designing, implementing, debugging, reviewing, or testing employee self-service and mobile in the TimeFlow-inspired HRM system. Scope: mobile responsive dashboard, own profile, attendance, leave, overtime, payslip, requests, notifications."
---
# Employee self-service and mobile

## When to use
mobile responsive dashboard, own profile, attendance, leave, overtime, payslip, requests, notifications.

## Prerequisites
Read `docs/DEVELOPMENT_CONTRACT.md` first (repository root). Inspect current code and existing tests before modifying anything. Reuse existing architecture and working features; if there is no code, implement only the selected phase. Record decisions, assumptions and blockers in `docs/IMPLEMENTATION_STATUS.md`. Never mark a function complete merely because a UI exists.

Check dependencies and permissions in the implementation roadmap. Reuse identity, organization, audit, and workflow services rather than duplicating them.

## Data model
Suggested entities (adapt to existing names and storage): `employee_preferences`, `service_requests`. For persistent business records define tenant scope, primary/foreign keys, indexes, lifecycle/status, timestamps and migration. Version policies and immutable financial/attendance evidence where applicable. For non-business artifacts use files/config instead of unnecessary database tables.

## Function checklist
- [ ] View own data: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Request profile correction: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Punch: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Submit leave/ot: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Download payslip: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] See request history: implement real behavior, server-side validation and authorization when applicable, and a success/error path.

## Implementation procedure
1. Identify affected routes, UI states, data entities, permissions and dependencies. Propose an incremental change and document any unknown policy.
2. Implement domain service and persistence with transactions or atomic operations where required; add migrations and synthetic fixtures.
3. Define typed API contracts for supported operations, including field errors, pagination, scope and conflict handling where relevant. Keep business rules outside UI; for non-API tasks use documented scripts or config.
4. Connect real UI interactions to the service; include loading, empty, error, disabled and permission states as appropriate. Use Lao/English translation keys.
5. Add audit events for sensitive actions, with minimal/redacted details. Run the acceptance checks below and regression tests.

## Domain rules
- No admin permissions on self-service.
- Secure direct links.
- Location permissions only during punch.
- Responsive accessible ui.

## Acceptance checks
- [ ] Employee flows work on phone.
- [ ] Own resources only.
- [ ] Error and offline pending states clear.

## Completion report
List changed files, migration/API/UI effects, commands executed and actual test outcomes; list unfinished work, security concerns and any required human policy approval. Do not deploy or publish without authorization.


---

---
name: manager-portal
description: "Use when designing, implementing, debugging, reviewing, or testing manager portal in the TimeFlow-inspired HRM system. Scope: team dashboard, attendance exceptions, schedule, leave calendar, approvals, scoped team reports."
---
# Manager portal

## When to use
team dashboard, attendance exceptions, schedule, leave calendar, approvals, scoped team reports.

## Prerequisites
Read `docs/DEVELOPMENT_CONTRACT.md` first (repository root). Inspect current code and existing tests before modifying anything. Reuse existing architecture and working features; if there is no code, implement only the selected phase. Record decisions, assumptions and blockers in `docs/IMPLEMENTATION_STATUS.md`. Never mark a function complete merely because a UI exists.

Check dependencies and permissions in the implementation roadmap. Reuse identity, organization, audit, and workflow services rather than duplicating them.

## Data model
Suggested entities (adapt to existing names and storage): `team_views`, `manager_assignments`. For persistent business records define tenant scope, primary/foreign keys, indexes, lifecycle/status, timestamps and migration. Version policies and immutable financial/attendance evidence where applicable. For non-business artifacts use files/config instead of unnecessary database tables.

## Function checklist
- [ ] View team: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Approve assigned requests: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Review exceptions: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] View staffing calendar: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Export permitted report: implement real behavior, server-side validation and authorization when applicable, and a success/error path.

## Implementation procedure
1. Identify affected routes, UI states, data entities, permissions and dependencies. Propose an incremental change and document any unknown policy.
2. Implement domain service and persistence with transactions or atomic operations where required; add migrations and synthetic fixtures.
3. Define typed API contracts for supported operations, including field errors, pagination, scope and conflict handling where relevant. Keep business rules outside UI; for non-API tasks use documented scripts or config.
4. Connect real UI interactions to the service; include loading, empty, error, disabled and permission states as appropriate. Use Lao/English translation keys.
5. Add audit events for sensitive actions, with minimal/redacted details. Run the acceptance checks below and regression tests.

## Domain rules
- Scope by effective reporting line or explicit delegation.
- Do not expose compensation without explicit grant.

## Acceptance checks
- [ ] Manager cannot access other team.
- [ ] Delegate expiry enforced.
- [ ] Approval counts match inbox.

## Completion report
List changed files, migration/API/UI effects, commands executed and actual test outcomes; list unfinished work, security concerns and any required human policy approval. Do not deploy or publish without authorization.


---

---
name: analytics-dashboard
description: "Use when designing, implementing, debugging, reviewing, or testing dashboard and analytics in the TimeFlow-inspired HRM system. Scope: headcount, active employees, attendance rate, late/absent, leave balances, overtime, payroll trend, drilldown."
---
# Dashboard and analytics

## When to use
headcount, active employees, attendance rate, late/absent, leave balances, overtime, payroll trend, drilldown.

## Prerequisites
Read `docs/DEVELOPMENT_CONTRACT.md` first (repository root). Inspect current code and existing tests before modifying anything. Reuse existing architecture and working features; if there is no code, implement only the selected phase. Record decisions, assumptions and blockers in `docs/IMPLEMENTATION_STATUS.md`. Never mark a function complete merely because a UI exists.

Check dependencies and permissions in the implementation roadmap. Reuse identity, organization, audit, and workflow services rather than duplicating them.

## Data model
Suggested entities (adapt to existing names and storage): `report_definitions`, `report_snapshots`. For persistent business records define tenant scope, primary/foreign keys, indexes, lifecycle/status, timestamps and migration. Version policies and immutable financial/attendance evidence where applicable. For non-business artifacts use files/config instead of unnecessary database tables.

## Function checklist
- [ ] Filter date/branch/department: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Drilldown: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Compare periods: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] View chart and table: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Refresh: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Export: implement real behavior, server-side validation and authorization when applicable, and a success/error path.

## Implementation procedure
1. Identify affected routes, UI states, data entities, permissions and dependencies. Propose an incremental change and document any unknown policy.
2. Implement domain service and persistence with transactions or atomic operations where required; add migrations and synthetic fixtures.
3. Define typed API contracts for supported operations, including field errors, pagination, scope and conflict handling where relevant. Keep business rules outside UI; for non-API tasks use documented scripts or config.
4. Connect real UI interactions to the service; include loading, empty, error, disabled and permission states as appropriate. Use Lao/English translation keys.
5. Add audit events for sensitive actions, with minimal/redacted details. Run the acceptance checks below and regression tests.

## Domain rules
- Document metric denominators.
- Derive from canonical records.
- Timezone explicit.
- Restrict salary metrics.
- Suppress sensitive small-group aggregates where policy requires.

## Acceptance checks
- [ ] Chart totals reconcile with filtered source rows.
- [ ] Empty states render.
- [ ] Unauthorized metric omitted.
- [ ] Date boundaries tested.

## Completion report
List changed files, migration/API/UI effects, commands executed and actual test outcomes; list unfinished work, security concerns and any required human policy approval. Do not deploy or publish without authorization.


---

---
name: reports-export
description: "Use when designing, implementing, debugging, reviewing, or testing reports and export in the TimeFlow-inspired HRM system. Scope: attendance, timesheet, leave, OT, payroll, employee and audit reports; CSV/XLSX/PDF."
---
# Reports and export

## When to use
attendance, timesheet, leave, OT, payroll, employee and audit reports; CSV/XLSX/PDF.

## Prerequisites
Read `docs/DEVELOPMENT_CONTRACT.md` first (repository root). Inspect current code and existing tests before modifying anything. Reuse existing architecture and working features; if there is no code, implement only the selected phase. Record decisions, assumptions and blockers in `docs/IMPLEMENTATION_STATUS.md`. Never mark a function complete merely because a UI exists.

Check dependencies and permissions in the implementation roadmap. Reuse identity, organization, audit, and workflow services rather than duplicating them.

## Data model
Suggested entities (adapt to existing names and storage): `report_jobs`, `export_files`, `report_templates`. For persistent business records define tenant scope, primary/foreign keys, indexes, lifecycle/status, timestamps and migration. Version policies and immutable financial/attendance evidence where applicable. For non-business artifacts use files/config instead of unnecessary database tables.

## Function checklist
- [ ] Preview: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Filter: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Generate async export: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Download: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Expire: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Schedule if authorized: implement real behavior, server-side validation and authorization when applicable, and a success/error path.

## Implementation procedure
1. Identify affected routes, UI states, data entities, permissions and dependencies. Propose an incremental change and document any unknown policy.
2. Implement domain service and persistence with transactions or atomic operations where required; add migrations and synthetic fixtures.
3. Define typed API contracts for supported operations, including field errors, pagination, scope and conflict handling where relevant. Keep business rules outside UI; for non-API tasks use documented scripts or config.
4. Connect real UI interactions to the service; include loading, empty, error, disabled and permission states as appropriate. Use Lao/English translation keys.
5. Add audit events for sensitive actions, with minimal/redacted details. Run the acceptance checks below and regression tests.

## Domain rules
- Same query authorization as ui.
- Protect against csv formula injection.
- Watermark sensitive exports where policy requires.
- No public urls.

## Acceptance checks
- [ ] Filtered export matches table.
- [ ] Formula-like names escaped.
- [ ] Unauthorized export denied.
- [ ] Expired files inaccessible.

## Completion report
List changed files, migration/API/UI effects, commands executed and actual test outcomes; list unfinished work, security concerns and any required human policy approval. Do not deploy or publish without authorization.


---

---
name: notifications
description: "Use when designing, implementing, debugging, reviewing, or testing notifications and inbox in the TimeFlow-inspired HRM system. Scope: in-app, email adapter, reminders, approval tasks, delivery preferences."
---
# Notifications and inbox

## When to use
in-app, email adapter, reminders, approval tasks, delivery preferences.

## Prerequisites
Read `docs/DEVELOPMENT_CONTRACT.md` first (repository root). Inspect current code and existing tests before modifying anything. Reuse existing architecture and working features; if there is no code, implement only the selected phase. Record decisions, assumptions and blockers in `docs/IMPLEMENTATION_STATUS.md`. Never mark a function complete merely because a UI exists.

Check dependencies and permissions in the implementation roadmap. Reuse identity, organization, audit, and workflow services rather than duplicating them.

## Data model
Suggested entities (adapt to existing names and storage): `notifications`, `notification_preferences`, `outbox_events`, `delivery_attempts`. For persistent business records define tenant scope, primary/foreign keys, indexes, lifecycle/status, timestamps and migration. Version policies and immutable financial/attendance evidence where applicable. For non-business artifacts use files/config instead of unnecessary database tables.

## Function checklist
- [ ] Create notification: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Mark read: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Send via adapter: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Retry: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Manage preferences: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Link to request: implement real behavior, server-side validation and authorization when applicable, and a success/error path.

## Implementation procedure
1. Identify affected routes, UI states, data entities, permissions and dependencies. Propose an incremental change and document any unknown policy.
2. Implement domain service and persistence with transactions or atomic operations where required; add migrations and synthetic fixtures.
3. Define typed API contracts for supported operations, including field errors, pagination, scope and conflict handling where relevant. Keep business rules outside UI; for non-API tasks use documented scripts or config.
4. Connect real UI interactions to the service; include loading, empty, error, disabled and permission states as appropriate. Use Lao/English translation keys.
5. Add audit events for sensitive actions, with minimal/redacted details. Run the acceptance checks below and regression tests.

## Domain rules
- Transactional outbox.
- Deduplication.
- Avoid salary or gps details in email.
- Retry with backoff.
- Provider failures visible.

## Acceptance checks
- [ ] One notification per event.
- [ ] Recipient scoped.
- [ ] Retry without duplicate delivery where provider supports it.

## Completion report
List changed files, migration/API/UI effects, commands executed and actual test outcomes; list unfinished work, security concerns and any required human policy approval. Do not deploy or publish without authorization.


---

---
name: settings-localization
description: "Use when designing, implementing, debugging, reviewing, or testing settings and localization in the TimeFlow-inspired HRM system. Scope: Lao/English UI, time zone, LAK display, company branding, policy settings, feature flags."
---
# Settings and localization

## When to use
Lao/English UI, time zone, LAK display, company branding, policy settings, feature flags.

## Prerequisites
Read `docs/DEVELOPMENT_CONTRACT.md` first (repository root). Inspect current code and existing tests before modifying anything. Reuse existing architecture and working features; if there is no code, implement only the selected phase. Record decisions, assumptions and blockers in `docs/IMPLEMENTATION_STATUS.md`. Never mark a function complete merely because a UI exists.

Check dependencies and permissions in the implementation roadmap. Reuse identity, organization, audit, and workflow services rather than duplicating them.

## Data model
Suggested entities (adapt to existing names and storage): `tenant_settings`, `locales`, `policy_versions`, `feature_flags`. For persistent business records define tenant scope, primary/foreign keys, indexes, lifecycle/status, timestamps and migration. Version policies and immutable financial/attendance evidence where applicable. For non-business artifacts use files/config instead of unnecessary database tables.

## Function checklist
- [ ] Edit settings: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Change locale: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Configure work week: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Version policy: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Preview branding: implement real behavior, server-side validation and authorization when applicable, and a success/error path.

## Implementation procedure
1. Identify affected routes, UI states, data entities, permissions and dependencies. Propose an incremental change and document any unknown policy.
2. Implement domain service and persistence with transactions or atomic operations where required; add migrations and synthetic fixtures.
3. Define typed API contracts for supported operations, including field errors, pagination, scope and conflict handling where relevant. Keep business rules outside UI; for non-API tasks use documented scripts or config.
4. Connect real UI interactions to the service; include loading, empty, error, disabled and permission states as appropriate. Use Lao/English translation keys.
5. Add audit events for sensitive actions, with minimal/redacted details. Run the acceptance checks below and regression tests.

## Domain rules
- Default lo-la and asia/vientiane, configurable.
- Do not change historical calculations when policy changes.
- Validate uploads.

## Acceptance checks
- [ ] Lao text renders.
- [ ] Dates and money consistent.
- [ ] Old payroll retains prior policy.
- [ ] Unsupported settings rejected.

## Completion report
List changed files, migration/API/UI effects, commands executed and actual test outcomes; list unfinished work, security concerns and any required human policy approval. Do not deploy or publish without authorization.


---

---
name: integrations-import
description: "Use when designing, implementing, debugging, reviewing, or testing integrations and data migration in the TimeFlow-inspired HRM system. Scope: employee spreadsheet import, HR/payroll exports, optional identity and bank adapters, webhooks."
---
# Integrations and data migration

## When to use
employee spreadsheet import, HR/payroll exports, optional identity and bank adapters, webhooks.

## Prerequisites
Read `docs/DEVELOPMENT_CONTRACT.md` first (repository root). Inspect current code and existing tests before modifying anything. Reuse existing architecture and working features; if there is no code, implement only the selected phase. Record decisions, assumptions and blockers in `docs/IMPLEMENTATION_STATUS.md`. Never mark a function complete merely because a UI exists.

Check dependencies and permissions in the implementation roadmap. Reuse identity, organization, audit, and workflow services rather than duplicating them.

## Data model
Suggested entities (adapt to existing names and storage): `import_jobs`, `import_rows`, `integration_configs`, `webhook_deliveries`. For persistent business records define tenant scope, primary/foreign keys, indexes, lifecycle/status, timestamps and migration. Version policies and immutable financial/attendance evidence where applicable. For non-business artifacts use files/config instead of unnecessary database tables.

## Function checklist
- [ ] Map columns: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Dry run: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Validate: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Commit: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Report errors: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Retry webhook: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Rotate credentials: implement real behavior, server-side validation and authorization when applicable, and a success/error path.

## Implementation procedure
1. Identify affected routes, UI states, data entities, permissions and dependencies. Propose an incremental change and document any unknown policy.
2. Implement domain service and persistence with transactions or atomic operations where required; add migrations and synthetic fixtures.
3. Define typed API contracts for supported operations, including field errors, pagination, scope and conflict handling where relevant. Keep business rules outside UI; for non-API tasks use documented scripts or config.
4. Connect real UI interactions to the service; include loading, empty, error, disabled and permission states as appropriate. Use Lao/English translation keys.
5. Add audit events for sensitive actions, with minimal/redacted details. Run the acceptance checks below and regression tests.

## Domain rules
- Explicit mapping and consent.
- Use idempotency.
- No plaintext credentials.
- Verify webhook signatures.
- Quarantine bad rows.

## Acceptance checks
- [ ] Dry run writes no business data.
- [ ] Reimport does not duplicate.
- [ ] Invalid signature rejected.
- [ ] Partial errors downloadable.

## Completion report
List changed files, migration/API/UI effects, commands executed and actual test outcomes; list unfinished work, security concerns and any required human policy approval. Do not deploy or publish without authorization.


---

---
name: performance-kpi
description: "Use when designing, implementing, debugging, reviewing, or testing performance and kpi (optional extension) in the TimeFlow-inspired HRM system. Scope: goals, weighted metrics, review cycles, self and manager assessment, approval."
---
# Performance and KPI (optional extension)

## When to use
goals, weighted metrics, review cycles, self and manager assessment, approval.

## Prerequisites
Read `docs/DEVELOPMENT_CONTRACT.md` first (repository root). Inspect current code and existing tests before modifying anything. Reuse existing architecture and working features; if there is no code, implement only the selected phase. Record decisions, assumptions and blockers in `docs/IMPLEMENTATION_STATUS.md`. Never mark a function complete merely because a UI exists.

Check dependencies and permissions in the implementation roadmap. Reuse identity, organization, audit, and workflow services rather than duplicating them.

## Data model
Suggested entities (adapt to existing names and storage): `kpi_cycles`, `goals`, `metric_scores`, `reviews`. For persistent business records define tenant scope, primary/foreign keys, indexes, lifecycle/status, timestamps and migration. Version policies and immutable financial/attendance evidence where applicable. For non-business artifacts use files/config instead of unnecessary database tables.

## Function checklist
- [ ] Configure cycle: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Assign kpi: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Submit self-review: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Review: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Approve: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Publish: implement real behavior, server-side validation and authorization when applicable, and a success/error path.

## Implementation procedure
1. Identify affected routes, UI states, data entities, permissions and dependencies. Propose an incremental change and document any unknown policy.
2. Implement domain service and persistence with transactions or atomic operations where required; add migrations and synthetic fixtures.
3. Define typed API contracts for supported operations, including field errors, pagination, scope and conflict handling where relevant. Keep business rules outside UI; for non-API tasks use documented scripts or config.
4. Connect real UI interactions to the service; include loading, empty, error, disabled and permission states as appropriate. Use Lao/English translation keys.
5. Add audit events for sensitive actions, with minimal/redacted details. Run the acceptance checks below and regression tests.

## Domain rules
- Weights must total configured target.
- Scores bounded.
- Confidential review scope.
- Published reviews versioned.

## Acceptance checks
- [ ] Invalid weights blocked.
- [ ] Employees cannot view others.
- [ ] Published score matches documented formula.

## Completion report
List changed files, migration/API/UI effects, commands executed and actual test outcomes; list unfinished work, security concerns and any required human policy approval. Do not deploy or publish without authorization.


---

---
name: recruitment
description: "Use when designing, implementing, debugging, reviewing, or testing recruitment (optional extension) in the TimeFlow-inspired HRM system. Scope: vacancies, candidate pipeline, interview scheduling, offers, hiring handoff."
---
# Recruitment (optional extension)

## When to use
vacancies, candidate pipeline, interview scheduling, offers, hiring handoff.

## Prerequisites
Read `docs/DEVELOPMENT_CONTRACT.md` first (repository root). Inspect current code and existing tests before modifying anything. Reuse existing architecture and working features; if there is no code, implement only the selected phase. Record decisions, assumptions and blockers in `docs/IMPLEMENTATION_STATUS.md`. Never mark a function complete merely because a UI exists.

Check dependencies and permissions in the implementation roadmap. Reuse identity, organization, audit, and workflow services rather than duplicating them.

## Data model
Suggested entities (adapt to existing names and storage): `vacancies`, `candidates`, `applications`, `interviews`, `offers`. For persistent business records define tenant scope, primary/foreign keys, indexes, lifecycle/status, timestamps and migration. Version policies and immutable financial/attendance evidence where applicable. For non-business artifacts use files/config instead of unnecessary database tables.

## Function checklist
- [ ] Publish vacancy: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Register candidate: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Move stage: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Schedule interview: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Record feedback: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Approve offer: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Convert hire: implement real behavior, server-side validation and authorization when applicable, and a success/error path.

## Implementation procedure
1. Identify affected routes, UI states, data entities, permissions and dependencies. Propose an incremental change and document any unknown policy.
2. Implement domain service and persistence with transactions or atomic operations where required; add migrations and synthetic fixtures.
3. Define typed API contracts for supported operations, including field errors, pagination, scope and conflict handling where relevant. Keep business rules outside UI; for non-API tasks use documented scripts or config.
4. Connect real UI interactions to the service; include loading, empty, error, disabled and permission states as appropriate. Use Lao/English translation keys.
5. Add audit events for sensitive actions, with minimal/redacted details. Run the acceptance checks below and regression tests.

## Domain rules
- Candidate consent/retention.
- No automatic hiring decisions.
- Avoid unnecessary sensitive attributes.
- Restrict candidate records.

## Acceptance checks
- [ ] Duplicate candidate warning.
- [ ] Valid stage transition.
- [ ] Hire creates one employee after approval.
- [ ] Rejected candidate data retained per policy.

## Completion report
List changed files, migration/API/UI effects, commands executed and actual test outcomes; list unfinished work, security concerns and any required human policy approval. Do not deploy or publish without authorization.


---

---
name: documents
description: "Use when designing, implementing, debugging, reviewing, or testing hr documents and contracts in the TimeFlow-inspired HRM system. Scope: contracts, templates, expiry reminders, file versions, employee attachment access."
---
# HR documents and contracts

## When to use
contracts, templates, expiry reminders, file versions, employee attachment access.

## Prerequisites
Read `docs/DEVELOPMENT_CONTRACT.md` first (repository root). Inspect current code and existing tests before modifying anything. Reuse existing architecture and working features; if there is no code, implement only the selected phase. Record decisions, assumptions and blockers in `docs/IMPLEMENTATION_STATUS.md`. Never mark a function complete merely because a UI exists.

Check dependencies and permissions in the implementation roadmap. Reuse identity, organization, audit, and workflow services rather than duplicating them.

## Data model
Suggested entities (adapt to existing names and storage): `document_templates`, `documents`, `document_versions`, `document_access`. For persistent business records define tenant scope, primary/foreign keys, indexes, lifecycle/status, timestamps and migration. Version policies and immutable financial/attendance evidence where applicable. For non-business artifacts use files/config instead of unnecessary database tables.

## Function checklist
- [ ] Upload: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Version: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Preview: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Generate from template: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Grant access: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Archive: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Remind expiry: implement real behavior, server-side validation and authorization when applicable, and a success/error path.

## Implementation procedure
1. Identify affected routes, UI states, data entities, permissions and dependencies. Propose an incremental change and document any unknown policy.
2. Implement domain service and persistence with transactions or atomic operations where required; add migrations and synthetic fixtures.
3. Define typed API contracts for supported operations, including field errors, pagination, scope and conflict handling where relevant. Keep business rules outside UI; for non-API tasks use documented scripts or config.
4. Connect real UI interactions to the service; include loading, empty, error, disabled and permission states as appropriate. Use Lao/English translation keys.
5. Add audit events for sensitive actions, with minimal/redacted details. Run the acceptance checks below and regression tests.

## Domain rules
- Private storage.
- Validate file size/type and scan where supported.
- Sanitized preview.
- No fake signature or legal certification.

## Acceptance checks
- [ ] Unauthorized file blocked.
- [ ] Version history available.
- [ ] Malicious/oversized file rejected.

## Completion report
List changed files, migration/API/UI effects, commands executed and actual test outcomes; list unfinished work, security concerns and any required human policy approval. Do not deploy or publish without authorization.


---

---
name: security-privacy
description: "Use when designing, implementing, debugging, reviewing, or testing security, privacy and audit in the TimeFlow-inspired HRM system. Scope: threat model, tenant isolation, encryption, audit logs, retention, incident response."
---
# Security, privacy and audit

## When to use
threat model, tenant isolation, encryption, audit logs, retention, incident response.

## Prerequisites
Read `docs/DEVELOPMENT_CONTRACT.md` first (repository root). Inspect current code and existing tests before modifying anything. Reuse existing architecture and working features; if there is no code, implement only the selected phase. Record decisions, assumptions and blockers in `docs/IMPLEMENTATION_STATUS.md`. Never mark a function complete merely because a UI exists.

Check dependencies and permissions in the implementation roadmap. Reuse identity, organization, audit, and workflow services rather than duplicating them.

## Data model
Suggested entities (adapt to existing names and storage): `audit_events`, `security_events`, `retention_rules`, `access_reviews`. For persistent business records define tenant scope, primary/foreign keys, indexes, lifecycle/status, timestamps and migration. Version policies and immutable financial/attendance evidence where applicable. For non-business artifacts use files/config instead of unnecessary database tables.

## Function checklist
- [ ] Record audited action: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Review access: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Revoke privileges: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Apply retention: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Investigate incident: implement real behavior, server-side validation and authorization when applicable, and a success/error path.

## Implementation procedure
1. Identify affected routes, UI states, data entities, permissions and dependencies. Propose an incremental change and document any unknown policy.
2. Implement domain service and persistence with transactions or atomic operations where required; add migrations and synthetic fixtures.
3. Define typed API contracts for supported operations, including field errors, pagination, scope and conflict handling where relevant. Keep business rules outside UI; for non-API tasks use documented scripts or config.
4. Connect real UI interactions to the service; include loading, empty, error, disabled and permission states as appropriate. Use Lao/English translation keys.
5. Add audit events for sensitive actions, with minimal/redacted details. Run the acceptance checks below and regression tests.

## Domain rules
- No secrets/pii in logs.
- Tenant-aware queries.
- Tls.
- Csrf protection where relevant.
- Parameterized queries.
- Rate limits.
- Backup access controls.
- Minimize gps data.

## Acceptance checks
- [ ] Cross-tenant tests on every sensitive endpoint.
- [ ] Audit before/after redacted.
- [ ] Dependency scan.
- [ ] Restore test.
- [ ] Log redaction test.

## Completion report
List changed files, migration/API/UI effects, commands executed and actual test outcomes; list unfinished work, security concerns and any required human policy approval. Do not deploy or publish without authorization.


---

---
name: ui-ux
description: "Use when designing, implementing, debugging, reviewing, or testing design system and accessibility in the TimeFlow-inspired HRM system. Scope: blue-white responsive shell, sidebar, cards, tables, charts, forms, mobile bottom navigation, Lao fonts."
---
# Design system and accessibility

## When to use
blue-white responsive shell, sidebar, cards, tables, charts, forms, mobile bottom navigation, Lao fonts.

## Prerequisites
Read `docs/DEVELOPMENT_CONTRACT.md` first (repository root). Inspect current code and existing tests before modifying anything. Reuse existing architecture and working features; if there is no code, implement only the selected phase. Record decisions, assumptions and blockers in `docs/IMPLEMENTATION_STATUS.md`. Never mark a function complete merely because a UI exists.

Check dependencies and permissions in the implementation roadmap. Reuse identity, organization, audit, and workflow services rather than duplicating them.

## Data model
Suggested entities (adapt to existing names and storage): `user_preferences`. For persistent business records define tenant scope, primary/foreign keys, indexes, lifecycle/status, timestamps and migration. Version policies and immutable financial/attendance evidence where applicable. For non-business artifacts use files/config instead of unnecessary database tables.

## Function checklist
- [ ] Build reusable components: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Responsive layouts: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Search/filter: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Pagination: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Loading: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Empty: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Error: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Keyboard navigation: implement real behavior, server-side validation and authorization when applicable, and a success/error path.

## Implementation procedure
1. Identify affected routes, UI states, data entities, permissions and dependencies. Propose an incremental change and document any unknown policy.
2. Implement domain service and persistence with transactions or atomic operations where required; add migrations and synthetic fixtures.
3. Define typed API contracts for supported operations, including field errors, pagination, scope and conflict handling where relevant. Keep business rules outside UI; for non-API tasks use documented scripts or config.
4. Connect real UI interactions to the service; include loading, empty, error, disabled and permission states as appropriate. Use Lao/English translation keys.
5. Add audit events for sensitive actions, with minimal/redacted details. Run the acceptance checks below and regression tests.

## Domain rules
- Original interface inspired by video, not copied brand assets.
- Use licensed lao-compatible font.
- No chart-only meaning.
- Wcag aa target.
- Real data only.

## Acceptance checks
- [ ] Keyboard and screen-reader labels.
- [ ] 360px mobile no horizontal overflow except tables.
- [ ] All buttons functional.
- [ ] Visual regression.

## Completion report
List changed files, migration/API/UI effects, commands executed and actual test outcomes; list unfinished work, security concerns and any required human policy approval. Do not deploy or publish without authorization.


---

---
name: quality-testing
description: "Use when designing, implementing, debugging, reviewing, or testing quality assurance and testing in the TimeFlow-inspired HRM system. Scope: unit, integration, end-to-end, API contract, permission, migration, payroll golden tests."
---
# Quality assurance and testing

## When to use
unit, integration, end-to-end, API contract, permission, migration, payroll golden tests.

## Prerequisites
Read `docs/DEVELOPMENT_CONTRACT.md` first (repository root). Inspect current code and existing tests before modifying anything. Reuse existing architecture and working features; if there is no code, implement only the selected phase. Record decisions, assumptions and blockers in `docs/IMPLEMENTATION_STATUS.md`. Never mark a function complete merely because a UI exists.

Check dependencies and permissions in the implementation roadmap. Reuse identity, organization, audit, and workflow services rather than duplicating them.

## Data model
Suggested entities (adapt to existing names and storage): `test fixtures`, `test reports`. For persistent business records define tenant scope, primary/foreign keys, indexes, lifecycle/status, timestamps and migration. Version policies and immutable financial/attendance evidence where applicable. For non-business artifacts use files/config instead of unnecessary database tables.

## Function checklist
- [ ] Create fixtures: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Run lint: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Typecheck: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Test: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Inspect browser: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Test negative paths: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Report failures: implement real behavior, server-side validation and authorization when applicable, and a success/error path.

## Implementation procedure
1. Identify affected routes, UI states, data entities, permissions and dependencies. Propose an incremental change and document any unknown policy.
2. Implement domain service and persistence with transactions or atomic operations where required; add migrations and synthetic fixtures.
3. Define typed API contracts for supported operations, including field errors, pagination, scope and conflict handling where relevant. Keep business rules outside UI; for non-API tasks use documented scripts or config.
4. Connect real UI interactions to the service; include loading, empty, error, disabled and permission states as appropriate. Use Lao/English translation keys.
5. Add audit events for sensitive actions, with minimal/redacted details. Run the acceptance checks below and regression tests.

## Domain rules
- Synthetic data only.
- No production records in tests.
- Never claim passed without actual output.
- Test timezones and concurrency.

## Acceptance checks
- [ ] Ci runs lint/types/tests/build.
- [ ] Critical end-to-end flows.
- [ ] Regression coverage of payroll/gps/approval/access.

## Completion report
List changed files, migration/API/UI effects, commands executed and actual test outcomes; list unfinished work, security concerns and any required human policy approval. Do not deploy or publish without authorization.


---

---
name: operations-deployment
description: "Use when designing, implementing, debugging, reviewing, or testing deployment and operations in the TimeFlow-inspired HRM system. Scope: CI/CD, environment setup, observability, backups, rollback, secrets, health checks."
---
# Deployment and operations

## When to use
CI/CD, environment setup, observability, backups, rollback, secrets, health checks.

## Prerequisites
Read `docs/DEVELOPMENT_CONTRACT.md` first (repository root). Inspect current code and existing tests before modifying anything. Reuse existing architecture and working features; if there is no code, implement only the selected phase. Record decisions, assumptions and blockers in `docs/IMPLEMENTATION_STATUS.md`. Never mark a function complete merely because a UI exists.

Check dependencies and permissions in the implementation roadmap. Reuse identity, organization, audit, and workflow services rather than duplicating them.

## Data model
Suggested entities (adapt to existing names and storage): `deployment_records`, `operational_metrics`. For persistent business records define tenant scope, primary/foreign keys, indexes, lifecycle/status, timestamps and migration. Version policies and immutable financial/attendance evidence where applicable. For non-business artifacts use files/config instead of unnecessary database tables.

## Function checklist
- [ ] Build: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Deploy staging: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Run smoke tests: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Backup: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Restore: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Rollback: implement real behavior, server-side validation and authorization when applicable, and a success/error path.
- [ ] Monitor health: implement real behavior, server-side validation and authorization when applicable, and a success/error path.

## Implementation procedure
1. Identify affected routes, UI states, data entities, permissions and dependencies. Propose an incremental change and document any unknown policy.
2. Implement domain service and persistence with transactions or atomic operations where required; add migrations and synthetic fixtures.
3. Define typed API contracts for supported operations, including field errors, pagination, scope and conflict handling where relevant. Keep business rules outside UI; for non-API tasks use documented scripts or config.
4. Connect real UI interactions to the service; include loading, empty, error, disabled and permission states as appropriate. Use Lao/English translation keys.
5. Add audit events for sensitive actions, with minimal/redacted details. Run the acceptance checks below and regression tests.

## Domain rules
- No production deployment without authorization.
- Explicit migrations and backups.
- Least privilege.
- No destructive defaults.
- Redact logs.

## Acceptance checks
- [ ] Staging smoke tests.
- [ ] Reproducible setup.
- [ ] Backup restored to isolated env.
- [ ] Documented rollback and alerts.

## Completion report
List changed files, migration/API/UI effects, commands executed and actual test outcomes; list unfinished work, security concerns and any required human policy approval. Do not deploy or publish without authorization.
