export type Language = 'lo' | 'en';

export type ModuleSection = 'documents' | 'hr';

export type DocScreen = 'dashboard' | 'input' | 'report' | 'graphic' | 'policies';

export type HrScreen =
  | 'dashboard'
  | 'home'
  | 'employees'
  | 'team_calendar'
  | 'org_chart'
  | 'office_map'
  | 'profile'
  | 'attendance'
  | 'leave'
  | 'payslip'
  | 'requests'
  | 'team'
  | 'approvals'
  | 'payroll'
  | 'reports'
  | 'admin_users'
  | 'admin_audit'
  | 'admin_settings';

export enum DocumentType {
  LETTER = 'LETTER',
  INVITATION = 'INVITATION',
  NOTICE = 'NOTICE',
  DECISION = 'DECISION',
  CERTIFICATE = 'CERTIFICATE',
  REPORT = 'REPORT',
  MINUTES = 'MINUTES',
  HR_POLICY = 'HR_POLICY',
}

export enum DocumentStatus {
  DRAFT = 'DRAFT',
  IN_REVIEW = 'IN_REVIEW',
  ISSUED = 'ISSUED',
  CANCELLED = 'CANCELLED',
}

export interface Signer {
  id: string;
  titleLo: string;
  titleEn: string;
  nameLo: string;
  nameEn: string;
}

export interface DocumentTemplate {
  type: DocumentType;
  labelLo: string;
  labelEn: string;
  descriptionLo: string;
  descriptionEn: string;
  hasNationalHeader: boolean;
}

export interface DecisionArticle {
  id: string;
  text: string;
}

export interface MinutesActionItem {
  id: string;
  who: string;
  what: string;
  byWhen: string;
}

export interface LeavePolicyRuleItem {
  id: string;
  leaveType: string;
  entitlement: string;
  carryOver: string;
  approvalNote: string;
}

export interface OfficialDocument {
  id: string;
  type: DocumentType;
  status: DocumentStatus;
  documentNumber: string | null;
  sequenceNumber: number | null;
  officeCode: string;
  year: number;
  orgNameLo: string;
  orgNameEn: string;
  locationLo: string;
  locationEn: string;
  date: string; // YYYY-MM-DD
  hasNationalHeader: boolean;
  signerId: string;
  cancelReason?: string;
  updatedAt: string;
  createdAt: string;
  // Shared / type-specific fields
  to?: string;
  subject?: string;
  references: string[];
  bodyParagraphs: string[];
  numberedItems: string[];
  closing?: string;
  copyTo: string[];
  // Invitation
  eventDate?: string;
  eventTime?: string;
  eventPlace?: string;
  // Notice / Report
  title?: string;
  effectiveDate?: string;
  // Decision
  legalBasis: string[];
  articles: DecisionArticle[];
  // Certificate
  holderName?: string;
  holderPosition?: string;
  certifiedStatement?: string;
  startDate?: string;
  endDate?: string;
  // Report
  reportPeriod?: string;
  reportAuthor?: string;
  reportSummary?: string;
  reportResults?: string;
  reportProblems?: string;
  reportNextSteps?: string;
  // Minutes
  meetingTime?: string;
  meetingPlace?: string;
  meetingChair?: string;
  meetingSecretary?: string;
  attendees: string[];
  agenda: string[];
  discussionSummary?: string;
  decisions: string[];
  actionItems: MinutesActionItem[];
  // HR Regulation & Leave Policy
  policyCode?: string;
  policyVersion?: string;
  policyScope?: string;
  leavePolicyRules: LeavePolicyRuleItem[];
}

export interface LunarHoliday {
  id: string;
  date: string; // YYYY-MM-DD
  nameLo: string;
  nameEn: string;
}

// HR & Payroll Types
export enum UserRole {
  EMPLOYEE = 'EMPLOYEE',
  MANAGER = 'MANAGER',
  HR_OFFICER = 'HR_OFFICER',
  PAYROLL_OFFICER = 'PAYROLL_OFFICER',
  FINANCE = 'FINANCE',
  ADMIN = 'ADMIN',
}

export enum EmployeeStatus {
  ACTIVE = 'ACTIVE',
  PROBATION = 'PROBATION',
  ON_LEAVE = 'ON_LEAVE',
  TERMINATED = 'TERMINATED',
}

export interface EmployeeDocumentItem {
  id: string;
  nameLo: string;
  nameEn: string;
  docType: string;
  expiryDate: string; // YYYY-MM-DD
}

export interface EmployeeHistoryItem {
  id: string;
  date: string;
  actorLo: string;
  actorEn: string;
  actionLo: string;
  actionEn: string;
}

export interface Employee {
  id: string;
  staffId: string;
  nameLo: string;
  nameEn: string;
  departmentLo: string;
  departmentEn: string;
  departmentCode: string;
  positionLo: string;
  positionEn: string;
  status: EmployeeStatus;
  nationalId: string;
  hireDate: string;
  contractEndDate: string;
  probationEndDate?: string;
  managerId?: string;
  branchCode?: string;
  branchLo?: string;
  branchEn?: string;
  email: string;
  phone: string;
  bankAccount: string;
  bankName: string;
  baseSalary: number;
  allowance: number;
  overtime: number;
  loanRepayment: number;
  documents: EmployeeDocumentItem[];
  history: EmployeeHistoryItem[];
}

export enum RequestType {
  LEAVE = 'LEAVE',
  OVERTIME = 'OVERTIME',
  SALARY_CHANGE = 'SALARY_CHANGE',
  ATTENDANCE_CORRECTION = 'ATTENDANCE_CORRECTION',
}

export enum ApprovalStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  RETURNED = 'RETURNED',
}

export interface ApprovalTimelineStep {
  id: string;
  date: string;
  actorLo: string;
  actorEn: string;
  statusLabelLo: string;
  statusLabelEn: string;
  note?: string;
}

export type LeaveCategory = string;

export type LeaveIconKey =
  | 'PALMTREE'
  | 'HEART_PULSE'
  | 'BRIEFCASE'
  | 'BABY'
  | 'HEART'
  | 'SPARKLES'
  | 'CALENDAR_OFF'
  | 'CALENDAR';

export interface LeaveTypeDefinition {
  code: string;
  nameLo: string;
  nameEn: string;
  defaultQuotaDays: number;
  paid: boolean;
  iconKey: LeaveIconKey;
  legalRefLo?: string;
  legalRefEn?: string;
  legalNoteLo?: string;
  legalNoteEn?: string;
  isStatutory?: boolean;
  isSystem?: boolean;
}

export interface ApprovalRequest {
  id: string;
  type: RequestType;
  leaveCategory?: LeaveCategory;
  leaveDays?: number;
  startDate?: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
  requesterId: string;
  requesterNameLo: string;
  requesterNameEn: string;
  requesterRole: UserRole;
  submittedDate: string;
  slaRemainingHours: number;
  currentApproverLo: string;
  currentApproverEn: string;
  status: ApprovalStatus;
  detailsLo: string;
  detailsEn: string;
  rejectReason?: string;
  timeline: ApprovalTimelineStep[];
}

export enum PayrollRunStatus {
  DRAFT = 'DRAFT',
  CALCULATED = 'CALCULATED',
  REVIEW = 'REVIEW',
  APPROVED = 'APPROVED',
  LOCKED = 'LOCKED',
  PAID = 'PAID',
  CLOSED = 'CLOSED',
}

export interface PayrollCutoffItem {
  id: string;
  labelLo: string;
  labelEn: string;
  confirmed: boolean;
  blocking: boolean;
}

export interface PayrollAuditEntry {
  id: string;
  timestamp: string;
  actorLo: string;
  actorEn: string;
  actionLo: string;
  actionEn: string;
  idempotencyKey: string;
}

export interface PayrollExceptionItem {
  id: string;
  employeeId: string;
  employeeNameLo: string;
  employeeNameEn: string;
  code: 'NEGATIVE_NET' | 'MISSING_BANK_ACCOUNT';
  messageLo: string;
  messageEn: string;
  acknowledged: boolean;
  reason: string;
}

export interface PayslipLine {
  code: string;
  labelLo: string;
  labelEn: string;
  category: 'EARNING' | 'DEDUCTION' | 'EMPLOYER' | 'REVERSAL';
  amount: number;
}

export interface CalculatedPayslip {
  employeeId: string;
  staffId: string;
  employeeNameLo: string;
  employeeNameEn: string;
  departmentLo: string;
  departmentEn: string;
  positionLo: string;
  positionEn: string;
  bankAccount: string;
  bankName: string;
  lines: PayslipLine[];
  grossPay: number;
  employeeSS: number;
  employerSS: number;
  pit: number;
  totalDeductions: number;
  netPay: number;
  exceptions: Array<'NEGATIVE_NET' | 'MISSING_BANK_ACCOUNT'>;
  isReversal?: boolean;
}

export interface PayrollRun {
  id: string;
  period: string; // YYYY-MM
  status: PayrollRunStatus;
  makerRole: UserRole | null;
  makerNameLo: string | null;
  makerNameEn: string | null;
  checkerRole: UserRole | null;
  cutoffItems: PayrollCutoffItem[];
  payslips: CalculatedPayslip[];
  exceptions: PayrollExceptionItem[];
  auditLog: PayrollAuditEntry[];
}

export interface ReportDefinition {
  id: string;
  nameLo: string;
  nameEn: string;
  categoryLo: string;
  categoryEn: string;
  formats: string[];
  allowedRoles: UserRole[];
  descriptionLo: string;
  descriptionEn: string;
}

export interface LeaveCarryOverRules {
  enabled: boolean;
  maxCarryOverDays: number;
  expiryCutoffDate: string; // YYYY-MM-DD
  requireManagerApproval: boolean;
  forfeitUnused: boolean;
  proRataForNewHires: boolean;
}

export interface AdminAuditEntry {
  id: string;
  timestamp: string;
  actorLo: string;
  actorEn: string;
  actionLo: string;
  actionEn: string;
}

export type AttendanceMethod = 'BIOMETRIC' | 'GEOFENCE';

export type AttendancePunchType = 'CHECK_IN' | 'CHECK_OUT';

export interface AttendanceLogEntry {
  id: string;
  employeeId: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm:ss
  punchType: AttendancePunchType;
  method: AttendanceMethod;
  zoneNameLo: string;
  zoneNameEn: string;
  distanceMeters?: number;
  withinGeofence?: boolean;
  biometricVerified?: boolean;
  syncStatus: 'SYNCED' | 'PENDING_SYNC';
}

export type OrgNodeRoleLevel = 'EXECUTIVE' | 'MANAGER' | 'SUPERVISOR' | 'STAFF';

export interface BranchOffice {
  code: 'VTE_HQ' | 'HONGSA_FAB';
  nameLo: string;
  nameEn: string;
  provinceLo: string;
  provinceEn: string;
  lat: number;
  lng: number;
  radiusMeters: number;
}

export interface OrgChartNode {
  id: string;
  employeeId: string | null;
  staffId: string;
  nameLo: string;
  nameEn: string;
  departmentCode: string;
  departmentLo: string;
  departmentEn: string;
  positionLo: string;
  positionEn: string;
  branchCode?: string;
  branchLo?: string;
  branchEn?: string;
  status: EmployeeStatus;
  hireDate?: string;
  email?: string;
  phone?: string;
  parentId: string | null;
  roleLevel: OrgNodeRoleLevel;
  directReportsCount: number;
  totalSubtreeCount: number;
  children: OrgChartNode[];
}

export interface LeaveBalanceItem {
  type: LeaveCategory;
  nameLo?: string;
  nameEn?: string;
  iconKey?: LeaveIconKey;
  paid?: boolean;
  legalRefLo?: string;
  legalRefEn?: string;
  legalNoteLo?: string;
  legalNoteEn?: string;
  isStatutory?: boolean;
  remainingDays: number;
  entitledDays: number;
  usedDays: number;
  pendingDays: number;
  carryOverDays: number;
}

export interface EmployeeLeaveBalanceSummary {
  employeeId: string;
  totalRemainingDays: number;
  items: LeaveBalanceItem[];
}

export interface DepartmentLeaveUtilization {
  departmentCode: string;
  departmentLo: string;
  departmentEn: string;
  headcount: number;
  annualDays: number;
  sickDays: number;
  personalDays: number;
  pendingDays: number;
  totalUsedDays: number;
  entitledDays: number;
  utilizationPct: number;
}

export interface MonthlyAbsencePeriod {
  monthKey: string; // YYYY-MM
  annualDays: number;
  sickDays: number;
  personalDays: number;
  totalDays: number;
  absenceRatePct: number;
  isPeak: boolean;
  peakReasonLo?: string;
  peakReasonEn?: string;
}

export interface LeaveUtilizationAnalytics {
  year: number;
  byDepartment: DepartmentLeaveUtilization[];
  monthlyAbsences: MonthlyAbsencePeriod[];
  summary: {
    totalLeaveDays: number;
    avgUtilizationPct: number;
    topDepartmentCode: string;
    topDepartmentLo: string;
    topDepartmentEn: string;
    topDepartmentPct: number;
    peakMonthKey: string;
    peakAbsenceRatePct: number;
    peakMonthDays: number;
  };
}

export interface TeamLeaveCalendarEntry {
  requestId: string;
  employeeId: string;
  staffId: string;
  employeeNameLo: string;
  employeeNameEn: string;
  departmentCode: string;
  departmentLo: string;
  departmentEn: string;
  branchCode: string;
  branchLo: string;
  branchEn: string;
  leaveCategory: LeaveCategory;
  leaveNameLo: string;
  leaveNameEn: string;
  iconKey: LeaveIconKey;
  paid: boolean;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  leaveDays: number;
  status: ApprovalStatus;
  detailsLo: string;
  detailsEn: string;
}

export interface LeaveOverlapWarning {
  id: string;
  severity: 'HIGH' | 'MEDIUM';
  kind: 'DEPARTMENT_OVERLAP' | 'TEAM_PEAK';
  date: string; // YYYY-MM-DD
  departmentCode?: string;
  departmentLo?: string;
  departmentEn?: string;
  departmentHeadcount?: number;
  absentCount: number;
  hasPending: boolean;
  entries: TeamLeaveCalendarEntry[];
}





