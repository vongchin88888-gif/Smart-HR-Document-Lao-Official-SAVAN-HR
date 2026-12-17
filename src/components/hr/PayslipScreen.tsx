import React, { useEffect, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { t } from '../../i18n/dictionary';
import { getSampleEmployeePayslip } from '../../services/hr';
import { CalculatedPayslip, Language } from '../../types';
import { formatKip, formatMonthLabel, getInitials } from '../../utils/format';
import { DemoStateToolbar, ErrorState, LoadingState, ViewStateMode } from '../common/StateViews';

interface PayslipScreenProps {
  lang: Language;
  useBE: boolean;
}

export const PayslipScreen: React.FC<PayslipScreenProps> = ({ lang, useBE }) => {
  const [payslip, setPayslip] = useState<CalculatedPayslip | null>(null);
  const [pdfHint, setPdfHint] = useState(false);
  const [viewMode, setViewMode] = useState<ViewStateMode>('normal');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      setPayslip(await getSampleEmployeePayslip());
      setLoading(false);
    })();
  }, []);

  const handlePrint = () => {
    setPdfHint(false);
    window.print();
  };

  const handleDownloadPdf = () => {
    setPdfHint(true);
    setTimeout(() => window.print(), 150);
  };

  const effectiveMode: ViewStateMode = loading ? 'loading' : viewMode;

  const earnings = payslip?.lines.filter((l) => l.category === 'EARNING') || [];
  const deductions = payslip?.lines.filter((l) => l.category === 'DEDUCTION') || [];

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-[#0B2A4A] lao-prose">{t(lang, 'payslipHeading')}</h1>
        <div className="flex flex-wrap items-center gap-2">
          <DemoStateToolbar lang={lang} mode={viewMode} onChange={setViewMode} />
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="px-3.5 py-2 text-xs font-medium rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            {lang === 'lo' ? 'ດາວໂຫຼດ PDF · Download PDF' : 'Download PDF'}
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="px-3.5 py-2 text-xs font-medium rounded-md bg-[#0B2A4A] text-white hover:bg-[#081f38] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            {lang === 'lo' ? 'ພິມ · Print' : 'Print'}
          </button>
        </div>
      </div>

      {pdfHint && (
        <div className="no-print bg-teal-50 border border-teal-200 text-teal-900 rounded-lg px-4 py-2 text-xs">
          {t(lang, 'pdfHint')}
        </div>
      )}

      {effectiveMode === 'loading' && <LoadingState lang={lang} />}
      {effectiveMode === 'error' && <ErrorState lang={lang} onRetry={() => setViewMode('normal')} />}

      {effectiveMode === 'normal' && payslip && (
        <div className="print-only-container print-payslip-page bg-white border border-slate-200 rounded-lg overflow-hidden max-w-4xl mx-auto">
          {/* Test Data Banner */}
          <div className="bg-amber-50 border-b border-amber-200 px-5 py-2.5 text-xs font-semibold text-[#B7791F] text-center">
            {t(lang, 'testDataBanner')}
          </div>

          <div className="p-5 sm:p-7 space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-[#0F7C80] text-white font-bold flex items-center justify-center shrink-0">
                  {getInitials(payslip.employeeNameEn)}
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#0F7C80]">{t(lang, 'companyNameSample')}</p>
                  <h2 className="text-lg font-bold text-[#0B2A4A] lao-name">
                    {lang === 'lo' ? payslip.employeeNameLo : payslip.employeeNameEn}
                  </h2>
                  <p className="text-xs text-slate-600">
                    <span className="font-mono-num">{payslip.staffId}</span> ·{' '}
                    {lang === 'lo' ? payslip.positionLo : payslip.positionEn} ·{' '}
                    {lang === 'lo' ? payslip.departmentLo : payslip.departmentEn}
                  </p>
                </div>
              </div>
              <div className="sm:text-right">
                <p className="text-xs text-slate-500">{t(lang, 'payPeriodLabel')}</p>
                <p className="text-sm font-bold text-[#0B2A4A] tabular-nums">
                  {formatMonthLabel('2026-12', lang, useBE)}
                </p>
              </div>
            </div>

            {/* Two columns on desktop, single column on mobile */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Earnings */}
              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200">
                  <h3 className="text-sm font-semibold text-[#0B2A4A]">
                    {t(lang, 'earningsSection')}
                  </h3>
                </div>
                <div className="p-4 space-y-2.5 text-sm">
                  {earnings.map((line) => (
                    <div key={line.code} className="flex items-center justify-between gap-2">
                      <span className="text-slate-700 lao-prose">
                        {lang === 'lo' ? line.labelLo : line.labelEn}
                      </span>
                      <span className="font-medium text-slate-900 tabular-nums whitespace-nowrap">
                        {formatKip(line.amount)}
                      </span>
                    </div>
                  ))}
                  <div className="pt-2.5 border-t border-slate-200 flex items-center justify-between font-bold text-[#0B2A4A]">
                    <span>{t(lang, 'grossPayLabel')}</span>
                    <span className="tabular-nums">{formatKip(payslip.grossPay)}</span>
                  </div>
                </div>
              </div>

              {/* Deductions (amber or slate only, NO RED!) */}
              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200">
                  <h3 className="text-sm font-semibold text-slate-800">
                    {t(lang, 'deductionsSection')}
                  </h3>
                </div>
                <div className="p-4 space-y-2.5 text-sm">
                  {deductions.map((line) => (
                    <div key={line.code} className="flex items-center justify-between gap-2">
                      <span className="text-slate-700 lao-prose">
                        {lang === 'lo' ? line.labelLo : line.labelEn}
                      </span>
                      <span className="font-medium text-[#B7791F] tabular-nums whitespace-nowrap">
                        {formatKip(line.amount)}
                      </span>
                    </div>
                  ))}
                  <div className="pt-2.5 border-t border-slate-200 flex items-center justify-between font-bold text-slate-800">
                    <span>{t(lang, 'totalDeductionsLabel')}</span>
                    <span className="text-[#B7791F] tabular-nums">{formatKip(payslip.totalDeductions)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Highlighted Gold Net Pay Box */}
            <div className="bg-amber-50 border border-amber-300 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="text-base font-bold text-[#0B2A4A] lao-prose">
                {t(lang, 'netPayLabel')}
              </span>
              <span className="text-2xl font-bold text-[#975A16] tabular-nums">
                {formatKip(payslip.netPay)}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
