import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  calculatePayslip,
  calculatePIT,
  runPayrollEngineTests,
  TEST_PAYROLL_CONFIG,
} from '../src/engine/payroll';
import { dictionary } from '../src/i18n/dictionary';
import {
  calculateDistanceMeters,
  getOrgChartTree,
  OFFICE_BRANCHES,
} from '../src/services/hr';
import { UserRole } from '../src/types';
import {
  buildCsvContent,
  checkDateWarnings,
  formatCsvCell,
  formatDateDDMMYYYY,
  formatKip,
  formatMonthLabel,
  maskNationalId,
  toDisplayYear,
} from '../src/utils/format';

describe('Payroll Engine (Phase 0 Baseline — TEST ONLY Rates)', () => {
  it('flags TEST_PAYROLL_CONFIG explicitly as test-only', () => {
    assert.equal(TEST_PAYROLL_CONFIG.isTestOnly, true);
  });

  it('passes all 4 built-in verification test cases', () => {
    const results = runPayrollEngineTests();
    assert.equal(results.length, 4);
    for (const r of results) {
      assert.equal(r.passed, true, `Failed case ${r.id}: ${r.actualSummary}`);
    }
  });

  it('produces deterministic totals and satisfies gross - deductions = net', () => {
    const input = {
      baseSalary: 6_500_000,
      allowance: 800_000,
      overtime: 350_000,
      loanRepayment: 500_000,
      bankAccount: 'LDB-020-01-443120',
    };
    const a = calculatePayslip(input);
    const b = calculatePayslip(input);
    assert.deepEqual(a, b);
    assert.equal(a.grossPay - a.totalDeductions, a.netPay);
    assert.equal(a.exceptions.length, 0);
  });

  it('flags missing bank account and zero-salary edge case safely', () => {
    const res = calculatePayslip({ baseSalary: 0, bankAccount: '   ' });
    assert.equal(res.grossPay, 0);
    assert.equal(res.employeeSS, 0);
    assert.equal(res.pit, 0);
    assert.equal(res.netPay, 0);
    assert.ok(res.exceptions.includes('MISSING_BANK_ACCOUNT'));
    assert.equal(calculatePIT(-100_000), 0);
  });
});

describe('Security & CSV Formula Injection Protection', () => {
  it('neutralizes spreadsheet formula prefixes in string cells', () => {
    assert.equal(formatCsvCell('=CMD|"/c calc"!A0'), `"'=CMD|""/c calc""!A0"`);
    assert.equal(formatCsvCell('+1+1'), "'+1+1");
    assert.equal(formatCsvCell('-SUM(A1:A2)'), "'-SUM(A1:A2)");
    assert.equal(formatCsvCell('@HYPERLINK("http://evil")'), `"'@HYPERLINK(""http://evil"")"`);
    assert.equal(formatCsvCell('\tleading-tab'), "'\tleading-tab");
    assert.equal(formatCsvCell('\rleading-cr'), `"'${'\r'}leading-cr"`);
  });

  it('keeps finite numeric values (including negative reversals) intact', () => {
    assert.equal(formatCsvCell(4_500_000), '4500000');
    assert.equal(formatCsvCell(-150_000), '-150000');
    assert.equal(formatCsvCell(Number.NaN), '');
  });

  it('quotes commas, double quotes, and newlines with UTF-8 BOM', () => {
    const csv = buildCsvContent(
      ['Name', 'Note', 'Amount'],
      [['ສົມຊາຍ, "A"', '=1+1', -500]]
    );
    assert.ok(csv.startsWith('\uFEFFName,Note,Amount\n'));
    assert.ok(csv.includes('"ສົມຊາຍ, ""A""",\'=1+1,-500'));
  });

  it('masks national IDs keeping only trailing digits', () => {
    assert.equal(maskNationalId('01-2020-114582'), '***-***-4582');
    assert.equal(maskNationalId(''), '***-***-****');
  });
});

describe('Localization & Calendar Formatting', () => {
  it('maintains full Lao/English dictionary key parity', () => {
    const loKeys = Object.keys(dictionary.lo).sort();
    const enKeys = Object.keys(dictionary.en).sort();
    assert.deepEqual(enKeys, loKeys);
    for (const k of loKeys as Array<keyof typeof dictionary.lo>) {
      assert.ok(dictionary.lo[k].trim().length > 0, `Empty lo key: ${k}`);
      assert.ok(dictionary.en[k].trim().length > 0, `Empty en key: ${k}`);
    }
  });

  it('converts CE and BE (ພ.ສ) years and formats Kip consistently', () => {
    assert.equal(toDisplayYear(2026, false), 2026);
    assert.equal(toDisplayYear(2026, true), 2569);
    assert.equal(formatDateDDMMYYYY('2026-12-16', false), '16/12/2026');
    assert.equal(formatDateDDMMYYYY('2026-12-16', true), '16/12/2569');
    assert.equal(formatMonthLabel('2026-12', 'en', false), 'December 2026');
    assert.equal(formatMonthLabel('2026-12', 'lo', true), 'ທັນວາ 2569');
    assert.equal(formatKip(4_500_000), '4,500,000 ₭');
    assert.equal(formatKip(-200_000), '-200,000 ₭');
  });

  it('detects fixed Lao holidays, lunar holidays, weekends, and working days', () => {
    const lunar = [{ id: 'lh-1', date: '2026-10-26', nameLo: 'ບຸນອອກພັນສາ', nameEn: 'End of Lent' }];
    assert.equal(checkDateWarnings('2026-12-02', lunar)?.holidayNameEn, 'Lao National Day');
    assert.equal(checkDateWarnings('2026-10-26', lunar)?.holidayNameEn, 'End of Lent');
    assert.equal(checkDateWarnings('2026-12-19', lunar)?.isWeekend, true);
    assert.equal(checkDateWarnings('2026-12-16', lunar), null);
  });
});

describe('Organization Geo-fence & Reporting Hierarchy', () => {
  it('computes accurate geo-fence distances for Vientiane HQ (150m) and Hongsa (200m)', () => {
    const [vte, hongsa] = OFFICE_BRANCHES;
    assert.equal(vte.radiusMeters, 150);
    assert.equal(hongsa.radiusMeters, 200);
    assert.equal(calculateDistanceMeters(vte.lat, vte.lng, vte.lat, vte.lng), 0);
    const interBranch = calculateDistanceMeters(vte.lat, vte.lng, hongsa.lat, hongsa.lng);
    assert.ok(interBranch > 200_000 && interBranch < 260_000, `Unexpected distance: ${interBranch}`);
  });

  it('builds a cycle-free organization chart tree without exposing salary fields', async () => {
    const roots = await getOrgChartTree(UserRole.HR_OFFICER);
    assert.ok(roots.length > 0);
    const visited = new Set<string>();
    const visit = (node: (typeof roots)[number]) => {
      assert.equal(visited.has(node.id), false, `Cycle detected at ${node.id}`);
      visited.add(node.id);
      assert.equal('baseSalary' in node, false);
      assert.equal('bankAccount' in node, false);
      for (const child of node.children) visit(child);
    };
    for (const root of roots) visit(root);
  });
});
