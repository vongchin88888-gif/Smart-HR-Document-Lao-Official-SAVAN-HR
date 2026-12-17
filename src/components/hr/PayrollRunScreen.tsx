import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  Lock,
  Play,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { runPayrollEngineTests } from '../../engine/payroll';
import { t } from '../../i18n/dictionary';
import {
  acknowledgePayrollException,
  addReversalLine,
  advancePayrollRunFinalStatus,
  approvePayrollRun,
  confirmCutoffItem,
  getCalcJobState,
  getPayrollRun,
  lockPayrollRun,
  returnPayrollRunToCalculated,
  setPayrollPeriod,
  startBackgroundCalculation,
  submitPayrollRun,
} from '../../services/hr';
import { Language, PayrollRun, PayrollRunStatus, UserRole } from '../../types';
import { downloadCsv, formatKip, formatMonthLabel } from '../../utils/format';
import {
  DemoStateToolbar,
  ErrorState,
  LoadingState,
  NoPermissionState,
  ViewStateMode,
} from '../common/StateViews';

interface PayrollRunScreenProps {
  lang: Language;
  useBE: boolean;
  role: UserRole;
}

type OutputTab = 'payslips' | 'bank' | 'pit' | 'ss';

export const PayrollRunScreen: React.FC<PayrollRunScreenProps> = ({ lang, useBE, role }) => {
  const [run, setRun] = useState<PayrollRun | null>(null);
  const [activeStep, setActiveStep] = useState<number>(1);
  const [calcJob, setCalcJob] = useState(getCalcJobState());
  const [ackReasons, setAckReasons] = useState<Record<string, string>>({});
  const [returnReason, setReturnReason] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [outputTab, setOutputTab] = useState<OutputTab>('payslips');
  const [pdfHintVisible, setPdfHintVisible] = useState(false);
  const [generatedAt, setGeneratedAt] = useState('');
  const [viewMode, setViewMode] = useState<ViewStateMode>('normal');
  const [loading, setLoading] = useState(true);

  const hasPermission = role === UserRole.PAYROLL_OFFICER || role === UserRole.FINANCE;
  const engineTests = runPayrollEngineTests();

  const refreshRun = async () => {
    const latest = await getPayrollRun();
    setRun(latest);
  };

  useEffect(() => {
    (async () => {
      setLoading(true);
      await refreshRun();
      setLoading(false);
    })();
  }, []);

  // Poll background calculation job so user can leave and come back
  useEffect(() => {
    const interval = setInterval(async () => {
      const state = getCalcJobState();
      setCalcJob(state);
      if (state.completed) {
        await refreshRun();
      }
    }, 350);
    return () => clearInterval(interval);
  }, []);

  if (!hasPermission) {
    return <NoPermissionState lang={lang} />;
  }

  const steps = [
    { num: 1, label: t(lang, 'step1Period') },
    { num: 2, label: t(lang, 'step2Cutoff') },
    { num: 3, label: t(lang, 'step3Calculate') },
    { num: 4, label: t(lang, 'step4Exceptions') },
    { num: 5, label: t(lang, 'step5Submit') },
    { num: 6, label: t(lang, 'step6Approve') },
    { num: 7, label: t(lang, 'step7Lock') },
    { num: 8, label: t(lang, 'step8Outputs') },
  ];

  const handleStartCalc = () => {
    setErrorMsg(null);
    const nextState = startBackgroundCalculation(role);
    setCalcJob(nextState);
  };

  const handleAck = async (excId: string) => {
    const reason = ackReasons[excId] || '';
    if (!reason.trim()) {
      setErrorMsg(t(lang, 'acknowledgeReasonPlaceholder'));
      return;
    }
    setErrorMsg(null);
    setRun(await acknowledgePayrollException(excId, reason, role));
  };

  const handleSubmitMaker = async () => {
    try {
      setErrorMsg(null);
      setRun(await submitPayrollRun(role));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error');
    }
  };

  const handleApproveChecker = async () => {
    try {
      setErrorMsg(null);
      setRun(await approvePayrollRun(role));
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      setErrorMsg(msg === 'MAKER_CHECKER_SAME' ? t(lang, 'makerCheckerError') : msg);
    }
  };

  const handleReturnCalc = async () => {
    if (!returnReason.trim()) {
      setErrorMsg(t(lang, 'rejectReasonError'));
      return;
    }
    setErrorMsg(null);
    setRun(await returnPayrollRunToCalculated(role, returnReason));
    setReturnReason('');
  };

  const handleLock = async () => {
    try {
      setErrorMsg(null);
      setRun(await lockPayrollRun(role));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error');
    }
  };

  const handleReversal = async (empId: string) => {
    try {
      setErrorMsg(null);
      setRun(await addReversalLine(empId, role));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error');
    }
  };

  const handleDownloadOutputCsv = (kind: OutputTab) => {
    if (!run) return;
    if (kind === 'payslips') {
      downloadCsv(
        `payroll-payslips-${run.period}.csv`,
        ['Staff ID', 'Name', 'Gross', 'Employee SS', 'PIT', 'Net Pay'],
        run.payslips.map((p) => [
          p.staffId,
          lang === 'lo' ? p.employeeNameLo : p.employeeNameEn,
          p.grossPay,
          p.employeeSS,
          p.pit,
          p.netPay,
        ])
      );
    } else if (kind === 'bank') {
      downloadCsv(
        `bank-transfer-${run.period}.csv`,
        ['Staff ID', 'Account', 'Bank', 'Amount'],
        run.payslips
          .filter((p) => p.netPay > 0 && p.bankAccount)
          .map((p) => [p.staffId, p.bankAccount, p.bankName, p.netPay])
      );
    } else if (kind === 'pit') {
      downloadCsv(
        `pit-report-${run.period}.csv`,
        ['Staff ID', 'Name', 'Gross', 'Employee SS', 'PIT'],
        run.payslips.map((p) => [
          p.staffId,
          lang === 'lo' ? p.employeeNameLo : p.employeeNameEn,
          p.grossPay,
          p.employeeSS,
          p.pit,
        ])
      );
    } else {
      downloadCsv(
        `social-security-${run.period}.csv`,
        ['Staff ID', 'Name', 'Employee SS (5%)', 'Employer SS (6%)', 'Total SS'],
        run.payslips.map((p) => [
          p.staffId,
          lang === 'lo' ? p.employeeNameLo : p.employeeNameEn,
          p.employeeSS,
          p.employerSS,
          p.employeeSS + p.employerSS,
        ])
      );
    }
  };

  const handleExportSummaryCsv = () => {
    if (!run) return;
    downloadCsv(
      `payroll-summary-${run.period}.csv`,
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
      run.payslips.map((p) => [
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
  };

  const handleExportSummaryPdf = () => {
    setGeneratedAt(new Date().toISOString().replace('T', ' ').slice(0, 19));
    setPdfHintVisible(true);
    setTimeout(() => {
      window.print();
    }, 150);
  };

  const effectiveMode: ViewStateMode = loading ? 'loading' : viewMode;
  const payrollTotals = run
    ? run.payslips.reduce(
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
  const allCutoffConfirmed = run?.cutoffItems.every((c) => c.confirmed) ?? false;
  const allExceptionsAcked = run?.exceptions.every((e) => e.acknowledged) ?? true;
  const isLockedOrLater =
    run &&
    (run.status === PayrollRunStatus.LOCKED ||
      run.status === PayrollRunStatus.PAID ||
      run.status === PayrollRunStatus.CLOSED);

  return (
    <div className="space-y-5">
      <div className="no-print space-y-5">
        {/* Mandatory Test Rate Banner */}
        <div className="bg-amber-50 border border-amber-300 rounded-lg px-4 py-2.5 text-xs font-semibold text-[#B7791F] flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{t(lang, 'payrollBannerTestRate')}</span>
        </div>

        {pdfHintVisible && (
          <div className="bg-teal-50 border border-teal-200 text-teal-900 rounded-lg px-4 py-2.5 text-xs">
            {t(lang, 'pdfHint')}
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-[#0B2A4A] lao-prose">{t(lang, 'payrollHeading')}</h1>
            {run && (
              <p className="text-xs text-slate-600 tabular-nums">
                {formatMonthLabel(run.period, lang, useBE)} · {t(lang, 'colStatus')}:{' '}
                <strong className="text-[#0F7C80]">{run.status}</strong>
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {run && (
              <>
                <button
                  type="button"
                  onClick={handleExportSummaryCsv}
                  className="px-3 py-1.5 text-xs font-medium rounded-md bg-[#0F7C80] text-white hover:bg-[#0c6569] inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  {t(lang, 'exportSummaryCsv')}
                </button>
                <button
                  type="button"
                  onClick={handleExportSummaryPdf}
                  className="px-3 py-1.5 text-xs font-medium rounded-md bg-[#0B2A4A] text-white hover:bg-[#09213a] inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <FileText className="w-3.5 h-3.5" />
                  {t(lang, 'exportSummaryPdf')}
                </button>
              </>
            )}
            <DemoStateToolbar lang={lang} mode={viewMode} onChange={setViewMode} />
          </div>
        </div>

      {/* Test Results Panel (4 pure calculation checks) */}
      <section className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#2E9E5B]" />
          <h2 className="text-sm font-semibold text-[#0B2A4A]">{t(lang, 'testResultsPanelTitle')}</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {engineTests.map((tc) => (
            <div
              key={tc.id}
              className={`border rounded-md p-3 text-xs space-y-1 ${
                tc.passed ? 'border-emerald-200 bg-emerald-50/40' : 'border-red-200 bg-red-50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-800 lao-prose">
                  {lang === 'lo' ? tc.titleLo : tc.titleEn}
                </span>
                <span
                  className={`font-bold whitespace-nowrap ${
                    tc.passed ? 'text-[#2E9E5B]' : 'text-[#C62828]'
                  }`}
                >
                  {tc.passed ? t(lang, 'testPass') : t(lang, 'testFail')}
                </span>
              </div>
              <p className="font-mono-num text-[11px] text-slate-600">{tc.actualSummary}</p>
            </div>
          ))}
        </div>
      </section>

      {effectiveMode === 'loading' && <LoadingState lang={lang} />}
      {effectiveMode === 'error' && <ErrorState lang={lang} onRetry={() => setViewMode('normal')} />}

      {effectiveMode === 'normal' && run && (
        <>
          {/* 8-Step Stepper */}
          <div className="bg-white border border-slate-200 rounded-lg p-3 overflow-x-auto">
            <div className="flex items-center gap-1.5 min-w-max">
              {steps.map((s) => (
                <button
                  key={s.num}
                  type="button"
                  onClick={() => setActiveStep(s.num)}
                  className={`px-3 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    activeStep === s.num
                      ? 'bg-[#0F7C80] text-white'
                      : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="font-mono-num mr-1.5">{s.num}.</span>
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {errorMsg && (
            <div className="bg-red-50 border border-red-200 text-[#C62828] rounded-lg px-4 py-2.5 text-sm lao-prose">
              {errorMsg}
            </div>
          )}

          {isLockedOrLater && (
            <div className="bg-slate-100 border border-slate-300 text-slate-800 rounded-lg px-4 py-2.5 text-xs font-medium flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#0B2A4A]" />
              <span>{t(lang, 'lockedNotice')}</span>
            </div>
          )}

          {/* Step Content */}
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            {activeStep === 1 && (
              <div className="space-y-3">
                <p className="text-sm text-slate-700 lao-prose">{t(lang, 'payrollStep1Desc')}</p>
                <div className="max-w-xs">
                  <select
                    disabled={run.status !== PayrollRunStatus.DRAFT}
                    value={run.period}
                    onChange={async (e) => setRun(await setPayrollPeriod(e.target.value))}
                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm bg-white"
                  >
                    <option value="2026-11">{formatMonthLabel('2026-11', lang, useBE)}</option>
                    <option value="2026-12">{formatMonthLabel('2026-12', lang, useBE)}</option>
                    <option value="2027-01">{formatMonthLabel('2027-01', lang, useBE)}</option>
                  </select>
                </div>
              </div>
            )}

            {activeStep === 2 && (
              <div className="space-y-3">
                <p className="text-sm text-slate-700 lao-prose">{t(lang, 'payrollStep2Desc')}</p>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-md">
                  {run.cutoffItems.map((item) => (
                    <div
                      key={item.id}
                      className={`p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                        !item.confirmed && item.blocking ? 'bg-amber-50/70' : ''
                      }`}
                    >
                      <span className="text-sm text-slate-800 lao-prose">
                        {lang === 'lo' ? item.labelLo : item.labelEn}
                      </span>
                      {item.confirmed ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#2E9E5B] whitespace-nowrap">
                          <CheckCircle2 className="w-4 h-4" />
                          {t(lang, 'confirm')}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={async () => setRun(await confirmCutoffItem(item.id))}
                          className="px-3 py-1.5 text-xs font-medium rounded bg-[#B7791F] text-white hover:bg-[#975A16] whitespace-nowrap"
                        >
                          {t(lang, 'confirmCutoffBtn')}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeStep === 3 && (
              <div className="space-y-4">
                <p className="text-sm text-slate-700 lao-prose">{t(lang, 'payrollStep3Desc')}</p>
                <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                  <div
                    className="bg-[#0F7C80] h-3 transition-all duration-300"
                    style={{ width: `${calcJob.progress}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span className="tabular-nums">{calcJob.progress}%</span>
                  <span>
                    {calcJob.running ? t(lang, 'loadingText') : run.status}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={
                    calcJob.running ||
                    !allCutoffConfirmed ||
                    (run.status !== PayrollRunStatus.DRAFT && run.status !== PayrollRunStatus.CALCULATED)
                  }
                  onClick={handleStartCalc}
                  className="px-4 py-2 text-xs font-semibold rounded-md bg-[#0F7C80] text-white hover:bg-[#0c6569] disabled:opacity-45 inline-flex items-center gap-1.5"
                >
                  <Play className="w-3.5 h-3.5" />
                  {t(lang, 'startCalculateBtn')}
                </button>
              </div>
            )}

            {activeStep === 4 && (
              <div className="space-y-3">
                <p className="text-sm text-slate-700 lao-prose">{t(lang, 'payrollStep4Desc')}</p>
                {run.exceptions.length === 0 ? (
                  <p className="text-sm text-[#2E9E5B]">{t(lang, 'emptyText')}</p>
                ) : (
                  <div className="space-y-3">
                    {run.exceptions.map((exc) => (
                      <div
                        key={exc.id}
                        className="border border-amber-200 bg-amber-50/40 rounded-md p-3.5 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-[#0B2A4A] lao-name">
                            {lang === 'lo' ? exc.employeeNameLo : exc.employeeNameEn}
                          </span>
                          <span className="font-mono-num text-xs font-semibold text-[#B7791F]">
                            {exc.code}
                          </span>
                        </div>
                        <p className="text-xs text-slate-700 lao-prose">
                          {lang === 'lo' ? exc.messageLo : exc.messageEn}
                        </p>
                        {exc.acknowledged ? (
                          <p className="text-xs font-medium text-[#2E9E5B]">
                            ✓ {exc.reason}
                          </p>
                        ) : (
                          <div className="flex flex-wrap gap-2">
                            <input
                              type="text"
                              value={ackReasons[exc.id] || ''}
                              onChange={(e) =>
                                setAckReasons((prev) => ({ ...prev, [exc.id]: e.target.value }))
                              }
                              placeholder={t(lang, 'acknowledgeReasonPlaceholder')}
                              className="flex-1 min-w-[200px] border border-slate-300 rounded px-2.5 py-1.5 text-xs bg-white"
                            />
                            <button
                              type="button"
                              onClick={() => handleAck(exc.id)}
                              className="px-3 py-1.5 text-xs font-medium rounded bg-[#0F7C80] text-white"
                            >
                              {t(lang, 'acknowledgeBtn')}
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeStep === 5 && (
              <div className="space-y-4">
                <p className="text-sm text-slate-700 lao-prose">{t(lang, 'payrollStep5Desc')}</p>
                <button
                  type="button"
                  disabled={
                    run.status !== PayrollRunStatus.CALCULATED ||
                    !allExceptionsAcked ||
                    calcJob.running
                  }
                  onClick={handleSubmitMaker}
                  className="px-4 py-2 text-xs font-semibold rounded-md bg-[#0F7C80] text-white disabled:opacity-45"
                >
                  {t(lang, 'submitMakerBtn')}
                </button>
              </div>
            )}

            {activeStep === 6 && (
              <div className="space-y-4">
                <p className="text-sm text-slate-700 lao-prose">{t(lang, 'payrollStep6Desc')}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={run.status !== PayrollRunStatus.REVIEW || calcJob.running}
                    onClick={handleApproveChecker}
                    className="px-4 py-2 text-xs font-semibold rounded-md bg-[#2E9E5B] text-white disabled:opacity-45"
                  >
                    {t(lang, 'approveCheckerBtn')}
                  </button>
                </div>
                {run.status === PayrollRunStatus.REVIEW && (
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                    <input
                      type="text"
                      value={returnReason}
                      onChange={(e) => setReturnReason(e.target.value)}
                      placeholder={t(lang, 'rejectReasonLabel')}
                      className="flex-1 min-w-[200px] border border-slate-300 rounded px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={handleReturnCalc}
                      className="px-3.5 py-1.5 text-xs font-medium rounded border border-slate-300 text-slate-700 inline-flex items-center gap-1"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      {t(lang, 'returnToCalcBtn')}
                    </button>
                  </div>
                )}
              </div>
            )}

            {activeStep === 7 && (
              <div className="space-y-4">
                <p className="text-sm text-slate-700 lao-prose">{t(lang, 'payrollStep7Desc')}</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={run.status !== PayrollRunStatus.APPROVED || calcJob.running}
                    onClick={handleLock}
                    className="px-4 py-2 text-xs font-semibold rounded-md bg-[#0B2A4A] text-white disabled:opacity-45 inline-flex items-center gap-1.5"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    {t(lang, 'lockRunBtn')}
                  </button>
                  <button
                    type="button"
                    disabled={run.status !== PayrollRunStatus.LOCKED}
                    onClick={async () =>
                      setRun(await advancePayrollRunFinalStatus(PayrollRunStatus.PAID, role))
                    }
                    className="px-3.5 py-2 text-xs font-medium rounded-md border border-[#0F7C80] text-[#0F7C80] disabled:opacity-45"
                  >
                    {t(lang, 'markPaidBtn')}
                  </button>
                  <button
                    type="button"
                    disabled={run.status !== PayrollRunStatus.PAID}
                    onClick={async () =>
                      setRun(await advancePayrollRunFinalStatus(PayrollRunStatus.CLOSED, role))
                    }
                    className="px-3.5 py-2 text-xs font-medium rounded-md border border-slate-300 text-slate-700 disabled:opacity-45"
                  >
                    {t(lang, 'closeRunBtn')}
                  </button>
                </div>

                {/* Locked lines table with Reversal button */}
                <div className="overflow-x-auto border border-slate-200 rounded-md">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="px-3 py-2">{t(lang, 'colStaffId')}</th>
                        <th className="px-3 py-2">{t(lang, 'colName')}</th>
                        <th className="px-3 py-2 text-right">{t(lang, 'grossPayLabel')}</th>
                        <th className="px-3 py-2 text-right">{t(lang, 'netPayLabel')}</th>
                        <th className="px-3 py-2 text-right">{t(lang, 'actions')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {run.payslips.map((p) => (
                        <tr key={p.employeeId}>
                          <td className="px-3 py-2 font-mono-num">{p.staffId}</td>
                          <td className="px-3 py-2 lao-name">
                            {lang === 'lo' ? p.employeeNameLo : p.employeeNameEn}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums">{formatKip(p.grossPay)}</td>
                          <td className="px-3 py-2 text-right tabular-nums font-semibold">
                            {formatKip(p.netPay)}
                          </td>
                          <td className="px-3 py-2 text-right">
                            {isLockedOrLater && !p.isReversal && (
                              <button
                                type="button"
                                onClick={() => handleReversal(p.employeeId)}
                                className="text-[#B7791F] hover:underline font-medium"
                              >
                                {t(lang, 'reversalButton')}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeStep === 8 && (
              <div className="space-y-4">
                <p className="text-sm text-slate-700 lao-prose">{t(lang, 'payrollStep8Desc')}</p>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
                  <div className="flex flex-wrap gap-1">
                    {(
                      [
                        ['payslips', t(lang, 'payslipsListTab')],
                        ['bank', t(lang, 'bankFileTab')],
                        ['pit', t(lang, 'pitReportTab')],
                        ['ss', t(lang, 'ssReportTab')],
                      ] as Array<[OutputTab, string]>
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setOutputTab(id)}
                        className={`px-3 py-1.5 text-xs font-medium rounded ${
                          outputTab === id
                            ? 'bg-[#0F7C80] text-white'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleDownloadOutputCsv(outputTab)}
                      className="px-3 py-1.5 text-xs font-medium rounded bg-[#0F7C80] text-white hover:bg-[#0c6569] inline-flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      {t(lang, 'exportCsv')}
                    </button>
                    <button
                      type="button"
                      onClick={handleExportSummaryPdf}
                      className="px-3 py-1.5 text-xs font-medium rounded bg-[#0B2A4A] text-white hover:bg-[#09213a] inline-flex items-center gap-1.5"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      {t(lang, 'exportPdf')}
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto border border-slate-200 rounded-md">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="px-3 py-2">{t(lang, 'colStaffId')}</th>
                        <th className="px-3 py-2">{t(lang, 'colName')}</th>
                        {outputTab === 'bank' && <th className="px-3 py-2">{t(lang, 'colAccount')}</th>}
                        {outputTab !== 'bank' && (
                          <th className="px-3 py-2 text-right">{t(lang, 'grossPayLabel')}</th>
                        )}
                        {outputTab === 'ss' && (
                          <>
                            <th className="px-3 py-2 text-right">{t(lang, 'colEmpSS5')}</th>
                            <th className="px-3 py-2 text-right">{t(lang, 'colEmprSS6')}</th>
                          </>
                        )}
                        {outputTab === 'pit' && (
                          <th className="px-3 py-2 text-right">{t(lang, 'pitLabel')}</th>
                        )}
                        {(outputTab === 'payslips' || outputTab === 'bank') && (
                          <th className="px-3 py-2 text-right">{t(lang, 'netPayLabel')}</th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {run.payslips.map((p) => (
                        <tr key={p.employeeId}>
                          <td className="px-3 py-2 font-mono-num">{p.staffId}</td>
                          <td className="px-3 py-2 lao-name">
                            {lang === 'lo' ? p.employeeNameLo : p.employeeNameEn}
                          </td>
                          {outputTab === 'bank' && (
                            <td className="px-3 py-2 font-mono-num">
                              {p.bankAccount ? `${p.bankName} · ${p.bankAccount}` : '—'}
                            </td>
                          )}
                          {outputTab !== 'bank' && (
                            <td className="px-3 py-2 text-right tabular-nums">
                              {formatKip(p.grossPay)}
                            </td>
                          )}
                          {outputTab === 'ss' && (
                            <>
                              <td className="px-3 py-2 text-right tabular-nums">
                                {formatKip(p.employeeSS)}
                              </td>
                              <td className="px-3 py-2 text-right tabular-nums">
                                {formatKip(p.employerSS)}
                              </td>
                            </>
                          )}
                          {outputTab === 'pit' && (
                            <td className="px-3 py-2 text-right tabular-nums">{formatKip(p.pit)}</td>
                          )}
                          {(outputTab === 'payslips' || outputTab === 'bank') && (
                            <td className="px-3 py-2 text-right tabular-nums font-semibold">
                              {formatKip(p.netPay)}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* Audit List with Idempotency Keys */}
          <section className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
            <h2 className="text-sm font-semibold text-[#0B2A4A]">{t(lang, 'auditTrailTitle')}</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-2">{t(lang, 'colTime')}</th>
                    <th className="px-3 py-2">{t(lang, 'colActor')}</th>
                    <th className="px-3 py-2">{t(lang, 'colAction')}</th>
                    <th className="px-3 py-2">{t(lang, 'colIdempotency')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {run.auditLog.map((a) => (
                    <tr key={a.id}>
                      <td className="px-3 py-2 font-mono-num whitespace-nowrap text-slate-500">
                        {a.timestamp}
                      </td>
                      <td className="px-3 py-2 lao-name">{lang === 'lo' ? a.actorLo : a.actorEn}</td>
                      <td className="px-3 py-2 lao-prose">{lang === 'lo' ? a.actionLo : a.actionEn}</td>
                      <td className="px-3 py-2 font-mono-num text-slate-500 whitespace-nowrap">
                        {a.idempotencyKey}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
      </div>

      {/* Printable Payroll Summary Table (for PDF / Print export) */}
      {run && (
        <div className="hidden print:block print-only-container print-report-page bg-white p-6 space-y-4">
          <div className="border-b border-slate-300 pb-3 flex items-end justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-[#0F7C80]">{t(lang, 'companyNameSample')}</p>
              <h2 className="text-lg font-bold text-[#0B2A4A] lao-prose">
                {t(lang, 'payrollSummaryTitle')} · {formatMonthLabel(run.period, lang, useBE)}
              </h2>
              <p className="text-xs font-semibold text-[#B7791F] mt-0.5">
                {t(lang, 'payrollBannerTestRate')}
              </p>
            </div>
            <p className="text-xs font-mono-num text-slate-500">
              {t(lang, 'colStatus')}: {run.status}
            </p>
          </div>

          <table className="w-full text-xs text-left border border-slate-300">
            <thead className="bg-slate-100 text-slate-700">
              <tr>
                <th className="px-2.5 py-2 border-b">{t(lang, 'colStaffId')}</th>
                <th className="px-2.5 py-2 border-b">{t(lang, 'colName')}</th>
                <th className="px-2.5 py-2 border-b">{t(lang, 'colDepartment')}</th>
                <th className="px-2.5 py-2 border-b text-right">{t(lang, 'grossPayLabel')}</th>
                <th className="px-2.5 py-2 border-b text-right">{t(lang, 'colEmpSS5')}</th>
                <th className="px-2.5 py-2 border-b text-right">{t(lang, 'colEmprSS6')}</th>
                <th className="px-2.5 py-2 border-b text-right">{t(lang, 'pitLabel')}</th>
                <th className="px-2.5 py-2 border-b text-right">{t(lang, 'netPayLabel')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {run.payslips.map((p) => (
                <tr key={p.employeeId}>
                  <td className="px-2.5 py-1.5 font-mono-num">{p.staffId}</td>
                  <td className="px-2.5 py-1.5 lao-name">
                    {lang === 'lo' ? p.employeeNameLo : p.employeeNameEn}
                  </td>
                  <td className="px-2.5 py-1.5">
                    {lang === 'lo' ? p.departmentLo : p.departmentEn}
                  </td>
                  <td className="px-2.5 py-1.5 text-right tabular-nums">{formatKip(p.grossPay)}</td>
                  <td className="px-2.5 py-1.5 text-right tabular-nums">{formatKip(p.employeeSS)}</td>
                  <td className="px-2.5 py-1.5 text-right tabular-nums">{formatKip(p.employerSS)}</td>
                  <td className="px-2.5 py-1.5 text-right tabular-nums">{formatKip(p.pit)}</td>
                  <td className="px-2.5 py-1.5 text-right tabular-nums font-semibold">
                    {formatKip(p.netPay)}
                  </td>
                </tr>
              ))}
            </tbody>
            {payrollTotals && (
              <tfoot className="bg-slate-100 font-bold border-t border-slate-400">
                <tr>
                  <td className="px-2.5 py-2" colSpan={3}>
                    {t(lang, 'totalRowLabel')} ({run.payslips.length})
                  </td>
                  <td className="px-2.5 py-2 text-right tabular-nums">
                    {formatKip(payrollTotals.gross)}
                  </td>
                  <td className="px-2.5 py-2 text-right tabular-nums">
                    {formatKip(payrollTotals.empSS)}
                  </td>
                  <td className="px-2.5 py-2 text-right tabular-nums">
                    {formatKip(payrollTotals.emprSS)}
                  </td>
                  <td className="px-2.5 py-2 text-right tabular-nums">
                    {formatKip(payrollTotals.pit)}
                  </td>
                  <td className="px-2.5 py-2 text-right tabular-nums">
                    {formatKip(payrollTotals.net)}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>

          <footer className="print-report-footer border-t border-slate-300 pt-3 mt-6 flex items-center justify-between text-xs text-slate-500">
            <span>{t(lang, 'confidentialFooter')}</span>
            <span className="font-mono-num">
              {t(lang, 'generatedAtLabel')}: {generatedAt || new Date().toISOString().replace('T', ' ').slice(0, 19)} · {t(lang, 'pageNumberLabel')}
            </span>
          </footer>
        </div>
      )}
    </div>
  );
};
