import React, { useEffect, useState } from 'react';
import {
  Award,
  BarChart3,
  Bell,
  BookOpenCheck,
  ClipboardList,
  FileText,
  Mail,
  Scale,
} from 'lucide-react';
import { DocumentStatusBadge } from '../common/StatusBadges';
import { t } from '../../i18n/dictionary';
import {
  DocumentStatus,
  DocumentTemplate,
  DocumentType,
  Language,
  OfficialDocument,
} from '../../types';
import {
  DocumentsDashboardData,
  getDashboard,
  getDocumentDisplaySubject,
  listTemplates,
} from '../../services/documents';
import { formatDateDDMMYYYY } from '../../utils/format';
import {
  DemoStateToolbar,
  EmptyState,
  ErrorState,
  LoadingState,
  ViewStateMode,
} from '../common/StateViews';

interface DocumentsDashboardProps {
  lang: Language;
  useBE: boolean;
  onCreateDraft: (type: DocumentType) => void;
  onOpenDocument: (docId: string) => void;
  onOpenRegisterWithStatus: (status: DocumentStatus) => void;
  onOpenHrPolicies?: () => void;
}

const TYPE_ICONS: Record<DocumentType, React.ReactNode> = {
  [DocumentType.LETTER]: <FileText className="w-5 h-5" />,
  [DocumentType.INVITATION]: <Mail className="w-5 h-5" />,
  [DocumentType.NOTICE]: <Bell className="w-5 h-5" />,
  [DocumentType.DECISION]: <Scale className="w-5 h-5" />,
  [DocumentType.CERTIFICATE]: <Award className="w-5 h-5" />,
  [DocumentType.REPORT]: <BarChart3 className="w-5 h-5" />,
  [DocumentType.MINUTES]: <ClipboardList className="w-5 h-5" />,
  [DocumentType.HR_POLICY]: <BookOpenCheck className="w-5 h-5" />,
};

export function renderStatusBadge(status: DocumentStatus, lang: Language): React.ReactNode {
  return <DocumentStatusBadge status={status} lang={lang} />;
}

export function getDocTypeLabel(type: DocumentType, lang: Language): string {
  switch (type) {
    case DocumentType.LETTER:
      return t(lang, 'docTypeLetter');
    case DocumentType.INVITATION:
      return t(lang, 'docTypeInvitation');
    case DocumentType.NOTICE:
      return t(lang, 'docTypeNotice');
    case DocumentType.DECISION:
      return t(lang, 'docTypeDecision');
    case DocumentType.CERTIFICATE:
      return t(lang, 'docTypeCertificate');
    case DocumentType.REPORT:
      return t(lang, 'docTypeReport');
    case DocumentType.MINUTES:
      return t(lang, 'docTypeMinutes');
    case DocumentType.HR_POLICY:
      return t(lang, 'docTypeHrPolicy');
  }
}

export const DocumentsDashboard: React.FC<DocumentsDashboardProps> = ({
  lang,
  useBE,
  onCreateDraft,
  onOpenDocument,
  onOpenRegisterWithStatus,
  onOpenHrPolicies,
}) => {
  const [data, setData] = useState<DocumentsDashboardData | null>(null);
  const [templates, setTemplates] = useState<DocumentTemplate[]>([]);
  const [viewMode, setViewMode] = useState<ViewStateMode>('normal');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const [dash, tpls] = await Promise.all([getDashboard(), listTemplates()]);
    setData(dash);
    setTemplates(tpls);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const effectiveMode: ViewStateMode = loading ? 'loading' : viewMode;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0B2A4A] lao-prose">
            {t(lang, 'navDashboard')} · {t(lang, 'navDashboardSub')}
          </h1>
          <p className="text-sm text-slate-500 lao-prose">
            {t(lang, 'moduleDocuments')} · {t(lang, 'moduleDocumentsSub')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onOpenHrPolicies && (
            <button
              type="button"
              onClick={onOpenHrPolicies}
              className="px-3.5 py-2 text-xs font-semibold rounded-md bg-[#0F7C80]/10 text-[#0F7C80] border border-[#0F7C80]/30 hover:bg-[#0F7C80]/15 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <BookOpenCheck className="w-4 h-4" />
              {t(lang, 'hrPolicyQuickOpen')}
            </button>
          )}
          <DemoStateToolbar lang={lang} mode={viewMode} onChange={setViewMode} />
        </div>
      </div>

      {effectiveMode === 'loading' && <LoadingState lang={lang} />}
      {effectiveMode === 'error' && <ErrorState lang={lang} onRetry={() => setViewMode('normal')} />}
      {effectiveMode === 'empty' && (
        <EmptyState
          lang={lang}
          actionLabel={t(lang, 'createDraftAction')}
          onAction={() => onCreateDraft(DocumentType.LETTER)}
        />
      )}

      {effectiveMode === 'normal' && data && (
        <>
          {/* Four KPI Cards */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <button
              type="button"
              onClick={() => onOpenRegisterWithStatus(DocumentStatus.DRAFT)}
              className="text-left bg-white border border-slate-200 rounded-lg p-4 hover:border-[#B7791F] transition-colors focus-visible:outline-2 focus-visible:outline-[#0F7C80]"
            >
              <p className="text-xs font-medium text-slate-500 lao-prose flex items-center gap-1.5">
                <span className="inline-block w-2 h-2 rounded-full bg-[#B7791F]" aria-hidden="true" />
                <span>{t(lang, 'kpiDrafts')}</span>
              </p>
              <p className="mt-2 text-2xl font-bold text-[#B7791F] tabular-nums">
                {data.kpis.drafts}
              </p>
            </button>
            <button
              type="button"
              onClick={() => onOpenRegisterWithStatus(DocumentStatus.IN_REVIEW)}
              className="text-left bg-white border border-slate-200 rounded-lg p-4 hover:border-[#0F7C80] transition-colors focus-visible:outline-2 focus-visible:outline-[#0F7C80]"
            >
              <p className="text-xs font-medium text-slate-500 lao-prose flex items-center gap-1.5">
                <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                  {data.kpis.inReview > 0 && (
                    <span className="motion-safe:animate-ping absolute inline-flex h-full w-full rounded-full bg-[#0F7C80] opacity-70" />
                  )}
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#0F7C80]" />
                </span>
                <span>{t(lang, 'kpiInReview')}</span>
              </p>
              <p className="mt-2 text-2xl font-bold text-[#0F7C80] tabular-nums">
                {data.kpis.inReview}
              </p>
            </button>
            <button
              type="button"
              onClick={() => onOpenRegisterWithStatus(DocumentStatus.ISSUED)}
              className="text-left bg-white border border-slate-200 rounded-lg p-4 hover:border-[#2E9E5B] transition-colors focus-visible:outline-2 focus-visible:outline-[#0F7C80]"
            >
              <p className="text-xs font-medium text-slate-500 lao-prose flex items-center gap-1.5">
                <span className="inline-block w-2 h-2 rounded-full bg-[#2E9E5B]" aria-hidden="true" />
                <span>{t(lang, 'kpiIssuedMonth')}</span>
              </p>
              <p className="mt-2 text-2xl font-bold text-[#2E9E5B] tabular-nums">
                {data.kpis.issuedThisMonth}
              </p>
            </button>
            <button
              type="button"
              onClick={() => onOpenRegisterWithStatus(DocumentStatus.CANCELLED)}
              className="text-left bg-white border border-slate-200 rounded-lg p-4 hover:border-[#C62828] transition-colors focus-visible:outline-2 focus-visible:outline-[#0F7C80]"
            >
              <p className="text-xs font-medium text-slate-500 lao-prose flex items-center gap-1.5">
                <span className="inline-block w-2 h-2 rounded-full bg-[#C62828]" aria-hidden="true" />
                <span>{t(lang, 'kpiCancelled')}</span>
              </p>
              <p className="mt-2 text-2xl font-bold text-[#C62828] tabular-nums">
                {data.kpis.cancelled}
              </p>
            </button>
          </section>

          {/* New Document Grid */}
          <section className="space-y-3">
            <h2 className="text-base font-semibold text-[#0B2A4A] lao-prose">
              {t(lang, 'newDocumentHeading')}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {templates.map((tpl) => (
                <button
                  key={tpl.type}
                  type="button"
                  onClick={() => onCreateDraft(tpl.type)}
                  className="text-left bg-white border border-slate-200 rounded-lg p-4 hover:border-[#0F7C80] hover:bg-slate-50/70 transition-colors flex items-start gap-3 min-h-[76px]"
                >
                  <div className="w-9 h-9 rounded-md bg-[#0F7C80]/10 text-[#0F7C80] flex items-center justify-center shrink-0">
                    {TYPE_ICONS[tpl.type]}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0B2A4A] lao-name">
                      {tpl.labelLo}
                    </p>
                    <p className="text-xs text-slate-500 lao-prose">{tpl.labelEn}</p>
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* 10 Most Recent Documents */}
          <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#0B2A4A] lao-prose">
                {t(lang, 'recentDocumentsHeading')}
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold whitespace-nowrap">{t(lang, 'colDocNumber')}</th>
                    <th className="px-4 py-2.5 font-semibold whitespace-nowrap">{t(lang, 'colDocType')}</th>
                    <th className="px-4 py-2.5 font-semibold">{t(lang, 'colSubject')}</th>
                    <th className="px-4 py-2.5 font-semibold whitespace-nowrap">{t(lang, 'colStatus')}</th>
                    <th className="px-4 py-2.5 font-semibold whitespace-nowrap text-right">
                      {t(lang, 'colUpdated')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.recentDocuments.map((doc) => (
                    <tr
                      key={doc.id}
                      onClick={() => onOpenDocument(doc.id)}
                      className="hover:bg-slate-50 cursor-pointer transition-colors"
                    >
                      <td className="px-4 py-3 font-mono-num text-xs text-slate-700 whitespace-nowrap">
                        {doc.documentNumber || '—'}
                      </td>
                      <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                        {getDocTypeLabel(doc.type, lang)}
                      </td>
                      <td className="px-4 py-3 text-slate-900 font-medium lao-name">
                        {getDocumentDisplaySubject(doc)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {renderStatusBadge(doc.status, lang)}
                      </td>
                      <td className="px-4 py-3 text-right text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {formatDateDDMMYYYY(doc.updatedAt.slice(0, 10), useBE)}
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
  );
};
