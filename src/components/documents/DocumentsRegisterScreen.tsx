import React, { useEffect, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { t } from '../../i18n/dictionary';
import {
  DocumentStatus,
  DocumentType,
  Language,
  OfficialDocument,
  Signer,
} from '../../types';
import {
  getDocumentDisplaySubject,
  getRegister,
  listSigners,
} from '../../services/documents';
import { downloadCsv, formatDateDDMMYYYY } from '../../utils/format';
import { getDocTypeLabel, renderStatusBadge } from './DocumentsDashboard';
import {
  DemoStateToolbar,
  EmptyState,
  ErrorState,
  LoadingState,
  ViewStateMode,
} from '../common/StateViews';

interface DocumentsRegisterScreenProps {
  lang: Language;
  useBE: boolean;
  initialStatusFilter?: DocumentStatus | 'ALL';
  onOpenDocument: (docId: string) => void;
}

export const DocumentsRegisterScreen: React.FC<DocumentsRegisterScreenProps> = ({
  lang,
  useBE,
  initialStatusFilter = 'ALL',
  onOpenDocument,
}) => {
  const [docs, setDocs] = useState<OfficialDocument[]>([]);
  const [signers, setSigners] = useState<Signer[]>([]);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [typeFilter, setTypeFilter] = useState<DocumentType | 'ALL'>('ALL');
  const [statusFilter, setStatusFilter] = useState<DocumentStatus | 'ALL'>(initialStatusFilter);
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<ViewStateMode>('normal');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setStatusFilter(initialStatusFilter);
  }, [initialStatusFilter]);

  const load = async () => {
    setLoading(true);
    const [list, signList] = await Promise.all([
      getRegister({
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
        type: typeFilter,
        status: statusFilter,
        search,
      }),
      listSigners(),
    ]);
    setDocs(list);
    setSigners(signList);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [dateFrom, dateTo, typeFilter, statusFilter, search]);

  const getSignerName = (signerId: string) => {
    const s = signers.find((x) => x.id === signerId);
    if (!s) return '—';
    return lang === 'lo' ? s.nameLo : s.nameEn;
  };

  const handleExportCsv = () => {
    const headers = [
      t(lang, 'colDocNumber'),
      t(lang, 'colDate'),
      t(lang, 'colDocType'),
      t(lang, 'colSubject'),
      t(lang, 'colSigner'),
      t(lang, 'colStatus'),
    ];
    const rows = docs.map((d) => [
      d.documentNumber || '—',
      formatDateDDMMYYYY(d.date, useBE),
      getDocTypeLabel(d.type, lang),
      getDocumentDisplaySubject(d),
      getSignerName(d.signerId),
      d.status,
    ]);
    downloadCsv(`official-documents-register-${useBE ? 'BE' : 'CE'}.csv`, headers, rows);
  };

  const effectiveMode: ViewStateMode = loading
    ? 'loading'
    : viewMode !== 'normal'
      ? viewMode
      : docs.length === 0
        ? 'empty'
        : 'normal';

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0B2A4A] lao-prose">
            {t(lang, 'registerHeading')}
          </h1>
          <p className="text-xs text-slate-500">
            {t(lang, 'navReport')} · {t(lang, 'navReportSub')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <DemoStateToolbar lang={lang} mode={viewMode} onChange={setViewMode} />
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={docs.length === 0}
            className="px-3.5 py-2 text-xs font-medium rounded-md bg-[#0F7C80] text-white hover:bg-[#0c6569] disabled:opacity-45 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            {t(lang, 'exportCsv')}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            {t(lang, 'filterDateFrom')}
          </label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="w-full border border-slate-300 rounded-md px-2.5 py-1.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            {t(lang, 'filterDateTo')}
          </label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="w-full border border-slate-300 rounded-md px-2.5 py-1.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            {t(lang, 'filterType')}
          </label>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as DocumentType | 'ALL')}
            className="w-full border border-slate-300 rounded-md px-2.5 py-1.5 text-sm bg-white"
          >
            <option value="ALL">{t(lang, 'allOption')}</option>
            {Object.values(DocumentType).map((tp) => (
              <option key={tp} value={tp}>
                {getDocTypeLabel(tp, lang)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            {t(lang, 'filterStatus')}
          </label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as DocumentStatus | 'ALL')}
            className="w-full border border-slate-300 rounded-md px-2.5 py-1.5 text-sm bg-white"
          >
            <option value="ALL">{t(lang, 'allOption')}</option>
            <option value={DocumentStatus.DRAFT}>{t(lang, 'statusDraft')}</option>
            <option value={DocumentStatus.IN_REVIEW}>{t(lang, 'statusInReview')}</option>
            <option value={DocumentStatus.ISSUED}>{t(lang, 'statusIssued')}</option>
            <option value={DocumentStatus.CANCELLED}>{t(lang, 'statusCancelled')}</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            {t(lang, 'searchPlaceholder')}
          </label>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t(lang, 'searchPlaceholder')}
              className="w-full border border-slate-300 rounded-md pl-8 pr-3 py-1.5 text-sm"
            />
          </div>
        </div>
      </div>

      {effectiveMode === 'loading' && <LoadingState lang={lang} />}
      {effectiveMode === 'error' && <ErrorState lang={lang} onRetry={() => setViewMode('normal')} />}
      {effectiveMode === 'empty' && (
        <EmptyState
          lang={lang}
          actionLabel={t(lang, 'resetState')}
          onAction={() => {
            setViewMode('normal');
            setDateFrom('');
            setDateTo('');
            setTypeFilter('ALL');
            setStatusFilter('ALL');
            setSearch('');
          }}
        />
      )}

      {effectiveMode === 'normal' && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2.5 font-semibold whitespace-nowrap">{t(lang, 'colDocNumber')}</th>
                  <th className="px-4 py-2.5 font-semibold whitespace-nowrap">{t(lang, 'colDate')}</th>
                  <th className="px-4 py-2.5 font-semibold whitespace-nowrap">{t(lang, 'colDocType')}</th>
                  <th className="px-4 py-2.5 font-semibold">{t(lang, 'colSubject')}</th>
                  <th className="px-4 py-2.5 font-semibold whitespace-nowrap">{t(lang, 'colSigner')}</th>
                  <th className="px-4 py-2.5 font-semibold whitespace-nowrap">{t(lang, 'colStatus')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {docs.map((doc) => (
                  <tr
                    key={doc.id}
                    onClick={() => onOpenDocument(doc.id)}
                    className="hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3 font-mono-num text-xs text-slate-700 whitespace-nowrap">
                      {doc.documentNumber || '—'}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-xs text-slate-600 whitespace-nowrap">
                      {formatDateDDMMYYYY(doc.date, useBE)}
                    </td>
                    <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                      {getDocTypeLabel(doc.type, lang)}
                    </td>
                    <td className="px-4 py-3 text-slate-900 font-medium lao-name">
                      {getDocumentDisplaySubject(doc)}
                    </td>
                    <td className="px-4 py-3 text-slate-700 lao-name">
                      {getSignerName(doc.signerId)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {renderStatusBadge(doc.status, lang)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
