import { calculatePayslip } from '../engine/payroll';
import { listLunarHolidays, saveLunarHolidays } from './documents';
import {
  AdminAuditEntry,
  ApprovalRequest,
  ApprovalStatus,
  AttendanceLogEntry,
  CalculatedPayslip,
  Employee,
  EmployeeLeaveBalanceSummary,
  EmployeeStatus,
  LeaveCarryOverRules,
  LeaveCategory,
  LunarHoliday,
  OrgChartNode,
  OrgNodeRoleLevel,
  PayrollAuditEntry,
  PayrollExceptionItem,
  PayrollRun,
  PayrollRunStatus,
  ReportDefinition,
  RequestType,
  UserRole,
} from '../types';

export const ROLE_USER_PROFILE: Record<
  UserRole,
  { employeeId: string; nameLo: string; nameEn: string }
> = {
  [UserRole.EMPLOYEE]: {
    employeeId: 'emp-1',
    nameLo: 'ທ້າວ ສົມຊາຍ ຕົວຢ່າງ',
    nameEn: 'Mr. Somxay Sample',
  },
  [UserRole.MANAGER]: {
    employeeId: 'emp-2',
    nameLo: 'ທ່ານ ນາງ ບຸນມີ ຕົວຢ່າງ',
    nameEn: 'Ms. Bounmy Sample',
  },
  [UserRole.HR_OFFICER]: {
    employeeId: 'emp-3',
    nameLo: 'ທ່ານ ນາງ ຄຳຫຼ້າ ຕົວຢ່າງ',
    nameEn: 'Ms. Khamla Sample',
  },
  [UserRole.PAYROLL_OFFICER]: {
    employeeId: 'emp-4',
    nameLo: 'ທ້າວ ວິໄລ ຕົວຢ່າງ',
    nameEn: 'Mr. Vilay Sample',
  },
  [UserRole.FINANCE]: {
    employeeId: 'emp-5',
    nameLo: 'ທ່ານ ນາງ ແສງເດືອນ ຕົວຢ່າງ',
    nameEn: 'Ms. Sengduean Sample',
  },
  [UserRole.ADMIN]: {
    employeeId: 'emp-6',
    nameLo: 'ທ່ານ ອານຸສອນ ຕົວຢ່າງ',
    nameEn: 'Mr. Anousone Sample',
  },
};

let employeesStore: Employee[] = [
  {
    id: 'emp-1',
    staffId: 'SV-0001',
    nameLo: 'ທ້າວ ສົມຊາຍ ຕົວຢ່າງ',
    nameEn: 'Mr. Somxay Sample',
    departmentLo: 'ພະແນກຊັບພະຍາກອນມະນຸດ',
    departmentEn: 'Human Resources',
    departmentCode: 'HR',
    positionLo: 'ວິຊາການ HR',
    positionEn: 'HR Specialist',
    status: EmployeeStatus.ACTIVE,
    nationalId: '01-2020-114582',
    hireDate: '2023-03-01',
    contractEndDate: '2027-02-28',
    managerId: 'emp-3',
    email: 'somxay.sample@savanhr.example',
    phone: '+856 20 5550 1001',
    bankAccount: 'BCEL-010-12-004581',
    bankName: 'BCEL',
    baseSalary: 4_000_000,
    allowance: 1_000_000,
    overtime: 200_000,
    loanRepayment: 0,
    documents: [
      { id: 'ed-1', nameLo: 'ສັນຍາແຮງງານ 2025-2027', nameEn: 'Employment Contract 2025-2027', docType: 'Contract', expiryDate: '2027-02-28' },
      { id: 'ed-2', nameLo: 'ບັດປະຈຳຕົວພົນລະເມືອງ', nameEn: 'National ID Card', docType: 'ID', expiryDate: '2027-01-15' },
    ],
    history: [
      { id: 'eh-1', date: '2026-06-01', actorLo: 'ທ່ານ ນາງ ຄຳຫຼ້າ ຕົວຢ່າງ', actorEn: 'Ms. Khamla Sample', actionLo: 'ປັບປຸງເງິນອຸດໜູນຕຳແໜ່ງ', actionEn: 'Updated position allowance' },
      { id: 'eh-2', date: '2023-03-01', actorLo: 'ລະບົບ HR', actorEn: 'HR System', actionLo: 'ເລີ່ມເຂົ້າເຮັດວຽກຢ່າງເປັນທາງການ', actionEn: 'Onboarded as full-time employee' },
    ],
  },
  {
    id: 'emp-2',
    staffId: 'SV-0002',
    nameLo: 'ທ່ານ ນາງ ບຸນມີ ຕົວຢ່າງ',
    nameEn: 'Ms. Bounmy Sample',
    departmentLo: 'ພະແນກປະຕິບັດການ',
    departmentEn: 'Operations',
    departmentCode: 'OPS',
    positionLo: 'ຫົວໜ້າພະແນກປະຕິບັດການ',
    positionEn: 'Operations Manager',
    status: EmployeeStatus.ACTIVE,
    nationalId: '01-2018-994310',
    hireDate: '2021-01-15',
    contractEndDate: '2027-01-15',
    email: 'bounmy.sample@savanhr.example',
    phone: '+856 20 5550 1002',
    bankAccount: 'BCEL-010-12-008812',
    bankName: 'BCEL',
    baseSalary: 12_000_000,
    allowance: 0,
    overtime: 0,
    loanRepayment: 0,
    documents: [
      { id: 'ed-3', nameLo: 'ໃບຂັບຂີ່ທາງການ', nameEn: 'Official Driver License', docType: 'License', expiryDate: '2026-11-30' },
    ],
    history: [
      { id: 'eh-3', date: '2025-01-15', actorLo: 'ຄະນະອຳນວຍການ', actorEn: 'Board', actionLo: 'ຕໍ່ສັນຍາແຮງງານ 2 ປີ', actionEn: 'Renewed 2-year contract' },
    ],
  },
  {
    id: 'emp-3',
    staffId: 'SV-0003',
    nameLo: 'ທ່ານ ນາງ ຄຳຫຼ້າ ຕົວຢ່າງ',
    nameEn: 'Ms. Khamla Sample',
    departmentLo: 'ພະແນກຊັບພະຍາກອນມະນຸດ',
    departmentEn: 'Human Resources',
    departmentCode: 'HR',
    positionLo: 'ເຈົ້າໜ້າທີ່ HR ອາວຸໂສ',
    positionEn: 'Senior HR Officer',
    status: EmployeeStatus.ACTIVE,
    nationalId: '01-2019-331204',
    hireDate: '2022-05-10',
    contractEndDate: '2027-05-10',
    managerId: 'emp-2',
    email: 'khamla.sample@savanhr.example',
    phone: '+856 20 5550 1003',
    bankAccount: 'LDB-020-01-443120',
    bankName: 'LDB',
    baseSalary: 6_500_000,
    allowance: 800_000,
    overtime: 0,
    loanRepayment: 0,
    documents: [
      { id: 'ed-4', nameLo: 'ໃບຢັ້ງຢືນການຝຶກອົບຮົມກົດໝາຍແຮງງານ', nameEn: 'Labour Law Certificate', docType: 'Certificate', expiryDate: '2028-06-01' },
    ],
    history: [
      { id: 'eh-4', date: '2024-05-10', actorLo: 'ລະບົບ HR', actorEn: 'HR System', actionLo: 'ເລື່ອນຊັ້ນເປັນເຈົ້າໜ້າທີ່ອາວຸໂສ', actionEn: 'Promoted to Senior Officer' },
    ],
  },
  {
    id: 'emp-4',
    staffId: 'SV-0004',
    nameLo: 'ທ້າວ ວິໄລ ຕົວຢ່າງ',
    nameEn: 'Mr. Vilay Sample',
    departmentLo: 'ພະແນກການເງິນ ແລະ ບັນຊີ',
    departmentEn: 'Finance & Accounting',
    departmentCode: 'FIN',
    positionLo: 'ເຈົ້າໜ້າທີ່ເງິນເດືອນ',
    positionEn: 'Payroll Officer',
    status: EmployeeStatus.ACTIVE,
    nationalId: '01-2021-771290',
    hireDate: '2023-08-01',
    contractEndDate: '2027-01-30',
    managerId: 'emp-5',
    email: 'vilay.sample@savanhr.example',
    phone: '+856 20 5550 1004',
    bankAccount: 'BCEL-010-12-009123',
    bankName: 'BCEL',
    baseSalary: 5_500_000,
    allowance: 500_000,
    overtime: 150_000,
    loanRepayment: 0,
    documents: [],
    history: [],
  },
  {
    id: 'emp-5',
    staffId: 'SV-0005',
    nameLo: 'ທ່ານ ນາງ ແສງເດືອນ ຕົວຢ່າງ',
    nameEn: 'Ms. Sengduean Sample',
    departmentLo: 'ພະແນກການເງິນ ແລະ ບັນຊີ',
    departmentEn: 'Finance & Accounting',
    departmentCode: 'FIN',
    positionLo: 'ຜູ້ຈັດການຝ່າຍການເງິນ',
    positionEn: 'Finance Manager',
    status: EmployeeStatus.ACTIVE,
    nationalId: '01-2017-554001',
    hireDate: '2020-04-01',
    contractEndDate: '2027-04-01',
    email: 'sengduean.sample@savanhr.example',
    phone: '+856 20 5550 1005',
    bankAccount: 'BCEL-010-12-001105',
    bankName: 'BCEL',
    baseSalary: 9_500_000,
    allowance: 1_200_000,
    overtime: 0,
    loanRepayment: 0,
    documents: [],
    history: [],
  },
  {
    id: 'emp-6',
    staffId: 'SV-0006',
    nameLo: 'ທ່ານ ອານຸສອນ ຕົວຢ່າງ',
    nameEn: 'Mr. Anousone Sample',
    departmentLo: 'ພະແນກໄອທີ',
    departmentEn: 'Information Technology',
    departmentCode: 'IT',
    positionLo: 'ຜູ້ດູແລລະບົບ',
    positionEn: 'System Administrator',
    status: EmployeeStatus.ACTIVE,
    nationalId: '01-2020-663218',
    hireDate: '2022-09-15',
    contractEndDate: '2027-09-15',
    managerId: 'emp-2',
    email: 'anousone.sample@savanhr.example',
    phone: '+856 20 5550 1006',
    bankAccount: 'JDB-030-01-998121',
    bankName: 'JDB',
    baseSalary: 7_200_000,
    allowance: 600_000,
    overtime: 300_000,
    loanRepayment: 0,
    documents: [],
    history: [],
  },
  {
    id: 'emp-7',
    staffId: 'SV-0007',
    nameLo: 'ນາງ ມະນີວັນ ຕົວຢ່າງ',
    nameEn: 'Ms. Manivanh Sample',
    departmentLo: 'ພະແນກປະຕິບັດການ',
    departmentEn: 'Operations',
    departmentCode: 'OPS',
    positionLo: 'ພະນັກງານປະສານງານ',
    positionEn: 'Operations Coordinator',
    status: EmployeeStatus.PROBATION,
    nationalId: '01-2024-882144',
    hireDate: '2026-10-15',
    probationEndDate: '2027-01-12',
    contractEndDate: '2027-10-15',
    managerId: 'emp-2',
    email: 'manivanh.sample@savanhr.example',
    phone: '+856 20 5550 1007',
    bankAccount: '', // Triggers MISSING_BANK_ACCOUNT exception in Payroll Run!
    bankName: '',
    baseSalary: 3_500_000,
    allowance: 400_000,
    overtime: 0,
    loanRepayment: 0,
    documents: [
      { id: 'ed-7', nameLo: 'ໃບກວດສຸຂະພາບ', nameEn: 'Medical Certificate', docType: 'Medical', expiryDate: '2027-01-20' },
    ],
    history: [],
  },
  {
    id: 'emp-8',
    staffId: 'SV-0008',
    nameLo: 'ທ້າວ ພອນໄຊ ຕົວຢ່າງ',
    nameEn: 'Mr. PhoneXay Sample',
    departmentLo: 'ພະແນກປະຕິບັດການ',
    departmentEn: 'Operations',
    departmentCode: 'OPS',
    positionLo: 'ວິຊາການພາກສະໜາມ',
    positionEn: 'Field Technician',
    status: EmployeeStatus.ON_LEAVE,
    nationalId: '01-2022-449033',
    hireDate: '2024-02-01',
    contractEndDate: '2027-02-01',
    managerId: 'emp-2',
    email: 'phonexay.sample@savanhr.example',
    phone: '+856 20 5550 1008',
    bankAccount: 'BCEL-010-12-007741',
    bankName: 'BCEL',
    baseSalary: 1_000_000,
    allowance: 0,
    overtime: 0,
    loanRepayment: 1_500_000, // Triggers NEGATIVE_NET exception for testing Step 4!
    documents: [],
    history: [],
  },
  {
    id: 'emp-9',
    staffId: 'SV-0009',
    nameLo: 'ນາງ ດາລາວັນ ຕົວຢ່າງ',
    nameEn: 'Ms. Dalavanh Sample',
    departmentLo: 'ພະແນກໄອທີ',
    departmentEn: 'Information Technology',
    departmentCode: 'IT',
    positionLo: 'ນັກວິເຄາະລະບົບ',
    positionEn: 'System Analyst',
    status: EmployeeStatus.ACTIVE,
    nationalId: '01-2021-512098',
    hireDate: '2024-06-01',
    contractEndDate: '2028-06-01',
    managerId: 'emp-6',
    email: 'dalavanh.sample@savanhr.example',
    phone: '+856 20 5550 1009',
    bankAccount: 'BCEL-010-12-006652',
    bankName: 'BCEL',
    baseSalary: 6_000_000,
    allowance: 500_000,
    overtime: 100_000,
    loanRepayment: 0,
    documents: [],
    history: [],
  },
  {
    id: 'emp-10',
    staffId: 'SV-0010',
    nameLo: 'ທ້າວ ກິດຕິສັກ ຕົວຢ່າງ',
    nameEn: 'Mr. Kittisack Sample',
    departmentLo: 'ພະແນກການຕະຫຼາດ',
    departmentEn: 'Marketing',
    departmentCode: 'MKT',
    positionLo: 'ພະນັກງານການຕະຫຼາດ',
    positionEn: 'Marketing Executive',
    status: EmployeeStatus.PROBATION,
    nationalId: '01-2025-190377',
    hireDate: '2026-11-01',
    probationEndDate: '2027-01-05',
    contractEndDate: '2027-11-01',
    managerId: 'emp-2',
    email: 'kittisack.sample@savanhr.example',
    phone: '+856 20 5550 1010',
    bankAccount: 'LDB-020-01-772201',
    bankName: 'LDB',
    baseSalary: 3_800_000,
    allowance: 300_000,
    overtime: 0,
    loanRepayment: 0,
    documents: [],
    history: [],
  },
  {
    id: 'emp-11',
    staffId: 'SV-0011',
    nameLo: 'ນາງ ສຸພາພອນ ຕົວຢ່າງ',
    nameEn: 'Ms. Souphaphone Sample',
    departmentLo: 'ພະແນກການເງິນ ແລະ ບັນຊີ',
    departmentEn: 'Finance & Accounting',
    departmentCode: 'FIN',
    positionLo: 'ພະນັກງານບັນຊີ',
    positionEn: 'Accountant',
    status: EmployeeStatus.ACTIVE,
    nationalId: '01-2020-228451',
    hireDate: '2022-03-15',
    contractEndDate: '2027-01-25',
    managerId: 'emp-5',
    email: 'souphaphone.sample@savanhr.example',
    phone: '+856 20 5550 1011',
    bankAccount: 'BCEL-010-12-003389',
    bankName: 'BCEL',
    baseSalary: 4_800_000,
    allowance: 400_000,
    overtime: 0,
    loanRepayment: 0,
    documents: [],
    history: [],
  },
  {
    id: 'emp-12',
    staffId: 'SV-0012',
    nameLo: 'ທ້າວ ບຸນທະວີ ຕົວຢ່າງ',
    nameEn: 'Mr. Bounthavy Sample',
    departmentLo: 'ພະແນກການຕະຫຼາດ',
    departmentEn: 'Marketing',
    departmentCode: 'MKT',
    positionLo: 'ຜູ້ຊ່ວຍການຕະຫຼາດ',
    positionEn: 'Marketing Assistant',
    status: EmployeeStatus.TERMINATED,
    nationalId: '01-2023-610299',
    hireDate: '2024-01-10',
    contractEndDate: '2026-11-30',
    managerId: 'emp-10',
    email: 'bounthavy.sample@savanhr.example',
    phone: '+856 20 5550 1012',
    bankAccount: 'BCEL-010-12-009911',
    bankName: 'BCEL',
    baseSalary: 3_200_000,
    allowance: 0,
    overtime: 0,
    loanRepayment: 0,
    documents: [],
    history: [],
  },
];

let approvalsStore: ApprovalRequest[] = [
  {
    id: 'req-1',
    type: RequestType.LEAVE,
    leaveCategory: 'ANNUAL',
    leaveDays: 2,
    requesterId: 'emp-1',
    requesterNameLo: 'ທ້າວ ສົມຊາຍ ຕົວຢ່າງ',
    requesterNameEn: 'Mr. Somxay Sample',
    requesterRole: UserRole.EMPLOYEE,
    submittedDate: '2026-12-15',
    slaRemainingHours: 14,
    currentApproverLo: 'ທ່ານ ນາງ ບຸນມີ ຕົວຢ່າງ',
    currentApproverEn: 'Ms. Bounmy Sample',
    status: ApprovalStatus.PENDING,
    detailsLo: 'ຂໍລາພັກປະຈຳປີ 2 ວັນ (21/12/2026 - 22/12/2026) ເນື່ອງຈາກພາລະກິດຄອບຄົວ.',
    detailsEn: 'Annual leave request for 2 days (21/12/2026 - 22/12/2026) for family matters.',
    timeline: [
      {
        id: 'tl-1',
        date: '2026-12-15 09:30',
        actorLo: 'ທ້າວ ສົມຊາຍ ຕົວຢ່າງ',
        actorEn: 'Mr. Somxay Sample',
        statusLabelLo: 'ສົ່ງຄຳຮ້ອງ',
        statusLabelEn: 'Submitted',
      },
      {
        id: 'tl-2',
        date: '2026-12-15 10:00',
        actorLo: 'ລະບົບອະນຸມັດ',
        actorEn: 'Workflow Engine',
        statusLabelLo: 'ສົ່ງຕໍ່ຫາຫົວໜ້າສາຍງານ (SLA 16 ຊົ່ວໂມງ)',
        statusLabelEn: 'Routed to Manager (16h SLA)',
      },
    ],
  },
  {
    id: 'req-2',
    type: RequestType.OVERTIME,
    requesterId: 'emp-9',
    requesterNameLo: 'ນາງ ດາລາວັນ ຕົວຢ່າງ',
    requesterNameEn: 'Ms. Dalavanh Sample',
    requesterRole: UserRole.EMPLOYEE,
    submittedDate: '2026-12-15',
    slaRemainingHours: 10,
    currentApproverLo: 'ທ່ານ ນາງ ບຸນມີ ຕົວຢ່າງ',
    currentApproverEn: 'Ms. Bounmy Sample',
    status: ApprovalStatus.PENDING,
    detailsLo: 'ຂໍເຮັດວຽກລ່ວງເວລາ 4 ຊົ່ວໂມງ ເພື່ອອັບເດດລະບົບປິດງວດທ້າຍປີ.',
    detailsEn: 'Request 4 hours overtime for year-end system closing deployment.',
    timeline: [
      {
        id: 'tl-3',
        date: '2026-12-15 14:15',
        actorLo: 'ນາງ ດາລາວັນ ຕົວຢ່າງ',
        actorEn: 'Ms. Dalavanh Sample',
        statusLabelLo: 'ສົ່ງຄຳຮ້ອງ',
        statusLabelEn: 'Submitted',
      },
    ],
  },
  {
    id: 'req-3',
    type: RequestType.ATTENDANCE_CORRECTION,
    requesterId: 'emp-7',
    requesterNameLo: 'ນາງ ມະນີວັນ ຕົວຢ່າງ',
    requesterNameEn: 'Ms. Manivanh Sample',
    requesterRole: UserRole.EMPLOYEE,
    submittedDate: '2026-12-16',
    slaRemainingHours: 16,
    currentApproverLo: 'ທ່ານ ນາງ ຄຳຫຼ້າ ຕົວຢ່າງ',
    currentApproverEn: 'Ms. Khamla Sample',
    status: ApprovalStatus.PENDING,
    detailsLo: 'ຂໍແກ້ໄຂເວລາເຂົ້າວຽກວັນທີ 14/12/2026 ເປັນ 08:05 (ລືມສະແກນບັດ).',
    detailsEn: 'Correct check-in time on 14/12/2026 to 08:05 (forgot badge scan).',
    timeline: [
      {
        id: 'tl-4',
        date: '2026-12-16 08:40',
        actorLo: 'ນາງ ມະນີວັນ ຕົວຢ່າງ',
        actorEn: 'Ms. Manivanh Sample',
        statusLabelLo: 'ສົ່ງຄຳຮ້ອງ',
        statusLabelEn: 'Submitted',
      },
    ],
  },
  {
    id: 'req-4',
    type: RequestType.SALARY_CHANGE,
    requesterId: 'emp-2', // Manager requested! Tests self-approval block when role === MANAGER
    requesterNameLo: 'ທ່ານ ນາງ ບຸນມີ ຕົວຢ່າງ',
    requesterNameEn: 'Ms. Bounmy Sample',
    requesterRole: UserRole.MANAGER,
    submittedDate: '2026-12-14',
    slaRemainingHours: 4,
    currentApproverLo: 'ທ່ານ ນາງ ຄຳຫຼ້າ ຕົວຢ່າງ',
    currentApproverEn: 'Ms. Khamla Sample',
    status: ApprovalStatus.PENDING,
    detailsLo: 'ສະເໜີປັບປຸງເງິນອຸດໜູນຄວາມຮັບຜິດຊອບໃຫ້ຕຳແໜ່ງຫົວໜ້າປະຕິບັດການ.',
    detailsEn: 'Proposed responsibility allowance adjustment for Operations Manager.',
    timeline: [
      {
        id: 'tl-5',
        date: '2026-12-14 11:00',
        actorLo: 'ທ່ານ ນາງ ບຸນມີ ຕົວຢ່າງ',
        actorEn: 'Ms. Bounmy Sample',
        statusLabelLo: 'ສົ່ງຄຳຮ້ອງ',
        statusLabelEn: 'Submitted',
      },
    ],
  },
];

// Build initial 8-employee sample payroll run using the pure engine
function buildSamplePayslips(): CalculatedPayslip[] {
  const sample8 = employeesStore.slice(0, 8);
  return sample8.map((emp) => {
    const out = calculatePayslip({
      baseSalary: emp.baseSalary,
      allowance: emp.allowance,
      overtime: emp.overtime,
      loanRepayment: emp.loanRepayment,
      bankAccount: emp.bankAccount,
    });
    return {
      employeeId: emp.id,
      staffId: emp.staffId,
      employeeNameLo: emp.nameLo,
      employeeNameEn: emp.nameEn,
      departmentLo: emp.departmentLo,
      departmentEn: emp.departmentEn,
      positionLo: emp.positionLo,
      positionEn: emp.positionEn,
      bankAccount: emp.bankAccount,
      bankName: emp.bankName,
      lines: out.lines,
      grossPay: out.grossPay,
      employeeSS: out.employeeSS,
      employerSS: out.employerSS,
      pit: out.pit,
      totalDeductions: out.totalDeductions,
      netPay: out.netPay,
      exceptions: out.exceptions,
    };
  });
}

function buildExceptionsFromPayslips(slips: CalculatedPayslip[]): PayrollExceptionItem[] {
  const list: PayrollExceptionItem[] = [];
  slips.forEach((s) => {
    s.exceptions.forEach((code) => {
      list.push({
        id: `exc-${s.employeeId}-${code}`,
        employeeId: s.employeeId,
        employeeNameLo: s.employeeNameLo,
        employeeNameEn: s.employeeNameEn,
        code,
        messageLo:
          code === 'NEGATIVE_NET'
            ? 'ເງິນຮັບສຸດທິຕິດລົບ ເນື່ອງຈາກຍອດຫັກເງິນກູ້ສູງກວ່າລາຍຮັບ'
            : 'ບໍ່ພົບເລກບັນຊີທະນາຄານສຳລັບການໂອນເງິນເດືອນ',
        messageEn:
          code === 'NEGATIVE_NET'
            ? 'Net pay is below zero due to loan repayment exceeding gross pay'
            : 'Bank account number is missing for payroll disbursement',
        acknowledged: false,
        reason: '',
      });
    });
  });
  return list;
}

const initialPayslips = buildSamplePayslips();

let payrollRunStore: PayrollRun = {
  id: 'run-2026-12',
  period: '2026-12',
  status: PayrollRunStatus.DRAFT,
  makerRole: null,
  makerNameLo: null,
  makerNameEn: null,
  checkerRole: null,
  cutoffItems: [
    {
      id: 'co-1',
      labelLo: 'ຢືນຢັນຂໍ້ມູນການເຂົ້າ-ອອກວຽກປະຈຳເດືອນ 12/2026',
      labelEn: 'Attendance records confirmed for 12/2026',
      confirmed: true,
      blocking: true,
    },
    {
      id: 'co-2',
      labelLo: 'ຢືນຢັນຍອດການລາພັກ ແລະ ລາບໍ່ຮັບເງິນເດືອນ',
      labelEn: 'Leave & unpaid leave balances confirmed',
      confirmed: true,
      blocking: true,
    },
    {
      id: 'co-3',
      labelLo: 'ອະນຸມັດລາຍການປັບປຸງເງິນເດືອນ ແລະ ລ່ວງເວລາ (ຍັງຄ້າງ 1 ລາຍການ)',
      labelEn: 'Salary adjustments & overtime approved (1 item open)',
      confirmed: false,
      blocking: true,
    },
  ],
  payslips: initialPayslips,
  exceptions: buildExceptionsFromPayslips(initialPayslips),
  auditLog: [
    {
      id: 'aud-1',
      timestamp: '2026-12-16 08:30:00',
      actorLo: 'ລະບົບເງິນເດືອນ',
      actorEn: 'Payroll System',
      actionLo: 'ສ້າງງວດເງິນເດືອນ DRAFT 2026-12',
      actionEn: 'Initialized DRAFT payroll run 2026-12',
      idempotencyKey: 'key: run-2026-12-init-001',
    },
  ],
};

// Background calculation job state (survives route navigation)
export interface CalcJobState {
  running: boolean;
  progress: number;
  completed: boolean;
}

let calcJobState: CalcJobState = {
  running: false,
  progress: 0,
  completed: false,
};

let calcTimer: ReturnType<typeof setInterval> | null = null;

export function getCalcJobState(): CalcJobState {
  return { ...calcJobState };
}

export function startBackgroundCalculation(actorRole: UserRole): CalcJobState {
  if (calcJobState.running) return { ...calcJobState };
  calcJobState = { running: true, progress: 15, completed: false };

  if (calcTimer) clearInterval(calcTimer);
  calcTimer = setInterval(() => {
    if (calcJobState.progress < 100) {
      calcJobState = {
        ...calcJobState,
        progress: Math.min(100, calcJobState.progress + 20),
      };
    }
    if (calcJobState.progress >= 100) {
      if (calcTimer) {
        clearInterval(calcTimer);
        calcTimer = null;
      }
      const recalculated = buildSamplePayslips();
      const actor = ROLE_USER_PROFILE[actorRole];
      payrollRunStore = {
        ...payrollRunStore,
        status: PayrollRunStatus.CALCULATED,
        payslips: recalculated,
        exceptions: buildExceptionsFromPayslips(recalculated),
        auditLog: [
          {
            id: `aud-${Date.now()}`,
            timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
            actorLo: actor.nameLo,
            actorEn: actor.nameEn,
            actionLo: 'ຄິດໄລ່ເງິນເດືອນ 8 ພະນັກງານສຳເລັດ (CALCULATED)',
            actionEn: 'Completed calculation for 8 employees (CALCULATED)',
            idempotencyKey: `key: run-${payrollRunStore.period}-calc-${Date.now().toString().slice(-4)}`,
          },
          ...payrollRunStore.auditLog,
        ],
      };
      calcJobState = { running: false, progress: 100, completed: true };
    }
  }, 500);

  return { ...calcJobState };
}

function collectSubtreeIds(rootId: string): Set<string> {
  const result = new Set<string>([rootId]);
  let added = true;
  while (added) {
    added = false;
    for (const emp of employeesStore) {
      if (emp.managerId && result.has(emp.managerId) && !result.has(emp.id)) {
        result.add(emp.id);
        added = true;
      }
    }
  }
  return result;
}

export async function listEmployees(role: UserRole): Promise<Employee[]> {
  if (role === UserRole.MANAGER) {
    // Manager sees own reporting subtree (direct and indirect reports)
    const subtreeIds = collectSubtreeIds('emp-2');
    return employeesStore.filter((e) => subtreeIds.has(e.id));
  }
  return [...employeesStore];
}

export async function getOrgChartTree(
  role: UserRole,
  includeTerminated = false
): Promise<OrgChartNode[]> {
  const isManagerScope = role === UserRole.MANAGER;
  const scopedIds = isManagerScope ? collectSubtreeIds('emp-2') : null;

  const eligible = employeesStore.filter((e) => {
    if (!includeTerminated && e.status === EmployeeStatus.TERMINATED) return false;
    if (scopedIds && !scopedIds.has(e.id)) return false;
    return true;
  });

  const eligibleSet = new Set(eligible.map((e) => e.id));

  const execNode: OrgChartNode = {
    id: 'org-executive',
    employeeId: null,
    staffId: 'EXEC-00',
    nameLo: 'ຄະນະອຳນວຍການ (ຜູ້ອຳນວຍການໃຫຍ່)',
    nameEn: 'Executive Board (Managing Director)',
    departmentCode: 'EXEC',
    departmentLo: 'ຄະນະບໍລິຫານ',
    departmentEn: 'Executive Leadership',
    positionLo: 'ຜູ້ອຳນວຍການໃຫຍ່',
    positionEn: 'Managing Director',
    status: EmployeeStatus.ACTIVE,
    parentId: null,
    roleLevel: 'EXECUTIVE',
    directReportsCount: 0,
    totalSubtreeCount: 0,
    children: [],
  };

  const nodeMap = new Map<string, OrgChartNode>();

  eligible.forEach((emp) => {
    const parentId =
      emp.managerId && eligibleSet.has(emp.managerId)
        ? emp.managerId
        : isManagerScope
          ? null
          : 'org-executive';

    nodeMap.set(emp.id, {
      id: emp.id,
      employeeId: emp.id,
      staffId: emp.staffId,
      nameLo: emp.nameLo,
      nameEn: emp.nameEn,
      departmentCode: emp.departmentCode,
      departmentLo: emp.departmentLo,
      departmentEn: emp.departmentEn,
      positionLo: emp.positionLo,
      positionEn: emp.positionEn,
      status: emp.status,
      hireDate: emp.hireDate,
      email: emp.email,
      phone: emp.phone,
      parentId,
      roleLevel: 'STAFF',
      directReportsCount: 0,
      totalSubtreeCount: 0,
      children: [],
    });
  });

  const roots: OrgChartNode[] = [];
  if (!isManagerScope) {
    nodeMap.set(execNode.id, execNode);
    roots.push(execNode);
  }

  eligible.forEach((emp) => {
    const node = nodeMap.get(emp.id);
    if (!node) return;
    if (node.parentId && nodeMap.has(node.parentId)) {
      nodeMap.get(node.parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  });

  const computeMetrics = (node: OrgChartNode): number => {
    node.directReportsCount = node.children.length;
    let total = 0;
    for (const child of node.children) {
      total += 1 + computeMetrics(child);
    }
    node.totalSubtreeCount = total;

    if (node.id === 'org-executive') {
      node.roleLevel = 'EXECUTIVE';
    } else if (node.id === 'emp-2' || node.id === 'emp-5') {
      node.roleLevel = 'MANAGER';
    } else if (node.directReportsCount > 0) {
      node.roleLevel = 'SUPERVISOR';
    } else {
      node.roleLevel = 'STAFF';
    }
    return total;
  };

  roots.forEach((r) => computeMetrics(r));
  return roots;
}

export async function getEmployeeById(id: string): Promise<Employee | null> {
  const found = employeesStore.find((e) => e.id === id);
  return found ? { ...found } : null;
}

export async function getSampleEmployeePayslip(): Promise<CalculatedPayslip> {
  const emp1 = employeesStore.find((e) => e.id === 'emp-1')!;
  const out = calculatePayslip({
    baseSalary: emp1.baseSalary,
    allowance: emp1.allowance,
    overtime: emp1.overtime,
    loanRepayment: emp1.loanRepayment,
    bankAccount: emp1.bankAccount,
  });
  return {
    employeeId: emp1.id,
    staffId: emp1.staffId,
    employeeNameLo: emp1.nameLo,
    employeeNameEn: emp1.nameEn,
    departmentLo: emp1.departmentLo,
    departmentEn: emp1.departmentEn,
    positionLo: emp1.positionLo,
    positionEn: emp1.positionEn,
    bankAccount: emp1.bankAccount,
    bankName: emp1.bankName,
    lines: out.lines,
    grossPay: out.grossPay,
    employeeSS: out.employeeSS,
    employerSS: out.employerSS,
    pit: out.pit,
    totalDeductions: out.totalDeductions,
    netPay: out.netPay,
    exceptions: out.exceptions,
  };
}

export async function listApprovals(role: UserRole): Promise<ApprovalRequest[]> {
  if (role === UserRole.EMPLOYEE) {
    return approvalsStore.filter((r) => r.requesterId === ROLE_USER_PROFILE[UserRole.EMPLOYEE].employeeId);
  }
  return [...approvalsStore];
}

export async function actOnApproval(
  requestId: string,
  action: 'APPROVE' | 'REJECT' | 'RETURN',
  actorRole: UserRole,
  reason?: string
): Promise<ApprovalRequest> {
  const idx = approvalsStore.findIndex((r) => r.id === requestId);
  if (idx === -1) throw new Error('Request not found');
  const req = approvalsStore[idx];
  const actor = ROLE_USER_PROFILE[actorRole];

  if (action === 'APPROVE' && req.requesterId === actor.employeeId) {
    throw new Error('SELF_APPROVAL_BLOCKED');
  }
  if (action === 'REJECT' && (!reason || !reason.trim())) {
    throw new Error('REJECT_REASON_REQUIRED');
  }

  const nextStatus =
    action === 'APPROVE'
      ? ApprovalStatus.APPROVED
      : action === 'REJECT'
        ? ApprovalStatus.REJECTED
        : ApprovalStatus.RETURNED;

  const updated: ApprovalRequest = {
    ...req,
    status: nextStatus,
    rejectReason: action === 'REJECT' ? reason?.trim() : req.rejectReason,
    timeline: [
      ...req.timeline,
      {
        id: `tl-${Date.now()}`,
        date: '2026-12-16 14:00',
        actorLo: actor.nameLo,
        actorEn: actor.nameEn,
        statusLabelLo:
          action === 'APPROVE'
            ? 'ອະນຸມັດແລ້ວ'
            : action === 'REJECT'
              ? 'ປະຕິເສດແລ້ວ'
              : 'ສົ່ງກັບແກ້ໄຂ',
        statusLabelEn:
          action === 'APPROVE' ? 'Approved' : action === 'REJECT' ? 'Rejected' : 'Returned',
        note: reason?.trim(),
      },
    ],
  };

  approvalsStore[idx] = updated;
  return { ...updated };
}

export interface CreateLeaveRequestOptions {
  employeeId?: string;
  leaveCategory?: LeaveCategory;
  startDate?: string;
  endDate?: string;
  days?: number;
  detailsLo: string;
  detailsEn: string;
}

export async function createLeaveRequest(
  detailsLoOrOpts: string | CreateLeaveRequestOptions,
  detailsEnArg?: string
): Promise<ApprovalRequest> {
  const opts: CreateLeaveRequestOptions =
    typeof detailsLoOrOpts === 'string'
      ? { detailsLo: detailsLoOrOpts, detailsEn: detailsEnArg ?? detailsLoOrOpts }
      : detailsLoOrOpts;

  const targetEmpId = opts.employeeId ?? ROLE_USER_PROFILE[UserRole.EMPLOYEE].employeeId;
  const empRecord = employeesStore.find((e) => e.id === targetEmpId);
  const supRecord = empRecord?.managerId
    ? employeesStore.find((e) => e.id === empRecord.managerId)
    : undefined;

  const fallbackEmp = ROLE_USER_PROFILE[UserRole.EMPLOYEE];
  const requesterNameLo = empRecord?.nameLo ?? fallbackEmp.nameLo;
  const requesterNameEn = empRecord?.nameEn ?? fallbackEmp.nameEn;

  const newReq: ApprovalRequest = {
    id: `req-${Date.now()}`,
    type: RequestType.LEAVE,
    leaveCategory: opts.leaveCategory ?? 'ANNUAL',
    leaveDays: opts.days ?? 1,
    requesterId: targetEmpId,
    requesterNameLo,
    requesterNameEn,
    requesterRole: UserRole.EMPLOYEE,
    submittedDate: '2026-12-16',
    slaRemainingHours: 16,
    currentApproverLo: supRecord?.nameLo ?? 'ທ່ານ ນາງ ບຸນມີ ຕົວຢ່າງ',
    currentApproverEn: supRecord?.nameEn ?? 'Ms. Bounmy Sample',
    status: ApprovalStatus.PENDING,
    detailsLo: opts.detailsLo,
    detailsEn: opts.detailsEn,
    timeline: [
      {
        id: `tl-${Date.now()}`,
        date: '2026-12-16 15:00',
        actorLo: requesterNameLo,
        actorEn: requesterNameEn,
        statusLabelLo: 'ສົ່ງຄຳຮ້ອງໃໝ່',
        statusLabelEn: 'Submitted',
      },
    ],
  };
  approvalsStore = [newReq, ...approvalsStore];
  return { ...newReq };
}

export async function getPayrollRun(): Promise<PayrollRun> {
  return {
    ...payrollRunStore,
    cutoffItems: payrollRunStore.cutoffItems.map((c) => ({ ...c })),
    payslips: payrollRunStore.payslips.map((p) => ({ ...p, lines: [...p.lines] })),
    exceptions: payrollRunStore.exceptions.map((e) => ({ ...e })),
    auditLog: [...payrollRunStore.auditLog],
  };
}

export async function setPayrollPeriod(period: string): Promise<PayrollRun> {
  payrollRunStore = {
    ...payrollRunStore,
    period,
    id: `run-${period}`,
  };
  return getPayrollRun();
}

export async function confirmCutoffItem(itemId: string): Promise<PayrollRun> {
  payrollRunStore = {
    ...payrollRunStore,
    cutoffItems: payrollRunStore.cutoffItems.map((item) =>
      item.id === itemId ? { ...item, confirmed: true } : item
    ),
  };
  return getPayrollRun();
}

export async function acknowledgePayrollException(
  exceptionId: string,
  reason: string,
  actorRole: UserRole
): Promise<PayrollRun> {
  if (!reason.trim()) throw new Error('Reason is required');
  const actor = ROLE_USER_PROFILE[actorRole];
  payrollRunStore = {
    ...payrollRunStore,
    exceptions: payrollRunStore.exceptions.map((e) =>
      e.id === exceptionId ? { ...e, acknowledged: true, reason: reason.trim() } : e
    ),
    auditLog: [
      {
        id: `aud-${Date.now()}`,
        timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
        actorLo: actor.nameLo,
        actorEn: actor.nameEn,
        actionLo: `ຮັບຮູ້ຂໍ້ຍົກເວັ້ນ (${reason.trim()})`,
        actionEn: `Acknowledged exception (${reason.trim()})`,
        idempotencyKey: `key: run-${payrollRunStore.period}-ack-${Date.now().toString().slice(-4)}`,
      },
      ...payrollRunStore.auditLog,
    ],
  };
  return getPayrollRun();
}

export async function submitPayrollRun(actorRole: UserRole): Promise<PayrollRun> {
  if (payrollRunStore.status !== PayrollRunStatus.CALCULATED) {
    throw new Error('Run must be in CALCULATED status to submit');
  }
  const actor = ROLE_USER_PROFILE[actorRole];
  payrollRunStore = {
    ...payrollRunStore,
    status: PayrollRunStatus.REVIEW,
    makerRole: actorRole,
    makerNameLo: actor.nameLo,
    makerNameEn: actor.nameEn,
    auditLog: [
      {
        id: `aud-${Date.now()}`,
        timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
        actorLo: actor.nameLo,
        actorEn: actor.nameEn,
        actionLo: 'ສົ່ງງວດເງິນເດືອນເພື່ອອະນຸມັດ (Maker -> REVIEW)',
        actionEn: 'Submitted payroll run for approval (Maker -> REVIEW)',
        idempotencyKey: `key: run-${payrollRunStore.period}-sub-${Date.now().toString().slice(-4)}`,
      },
      ...payrollRunStore.auditLog,
    ],
  };
  return getPayrollRun();
}

export async function approvePayrollRun(actorRole: UserRole): Promise<PayrollRun> {
  if (payrollRunStore.status !== PayrollRunStatus.REVIEW) {
    throw new Error('Run must be in REVIEW status');
  }
  if (payrollRunStore.makerRole === actorRole) {
    throw new Error('MAKER_CHECKER_SAME');
  }
  const actor = ROLE_USER_PROFILE[actorRole];
  payrollRunStore = {
    ...payrollRunStore,
    status: PayrollRunStatus.APPROVED,
    checkerRole: actorRole,
    auditLog: [
      {
        id: `aud-${Date.now()}`,
        timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
        actorLo: actor.nameLo,
        actorEn: actor.nameEn,
        actionLo: 'ອະນຸມັດງວດເງິນເດືອນ (Checker -> APPROVED)',
        actionEn: 'Approved payroll run (Checker -> APPROVED)',
        idempotencyKey: `key: run-${payrollRunStore.period}-app-${Date.now().toString().slice(-4)}`,
      },
      ...payrollRunStore.auditLog,
    ],
  };
  return getPayrollRun();
}

export async function returnPayrollRunToCalculated(
  actorRole: UserRole,
  reason: string
): Promise<PayrollRun> {
  if (!reason.trim()) throw new Error('Return reason is required');
  const actor = ROLE_USER_PROFILE[actorRole];
  payrollRunStore = {
    ...payrollRunStore,
    status: PayrollRunStatus.CALCULATED,
    auditLog: [
      {
        id: `aud-${Date.now()}`,
        timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
        actorLo: actor.nameLo,
        actorEn: actor.nameEn,
        actionLo: `ສົ່ງກັບໄປຄິດໄລ່ໃໝ່: ${reason.trim()}`,
        actionEn: `Returned to Calculated: ${reason.trim()}`,
        idempotencyKey: `key: run-${payrollRunStore.period}-ret-${Date.now().toString().slice(-4)}`,
      },
      ...payrollRunStore.auditLog,
    ],
  };
  return getPayrollRun();
}

export async function lockPayrollRun(actorRole: UserRole): Promise<PayrollRun> {
  if (payrollRunStore.status !== PayrollRunStatus.APPROVED) {
    throw new Error('Run must be APPROVED before locking');
  }
  const actor = ROLE_USER_PROFILE[actorRole];
  payrollRunStore = {
    ...payrollRunStore,
    status: PayrollRunStatus.LOCKED,
    auditLog: [
      {
        id: `aud-${Date.now()}`,
        timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
        actorLo: actor.nameLo,
        actorEn: actor.nameEn,
        actionLo: 'ລັອກງວດເງິນເດືອນຖາວອນ (LOCKED)',
        actionEn: 'Locked payroll run (LOCKED)',
        idempotencyKey: `key: run-${payrollRunStore.period}-lck-${Date.now().toString().slice(-4)}`,
      },
      ...payrollRunStore.auditLog,
    ],
  };
  return getPayrollRun();
}

export async function addReversalLine(
  employeeId: string,
  actorRole: UserRole
): Promise<PayrollRun> {
  if (
    payrollRunStore.status !== PayrollRunStatus.LOCKED &&
    payrollRunStore.status !== PayrollRunStatus.PAID
  ) {
    throw new Error('Reversals only apply to locked or paid runs');
  }
  const target = payrollRunStore.payslips.find((p) => p.employeeId === employeeId);
  if (!target) throw new Error('Payslip not found');
  const actor = ROLE_USER_PROFILE[actorRole];

  const reversalSlip: CalculatedPayslip = {
    ...target,
    employeeId: `${target.employeeId}-rev-${Date.now()}`,
    employeeNameLo: `${target.employeeNameLo} (ປີ້ນກັບ)`,
    employeeNameEn: `${target.employeeNameEn} (Reversal)`,
    grossPay: -target.grossPay,
    employeeSS: -target.employeeSS,
    employerSS: -target.employerSS,
    pit: -target.pit,
    totalDeductions: -target.totalDeductions,
    netPay: -target.netPay,
    isReversal: true,
    lines: target.lines.map((l) => ({
      ...l,
      category: 'REVERSAL',
      amount: -l.amount,
    })),
  };

  payrollRunStore = {
    ...payrollRunStore,
    payslips: [...payrollRunStore.payslips, reversalSlip],
    auditLog: [
      {
        id: `aud-${Date.now()}`,
        timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
        actorLo: actor.nameLo,
        actorEn: actor.nameEn,
        actionLo: `ສ້າງລາຍການປີ້ນກັບສຳລັບ ${target.employeeNameLo}`,
        actionEn: `Created reversal entry for ${target.employeeNameEn}`,
        idempotencyKey: `key: run-${payrollRunStore.period}-rev-${Date.now().toString().slice(-4)}`,
      },
      ...payrollRunStore.auditLog,
    ],
  };
  return getPayrollRun();
}

export async function advancePayrollRunFinalStatus(
  nextStatus: PayrollRunStatus.PAID | PayrollRunStatus.CLOSED,
  actorRole: UserRole
): Promise<PayrollRun> {
  const actor = ROLE_USER_PROFILE[actorRole];
  payrollRunStore = {
    ...payrollRunStore,
    status: nextStatus,
    auditLog: [
      {
        id: `aud-${Date.now()}`,
        timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
        actorLo: actor.nameLo,
        actorEn: actor.nameEn,
        actionLo: `ປ່ຽນສະຖານະງວດເປັນ ${nextStatus}`,
        actionEn: `Transitioned run status to ${nextStatus}`,
        idempotencyKey: `key: run-${payrollRunStore.period}-${nextStatus.toLowerCase()}-${Date.now().toString().slice(-4)}`,
      },
      ...payrollRunStore.auditLog,
    ],
  };
  return getPayrollRun();
}

export const REPORTS_CATALOG: ReportDefinition[] = [
  {
    id: 'rep-headcount',
    nameLo: 'ລາຍງານຈຳນວນພະນັກງານແຍກຕາມພະແນກ',
    nameEn: 'Headcount by Department Report',
    categoryLo: 'ບຸກຄະລາກອນ',
    categoryEn: 'HR Operations',
    formats: ['Print / PDF', 'CSV'],
    allowedRoles: [UserRole.HR_OFFICER, UserRole.ADMIN, UserRole.MANAGER],
    descriptionLo: 'ສະຫຼຸບຈຳນວນພະນັກງານປະຈຳການ, ທົດລອງວຽກ ແລະ ລາພັກ ແຍກຕາມພະແນກ.',
    descriptionEn: 'Breakdown of active, probation, and on-leave employees per department.',
  },
  {
    id: 'rep-contracts',
    nameLo: 'ລາຍງານສັນຍາ ແລະ ເອກະສານໃກ້ໝົດອາຍຸ',
    nameEn: 'Contract & Document Expiry Report',
    categoryLo: 'ປະຕິບັດຕາມກົດລະບຽບ',
    categoryEn: 'Compliance',
    formats: ['Print / PDF', 'CSV'],
    allowedRoles: [UserRole.HR_OFFICER, UserRole.ADMIN],
    descriptionLo: 'ລາຍຊື່ພະນັກງານທີ່ມີສັນຍາແຮງງານ ຫຼື ເອກະສານສຳຄັນໃກ້ໝົດອາຍຸພາຍໃນ 60 ວັນ.',
    descriptionEn: 'Employees with contracts or documents expiring within 60 days or already expired.',
  },
  {
    id: 'rep-payroll-summary',
    nameLo: 'ລາຍງານສະຫຼຸບການຈ່າຍເງິນເດືອນປະຈຳງວດ',
    nameEn: 'Monthly Payroll Register Summary',
    categoryLo: 'ເງິນເດືອນ ແລະ ການເງິນ',
    categoryEn: 'Payroll & Finance',
    formats: ['Print / PDF', 'CSV'],
    allowedRoles: [UserRole.PAYROLL_OFFICER, UserRole.FINANCE],
    descriptionLo: 'ສະຫຼຸບຍອດເງິນເດືອນລວມ, ປະກັນສັງຄົມ ແລະ ອາກອນລາຍໄດ້ (TEST ONLY).',
    descriptionEn: 'Summary of gross pay, social security, PIT, and net disbursement (TEST ONLY).',
  },
  {
    id: 'rep-pit-ss',
    nameLo: 'ລາຍງານອາກອນລາຍໄດ້ ແລະ ປະກັນສັງຄົມ',
    nameEn: 'PIT & Social Security Filing Report',
    categoryLo: 'ພາສີ ແລະ ປະກັນສັງຄົມ',
    categoryEn: 'Statutory',
    formats: ['Print / PDF', 'CSV'],
    allowedRoles: [UserRole.PAYROLL_OFFICER, UserRole.FINANCE],
    descriptionLo: 'ຕາຕະລາງນຳສົ່ງອາກອນລາຍໄດ້ສ່ວນບຸກຄົນ ແລະ ເງິນສົມທົບປະກັນສັງຄົມ.',
    descriptionEn: 'Schedule of PIT withholdings and employee/employer social security contributions.',
  },
];

export async function getExecutiveAggregates() {
  const totalEmployees = employeesStore.filter((e) => e.status !== EmployeeStatus.TERMINATED).length;
  const leavers = employeesStore.filter((e) => e.status === EmployeeStatus.TERMINATED).length;
  const avgHeadcount = (totalEmployees + totalEmployees + leavers) / 2;
  const turnoverRate = Number(((leavers / avgHeadcount) * 100).toFixed(1));

  // Aggregate total monthly personnel cost without exposing individual salaries
  const monthlyPersonnelCost = payrollRunStore.payslips.reduce(
    (sum, p) => sum + p.grossPay + p.employerSS,
    0
  );

  const departmentsMap = new Map<string, { departmentLo: string; departmentEn: string; headcount: number }>();
  employeesStore
    .filter((e) => e.status !== EmployeeStatus.TERMINATED)
    .forEach((e) => {
      const prev = departmentsMap.get(e.departmentCode);
      if (prev) {
        prev.headcount += 1;
      } else {
        departmentsMap.set(e.departmentCode, {
          departmentLo: e.departmentLo,
          departmentEn: e.departmentEn,
          headcount: 1,
        });
      }
    });

  return {
    headcount: totalEmployees,
    turnoverRate,
    monthlyPersonnelCost,
    absenceRate: 3.8,
    byDepartment: Array.from(departmentsMap.values()),
    monthlyTrend: [
      { month: '07/2026', headcount: 10, costMillion: 68.5 },
      { month: '08/2026', headcount: 10, costMillion: 69.2 },
      { month: '09/2026', headcount: 11, costMillion: 71.0 },
      { month: '10/2026', headcount: 11, costMillion: 72.4 },
      { month: '11/2026', headcount: 12, costMillion: 74.1 },
      { month: '12/2026', headcount: totalEmployees, costMillion: Number((monthlyPersonnelCost / 1_000_000).toFixed(1)) },
    ],
  };
}

let leaveCarryOverRulesStore: LeaveCarryOverRules = {
  enabled: true,
  maxCarryOverDays: 5,
  expiryCutoffDate: '2027-03-31',
  requireManagerApproval: true,
  forfeitUnused: true,
  proRataForNewHires: false,
};

let adminAuditLogStore: AdminAuditEntry[] = [
  {
    id: 'adm-1',
    timestamp: '2026-12-16 08:30:00',
    actorLo: 'ລະບົບ HR',
    actorEn: 'SYSTEM',
    actionLo: 'ເລີ່ມຕົ້ນລະບົບ ແລະ ຕາຕະລາງບົດບາດຜູ້ໃຊ້',
    actionEn: 'Initialized sample prototype audit log',
  },
  {
    id: 'adm-2',
    timestamp: '2026-12-16 09:00:00',
    actorLo: 'ທ່ານ ອານຸສອນ ຕົວຢ່າງ',
    actorEn: 'Mr. Anousone Sample',
    actionLo: 'ກວດສອບກົດລະບຽບການແບ່ງແຍກສິດ RBAC',
    actionEn: 'Verified RBAC role separation rules',
  },
];

export async function getHrSettings(): Promise<{
  customHolidays: LunarHoliday[];
  leaveCarryOver: LeaveCarryOverRules;
}> {
  const customHolidays = await listLunarHolidays();
  return {
    customHolidays,
    leaveCarryOver: { ...leaveCarryOverRulesStore },
  };
}

export async function saveCustomHolidays(
  holidays: LunarHoliday[],
  actorRole: UserRole = UserRole.ADMIN
): Promise<LunarHoliday[]> {
  const saved = await saveLunarHolidays(holidays);
  const actor = ROLE_USER_PROFILE[actorRole];
  adminAuditLogStore = [
    {
      id: `adm-${Date.now()}`,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      actorLo: actor.nameLo,
      actorEn: actor.nameEn,
      actionLo: `ອັບເດດຕາຕະລາງວັນພັກກຳນົດເອງ (${saved.length} ລາຍການ)`,
      actionEn: `Updated custom Lao holiday schedule (${saved.length} entries)`,
    },
    ...adminAuditLogStore,
  ];
  return saved;
}

export async function saveLeaveCarryOverRules(
  rules: LeaveCarryOverRules,
  actorRole: UserRole = UserRole.ADMIN
): Promise<LeaveCarryOverRules> {
  if (rules.maxCarryOverDays < 0 || rules.maxCarryOverDays > 30 || Number.isNaN(rules.maxCarryOverDays)) {
    throw new Error('INVALID_MAX_DAYS');
  }
  leaveCarryOverRulesStore = { ...rules };
  const actor = ROLE_USER_PROFILE[actorRole];
  adminAuditLogStore = [
    {
      id: `adm-${Date.now()}`,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      actorLo: actor.nameLo,
      actorEn: actor.nameEn,
      actionLo: `ບັນທຶກກົດລະບຽບຍົກຍອດວັນລາ (${rules.enabled ? `${rules.maxCarryOverDays} ມື້` : 'ປິດໃຊ້ງານ'})`,
      actionEn: `Saved annual leave carry-over rules (${rules.enabled ? `${rules.maxCarryOverDays} days` : 'disabled'})`,
    },
    ...adminAuditLogStore,
  ];
  return { ...leaveCarryOverRulesStore };
}

export async function getAdminAuditLog(): Promise<AdminAuditEntry[]> {
  return [...adminAuditLogStore];
}

export const OFFICE_GEOFENCE_ZONE = {
  nameLo: 'ສຳນັກງານໃຫຍ່ ນະຄອນຫຼວງວຽງຈັນ',
  nameEn: 'Vientiane Capital HQ',
  lat: 17.9757,
  lng: 102.6331,
  radiusMeters: 150,
};

let attendanceLogsStore: AttendanceLogEntry[] = [
  {
    id: 'att-1',
    employeeId: 'emp-1',
    date: '2026-12-15',
    time: '08:02:14',
    punchType: 'CHECK_IN',
    method: 'GEOFENCE',
    zoneNameLo: 'ສຳນັກງານໃຫຍ່ ນະຄອນຫຼວງວຽງຈັນ',
    zoneNameEn: 'Vientiane Capital HQ',
    distanceMeters: 35,
    withinGeofence: true,
    syncStatus: 'SYNCED',
  },
  {
    id: 'att-2',
    employeeId: 'emp-1',
    date: '2026-12-15',
    time: '17:06:41',
    punchType: 'CHECK_OUT',
    method: 'BIOMETRIC',
    zoneNameLo: 'ອຸປະກອນມືຖື (ຢືນຢັນຊີວະມິຕິ)',
    zoneNameEn: 'Mobile Biometric',
    biometricVerified: true,
    syncStatus: 'SYNCED',
  },
];

export function calculateDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export async function listAttendanceLogs(employeeId: string): Promise<AttendanceLogEntry[]> {
  return attendanceLogsStore.filter((entry) => entry.employeeId === employeeId);
}

export async function recordAttendancePunch(
  entry: Omit<AttendanceLogEntry, 'id'>
): Promise<AttendanceLogEntry> {
  const created: AttendanceLogEntry = {
    ...entry,
    id: `att-${Date.now()}`,
  };
  attendanceLogsStore = [created, ...attendanceLogsStore];
  return { ...created };
}

export async function syncPendingAttendanceLogs(
  employeeId: string
): Promise<AttendanceLogEntry[]> {
  attendanceLogsStore = attendanceLogsStore.map((entry) =>
    entry.employeeId === employeeId && entry.syncStatus === 'PENDING_SYNC'
      ? { ...entry, syncStatus: 'SYNCED' }
      : entry
  );
  return listAttendanceLogs(employeeId);
}

export async function getEmployeeLeaveBalances(
  employeeId: string
): Promise<EmployeeLeaveBalanceSummary> {
  const carryOverBonus = leaveCarryOverRulesStore.enabled
    ? Math.min(2, leaveCarryOverRulesStore.maxCarryOverDays)
    : 0;

  const pendingRequests = approvalsStore.filter(
    (req) =>
      req.requesterId === employeeId &&
      req.type === RequestType.LEAVE &&
      req.status === ApprovalStatus.PENDING
  );

  const sumPending = (cat: LeaveCategory) =>
    pendingRequests
      .filter((r) => (r.leaveCategory ?? 'ANNUAL') === cat)
      .reduce((sum, r) => sum + (r.leaveDays ?? 1), 0);

  const annualEntitled = 15 + carryOverBonus;
  const annualUsed = 3 + carryOverBonus;
  const annualRemaining = Math.max(0, annualEntitled - annualUsed);

  const sickEntitled = 30;
  const sickUsed = 2;
  const sickRemaining = sickEntitled - sickUsed;

  const personalEntitled = 5;
  const personalUsed = 2;
  const personalRemaining = personalEntitled - personalUsed;

  const items: EmployeeLeaveBalanceSummary['items'] = [
    {
      type: 'ANNUAL',
      remainingDays: annualRemaining,
      entitledDays: annualEntitled,
      usedDays: annualUsed,
      pendingDays: sumPending('ANNUAL'),
      carryOverDays: carryOverBonus,
    },
    {
      type: 'SICK',
      remainingDays: sickRemaining,
      entitledDays: sickEntitled,
      usedDays: sickUsed,
      pendingDays: sumPending('SICK'),
      carryOverDays: 0,
    },
    {
      type: 'PERSONAL',
      remainingDays: personalRemaining,
      entitledDays: personalEntitled,
      usedDays: personalUsed,
      pendingDays: sumPending('PERSONAL'),
      carryOverDays: 0,
    },
  ];

  return {
    employeeId,
    totalRemainingDays: items.reduce((sum, item) => sum + item.remainingDays, 0),
    items,
  };
}



