import { calculatePayslip } from '../engine/payroll';
import { listLunarHolidays, saveLunarHolidays } from './documents';
import { checkDateWarnings } from '../utils/format';
import {
  AdminAuditEntry,
  ApprovalRequest,
  ApprovalStatus,
  AttendanceLogEntry,
  BranchOffice,
  CalculatedPayslip,
  DepartmentLeaveUtilization,
  Employee,
  EmployeeLeaveBalanceSummary,
  EmployeeStatus,
  LeaveCarryOverRules,
  LeaveCategory,
  LeaveIconKey,
  LeaveOverlapWarning,
  LeaveTypeDefinition,
  LeaveUtilizationAnalytics,
  LunarHoliday,
  MonthlyAbsencePeriod,
  OrgChartNode,
  OrgNodeRoleLevel,
  PayrollAuditEntry,
  PayrollExceptionItem,
  PayrollRun,
  PayrollRunStatus,
  ReportDefinition,
  RequestType,
  TeamLeaveCalendarEntry,
  UserRole,
} from '../types';

export const OFFICE_BRANCHES: BranchOffice[] = [
  {
    code: 'VTE_HQ',
    nameLo: 'ສຳນັກງານໃຫຍ່ວຽງຈັນ',
    nameEn: 'Vientiane Head Office',
    provinceLo: 'ນະຄອນຫຼວງວຽງຈັນ',
    provinceEn: 'Vientiane Capital',
    lat: 17.9757,
    lng: 102.6331,
    radiusMeters: 150,
  },
  {
    code: 'HONGSA_FAB',
    nameLo: 'ສຳນັກງານທຸລະກິດຂີ້ເທົ່າລອຍຫົງສາ ແຂວງໄຊຍະບູລີ',
    nameEn: 'Hongsa Fly Ash Business Office, Xayaboury',
    provinceLo: 'ແຂວງໄຊຍະບູລີ',
    provinceEn: 'Xayaboury Province',
    lat: 19.7025,
    lng: 101.3417,
    radiusMeters: 200,
  },
];

const BRANCH_VTE = OFFICE_BRANCHES[0];
const BRANCH_HONGSA = OFFICE_BRANCHES[1];

export const ORGANIZATION_DEPARTMENTS = [
  {
    code: 'FAB',
    nameLo: 'ພະແນກທຸລະກິດຂີ້ເທົ່າລອຍ',
    nameEn: 'Fly Ash Business Dept.',
    deputyId: 'emp-2',
    deputyTitleLo: 'ຮອງຜູ້ອຳນວຍການ ທ່ານທີ 1 (ຜູ້ຊີ້ນຳ)',
    deputyTitleEn: 'Deputy Director 1 (Supervisor)',
  },
  {
    code: 'FIN',
    nameLo: 'ພະແນກບໍລິຫານບັນຊີ ແລະ ການເງິນ',
    nameEn: 'Admin, Accounting & Finance Dept.',
    deputyId: 'emp-2',
    deputyTitleLo: 'ຮອງຜູ້ອຳນວຍການ ທ່ານທີ 1 (ຜູ້ຊີ້ນຳ)',
    deputyTitleEn: 'Deputy Director 1 (Supervisor)',
  },
  {
    code: 'PLN',
    nameLo: 'ພະແນກທຸລະກິດແຜນການ',
    nameEn: 'Planning & Business Dept.',
    deputyId: 'emp-13',
    deputyTitleLo: 'ຮອງຜູ້ອຳນວຍການ ທ່ານທີ 2 (ຜູ້ຊີ້ນຳ)',
    deputyTitleEn: 'Deputy Director 2 (Supervisor)',
  },
  {
    code: 'DEV',
    nameLo: 'ພະແນກພັດທະນາໂຄງການ',
    nameEn: 'Project Development Dept.',
    deputyId: 'emp-14',
    deputyTitleLo: 'ຮອງຜູ້ອຳນວຍການ ທ່ານທີ 3 (ຜູ້ຊີ້ນຳ)',
    deputyTitleEn: 'Deputy Director 3 (Supervisor)',
  },
  {
    code: 'AUD',
    nameLo: 'ພະແນກກວດສອບພາຍໃນ',
    nameEn: 'Internal Audit Dept.',
    deputyId: 'emp-14',
    deputyTitleLo: 'ຮອງຜູ້ອຳນວຍການ ທ່ານທີ 3 (ຜູ້ຊີ້ນຳ)',
    deputyTitleEn: 'Deputy Director 3 (Supervisor)',
  },
];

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
    departmentLo: 'ພະແນກບໍລິຫານບັນຊີ ແລະ ການເງິນ',
    departmentEn: 'Admin, Accounting & Finance Dept.',
    departmentCode: 'FIN',
    positionLo: 'ວິຊາການບໍລິຫານ-ບຸກຄະລາກອນ',
    positionEn: 'Admin & HR Specialist',
    branchCode: BRANCH_VTE.code,
    branchLo: BRANCH_VTE.nameLo,
    branchEn: BRANCH_VTE.nameEn,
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
    departmentLo: 'ຄະນະອຳນວຍການ',
    departmentEn: 'Executive Leadership',
    departmentCode: 'EXEC',
    positionLo: 'ຮອງຜູ້ອຳນວຍການ ທ່ານທີ 1 (ຜູ້ຊີ້ນຳ)',
    positionEn: 'Deputy Director 1 (Supervisor)',
    branchCode: BRANCH_VTE.code,
    branchLo: BRANCH_VTE.nameLo,
    branchEn: BRANCH_VTE.nameEn,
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
    departmentLo: 'ພະແນກບໍລິຫານບັນຊີ ແລະ ການເງິນ',
    departmentEn: 'Admin, Accounting & Finance Dept.',
    departmentCode: 'FIN',
    positionLo: 'ຫົວໜ້າໜ່ວຍງານບໍລິຫານ-ບຸກຄະລາກອນ',
    positionEn: 'Admin & HR Unit Lead',
    branchCode: BRANCH_VTE.code,
    branchLo: BRANCH_VTE.nameLo,
    branchEn: BRANCH_VTE.nameEn,
    status: EmployeeStatus.ACTIVE,
    nationalId: '01-2019-331204',
    hireDate: '2022-05-10',
    contractEndDate: '2027-05-10',
    managerId: 'emp-5',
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
    departmentLo: 'ພະແນກບໍລິຫານບັນຊີ ແລະ ການເງິນ',
    departmentEn: 'Admin, Accounting & Finance Dept.',
    departmentCode: 'FIN',
    positionLo: 'ເຈົ້າໜ້າທີ່ເງິນເດືອນ',
    positionEn: 'Payroll Officer',
    branchCode: BRANCH_VTE.code,
    branchLo: BRANCH_VTE.nameLo,
    branchEn: BRANCH_VTE.nameEn,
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
    departmentLo: 'ພະແນກບໍລິຫານບັນຊີ ແລະ ການເງິນ',
    departmentEn: 'Admin, Accounting & Finance Dept.',
    departmentCode: 'FIN',
    positionLo: 'ຫົວໜ້າພະແນກບໍລິຫານບັນຊີ ແລະ ການເງິນ',
    positionEn: 'Head of Admin, Accounting & Finance',
    branchCode: BRANCH_VTE.code,
    branchLo: BRANCH_VTE.nameLo,
    branchEn: BRANCH_VTE.nameEn,
    status: EmployeeStatus.ACTIVE,
    nationalId: '01-2017-554001',
    hireDate: '2020-04-01',
    contractEndDate: '2027-04-01',
    managerId: 'emp-2',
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
    departmentLo: 'ພະແນກພັດທະນາໂຄງການ',
    departmentEn: 'Project Development Dept.',
    departmentCode: 'DEV',
    positionLo: 'ຫົວໜ້າພະແນກພັດທະນາໂຄງການ',
    positionEn: 'Head of Project Development',
    branchCode: BRANCH_VTE.code,
    branchLo: BRANCH_VTE.nameLo,
    branchEn: BRANCH_VTE.nameEn,
    status: EmployeeStatus.ACTIVE,
    nationalId: '01-2020-663218',
    hireDate: '2022-09-15',
    contractEndDate: '2027-09-15',
    managerId: 'emp-14',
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
    departmentLo: 'ພະແນກທຸລະກິດຂີ້ເທົ່າລອຍ',
    departmentEn: 'Fly Ash Business Dept.',
    departmentCode: 'FAB',
    positionLo: 'ຜູ້ປະສານງານທຸລະກິດຂີ້ເທົ່າລອຍ',
    positionEn: 'Fly Ash Business Coordinator',
    branchCode: BRANCH_HONGSA.code,
    branchLo: BRANCH_HONGSA.nameLo,
    branchEn: BRANCH_HONGSA.nameEn,
    status: EmployeeStatus.PROBATION,
    nationalId: '01-2024-882144',
    hireDate: '2026-10-15',
    probationEndDate: '2027-01-12',
    contractEndDate: '2027-10-15',
    managerId: 'emp-15',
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
    departmentLo: 'ພະແນກທຸລະກິດຂີ້ເທົ່າລອຍ',
    departmentEn: 'Fly Ash Business Dept.',
    departmentCode: 'FAB',
    positionLo: 'ວິຊາການພາກສະໜາມ (ຂີ້ເທົ່າລອຍ)',
    positionEn: 'Fly Ash Field Technician',
    branchCode: BRANCH_HONGSA.code,
    branchLo: BRANCH_HONGSA.nameLo,
    branchEn: BRANCH_HONGSA.nameEn,
    status: EmployeeStatus.ON_LEAVE,
    nationalId: '01-2022-449033',
    hireDate: '2024-02-01',
    contractEndDate: '2027-02-01',
    managerId: 'emp-15',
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
    departmentLo: 'ພະແນກພັດທະນາໂຄງການ',
    departmentEn: 'Project Development Dept.',
    departmentCode: 'DEV',
    positionLo: 'ນັກວິເຄາະພັດທະນາໂຄງການ',
    positionEn: 'Project Development Analyst',
    branchCode: BRANCH_HONGSA.code,
    branchLo: BRANCH_HONGSA.nameLo,
    branchEn: BRANCH_HONGSA.nameEn,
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
    departmentLo: 'ພະແນກທຸລະກິດແຜນການ',
    departmentEn: 'Planning & Business Dept.',
    departmentCode: 'PLN',
    positionLo: 'ວິຊາການທຸລະກິດ ແລະ ແຜນການ',
    positionEn: 'Planning & Business Officer',
    branchCode: BRANCH_VTE.code,
    branchLo: BRANCH_VTE.nameLo,
    branchEn: BRANCH_VTE.nameEn,
    status: EmployeeStatus.PROBATION,
    nationalId: '01-2025-190377',
    hireDate: '2026-11-01',
    probationEndDate: '2027-01-05',
    contractEndDate: '2027-11-01',
    managerId: 'emp-16',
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
    departmentLo: 'ພະແນກບໍລິຫານບັນຊີ ແລະ ການເງິນ',
    departmentEn: 'Admin, Accounting & Finance Dept.',
    departmentCode: 'FIN',
    positionLo: 'ພະນັກງານບັນຊີສາຂາຫົງສາ',
    positionEn: 'Hongsa Branch Accountant',
    branchCode: BRANCH_HONGSA.code,
    branchLo: BRANCH_HONGSA.nameLo,
    branchEn: BRANCH_HONGSA.nameEn,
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
    departmentLo: 'ພະແນກທຸລະກິດແຜນການ',
    departmentEn: 'Planning & Business Dept.',
    departmentCode: 'PLN',
    positionLo: 'ຜູ້ຊ່ວຍວຽກແຜນການ',
    positionEn: 'Planning Assistant',
    branchCode: BRANCH_HONGSA.code,
    branchLo: BRANCH_HONGSA.nameLo,
    branchEn: BRANCH_HONGSA.nameEn,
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
  {
    id: 'emp-13',
    staffId: 'SV-0013',
    nameLo: 'ທ່ານ ວົງພະຈັນ ຕົວຢ່າງ',
    nameEn: 'Mr. Vongphachanh Sample',
    departmentLo: 'ຄະນະອຳນວຍການ',
    departmentEn: 'Executive Leadership',
    departmentCode: 'EXEC',
    positionLo: 'ຮອງຜູ້ອຳນວຍການ ທ່ານທີ 2 (ຜູ້ຊີ້ນຳ)',
    positionEn: 'Deputy Director 2 (Supervisor)',
    branchCode: BRANCH_VTE.code,
    branchLo: BRANCH_VTE.nameLo,
    branchEn: BRANCH_VTE.nameEn,
    status: EmployeeStatus.ACTIVE,
    nationalId: '01-2017-410288',
    hireDate: '2020-02-01',
    contractEndDate: '2028-02-01',
    email: 'vongphachanh.sample@savanhr.example',
    phone: '+856 20 5550 1013',
    bankAccount: 'BCEL-010-12-001301',
    bankName: 'BCEL',
    baseSalary: 11_500_000,
    allowance: 1_000_000,
    overtime: 0,
    loanRepayment: 0,
    documents: [],
    history: [],
  },
  {
    id: 'emp-14',
    staffId: 'SV-0014',
    nameLo: 'ທ່ານ ນາງ ແສງດາວ ຕົວຢ່າງ',
    nameEn: 'Ms. Sengdao Sample',
    departmentLo: 'ຄະນະອຳນວຍການ',
    departmentEn: 'Executive Leadership',
    departmentCode: 'EXEC',
    positionLo: 'ຮອງຜູ້ອຳນວຍການ ທ່ານທີ 3 (ຜູ້ຊີ້ນຳ)',
    positionEn: 'Deputy Director 3 (Supervisor)',
    branchCode: BRANCH_VTE.code,
    branchLo: BRANCH_VTE.nameLo,
    branchEn: BRANCH_VTE.nameEn,
    status: EmployeeStatus.ACTIVE,
    nationalId: '01-2018-520199',
    hireDate: '2021-06-01',
    contractEndDate: '2028-06-01',
    email: 'sengdao.sample@savanhr.example',
    phone: '+856 20 5550 1014',
    bankAccount: 'BCEL-010-12-001402',
    bankName: 'BCEL',
    baseSalary: 11_500_000,
    allowance: 1_000_000,
    overtime: 0,
    loanRepayment: 0,
    documents: [],
    history: [],
  },
  {
    id: 'emp-15',
    staffId: 'SV-0015',
    nameLo: 'ທ່ານ ຄຳພັນ ຕົວຢ່າງ',
    nameEn: 'Mr. Khamphanh Sample',
    departmentLo: 'ພະແນກທຸລະກິດຂີ້ເທົ່າລອຍ',
    departmentEn: 'Fly Ash Business Dept.',
    departmentCode: 'FAB',
    positionLo: 'ຫົວໜ້າພະແນກທຸລະກິດຂີ້ເທົ່າລອຍ',
    positionEn: 'Head of Fly Ash Business',
    branchCode: BRANCH_HONGSA.code,
    branchLo: BRANCH_HONGSA.nameLo,
    branchEn: BRANCH_HONGSA.nameEn,
    status: EmployeeStatus.ACTIVE,
    nationalId: '01-2019-773311',
    hireDate: '2021-09-01',
    contractEndDate: '2027-09-01',
    managerId: 'emp-2',
    email: 'khamphanh.sample@savanhr.example',
    phone: '+856 20 5550 1015',
    bankAccount: 'BCEL-010-12-001503',
    bankName: 'BCEL',
    baseSalary: 8_800_000,
    allowance: 1_000_000,
    overtime: 0,
    loanRepayment: 0,
    documents: [],
    history: [],
  },
  {
    id: 'emp-16',
    staffId: 'SV-0016',
    nameLo: 'ທ່ານ ນາງ ບຸນສູ່ ຕົວຢ່າງ',
    nameEn: 'Ms. Bounsou Sample',
    departmentLo: 'ພະແນກທຸລະກິດແຜນການ',
    departmentEn: 'Planning & Business Dept.',
    departmentCode: 'PLN',
    positionLo: 'ຫົວໜ້າພະແນກທຸລະກິດແຜນການ',
    positionEn: 'Head of Planning & Business',
    branchCode: BRANCH_VTE.code,
    branchLo: BRANCH_VTE.nameLo,
    branchEn: BRANCH_VTE.nameEn,
    status: EmployeeStatus.ACTIVE,
    nationalId: '01-2019-662201',
    hireDate: '2022-01-15',
    contractEndDate: '2028-01-15',
    managerId: 'emp-13',
    email: 'bounsou.sample@savanhr.example',
    phone: '+856 20 5550 1016',
    bankAccount: 'LDB-020-01-662210',
    bankName: 'LDB',
    baseSalary: 8_500_000,
    allowance: 900_000,
    overtime: 0,
    loanRepayment: 0,
    documents: [],
    history: [],
  },
  {
    id: 'emp-17',
    staffId: 'SV-0017',
    nameLo: 'ທ່ານ ສົມພອນ ຕົວຢ່າງ',
    nameEn: 'Mr. Somphone Sample',
    departmentLo: 'ພະແນກກວດສອບພາຍໃນ',
    departmentEn: 'Internal Audit Dept.',
    departmentCode: 'AUD',
    positionLo: 'ຫົວໜ້າພະແນກກວດສອບພາຍໃນ',
    positionEn: 'Head of Internal Audit',
    branchCode: BRANCH_VTE.code,
    branchLo: BRANCH_VTE.nameLo,
    branchEn: BRANCH_VTE.nameEn,
    status: EmployeeStatus.ACTIVE,
    nationalId: '01-2018-334455',
    hireDate: '2021-04-01',
    contractEndDate: '2027-04-01',
    managerId: 'emp-14',
    email: 'somphone.sample@savanhr.example',
    phone: '+856 20 5550 1017',
    bankAccount: 'BCEL-010-12-001704',
    bankName: 'BCEL',
    baseSalary: 8_600_000,
    allowance: 800_000,
    overtime: 0,
    loanRepayment: 0,
    documents: [],
    history: [],
  },
  {
    id: 'emp-18',
    staffId: 'SV-0018',
    nameLo: 'ນາງ ນ້ອຍ ຕົວຢ່າງ',
    nameEn: 'Ms. Noy Sample',
    departmentLo: 'ພະແນກກວດສອບພາຍໃນ',
    departmentEn: 'Internal Audit Dept.',
    departmentCode: 'AUD',
    positionLo: 'ພະນັກງານກວດສອບພາຍໃນ',
    positionEn: 'Internal Auditor',
    branchCode: BRANCH_HONGSA.code,
    branchLo: BRANCH_HONGSA.nameLo,
    branchEn: BRANCH_HONGSA.nameEn,
    status: EmployeeStatus.ACTIVE,
    nationalId: '01-2022-887766',
    hireDate: '2023-11-01',
    contractEndDate: '2027-11-01',
    managerId: 'emp-17',
    email: 'noy.sample@savanhr.example',
    phone: '+856 20 5550 1018',
    bankAccount: 'BCEL-010-12-001805',
    bankName: 'BCEL',
    baseSalary: 5_400_000,
    allowance: 500_000,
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
    startDate: '2026-12-21',
    endDate: '2026-12-22',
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
  {
    id: 'req-5',
    type: RequestType.LEAVE,
    leaveCategory: 'SICK',
    leaveDays: 5,
    startDate: '2026-12-14',
    endDate: '2026-12-18',
    requesterId: 'emp-8',
    requesterNameLo: 'ທ້າວ ພອນໄຊ ຕົວຢ່າງ',
    requesterNameEn: 'Mr. PhoneXay Sample',
    requesterRole: UserRole.EMPLOYEE,
    submittedDate: '2026-12-13',
    slaRemainingHours: 0,
    currentApproverLo: 'ທ່ານ ຄຳພັນ ຕົວຢ່າງ',
    currentApproverEn: 'Mr. Khamphanh Sample',
    status: ApprovalStatus.APPROVED,
    detailsLo: 'ລາປ່ວຍພັກຟື້ນ 5 ວັນ (14/12/2026 - 18/12/2026) ຕາມໃບຢັ້ງຢືນແພດ.',
    detailsEn: 'Approved 5-day sick leave (14/12/2026 - 18/12/2026) with medical certificate.',
    timeline: [
      {
        id: 'tl-6',
        date: '2026-12-13 08:30',
        actorLo: 'ທ້າວ ພອນໄຊ ຕົວຢ່າງ',
        actorEn: 'Mr. PhoneXay Sample',
        statusLabelLo: 'ສົ່ງຄຳຮ້ອງ',
        statusLabelEn: 'Submitted',
      },
      {
        id: 'tl-7',
        date: '2026-12-13 11:15',
        actorLo: 'ທ່ານ ຄຳພັນ ຕົວຢ່າງ',
        actorEn: 'Mr. Khamphanh Sample',
        statusLabelLo: 'ອະນຸມັດແລ້ວ',
        statusLabelEn: 'Approved',
      },
    ],
  },
  {
    id: 'req-6',
    type: RequestType.LEAVE,
    leaveCategory: 'PATERNITY',
    leaveDays: 3,
    startDate: '2026-12-17',
    endDate: '2026-12-21',
    requesterId: 'emp-7',
    requesterNameLo: 'ນາງ ມະນີວັນ ຕົວຢ່າງ',
    requesterNameEn: 'Ms. Manivanh Sample',
    requesterRole: UserRole.EMPLOYEE,
    submittedDate: '2026-12-16',
    slaRemainingHours: 12,
    currentApproverLo: 'ທ່ານ ຄຳພັນ ຕົວຢ່າງ',
    currentApproverEn: 'Mr. Khamphanh Sample',
    status: ApprovalStatus.PENDING,
    detailsLo: 'ລາພັກດູແລຄອບຄົວເກີດລູກ (17/12/2026 - 21/12/2026) — ພະແນກທຸລະກິດຂີ້ເທົ່າລອຍ.',
    detailsEn: 'Family childbirth care leave (17/12/2026 - 21/12/2026) — Fly Ash Business Dept.',
    timeline: [
      {
        id: 'tl-8',
        date: '2026-12-16 09:20',
        actorLo: 'ນາງ ມະນີວັນ ຕົວຢ່າງ',
        actorEn: 'Ms. Manivanh Sample',
        statusLabelLo: 'ສົ່ງຄຳຮ້ອງ',
        statusLabelEn: 'Submitted',
      },
    ],
  },
  {
    id: 'req-7',
    type: RequestType.LEAVE,
    leaveCategory: 'ANNUAL',
    leaveDays: 3,
    startDate: '2026-12-21',
    endDate: '2026-12-23',
    requesterId: 'emp-11',
    requesterNameLo: 'ນາງ ສຸພາພອນ ຕົວຢ່າງ',
    requesterNameEn: 'Ms. Souphaphone Sample',
    requesterRole: UserRole.EMPLOYEE,
    submittedDate: '2026-12-10',
    slaRemainingHours: 0,
    currentApproverLo: 'ທ່ານ ນາງ ແສງເດືອນ ຕົວຢ່າງ',
    currentApproverEn: 'Ms. Sengduean Sample',
    status: ApprovalStatus.APPROVED,
    detailsLo: 'ລາພັກປະຈຳປີ 3 ວັນ (21/12/2026 - 23/12/2026) ສຳລັບພະນັກງານບັນຊີສາຂາຫົງສາ.',
    detailsEn: 'Approved 3-day annual leave (21/12/2026 - 23/12/2026) for Hongsa branch accountant.',
    timeline: [
      {
        id: 'tl-9',
        date: '2026-12-10 10:00',
        actorLo: 'ທ່ານ ນາງ ແສງເດືອນ ຕົວຢ່າງ',
        actorEn: 'Ms. Sengduean Sample',
        statusLabelLo: 'ອະນຸມັດແລ້ວ',
        statusLabelEn: 'Approved',
      },
    ],
  },
  {
    id: 'req-8',
    type: RequestType.LEAVE,
    leaveCategory: 'PERSONAL',
    leaveDays: 2,
    startDate: '2026-12-22',
    endDate: '2026-12-23',
    requesterId: 'emp-4',
    requesterNameLo: 'ທ້າວ ວິໄລ ຕົວຢ່າງ',
    requesterNameEn: 'Mr. Vilay Sample',
    requesterRole: UserRole.PAYROLL_OFFICER,
    submittedDate: '2026-12-12',
    slaRemainingHours: 0,
    currentApproverLo: 'ທ່ານ ນາງ ແສງເດືອນ ຕົວຢ່າງ',
    currentApproverEn: 'Ms. Sengduean Sample',
    status: ApprovalStatus.APPROVED,
    detailsLo: 'ລາກິດສ່ວນຕົວ 2 ວັນ (22/12/2026 - 23/12/2026) ຕາມມາດຕາ 58.',
    detailsEn: 'Approved 2-day personal leave (22/12/2026 - 23/12/2026) under Art. 58.',
    timeline: [
      {
        id: 'tl-10',
        date: '2026-12-12 15:10',
        actorLo: 'ທ່ານ ນາງ ແສງເດືອນ ຕົວຢ່າງ',
        actorEn: 'Ms. Sengduean Sample',
        statusLabelLo: 'ອະນຸມັດແລ້ວ',
        statusLabelEn: 'Approved',
      },
    ],
  },
  {
    id: 'req-9',
    type: RequestType.LEAVE,
    leaveCategory: 'MARRIAGE',
    leaveDays: 3,
    startDate: '2026-12-24',
    endDate: '2026-12-28',
    requesterId: 'emp-18',
    requesterNameLo: 'ນາງ ນ້ອຍ ຕົວຢ່າງ',
    requesterNameEn: 'Ms. Noy Sample',
    requesterRole: UserRole.EMPLOYEE,
    submittedDate: '2026-12-08',
    slaRemainingHours: 0,
    currentApproverLo: 'ທ່ານ ສົມພອນ ຕົວຢ່າງ',
    currentApproverEn: 'Mr. Somphone Sample',
    status: ApprovalStatus.APPROVED,
    detailsLo: 'ລາພັກແຕ່ງງານ 3 ວັນເຮັດວຽກ (24/12/2026 - 28/12/2026) ຕາມມາດຕາ 58.',
    detailsEn: 'Approved 3-day marriage leave (24/12/2026 - 28/12/2026) under Art. 58.',
    timeline: [
      {
        id: 'tl-11',
        date: '2026-12-08 11:00',
        actorLo: 'ທ່ານ ສົມພອນ ຕົວຢ່າງ',
        actorEn: 'Mr. Somphone Sample',
        statusLabelLo: 'ອະນຸມັດແລ້ວ',
        statusLabelEn: 'Approved',
      },
    ],
  },
  {
    id: 'req-10',
    type: RequestType.LEAVE,
    leaveCategory: 'ANNUAL',
    leaveDays: 3,
    startDate: '2026-12-28',
    endDate: '2026-12-30',
    requesterId: 'emp-9',
    requesterNameLo: 'ນາງ ດາລາວັນ ຕົວຢ່າງ',
    requesterNameEn: 'Ms. Dalavanh Sample',
    requesterRole: UserRole.EMPLOYEE,
    submittedDate: '2026-12-11',
    slaRemainingHours: 0,
    currentApproverLo: 'ທ່ານ ອານຸສອນ ຕົວຢ່າງ',
    currentApproverEn: 'Mr. Anousone Sample',
    status: ApprovalStatus.APPROVED,
    detailsLo: 'ລາພັກປະຈຳປີທ້າຍປີ (28/12/2026 - 30/12/2026).',
    detailsEn: 'Approved year-end annual leave (28/12/2026 - 30/12/2026).',
    timeline: [
      {
        id: 'tl-12',
        date: '2026-12-11 09:45',
        actorLo: 'ທ່ານ ອານຸສອນ ຕົວຢ່າງ',
        actorEn: 'Mr. Anousone Sample',
        statusLabelLo: 'ອະນຸມັດແລ້ວ',
        statusLabelEn: 'Approved',
      },
    ],
  },
  {
    id: 'req-11',
    type: RequestType.LEAVE,
    leaveCategory: 'ANNUAL',
    leaveDays: 3,
    startDate: '2026-12-29',
    endDate: '2026-12-31',
    requesterId: 'emp-6',
    requesterNameLo: 'ທ່ານ ອານຸສອນ ຕົວຢ່າງ',
    requesterNameEn: 'Mr. Anousone Sample',
    requesterRole: UserRole.ADMIN,
    submittedDate: '2026-12-14',
    slaRemainingHours: 0,
    currentApproverLo: 'ທ່ານ ນາງ ແສງດາວ ຕົວຢ່າງ',
    currentApproverEn: 'Ms. Sengdao Sample',
    status: ApprovalStatus.APPROVED,
    detailsLo: 'ລາພັກປະຈຳປີ 3 ວັນ (29/12/2026 - 31/12/2026) — ພະແນກພັດທະນາໂຄງການ.',
    detailsEn: 'Approved 3-day annual leave (29/12/2026 - 31/12/2026) — Project Development Dept.',
    timeline: [
      {
        id: 'tl-13',
        date: '2026-12-14 14:20',
        actorLo: 'ທ່ານ ນາງ ແສງດາວ ຕົວຢ່າງ',
        actorEn: 'Ms. Sengdao Sample',
        statusLabelLo: 'ອະນຸມັດແລ້ວ',
        statusLabelEn: 'Approved',
      },
    ],
  },
  {
    id: 'req-12',
    type: RequestType.LEAVE,
    leaveCategory: 'ANNUAL',
    leaveDays: 3,
    startDate: '2027-01-05',
    endDate: '2027-01-07',
    requesterId: 'emp-16',
    requesterNameLo: 'ທ່ານ ນາງ ບຸນສູ່ ຕົວຢ່າງ',
    requesterNameEn: 'Ms. Bounsou Sample',
    requesterRole: UserRole.EMPLOYEE,
    submittedDate: '2026-12-15',
    slaRemainingHours: 0,
    currentApproverLo: 'ທ່ານ ວົງພະຈັນ ຕົວຢ່າງ',
    currentApproverEn: 'Mr. Vongphachanh Sample',
    status: ApprovalStatus.APPROVED,
    detailsLo: 'ລາພັກປະຈຳປີຕົ້ນປີ 2027 (05/01/2027 - 07/01/2027).',
    detailsEn: 'Approved early-2027 annual leave (05/01/2027 - 07/01/2027).',
    timeline: [
      {
        id: 'tl-14',
        date: '2026-12-15 16:00',
        actorLo: 'ທ່ານ ວົງພະຈັນ ຕົວຢ່າງ',
        actorEn: 'Mr. Vongphachanh Sample',
        statusLabelLo: 'ອະນຸມັດແລ້ວ',
        statusLabelEn: 'Approved',
      },
    ],
  },
  {
    id: 'req-13',
    type: RequestType.LEAVE,
    leaveCategory: 'ORDINATION',
    leaveDays: 3,
    startDate: '2027-01-04',
    endDate: '2027-01-06',
    requesterId: 'emp-10',
    requesterNameLo: 'ທ້າວ ກິດຕິສັກ ຕົວຢ່າງ',
    requesterNameEn: 'Mr. Kittisack Sample',
    requesterRole: UserRole.EMPLOYEE,
    submittedDate: '2026-12-16',
    slaRemainingHours: 15,
    currentApproverLo: 'ທ່ານ ນາງ ບຸນສູ່ ຕົວຢ່າງ',
    currentApproverEn: 'Ms. Bounsou Sample',
    status: ApprovalStatus.PENDING,
    detailsLo: 'ຂໍລາພັກບວດສັ້ນ (04/01/2027 - 06/01/2027) — ພະແນກທຸລະກິດແຜນການ.',
    detailsEn: 'Ordination leave request (04/01/2027 - 06/01/2027) — Planning & Business Dept.',
    timeline: [
      {
        id: 'tl-15',
        date: '2026-12-16 10:15',
        actorLo: 'ທ້າວ ກິດຕິສັກ ຕົວຢ່າງ',
        actorEn: 'Mr. Kittisack Sample',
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
    nameLo: 'ຜູ້ອຳນວຍການ',
    nameEn: 'Director',
    departmentCode: 'EXEC',
    departmentLo: 'ລັດວິສາຫະກິດຖືຮຸ້ນລາວ',
    departmentEn: 'Lao Holding State Enterprise (LHSE)',
    positionLo: 'ຜູ້ອຳນວຍການ (ລັດວິສາຫະກິດຖືຮຸ້ນລາວ)',
    positionEn: 'Director (Lao Holding State Enterprise)',
    branchCode: BRANCH_VTE.code,
    branchLo: BRANCH_VTE.nameLo,
    branchEn: BRANCH_VTE.nameEn,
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
      branchCode: emp.branchCode,
      branchLo: emp.branchLo,
      branchEn: emp.branchEn,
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
    } else if (node.id === 'emp-2' || node.id === 'emp-13' || node.id === 'emp-14') {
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
    startDate: opts.startDate ?? '2026-12-21',
    endDate: opts.endDate ?? opts.startDate ?? '2026-12-21',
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

let leaveTypesStore: LeaveTypeDefinition[] = [
  {
    code: 'ANNUAL',
    nameLo: 'ລາພັກປະຈຳປີ',
    nameEn: 'Annual Leave',
    defaultQuotaDays: 15,
    paid: true,
    iconKey: 'PALMTREE',
    legalRefLo: 'ກົດໝາຍແຮງງານ ມາດຕາ 57',
    legalRefEn: 'Labor Law Art. 57',
    legalNoteLo: 'ເຮັດວຽກຄົບ 1 ປີ ໄດ້ພັກຢ່າງໜ້ອຍ 15 ວັນ/ປີ (ວຽກອັນຕະລາຍ 18 ວັນ) ໂດຍຮັບຄ່າຈ້າງປົກກະຕິ',
    legalNoteEn: 'Min. 15 paid working days/year after 1 year of service (18 days for hazardous work)',
    isStatutory: true,
    isSystem: true,
  },
  {
    code: 'SICK',
    nameLo: 'ລາປ່ວຍ',
    nameEn: 'Sick Leave',
    defaultQuotaDays: 30,
    paid: true,
    iconKey: 'HEART_PULSE',
    legalRefLo: 'ກົດໝາຍແຮງງານ ມາດຕາ 56',
    legalRefEn: 'Labor Law Art. 56',
    legalNoteLo: 'ພັກປ່ວຍໂດຍຮັບຄ່າຈ້າງສູງສຸດ 30 ວັນ/ປີ ພ້ອມໃບຢັ້ງຢືນຈາກແພດ (ພນງ ລາຍວັນຕ້ອງເຮັດວຽກ > 90 ວັນ)',
    legalNoteEn: 'Up to 30 paid days/year with a certified medical certificate',
    isStatutory: true,
    isSystem: true,
  },
  {
    code: 'PERSONAL',
    nameLo: 'ລາກິດສ່ວນຕົວ',
    nameEn: 'Personal Leave',
    defaultQuotaDays: 3,
    paid: true,
    iconKey: 'BRIEFCASE',
    legalRefLo: 'ກົດໝາຍແຮງງານ ມາດຕາ 58',
    legalRefEn: 'Labor Law Art. 58',
    legalNoteLo: 'ຢ່າງໜ້ອຍ 3 ວັນ ໂດຍຮັບຄ່າຈ້າງປົກກະຕິ ສຳລັບກິດຈຳເປັນ (ຄອບຄົວປ່ວຍໜັກ, ໄພພິບັດ ຫຼື ເຫດຈຳເປັນ)',
    legalNoteEn: 'At least 3 paid days per eligible urgent family or personal emergency',
    isStatutory: true,
    isSystem: true,
  },
  {
    code: 'MATERNITY',
    nameLo: 'ລາພັກເກີດລູກ (ແມ່)',
    nameEn: 'Maternity Leave',
    defaultQuotaDays: 105,
    paid: true,
    iconKey: 'BABY',
    legalRefLo: 'ກົດໝາຍແຮງງານ ມາດຕາ 98',
    legalRefEn: 'Labor Law Art. 98',
    legalNoteLo: 'ພັກກ່ອນ-ຫຼັງເກີດລູກ ຢ່າງໜ້ອຍ 105 ວັນ (ຫຼັງເກີດ ≥ 42 ວັນ; ເກີດລູກແຝດ 120 ວັນ) ໂດຍຮັບຄ່າຈ້າງ',
    legalNoteEn: 'At least 105 paid days (min. 42 days post-natal; 120 days for multiple births)',
    isStatutory: true,
    isSystem: true,
  },
  {
    code: 'PATERNITY',
    nameLo: 'ລາພັກເບິ່ງເມຍເກີດລູກ',
    nameEn: 'Paternity Leave',
    defaultQuotaDays: 3,
    paid: true,
    iconKey: 'BABY',
    legalRefLo: 'ກົດໝາຍແຮງງານ ມາດຕາ 58',
    legalRefEn: 'Labor Law Art. 58',
    legalNoteLo: 'ຢ່າງໜ້ອຍ 3 ວັນ ໂດຍຮັບຄ່າຈ້າງປົກກະຕິ ເມື່ອພັນລະຍາເກີດລູກ ຫຼື ຫຼຸລູກ',
    legalNoteEn: 'At least 3 paid days when employee’s wife gives birth or suffers miscarriage',
    isStatutory: true,
  },
  {
    code: 'MARRIAGE',
    nameLo: 'ລາພັກແຕ່ງງານ',
    nameEn: 'Marriage Leave',
    defaultQuotaDays: 3,
    paid: true,
    iconKey: 'HEART',
    legalRefLo: 'ກົດໝາຍແຮງງານ ມາດຕາ 58',
    legalRefEn: 'Labor Law Art. 58',
    legalNoteLo: 'ຢ່າງໜ້ອຍ 3 ວັນ ໂດຍຮັບຄ່າຈ້າງປົກກະຕິ ສຳລັບການແຕ່ງງານຂອງພະນັກງານເອງ',
    legalNoteEn: 'At least 3 paid days for the employee’s own marriage',
    isStatutory: true,
  },
  {
    code: 'BEREAVEMENT',
    nameLo: 'ລາພັກໄວ້ທຸກ (ງານສົບຄອບຄົວ)',
    nameEn: 'Bereavement Leave',
    defaultQuotaDays: 3,
    paid: true,
    iconKey: 'HEART_PULSE',
    legalRefLo: 'ກົດໝາຍແຮງງານ ມາດຕາ 58',
    legalRefEn: 'Labor Law Art. 58',
    legalNoteLo: 'ຢ່າງໜ້ອຍ 3 ວັນ ໂດຍຮັບຄ່າຈ້າງປົກກະຕິ ເມື່ອພໍ່, ແມ່, ຜົວ, ເມຍ ຫຼື ລູກເສຍຊີວິດ',
    legalNoteEn: 'At least 3 paid days upon death of parent, spouse, or child',
    isStatutory: true,
  },
  {
    code: 'ORDINATION',
    nameLo: 'ລາພັກບວດ',
    nameEn: 'Ordination Leave',
    defaultQuotaDays: 15,
    paid: true,
    iconKey: 'SPARKLES',
    legalRefLo: 'ລະບຽບພາຍໃນ / ຮີດຄອງປະເພນີ',
    legalRefEn: 'Internal Policy / Customary',
    legalNoteLo: 'ສິດທິເພີ່ມເຕີມຕາມລະບຽບພາຍໃນອົງກອນ ແລະ ການຕົກລົງອະນຸມັດຈາກຫົວໜ້າ',
    legalNoteEn: 'Company customary benefit approved per internal HR regulations',
    isStatutory: false,
  },
  {
    code: 'UNPAID',
    nameLo: 'ລາພັກບໍ່ຮັບເງິນເດືອນ',
    nameEn: 'Unpaid Leave',
    defaultQuotaDays: 30,
    paid: false,
    iconKey: 'CALENDAR_OFF',
    legalRefLo: 'ການຕົກລົງກັບຜູ້ໃຊ້ແຮງງານ',
    legalRefEn: 'Employer Agreement',
    legalNoteLo: 'ພັກເກີນໂຄຕ້າ ຫຼື ກໍລະນີພິເສດ ໂດຍບໍ່ຮັບເງິນເດືອນ ຕາມການເຫັນດີຂອງຜູ້ໃຊ້ແຮງງານ',
    legalNoteEn: 'Unpaid leave subject to mutual employer-employee approval',
    isStatutory: false,
  },
];

export async function listLeaveTypes(): Promise<LeaveTypeDefinition[]> {
  return leaveTypesStore.map((lt) => ({ ...lt }));
}

export async function saveLeaveType(
  input: {
    code?: string;
    nameLo: string;
    nameEn?: string;
    defaultQuotaDays: number;
    paid: boolean;
    iconKey?: LeaveIconKey;
    legalRefLo?: string;
    legalRefEn?: string;
    legalNoteLo?: string;
    legalNoteEn?: string;
  },
  actorRole: UserRole = UserRole.ADMIN
): Promise<LeaveTypeDefinition[]> {
  const nameLo = input.nameLo.trim();
  const nameEn = (input.nameEn ?? '').trim() || nameLo;
  if (!nameLo) throw new Error('LEAVE_TYPE_NAME_REQUIRED');
  if (
    Number.isNaN(input.defaultQuotaDays) ||
    input.defaultQuotaDays < 1 ||
    input.defaultQuotaDays > 365
  ) {
    throw new Error('LEAVE_TYPE_QUOTA_RANGE');
  }

  const normalizedCode = input.code?.trim().toUpperCase();
  const existingIdx = normalizedCode
    ? leaveTypesStore.findIndex((lt) => lt.code === normalizedCode)
    : -1;

  if (existingIdx >= 0) {
    const existing = leaveTypesStore[existingIdx];
    leaveTypesStore = leaveTypesStore.map((lt, idx) =>
      idx === existingIdx
        ? {
            ...existing,
            nameLo,
            nameEn,
            defaultQuotaDays: Math.round(input.defaultQuotaDays),
            paid: input.paid,
            iconKey: input.iconKey ?? existing.iconKey,
            legalRefLo: input.legalRefLo?.trim() || existing.legalRefLo,
            legalRefEn: input.legalRefEn?.trim() || existing.legalRefEn,
            legalNoteLo: input.legalNoteLo?.trim() || existing.legalNoteLo,
            legalNoteEn: input.legalNoteEn?.trim() || existing.legalNoteEn,
          }
        : lt
    );
  } else {
    const duplicateName = leaveTypesStore.some(
      (lt) =>
        lt.nameLo.toLowerCase() === nameLo.toLowerCase() ||
        lt.nameEn.toLowerCase() === nameEn.toLowerCase()
    );
    if (duplicateName) throw new Error('LEAVE_TYPE_DUPLICATE');

    const slugBase = nameEn
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 14);
    const code =
      normalizedCode ||
      (slugBase && !leaveTypesStore.some((lt) => lt.code === slugBase)
        ? slugBase
        : `CUSTOM_${Date.now().toString().slice(-4)}`);

    const newItem: LeaveTypeDefinition = {
      code,
      nameLo,
      nameEn,
      defaultQuotaDays: Math.round(input.defaultQuotaDays),
      paid: input.paid,
      iconKey: input.iconKey ?? 'CALENDAR',
      legalRefLo: input.legalRefLo?.trim() || 'ລະບຽບພາຍໃນ / ກຳນົດເອງ',
      legalRefEn: input.legalRefEn?.trim() || 'Internal Policy / Custom',
      legalNoteLo: input.legalNoteLo?.trim() || undefined,
      legalNoteEn: input.legalNoteEn?.trim() || undefined,
      isStatutory: false,
    };
    leaveTypesStore = [...leaveTypesStore, newItem];
  }

  const actor = ROLE_USER_PROFILE[actorRole];
  adminAuditLogStore = [
    {
      id: `adm-${Date.now()}`,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      actorLo: actor.nameLo,
      actorEn: actor.nameEn,
      actionLo: `${existingIdx >= 0 ? 'ແກ້ໄຂ' : 'ເພີ່ມ'}ປະເພດການລາ: ${nameLo} (${input.defaultQuotaDays} ວັນ)`,
      actionEn: `${existingIdx >= 0 ? 'Updated' : 'Added'} leave type: ${nameEn} (${input.defaultQuotaDays} days)`,
    },
    ...adminAuditLogStore,
  ];

  return listLeaveTypes();
}

export async function removeLeaveType(
  code: string,
  actorRole: UserRole = UserRole.ADMIN
): Promise<LeaveTypeDefinition[]> {
  const target = leaveTypesStore.find((lt) => lt.code === code);
  if (!target || target.isSystem) return listLeaveTypes();

  leaveTypesStore = leaveTypesStore.filter((lt) => lt.code !== code);
  const actor = ROLE_USER_PROFILE[actorRole];
  adminAuditLogStore = [
    {
      id: `adm-${Date.now()}`,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      actorLo: actor.nameLo,
      actorEn: actor.nameEn,
      actionLo: `ລຶບປະເພດການລາກຳນົດເອງ: ${target.nameLo}`,
      actionEn: `Removed custom leave type: ${target.nameEn}`,
    },
    ...adminAuditLogStore,
  ];
  return listLeaveTypes();
}

export async function getHrSettings(): Promise<{
  customHolidays: LunarHoliday[];
  leaveCarryOver: LeaveCarryOverRules;
  leaveTypes: LeaveTypeDefinition[];
}> {
  const customHolidays = await listLunarHolidays();
  return {
    customHolidays,
    leaveCarryOver: { ...leaveCarryOverRulesStore },
    leaveTypes: await listLeaveTypes(),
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

export const OFFICE_GEOFENCE_ZONE = BRANCH_VTE;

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

  const employeeLeaveReqs = approvalsStore.filter(
    (req) => req.requesterId === employeeId && req.type === RequestType.LEAVE
  );

  const sumPending = (cat: LeaveCategory) =>
    employeeLeaveReqs
      .filter((r) => r.status === ApprovalStatus.PENDING && (r.leaveCategory ?? 'ANNUAL') === cat)
      .reduce((sum, r) => sum + (r.leaveDays ?? 1), 0);

  const sumApproved = (cat: LeaveCategory) =>
    employeeLeaveReqs
      .filter((r) => r.status === ApprovalStatus.APPROVED && (r.leaveCategory ?? 'ANNUAL') === cat)
      .reduce((sum, r) => sum + (r.leaveDays ?? 1), 0);

  const baselineUsedByType: Record<string, number> = {
    ANNUAL: 3 + carryOverBonus,
    SICK: 2,
    PERSONAL: 1,
  };

  const items: EmployeeLeaveBalanceSummary['items'] = leaveTypesStore.map((lt) => {
    const carryOverDays = lt.code === 'ANNUAL' ? carryOverBonus : 0;
    const entitledDays = lt.defaultQuotaDays + carryOverDays;
    const usedDays = (baselineUsedByType[lt.code] ?? 0) + sumApproved(lt.code);
    const remainingDays = Math.max(0, entitledDays - usedDays);

    return {
      type: lt.code,
      nameLo: lt.nameLo,
      nameEn: lt.nameEn,
      iconKey: lt.iconKey,
      paid: lt.paid,
      legalRefLo: lt.legalRefLo,
      legalRefEn: lt.legalRefEn,
      legalNoteLo: lt.legalNoteLo,
      legalNoteEn: lt.legalNoteEn,
      isStatutory: lt.isStatutory,
      remainingDays,
      entitledDays,
      usedDays,
      pendingDays: sumPending(lt.code),
      carryOverDays,
    };
  });

  const coreCodes = new Set(['ANNUAL', 'SICK', 'PERSONAL']);
  const totalRemainingDays = items
    .filter((i) => coreCodes.has(i.type))
    .reduce((sum, item) => sum + item.remainingDays, 0);

  return {
    employeeId,
    totalRemainingDays,
    items,
  };
}

const DEPT_BASELINE_UTILIZATION: Record<
  string,
  { annualPerStaff: number; sickPerStaff: number; personalPerStaff: number }
> = {
  FAB: { annualPerStaff: 11, sickPerStaff: 4, personalPerStaff: 3 },
  FIN: { annualPerStaff: 10, sickPerStaff: 3, personalPerStaff: 2 },
  DEV: { annualPerStaff: 9, sickPerStaff: 3, personalPerStaff: 2 },
  PLN: { annualPerStaff: 8, sickPerStaff: 2, personalPerStaff: 2 },
  AUD: { annualPerStaff: 7, sickPerStaff: 2, personalPerStaff: 1 },
};

const MONTHLY_ABSENCE_BASELINE_2026: Array<{
  monthKey: string;
  annualDays: number;
  sickDays: number;
  personalDays: number;
  peakReasonLo?: string;
  peakReasonEn?: string;
}> = [
  { monthKey: '2026-01', annualDays: 8, sickDays: 3, personalDays: 2 },
  { monthKey: '2026-02', annualDays: 7, sickDays: 4, personalDays: 2 },
  { monthKey: '2026-03', annualDays: 9, sickDays: 3, personalDays: 3 },
  {
    monthKey: '2026-04',
    annualDays: 22,
    sickDays: 4,
    personalDays: 6,
    peakReasonLo: 'ຊ່ວງບຸນປີໃໝ່ລາວ (ພັກຍາວປະຈຳປີ)',
    peakReasonEn: 'Lao New Year (Boun Pi Mai) holiday window',
  },
  { monthKey: '2026-05', annualDays: 10, sickDays: 3, personalDays: 2 },
  { monthKey: '2026-06', annualDays: 8, sickDays: 5, personalDays: 2 },
  { monthKey: '2026-07', annualDays: 9, sickDays: 6, personalDays: 2 },
  {
    monthKey: '2026-08',
    annualDays: 11,
    sickDays: 11,
    personalDays: 3,
    peakReasonLo: 'ລະດູຝົນ (ການລາປ່ວຍເພີ່ມຂຶ້ນ)',
    peakReasonEn: 'Monsoon peak (elevated seasonal sick leave)',
  },
  { monthKey: '2026-09', annualDays: 9, sickDays: 5, personalDays: 2 },
  { monthKey: '2026-10', annualDays: 12, sickDays: 4, personalDays: 3 },
  {
    monthKey: '2026-11',
    annualDays: 17,
    sickDays: 4,
    personalDays: 5,
    peakReasonLo: 'ບຸນນະມັດສະການພະທາດຫຼວງ',
    peakReasonEn: 'That Luang Festival & regional travel',
  },
  {
    monthKey: '2026-12',
    annualDays: 16,
    sickDays: 4,
    personalDays: 4,
    peakReasonLo: 'ປິດທ້າຍປີ & ກ່ອນໝົດເຂດຍົກຍອດວັນລາ',
    peakReasonEn: 'Year-end closing & pre-carry-over cutoff',
  },
];

export async function getLeaveUtilizationAnalytics(
  role: UserRole
): Promise<LeaveUtilizationAnalytics> {
  const isManagerScope = role === UserRole.MANAGER;
  const scopedIds = isManagerScope ? collectSubtreeIds('emp-2') : null;

  const activeEmployees = employeesStore.filter((emp) => {
    if (emp.status === EmployeeStatus.TERMINATED) return false;
    if (scopedIds && !scopedIds.has(emp.id)) return false;
    return true;
  });

  const carryOverAllowance = leaveCarryOverRulesStore.enabled
    ? Math.min(2, leaveCarryOverRulesStore.maxCarryOverDays)
    : 0;
  // Practical annual benchmark quota per staff: 15 annual (+ carry-over) + 10 sick benchmark + 5 personal
  const perEmployeeQuota = 15 + carryOverAllowance + 10 + 5;

  const liveLeaveRequests = approvalsStore.filter(
    (req) =>
      req.type === RequestType.LEAVE &&
      req.status !== ApprovalStatus.REJECTED &&
      req.status !== ApprovalStatus.RETURNED &&
      (!scopedIds || scopedIds.has(req.requesterId))
  );

  const byDepartment: DepartmentLeaveUtilization[] = ORGANIZATION_DEPARTMENTS.map((dept) => {
    const deptEmployees = activeEmployees.filter((e) => e.departmentCode === dept.code);
    const headcount = deptEmployees.length;
    const base = DEPT_BASELINE_UTILIZATION[dept.code] ?? {
      annualPerStaff: 8,
      sickPerStaff: 3,
      personalPerStaff: 2,
    };

    let annualDays = headcount * base.annualPerStaff;
    let sickDays = headcount * base.sickPerStaff;
    let personalDays = headcount * base.personalPerStaff;
    let pendingDays = 0;

    const deptEmpIds = new Set(deptEmployees.map((e) => e.id));
    liveLeaveRequests.forEach((req) => {
      if (!deptEmpIds.has(req.requesterId)) return;
      const days = req.leaveDays ?? 1;
      const cat = req.leaveCategory ?? 'ANNUAL';
      if (req.status === ApprovalStatus.PENDING) {
        pendingDays += days;
      } else {
        if (cat === 'ANNUAL') annualDays += days;
        else if (cat === 'SICK') sickDays += days;
        else personalDays += days;
      }
    });

    const totalUsedDays = annualDays + sickDays + personalDays;
    const entitledDays = headcount * perEmployeeQuota;
    const utilizationPct =
      entitledDays > 0 ? Number(((totalUsedDays / entitledDays) * 100).toFixed(1)) : 0;

    return {
      departmentCode: dept.code,
      departmentLo: dept.nameLo,
      departmentEn: dept.nameEn,
      headcount,
      annualDays,
      sickDays,
      personalDays,
      pendingDays,
      totalUsedDays,
      entitledDays,
      utilizationPct,
    };
  }).filter((d) => d.headcount > 0);

  const totalWorkingDaysPerMonth = Math.max(1, activeEmployees.length) * 22;
  const scopeScale = isManagerScope
    ? Math.max(0.45, activeEmployees.length / Math.max(1, employeesStore.length - 1))
    : 1;

  const extraByMonth = new Map<string, { annual: number; sick: number; personal: number }>();
  liveLeaveRequests.forEach((req) => {
    const ym = req.submittedDate.slice(0, 7);
    const prev = extraByMonth.get(ym) ?? { annual: 0, sick: 0, personal: 0 };
    const days = req.leaveDays ?? 1;
    const cat = req.leaveCategory ?? 'ANNUAL';
    if (cat === 'ANNUAL') prev.annual += days;
    else if (cat === 'SICK') prev.sick += days;
    else prev.personal += days;
    extraByMonth.set(ym, prev);
  });

  const monthlyAbsences: MonthlyAbsencePeriod[] = MONTHLY_ABSENCE_BASELINE_2026.map((m) => {
    const extra = extraByMonth.get(m.monthKey) ?? { annual: 0, sick: 0, personal: 0 };
    const annualDays = Math.round(m.annualDays * scopeScale) + extra.annual;
    const sickDays = Math.round(m.sickDays * scopeScale) + extra.sick;
    const personalDays = Math.round(m.personalDays * scopeScale) + extra.personal;
    const totalDays = annualDays + sickDays + personalDays;
    const absenceRatePct = Number(((totalDays / totalWorkingDaysPerMonth) * 100).toFixed(1));
    const isPeak = absenceRatePct >= 5.5 || Boolean(m.peakReasonEn);

    return {
      monthKey: m.monthKey,
      annualDays,
      sickDays,
      personalDays,
      totalDays,
      absenceRatePct,
      isPeak,
      peakReasonLo: m.peakReasonLo,
      peakReasonEn: m.peakReasonEn,
    };
  });

  const totalLeaveDays = byDepartment.reduce((sum, d) => sum + d.totalUsedDays, 0);
  const totalEntitledDays = byDepartment.reduce((sum, d) => sum + d.entitledDays, 0);
  const avgUtilizationPct =
    totalEntitledDays > 0 ? Number(((totalLeaveDays / totalEntitledDays) * 100).toFixed(1)) : 0;

  const topDept = [...byDepartment].sort((a, b) => b.utilizationPct - a.utilizationPct)[0] ?? {
    departmentCode: 'FAB',
    departmentLo: 'ພະແນກທຸລະກິດຂີ້ເທົ່າລອຍ',
    departmentEn: 'Fly Ash Business Dept.',
    utilizationPct: 0,
  };

  const peakMonth = [...monthlyAbsences].sort((a, b) => b.absenceRatePct - a.absenceRatePct)[0] ?? {
    monthKey: '2026-04',
    absenceRatePct: 0,
    totalDays: 0,
  };

  return {
    year: 2026,
    byDepartment,
    monthlyAbsences,
    summary: {
      totalLeaveDays,
      avgUtilizationPct,
      topDepartmentCode: topDept.departmentCode,
      topDepartmentLo: topDept.departmentLo,
      topDepartmentEn: topDept.departmentEn,
      topDepartmentPct: topDept.utilizationPct,
      peakMonthKey: peakMonth.monthKey,
      peakAbsenceRatePct: peakMonth.absenceRatePct,
      peakMonthDays: peakMonth.totalDays,
    },
  };
}

export async function getTeamLeaveCalendar(role: UserRole): Promise<{
  entries: TeamLeaveCalendarEntry[];
  employees: Employee[];
  holidays: LunarHoliday[];
}> {
  const isManagerScope = role === UserRole.MANAGER;
  const scopedIds = isManagerScope ? collectSubtreeIds('emp-2') : null;

  const [holidays, leaveTypes] = await Promise.all([listLunarHolidays(), listLeaveTypes()]);
  const leaveTypeMap = new Map(leaveTypes.map((lt) => [lt.code, lt]));
  const empMap = new Map(employeesStore.map((e) => [e.id, e]));

  const activeEmployees = employeesStore.filter((emp) => {
    if (emp.status === EmployeeStatus.TERMINATED) return false;
    if (scopedIds && !scopedIds.has(emp.id)) return false;
    return true;
  });

  const entries: TeamLeaveCalendarEntry[] = approvalsStore
    .filter((req) => {
      if (req.type !== RequestType.LEAVE) return false;
      if (req.status === ApprovalStatus.REJECTED || req.status === ApprovalStatus.RETURNED) {
        return false;
      }
      if (scopedIds && !scopedIds.has(req.requesterId)) return false;
      return Boolean(req.startDate && req.endDate);
    })
    .map((req) => {
      const emp = empMap.get(req.requesterId);
      const cat = req.leaveCategory ?? 'ANNUAL';
      const lt = leaveTypeMap.get(cat);
      return {
        requestId: req.id,
        employeeId: req.requesterId,
        staffId: emp?.staffId ?? 'SV-0000',
        employeeNameLo: emp?.nameLo ?? req.requesterNameLo,
        employeeNameEn: emp?.nameEn ?? req.requesterNameEn,
        departmentCode: emp?.departmentCode ?? 'FIN',
        departmentLo: emp?.departmentLo ?? 'ພະແນກບໍລິຫານບັນຊີ ແລະ ການເງິນ',
        departmentEn: emp?.departmentEn ?? 'Admin, Accounting & Finance Dept.',
        branchCode: emp?.branchCode ?? BRANCH_VTE.code,
        branchLo: emp?.branchLo ?? BRANCH_VTE.nameLo,
        branchEn: emp?.branchEn ?? BRANCH_VTE.nameEn,
        leaveCategory: cat,
        leaveNameLo: lt?.nameLo ?? cat,
        leaveNameEn: lt?.nameEn ?? cat,
        iconKey: lt?.iconKey ?? 'CALENDAR',
        paid: lt?.paid ?? true,
        startDate: req.startDate!,
        endDate: req.endDate!,
        leaveDays: req.leaveDays ?? 1,
        status: req.status,
        detailsLo: req.detailsLo,
        detailsEn: req.detailsEn,
      };
    })
    .sort((a, b) => a.startDate.localeCompare(b.startDate));

  return {
    entries,
    employees: activeEmployees,
    holidays,
  };
}

export function detectLeaveOverlaps(
  entries: TeamLeaveCalendarEntry[],
  employees: Employee[],
  holidays: LunarHoliday[],
  monthKey: string
): LeaveOverlapWarning[] {
  const [yStr, mStr] = monthKey.split('-');
  const year = parseInt(yStr, 10);
  const monthIdx = parseInt(mStr, 10) - 1;
  if (Number.isNaN(year) || Number.isNaN(monthIdx)) return [];

  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
  const deptHeadcountMap = new Map<string, number>();
  employees.forEach((emp) => {
    deptHeadcountMap.set(emp.departmentCode, (deptHeadcountMap.get(emp.departmentCode) ?? 0) + 1);
  });

  const warnings: LeaveOverlapWarning[] = [];

  for (let day = 1; day <= daysInMonth; day += 1) {
    const iso = `${year}-${String(monthIdx + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    if (checkDateWarnings(iso, holidays)) continue;

    const dayEntries = entries.filter((entry) => entry.startDate <= iso && entry.endDate >= iso);
    if (dayEntries.length < 2) continue;

    const byDept = new Map<string, TeamLeaveCalendarEntry[]>();
    dayEntries.forEach((entry) => {
      const list = byDept.get(entry.departmentCode) ?? [];
      if (!list.some((x) => x.employeeId === entry.employeeId)) {
        list.push(entry);
      }
      byDept.set(entry.departmentCode, list);
    });

    byDept.forEach((deptList, deptCode) => {
      if (deptList.length >= 2) {
        const headcount = deptHeadcountMap.get(deptCode) ?? deptList.length;
        const pct = headcount > 0 ? deptList.length / headcount : 1;
        warnings.push({
          id: `ov-dept-${iso}-${deptCode}`,
          severity: deptList.length >= 3 || pct >= 0.5 ? 'HIGH' : 'MEDIUM',
          kind: 'DEPARTMENT_OVERLAP',
          date: iso,
          departmentCode: deptCode,
          departmentLo: deptList[0].departmentLo,
          departmentEn: deptList[0].departmentEn,
          departmentHeadcount: headcount,
          absentCount: deptList.length,
          hasPending: deptList.some((e) => e.status === ApprovalStatus.PENDING),
          entries: deptList,
        });
      }
    });

    const uniquePeople = Array.from(
      new Map(dayEntries.map((e) => [e.employeeId, e])).values()
    );
    if (uniquePeople.length >= 3) {
      warnings.push({
        id: `ov-team-${iso}`,
        severity: uniquePeople.length >= 4 ? 'HIGH' : 'MEDIUM',
        kind: 'TEAM_PEAK',
        date: iso,
        absentCount: uniquePeople.length,
        hasPending: uniquePeople.some((e) => e.status === ApprovalStatus.PENDING),
        entries: uniquePeople,
      });
    }
  }

  return warnings.sort((a, b) => {
    if (a.severity !== b.severity) return a.severity === 'HIGH' ? -1 : 1;
    if (a.kind !== b.kind) return a.kind === 'DEPARTMENT_OVERLAP' ? -1 : 1;
    return a.date.localeCompare(b.date);
  });
}





