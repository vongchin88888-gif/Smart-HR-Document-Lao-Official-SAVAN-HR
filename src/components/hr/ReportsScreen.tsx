import React, { useEffect, useState } from 'react';
import { Download, Eye, FileText, Printer, X } from 'lucide-react';
import { t } from '../../i18n/dictionary';
import { getPayrollRun, listEmployees, REPORTS_CATALOG } from '../../services/hr';
import { Employee, Language, PayrollRun, ReportDefinition, UserRole } from '../../types';
import {
  daysUntil,
  downloadCsv,
  formatDateDDMMYYYY,
  formatKip,
  formatMonthLabel,
  maskNationalId,
} from '../../utils/format';
import { NoPermissionState } from '../common/StateViews';

interface ReportsScreenProps {
  lang: Language;
  useBE: boolean;
  role: UserRole;
}

export const ReportsScreen: React.FC<ReportsScreenProps> = ({ lang, useBE, role }) => {
  const [previewReport, setPreviewReport] = useState<ReportDefinition | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [payrollRun, setPayrollRun] = useState<PayrollRun | null>(null);
  const [generatedAt, setGeneratedAt] = useState<string>('');
  const [pdfHintVisible, setPdfHintVisible] = useState<boolean>(false);

  const canAccessReports = role !== UserRole.EMPLOYEE;

  useEffect(() => {
    (async () => {
      const [emps, run] = await Promise.all([
        listEmployees(role),
        role === UserRole.PAYROLL_OFFICER || role === UserRole.FINANCE
          ? getPayrollRun()
          : Promise.resolve(null),
      ]);
      setEmployees(emps);
      setPayrollRun(run);
    })();
  }, [role]);

  if (!canAccessReports) {
    return <NoPermissionState lang={lang} />;
  }

  const openPreview = (rep: ReportDefinition) => {
    setPdfHintVisible(false);
    setGeneratedAt(new Date().toISOString().replace('T', ' ').slice(0, 19));
    setPreviewReport(rep);
  };

  const handleExportCsv = (rep: ReportDefinition) => {
    if (!rep.allowedRoles.includes(role)) return;

    if (rep.id === 'rep-headcount') {
      downloadCsv(
        'hr-headcount-report.csv',
        [
          t(lang, 'colStaffId'),
          t(lang, 'colName'),
          t(lang, 'colDepartment'),
          t(lang, 'colPosition'),
          t(lang, 'colStatus'),
          t(lang, 'colNationalId'),
          t(lang, 'contractEndLabel'),
        ],
        employees.map((emp) => [
          emp.staffId,
          lang === 'lo' ? emp.nameLo : emp.nameEn,
          lang === 'lo' ? emp.departmentLo : emp.departmentEn,
          lang === 'lo' ? emp.positionLo : emp.positionEn,
          emp.status,
          maskNationalId(emp.nationalId),
          formatDateDDMMYYYY(emp.contractEndDate, useBE),
        ])
      );
      return;
    }

    if (rep.id === 'rep-contracts') {
      downloadCsv(
        'hr-contract-expiry-report.csv',
        [
          t(lang, 'colStaffId'),
          t(lang, 'colName'),
          t(lang, 'colDepartment'),
          t(lang, 'colNationalId'),
          t(lang, 'hireDateLabel'),
          t(lang, 'contractEndLabel'),
          t(lang, 'daysRemainingLabel'),
        ],
        employees.map((emp) => [
          emp.staffId,
          lang === 'lo' ? emp.nameLo : emp.nameEn,
          lang === 'lo' ? emp.departmentLo : emp.departmentEn,
          maskNationalId(emp.nationalId),
          formatDateDDMMYYYY(emp.hireDate, useBE),
          formatDateDDMMYYYY(emp.contractEndDate, useBE),
          daysUntil(emp.contractEndDate),
        ])
      );
      return;
    }

    if (rep.id === 'rep-payroll-summary' && payrollRun) {
      downloadCsv(
        `payroll-summary-${payrollRun.period}.csv`,
        [
          t(lang, 'colStaffId'),
          t(lang, 'colName'),
          t(lang, 'colDepartment'),
          t(lang, 'grossPayLabel'),
          t(lang, 'colEmpSS5'),
          t(lang, 'colEmprSS6'),
          t(lang, 'pitLabel'),
          t(lang, 'netPayLabel'),
        ],
        payrollRun.payslips.map((p) => [
          p.staffId,
          lang === 'lo' ? p.employeeNameLo : p.employeeNameEn,
          lang === 'lo' ? p.departmentLo : p.departmentEn,
          p.grossPay,
          p.employeeSS,
          p.employerSS,
          p.pit,
          p.netPay,
        ])
      );
      return;
    }

    if (rep.id === 'rep-pit-ss' && payrollRun) {
      downloadCsv(
        `pit-ss-report-${payrollRun.period}.csv`,
        [
          t(lang, 'colStaffId'),
          t(lang, 'colName'),
          t(lang, 'grossPayLabel'),
          t(lang, 'colEmpSS5'),
          t(lang, 'colEmprSS6'),
          t(lang, 'pitLabel'),
        ],
        payrollRun.payslips.map((p) => [
          p.staffId,
          lang === 'lo' ? p.employeeNameLo : p.employeeNameEn,
          p.grossPay,
          p.employeeSS,
          p.employerSS,
          p.pit,
        ])
      );
    }
  };

  const handleExportPdf = (rep: ReportDefinition) => {
    if (!rep.allowedRoles.includes(role)) return;
    setGeneratedAt(new Date().toISOString().replace('T', ' ').slice(0, 19));
    setPreviewReport(rep);
    setPdfHintVisible(true);
    setTimeout(() => {
      window.print();
    }, 150);
  };

  const payrollTotals = payrollRun
    ? payrollRun.payslips.reduce(
        (acc, p) => ({
          gross: acc.gross + p.grossPay,
          empSS: acc.empSS + p.employeeSS,
          emprSS: acc.emprSS + p.employerSS,
          pit: acc.pit + p.pit,
          net: acc.net + p.netPay,
        }),
        { gross: 0, empSS: 0, emprSS: 0, pit: 0, net: 0 }
      )
    : null;

  return (
    <div className="space-y-5">
      <div className="no-print">
        <h1 className="text-xl font-bold text-[#0B2A4A] lao-prose">{t(lang, 'reportsCatalogTitle')}</h1>
      </div>

      {pdfHintVisible && (
        <div className="no-print bg-teal-50 border border-teal-200 text-teal-900 rounded-lg px-4 py-2.5 text-xs">
          {t(lang, 'pdfHint')}
        </div>
      )}

      {/* Reports Catalog Table */}
      <div className="no-print bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-2.5 font-semibold">{t(lang, 'colSubject')}</th>
                <th className="px-4 py-2.5 font-semibold">{t(lang, 'filterType')}</th>
                <th className="px-4 py-2.5 font-semibold">{t(lang, 'colFormats')}</th>
                <th className="px-4 py-2.5 font-semibold">{t(lang, 'colAllowedRoles')}</th>
                <th className="px-4 py-2.5 font-semibold text-right">{t(lang, 'actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {REPORTS_CATALOG.map((rep) => {
                const allowed = rep.allowedRoles.includes(role);
                return (
                  <tr key={rep.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#0B2A4A] lao-prose">
                        {lang === 'lo' ? rep.nameLo : rep.nameEn}
                      </p>
                      <p className="text-xs text-slate-500 lao-prose">
                        {lang === 'lo' ? rep.descriptionLo : rep.descriptionEn}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                      {lang === 'lo' ? rep.categoryLo : rep.categoryEn}
                    </td>
                    <td className="px-4 py-3 text-xs font-mono-num text-slate-600 whitespace-nowrap">
                      {rep.formats.join(' / ')}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {rep.allowedRoles.join(', ')}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {allowed ? (
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openPreview(rep)}
                            className="px-2.5 py-1.5 text-xs font-medium rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            {t(lang, 'previewReportBtn')}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleExportCsv(rep)}
                            className="px-2.5 py-1.5 text-xs font-medium rounded bg-[#0F7C80] text-white hover:bg-[#0c6569] inline-flex items-center gap-1"
                          >
                            <Download className="w-3.5 h-3.5" />
                            CSV
                          </button>
                          <button
                            type="button"
                            onClick={() => handleExportPdf(rep)}
                            className="px-2.5 py-1.5 text-xs font-medium rounded bg-[#0B2A4A] text-white hover:bg-[#09213a] inline-flex items-center gap-1"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            PDF
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">{t(lang, 'noPermission')}</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Print Preview Surface with Confidential Footer, Page Number, and Timestamp */}
      {previewReport && (
        <div className="bg-white border border-slate-300 rounded-lg shadow-sm overflow-hidden print-only-container print-report-page">
          <div className="no-print bg-slate-100 px-4 py-2.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#0B2A4A]">
              {t(lang, 'previewReportBtn')}: {lang === 'lo' ? previewReport.nameLo : previewReport.nameEn}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleExportCsv(previewReport)}
                className="px-3 py-1.5 text-xs font-medium rounded bg-[#0F7C80] text-white hover:bg-[#0c6569] inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                {t(lang, 'exportCsv')}
              </button>
              <button
                type="button"
                onClick={() => handleExportPdf(previewReport)}
                className="px-3 py-1.5 text-xs font-medium rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5" />
                {t(lang, 'exportPdf')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPdfHintVisible(false);
                  window.print();
                }}
                className="px-3 py-1.5 text-xs font-medium rounded bg-[#0B2A4A] text-white inline-flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                {t(lang, 'print')}
              </button>
              <button
                type="button"
                onClick={() => setPreviewReport(null)}
                className="p-1 text-slate-500 hover:text-slate-800"
                aria-label={t(lang, 'close')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="p-6 space-y-5">
            <div className="border-b border-slate-300 pb-3 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <p className="text-xs text-[#0F7C80] font-semibold">{t(lang, 'companyNameSample')}</p>
                <h2 className="text-lg font-bold text-[#0B2A4A] lao-prose">
                  {lang === 'lo' ? previewReport.nameLo : previewReport.nameEn}
                </h2>
                {payrollRun &&
                  (previewReport.id === 'rep-payroll-summary' || previewReport.id === 'rep-pit-ss') && (
                    <p className="text-xs text-slate-600 tabular-nums">
                      {t(lang, 'payPeriodLabel')}: {formatMonthLabel(payrollRun.period, lang, useBE)}
                    </p>
                  )}
              </div>
              <p className="text-xs font-mono-num text-slate-500">
                {t(lang, 'generatedAtLabel')}: {generatedAt}
              </p>
            </div>

            {(previewReport.id === 'rep-headcount' || previewReport.id === 'rep-contracts') && (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border border-slate-200">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-3 py-2 border-b">{t(lang, 'colStaffId')}</th>
                      <th className="px-3 py-2 border-b">{t(lang, 'colName')}</th>
                      <th className="px-3 py-2 border-b">{t(lang, 'colDepartment')}</th>
                      <th className="px-3 py-2 border-b">{t(lang, 'colNationalId')}</th>
                      <th className="px-3 py-2 border-b">{t(lang, 'contractEndLabel')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {employees.map((emp) => (
                      <tr key={emp.id}>
                        <td className="px-3 py-2 font-mono-num">{emp.staffId}</td>
                        <td className="px-3 py-2 lao-name">{lang === 'lo' ? emp.nameLo : emp.nameEn}</td>
                        <td className="px-3 py-2">{lang === 'lo' ? emp.departmentLo : emp.departmentEn}</td>
                        <td className="px-3 py-2 font-mono-num">{maskNationalId(emp.nationalId)}</td>
                        <td className="px-3 py-2 tabular-nums">
                          {formatDateDDMMYYYY(emp.contractEndDate, useBE)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {(previewReport.id === 'rep-payroll-summary' || previewReport.id === 'rep-pit-ss') &&
              payrollRun && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#B7791F]">{t(lang, 'payrollBannerTestRate')}</p>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left border border-slate-200">
                      <thead className="bg-slate-50 text-slate-600">
                        <tr>
                          <th className="px-3 py-2 border-b">{t(lang, 'colStaffId')}</th>
                          <th className="px-3 py-2 border-b">{t(lang, 'colName')}</th>
                          <th className="px-3 py-2 border-b text-right">{t(lang, 'grossPayLabel')}</th>
                          <th className="px-3 py-2 border-b text-right">{t(lang, 'colEmpSS5')}</th>
                          <th className="px-3 py-2 border-b text-right">{t(lang, 'colEmprSS6')}</th>
                          <th className="px-3 py-2 border-b text-right">{t(lang, 'pitLabel')}</th>
                          <th className="px-3 py-2 border-b text-right">{t(lang, 'netPayLabel')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {payrollRun.payslips.map((p) => (
                          <tr key={p.employeeId}>
                            <td className="px-3 py-2 font-mono-num">{p.staffId}</td>
                            <td className="px-3 py-2 lao-name">
                              {lang === 'lo' ? p.employeeNameLo : p.employeeNameEn}
                            </td>
                            <td className="px-3 py-2 text-right tabular-nums">{formatKip(p.grossPay)}</td>
                            <td className="px-3 py-2 text-right tabular-nums">{formatKip(p.employeeSS)}</td>
                            <td className="px-3 py-2 text-right tabular-nums">{formatKip(p.employerSS)}</td>
                            <td className="px-3 py-2 text-right tabular-nums">{formatKip(p.pit)}</td>
                            <td className="px-3 py-2 text-right tabular-nums font-semibold">
                              {formatKip(p.netPay)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      {payrollTotals && (
                        <tfoot className="bg-slate-50 font-bold border-t border-slate-300 text-[#0B2A4A]">
                          <tr>
                            <td className="px-3 py-2" colSpan={2}>
                              {t(lang, 'totalRowLabel')} ({payrollRun.payslips.length})
                            </td>
                            <td className="px-3 py-2 text-right tabular-nums">
                              {formatKip(payrollTotals.gross)}
                            </td>
                            <td className="px-3 py-2 text-right tabular-nums">
                              {formatKip(payrollTotals.empSS)}
                            </td>
                            <td className="px-3 py-2 text-right tabular-nums">
                              {formatKip(payrollTotals.emprSS)}
                            </td>
                            <td className="px-3 py-2 text-right tabular-nums">
                              {formatKip(payrollTotals.pit)}
                            </td>
                            <td className="px-3 py-2 text-right tabular-nums">
                              {formatKip(payrollTotals.net)}
                            </td>
                          </tr>
                        </tfoot>
                      )}
                    </table>
                  </div>
                </div>
              )}

            {/* Confidential Footer (visible on screen preview AND print) */}
            <footer className="print-report-footer border-t border-slate-300 pt-3 mt-6 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>{t(lang, 'confidentialFooter')}</span>
              <span className="font-mono-num">
                {t(lang, 'generatedAtLabel')}: {generatedAt} · {t(lang, 'pageNumberLabel')}
              </span>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
};
