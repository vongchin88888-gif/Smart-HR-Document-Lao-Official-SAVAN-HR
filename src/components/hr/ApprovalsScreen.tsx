import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, RotateCcw, X, XCircle } from 'lucide-react';
import { t } from '../../i18n/dictionary';
import { actOnApproval, listApprovals, ROLE_USER_PROFILE } from '../../services/hr';
import { ApprovalRequest, ApprovalStatus, Language, RequestType, UserRole } from '../../types';
import { formatDateDDMMYYYY } from '../../utils/format';
import {
  DemoStateToolbar,
  EmptyState,
  ErrorState,
  LoadingState,
  NoPermissionState,
  ViewStateMode,
} from '../common/StateViews';
import { ApprovalStatusBadge } from '../common/StatusBadges';

interface ApprovalsScreenProps {
  lang: Language;
  useBE: boolean;
  role: UserRole;
  myRequestsOnly?: boolean;
}

export function getRequestTypeLabel(type: RequestType, lang: Language): string {
  switch (type) {
    case RequestType.LEAVE:
      return t(lang, 'reqTypeLeave');
    case RequestType.OVERTIME:
      return t(lang, 'reqTypeOvertime');
    case RequestType.SALARY_CHANGE:
      return t(lang, 'reqTypeSalaryChange');
    case RequestType.ATTENDANCE_CORRECTION:
      return t(lang, 'reqTypeAttendance');
  }
}

export const ApprovalsScreen: React.FC<ApprovalsScreenProps> = ({
  lang,
  useBE,
  role,
  myRequestsOnly = false,
}) => {
  const [requests, setRequests] = useState<ApprovalRequest[]>([]);
  const [selectedReq, setSelectedReq] = useState<ApprovalRequest | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewStateMode>('normal');
  const [loading, setLoading] = useState(true);

  const canApprove = role === UserRole.MANAGER || role === UserRole.HR_OFFICER;
  const canView = canApprove || (myRequestsOnly && role === UserRole.EMPLOYEE);

  const load = async () => {
    setLoading(true);
    const list = await listApprovals(myRequestsOnly ? UserRole.EMPLOYEE : role);
    setRequests(list);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [role, myRequestsOnly]);

  if (!canView) {
    return <NoPermissionState lang={lang} />;
  }

  const activeUserId = ROLE_USER_PROFILE[role].employeeId;

  const handleAction = async (req: ApprovalRequest, action: 'APPROVE' | 'REJECT' | 'RETURN') => {
    setInlineError(null);
    if (action === 'REJECT' && !rejectReason.trim()) {
      setInlineError(t(lang, 'rejectReasonError'));
      return;
    }
    try {
      const updated = await actOnApproval(req.id, action, role, rejectReason);
      setRequests((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      if (selectedReq?.id === updated.id) setSelectedReq(updated);
      setRejectReason('');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg === 'SELF_APPROVAL_BLOCKED') {
        setInlineError(t(lang, 'selfApprovalError'));
      } else if (msg === 'REJECT_REASON_REQUIRED') {
        setInlineError(t(lang, 'rejectReasonError'));
      } else {
        setInlineError(msg);
      }
    }
  };

  const effectiveMode: ViewStateMode = loading
    ? 'loading'
    : viewMode !== 'normal'
      ? viewMode
      : requests.length === 0
        ? 'empty'
        : 'normal';

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-[#0B2A4A] lao-prose">
          {myRequestsOnly ? t(lang, 'myRequestsHeading') : t(lang, 'approvalsHeading')}
        </h1>
        <DemoStateToolbar lang={lang} mode={viewMode} onChange={setViewMode} />
      </div>

      {inlineError && (
        <div className="bg-red-50 border border-red-200 text-[#C62828] rounded-lg px-4 py-2.5 text-sm lao-prose">
          {inlineError}
        </div>
      )}

      {effectiveMode === 'loading' && <LoadingState lang={lang} />}
      {effectiveMode === 'error' && <ErrorState lang={lang} onRetry={() => setViewMode('normal')} />}
      {effectiveMode === 'empty' && (
        <EmptyState lang={lang} actionLabel={t(lang, 'resetState')} onAction={() => setViewMode('normal')} />
      )}

      {effectiveMode === 'normal' && (
        <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-100">
          {requests.map((req) => {
            const isSelf = req.requesterId === activeUserId;
            return (
              <div
                key={req.id}
                onClick={() => {
                  setSelectedReq(req);
                  setInlineError(null);
                }}
                className="p-4 hover:bg-slate-50 cursor-pointer flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-colors"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-[#0B2A4A]">
                      {getRequestTypeLabel(req.type, lang)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-sm text-slate-800 lao-name">
                      {lang === 'lo' ? req.requesterNameLo : req.requesterNameEn}
                    </span>
                    {req.status === ApprovalStatus.PENDING && canApprove && !myRequestsOnly && (
                      <ApprovalStatusBadge status={req.status} lang={lang} />
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    <span className="tabular-nums">
                      {t(lang, 'colDate')}: {formatDateDDMMYYYY(req.submittedDate, useBE)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-[#B7791F] font-medium tabular-nums">
                      <Clock className="w-3.5 h-3.5" />
                      {t(lang, 'slaHoursLabel')}: {req.slaRemainingHours}h
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="lao-name">
                      {t(lang, 'waitingForLabel')}:{' '}
                      {lang === 'lo' ? req.currentApproverLo : req.currentApproverEn}
                    </span>
                  </div>
                </div>

                <div
                  className="flex flex-wrap items-center gap-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  {req.status === ApprovalStatus.PENDING && canApprove && !myRequestsOnly ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleAction(req, 'APPROVE')}
                        className="px-3 py-1.5 text-xs font-medium rounded-md bg-[#2E9E5B] text-white hover:bg-[#24824a] inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {t(lang, 'btnApprove')}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedReq(req);
                          if (!rejectReason.trim()) {
                            setInlineError(t(lang, 'rejectReasonError'));
                          } else {
                            handleAction(req, 'REJECT');
                          }
                        }}
                        className="px-3 py-1.5 text-xs font-medium rounded-md border border-red-200 text-[#C62828] hover:bg-red-50 inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        {t(lang, 'btnReject')}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAction(req, 'RETURN')}
                        className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        {t(lang, 'btnReturn')}
                      </button>
                      {isSelf && (
                        <span className="text-xs text-[#C62828] font-medium">
                          ({t(lang, 'selfApprovalError')})
                        </span>
                      )}
                    </>
                  ) : (
                    <ApprovalStatusBadge status={req.status} lang={lang} />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Right-side Details Drawer */}
      {selectedReq && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex justify-end">
          <div className="bg-white w-full max-w-md h-full overflow-y-auto p-5 border-l border-slate-200 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-base font-bold text-[#0B2A4A]">{t(lang, 'requestDetailsTitle')}</h2>
              <button
                type="button"
                onClick={() => setSelectedReq(null)}
                className="p-1.5 text-slate-500 hover:text-slate-800"
                aria-label={t(lang, 'close')}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-[#0F7C80]">
                  {getRequestTypeLabel(selectedReq.type, lang)}
                </p>
                <ApprovalStatusBadge status={selectedReq.status} lang={lang} />
              </div>
              <p className="font-medium text-slate-900 lao-name">
                {lang === 'lo' ? selectedReq.requesterNameLo : selectedReq.requesterNameEn}
              </p>
              <p className="text-slate-700 lao-prose bg-slate-50 border border-slate-200 rounded-md p-3">
                {lang === 'lo' ? selectedReq.detailsLo : selectedReq.detailsEn}
              </p>
            </div>

            {selectedReq.status === ApprovalStatus.PENDING && canApprove && !myRequestsOnly && (
              <div className="space-y-3 border-t border-slate-200 pt-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t(lang, 'rejectReasonLabel')}
                  </label>
                  <textarea
                    rows={2}
                    value={rejectReason}
                    onChange={(e) => {
                      setRejectReason(e.target.value);
                      setInlineError(null);
                    }}
                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                  />
                </div>
                {inlineError && <p className="text-xs text-[#C62828]">{inlineError}</p>}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleAction(selectedReq, 'APPROVE')}
                    className="px-3.5 py-2 text-xs font-medium rounded-md bg-[#2E9E5B] text-white"
                  >
                    {t(lang, 'btnApprove')}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAction(selectedReq, 'REJECT')}
                    className="px-3.5 py-2 text-xs font-medium rounded-md bg-[#C62828] text-white"
                  >
                    {t(lang, 'btnReject')}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAction(selectedReq, 'RETURN')}
                    className="px-3.5 py-2 text-xs font-medium rounded-md border border-slate-300 text-slate-700"
                  >
                    {t(lang, 'btnReturn')}
                  </button>
                </div>
              </div>
            )}

            {/* Timeline */}
            <div className="border-t border-slate-200 pt-4 space-y-3">
              <h3 className="text-xs font-semibold text-slate-600">{t(lang, 'timelineHeading')}</h3>
              <ul className="space-y-3">
                {selectedReq.timeline.map((step) => (
                  <li key={step.id} className="text-xs border-l-2 border-[#0F7C80] pl-3 space-y-0.5">
                    <p className="font-mono-num text-slate-500">{step.date}</p>
                    <p className="font-semibold text-slate-900 lao-prose">
                      {lang === 'lo' ? step.statusLabelLo : step.statusLabelEn}
                    </p>
                    <p className="text-slate-600 lao-name">
                      {lang === 'lo' ? step.actorLo : step.actorEn}
                    </p>
                    {step.note && <p className="text-slate-700 italic">{step.note}</p>}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
