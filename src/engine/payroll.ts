import { PayslipLine } from '../types';

export interface PayrollTaxBand {
  upTo: number | null; // null means infinity
  rateBps: number; // basis points (e.g. 1000 = 10%, 1500 = 15%)
}

export interface PayrollConfig {
  isTestOnly: true;
  ssEmployeeBps: number; // 500 = 5%
  ssEmployerBps: number; // 600 = 6%
  ssSalaryCeiling: number; // 10_000_000
  pitBands: PayrollTaxBand[];
}

export const TEST_PAYROLL_CONFIG: PayrollConfig = {
  isTestOnly: true,
  ssEmployeeBps: 500,
  ssEmployerBps: 600,
  ssSalaryCeiling: 10_000_000,
  pitBands: [
    { upTo: 1_000_000, rateBps: 0 },
    { upTo: 3_000_000, rateBps: 1000 },
    { upTo: null, rateBps: 1500 },
  ],
};

export interface PayslipCalculationInput {
  baseSalary: number;
  allowance?: number;
  overtime?: number;
  loanRepayment?: number;
  bankAccount?: string;
}

export interface PayslipCalculationOutput {
  lines: PayslipLine[];
  grossPay: number;
  employeeSS: number;
  employerSS: number;
  taxableIncome: number;
  pit: number;
  totalDeductions: number;
  netPay: number;
  exceptions: Array<'NEGATIVE_NET' | 'MISSING_BANK_ACCOUNT'>;
}

/**
 * Half-up division for non-negative BigInt numerator and positive BigInt denominator.
 */
function divRoundHalfUp(numerator: bigint, denominator: bigint): bigint {
  if (numerator <= 0n) return 0n;
  return (numerator * 2n + denominator) / (2n * denominator);
}

/**
 * Pure BigInt progressive PIT calculator. Accumulates exact basis-point numerator
 * across bands and rounds once at the end using half-up rounding.
 */
export function calculatePIT(
  taxableIncome: number,
  config: PayrollConfig = TEST_PAYROLL_CONFIG
): number {
  const income = BigInt(Math.max(0, Math.trunc(taxableIncome)));
  let prevCap = 0n;
  let totalTaxNumerator = 0n; // scaled by 10_000 bps

  for (const band of config.pitBands) {
    if (income <= prevCap) break;
    const cap = band.upTo === null ? income : BigInt(Math.trunc(band.upTo));
    const sliceEnd = income < cap ? income : cap;
    const slice = sliceEnd > prevCap ? sliceEnd - prevCap : 0n;
    totalTaxNumerator += slice * BigInt(band.rateBps);
    prevCap = cap;
  }

  return Number(divRoundHalfUp(totalTaxNumerator, 10_000n));
}

/**
 * Pure payslip calculation function. No side effects, no clock access, no floating-point money.
 */
export function calculatePayslip(
  input: PayslipCalculationInput,
  config: PayrollConfig = TEST_PAYROLL_CONFIG
): PayslipCalculationOutput {
  const baseSalary = BigInt(Math.max(0, Math.trunc(input.baseSalary)));
  const allowance = BigInt(Math.max(0, Math.trunc(input.allowance ?? 0)));
  const overtime = BigInt(Math.max(0, Math.trunc(input.overtime ?? 0)));
  const loanRepayment = BigInt(Math.max(0, Math.trunc(input.loanRepayment ?? 0)));

  const grossPay = baseSalary + allowance + overtime;

  const ssCeiling = BigInt(Math.trunc(config.ssSalaryCeiling));
  const ssBase = baseSalary < ssCeiling ? baseSalary : ssCeiling;

  const employeeSS = divRoundHalfUp(ssBase * BigInt(config.ssEmployeeBps), 10_000n);
  const employerSS = divRoundHalfUp(ssBase * BigInt(config.ssEmployerBps), 10_000n);

  const taxableIncome = grossPay > employeeSS ? grossPay - employeeSS : 0n;
  const pit = BigInt(calculatePIT(Number(taxableIncome), config));

  const totalDeductions = employeeSS + pit + loanRepayment;
  const netPay = grossPay - totalDeductions;

  const lines: PayslipLine[] = [
    {
      code: 'EARN_BASE',
      labelLo: 'ເງິນເດືອນພື້ນຖານ',
      labelEn: 'Base salary',
      category: 'EARNING',
      amount: Number(baseSalary),
    },
  ];

  if (allowance > 0n) {
    lines.push({
      code: 'EARN_ALLOWANCE',
      labelLo: 'ເງິນອຸດໜູນ',
      labelEn: 'Allowance',
      category: 'EARNING',
      amount: Number(allowance),
    });
  }

  if (overtime > 0n) {
    lines.push({
      code: 'EARN_OVERTIME',
      labelLo: 'ລ່ວງເວລາ',
      labelEn: 'Overtime',
      category: 'EARNING',
      amount: Number(overtime),
    });
  }

  lines.push({
    code: 'DED_SS_EMP',
    labelLo: 'ປະກັນສັງຄົມ (ພາກສ່ວນພະນັກງານ)',
    labelEn: 'Social security (Employee)',
    category: 'DEDUCTION',
    amount: Number(employeeSS),
  });

  lines.push({
    code: 'DED_PIT',
    labelLo: 'ອາກອນລາຍໄດ້ສ່ວນບຸກຄົນ',
    labelEn: 'Personal income tax',
    category: 'DEDUCTION',
    amount: Number(pit),
  });

  if (loanRepayment > 0n) {
    lines.push({
      code: 'DED_LOAN',
      labelLo: 'ຫັກຄືນເງິນກູ້ຢືມ',
      labelEn: 'Loan repayment',
      category: 'DEDUCTION',
      amount: Number(loanRepayment),
    });
  }

  lines.push({
    code: 'EMPR_SS',
    labelLo: 'ປະກັນສັງຄົມ (ພາກສ່ວນນາຍຈ້າງ)',
    labelEn: 'Social security (Employer)',
    category: 'EMPLOYER',
    amount: Number(employerSS),
  });

  const exceptions: Array<'NEGATIVE_NET' | 'MISSING_BANK_ACCOUNT'> = [];
  if (netPay < 0n) {
    exceptions.push('NEGATIVE_NET');
  }
  if (!input.bankAccount || input.bankAccount.trim().length === 0) {
    exceptions.push('MISSING_BANK_ACCOUNT');
  }

  return {
    lines,
    grossPay: Number(grossPay),
    employeeSS: Number(employeeSS),
    employerSS: Number(employerSS),
    taxableIncome: Number(taxableIncome),
    pit: Number(pit),
    totalDeductions: Number(totalDeductions),
    netPay: Number(netPay),
    exceptions,
  };
}

export interface EngineTestCaseResult {
  id: string;
  titleLo: string;
  titleEn: string;
  expectedSummary: string;
  actualSummary: string;
  passed: boolean;
}

export function runPayrollEngineTests(): EngineTestCaseResult[] {
  // Test 1: Base 4,000,000 + allowance 1,000,000 + overtime 200,000
  const r1 = calculatePayslip({
    baseSalary: 4_000_000,
    allowance: 1_000_000,
    overtime: 200_000,
    bankAccount: 'BCEL-001',
  });
  const pass1 =
    r1.grossPay === 5_200_000 &&
    r1.employeeSS === 200_000 &&
    r1.employerSS === 240_000 &&
    r1.pit === 500_000 &&
    r1.netPay === 4_500_000;

  // Test 2: Base 12,000,000 (SS capped at 10,000,000)
  const r2 = calculatePayslip({
    baseSalary: 12_000_000,
    bankAccount: 'BCEL-002',
  });
  const pass2 =
    r2.employeeSS === 500_000 &&
    r2.employerSS === 600_000 &&
    r2.pit === 1_475_000 &&
    r2.netPay === 10_025_000;

  // Test 3: Progressive PIT thresholds
  const pit1 = calculatePIT(1_000_000);
  const pit2 = calculatePIT(3_000_000);
  const pit3 = calculatePIT(4_000_000);
  const pass3 = pit1 === 0 && pit2 === 200_000 && pit3 === 350_000;

  // Test 4: Negative net exception
  const r4 = calculatePayslip({
    baseSalary: 1_000_000,
    loanRepayment: 1_500_000,
    bankAccount: 'BCEL-004',
  });
  const pass4 = r4.exceptions.includes('NEGATIVE_NET') && r4.netPay < 0;

  return [
    {
      id: 'test-1',
      titleLo: 'ກໍລະນີ 1: ເງິນເດືອນ 4M + ອຸດໜູນ 1M + ລ່ວງເວລາ 200K',
      titleEn: 'Case 1: Base 4M + Allowance 1M + OT 200K',
      expectedSummary: 'Gross 5,200,000 | SS 200,000 / 240,000 | PIT 500,000 | Net 4,500,000',
      actualSummary: `Gross ${r1.grossPay.toLocaleString()} | SS ${r1.employeeSS.toLocaleString()} / ${r1.employerSS.toLocaleString()} | PIT ${r1.pit.toLocaleString()} | Net ${r1.netPay.toLocaleString()}`,
      passed: pass1,
    },
    {
      id: 'test-2',
      titleLo: 'ກໍລະນີ 2: ເງິນເດືອນ 12M (ເພດານປະກັນສັງຄົມ 10M)',
      titleEn: 'Case 2: Base 12M (SS ceiling 10M)',
      expectedSummary: 'SS 500,000 / 600,000 | PIT 1,475,000 | Net 10,025,000',
      actualSummary: `SS ${r2.employeeSS.toLocaleString()} / ${r2.employerSS.toLocaleString()} | PIT ${r2.pit.toLocaleString()} | Net ${r2.netPay.toLocaleString()}`,
      passed: pass2,
    },
    {
      id: 'test-3',
      titleLo: 'ກໍລະນີ 3: ຂັ້ນບັນໄດອາກອນລາຍໄດ້ 1M / 3M / 4M',
      titleEn: 'Case 3: Progressive PIT bands 1M / 3M / 4M',
      expectedSummary: '0 / 200,000 / 350,000',
      actualSummary: `${pit1.toLocaleString()} / ${pit2.toLocaleString()} / ${pit3.toLocaleString()}`,
      passed: pass3,
    },
    {
      id: 'test-4',
      titleLo: 'ກໍລະນີ 4: ຫັກເງິນກູ້ເກີນລາຍຮັບ (NEGATIVE_NET)',
      titleEn: 'Case 4: Loan exceeds salary (NEGATIVE_NET)',
      expectedSummary: 'Exception NEGATIVE_NET',
      actualSummary: `Exceptions: ${r4.exceptions.join(', ') || 'None'} (Net ${r4.netPay.toLocaleString()})`,
      passed: pass4,
    },
  ];
}
