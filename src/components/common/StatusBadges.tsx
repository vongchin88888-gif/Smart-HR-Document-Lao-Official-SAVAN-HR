import React from 'react';
import { Ban, CheckCircle2, Clock, FileCheck2, FileEdit, RotateCcw, XCircle } from 'lucide-react';
import { t } from '../../i18n/dictionary';
import { ApprovalStatus, DocumentStatus, Language } from '../../types';

interface PulseDotProps {
  dotClass: string;
  pingClass?: string;
  animate?: 'ping' | 'pulse' | 'none';
}

const StatusDot: React.FC<PulseDotProps> = ({ dotClass, pingClass, animate = 'none' }) => {
  if (animate === 'ping' && pingClass) {
    return (
      <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
        <span
          className={`motion-safe:animate-ping absolute inline-flex h-full w-full rounded-full opacity-70 ${pingClass}`}
        />
        <span className={`relative inline-flex rounded-full h-2 w-2 ${dotClass}`} />
      </span>
    );
  }

  return (
    <span
      className={`inline-block h-2 w-2 rounded-full shrink-0 ${dotClass} ${
        animate === 'pulse' ? 'motion-safe:animate-pulse' : ''
      }`}
      aria-hidden="true"
    />
  );
};

interface DocumentStatusBadgeProps {
  status: DocumentStatus;
  lang: Language;
}

export const DocumentStatusBadge: React.FC<DocumentStatusBadgeProps> = ({ status, lang }) => {
  switch (status) {
    case DocumentStatus.DRAFT:
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border border-amber-200 bg-amber-50/80 text-xs font-medium text-[#975A16] whitespace-nowrap">
          <StatusDot dotClass="bg-[#B7791F]" animate="none" />
          <FileEdit className="w-3 h-3 shrink-0" />
          <span>{t(lang, 'statusDraft')}</span>
        </span>
      );
    case DocumentStatus.IN_REVIEW:
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border border-teal-200 bg-teal-50 text-xs font-medium text-[#0F7C80] whitespace-nowrap">
          <StatusDot dotClass="bg-[#0F7C80]" pingClass="bg-[#0F7C80]" animate="ping" />
          <span>{t(lang, 'statusInReview')}</span>
        </span>
      );
    case DocumentStatus.ISSUED:
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border border-emerald-200 bg-emerald-50 text-xs font-medium text-[#227D46] whitespace-nowrap">
          <StatusDot dotClass="bg-[#2E9E5B]" animate="none" />
          <FileCheck2 className="w-3.5 h-3.5 shrink-0" />
          <span>{t(lang, 'statusIssued')}</span>
        </span>
      );
    case DocumentStatus.CANCELLED:
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border border-red-200 bg-red-50 text-xs font-medium text-[#C62828] whitespace-nowrap">
          <StatusDot dotClass="bg-[#C62828]" animate="none" />
          <Ban className="w-3 h-3 shrink-0" />
          <span>{t(lang, 'statusCancelled')}</span>
        </span>
      );
  }
};

interface ApprovalStatusBadgeProps {
  status: ApprovalStatus;
  lang: Language;
}

export const ApprovalStatusBadge: React.FC<ApprovalStatusBadgeProps> = ({ status, lang }) => {
  switch (status) {
    case ApprovalStatus.PENDING:
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border border-amber-200 bg-amber-50 text-xs font-medium text-[#975A16] whitespace-nowrap">
          <StatusDot dotClass="bg-[#B7791F]" pingClass="bg-[#B7791F]" animate="ping" />
          <Clock className="w-3 h-3 shrink-0" />
          <span>{t(lang, 'approvalStatusPending')}</span>
        </span>
      );
    case ApprovalStatus.APPROVED:
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border border-emerald-200 bg-emerald-50 text-xs font-medium text-[#227D46] whitespace-nowrap">
          <StatusDot dotClass="bg-[#2E9E5B]" animate="none" />
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>{t(lang, 'approvalStatusApproved')}</span>
        </span>
      );
    case ApprovalStatus.REJECTED:
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border border-red-200 bg-red-50 text-xs font-medium text-[#C62828] whitespace-nowrap">
          <StatusDot dotClass="bg-[#C62828]" animate="none" />
          <XCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{t(lang, 'approvalStatusRejected')}</span>
        </span>
      );
    case ApprovalStatus.RETURNED:
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border border-teal-200 bg-teal-50 text-xs font-medium text-[#0F7C80] whitespace-nowrap">
          <StatusDot dotClass="bg-[#0F7C80]" animate="pulse" />
          <RotateCcw className="w-3 h-3 shrink-0" />
          <span>{t(lang, 'approvalStatusReturned')}</span>
        </span>
      );
  }
};
