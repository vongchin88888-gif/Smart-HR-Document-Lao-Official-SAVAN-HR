import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpenCheck,
  CalendarClock,
  CheckCircle2,
  Download,
  FilePenLine,
  FileText,
  Plus,
  Printer,
  Scale,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { t } from '../../i18n/dictionary';
import { DocumentType, Language, OfficialDocument, Signer } from '../../types';
import { getRegister, listSigners } from '../../services/documents';
import { exportDocumentToWord } from '../../utils/docxExport';
import { formatDateDDMMYYYY } from '../../utils/format';
import { DocumentStatusBadge } from '../common/StatusBadges';
import { EmptyState, LoadingState } from '../common/StateViews';
import { A4Preview } from './A4Preview';
import { LeavePolicyQuiz } from './LeavePolicyQuiz';

interface HrPolicyReaderCardProps {
  doc: OfficialDocument;
  signers: Signer[];
  lang: Language;
  useBE: boolean;
  searchQuery?: string;
}

export const HrPolicyReaderCard: React.FC<HrPolicyReaderCardProps> = ({
  doc,
  signers,
  lang,
  useBE,
  searchQuery = '',
}) => {
  const signer = signers.find((s) => s.id === doc.signerId);
  const query = searchQuery.trim().toLowerCase();

  const filteredArticles = useMemo(() => {
    if (!query) return doc.articles.map((art, idx) => ({ art, number: idx + 1 }));
    return doc.articles
      .map((art, idx) => ({ art, number: idx + 1 }))
      .filter(({ art }) => art.text.toLowerCase().includes(query));
  }, [doc.articles, query]);

  const filteredRules = useMemo(() => {
    if (!query) return doc.leavePolicyRules;
    return doc.leavePolicyRules.filter(
      (r) =>
        r.leaveType.toLowerCase().includes(query) ||
        r.entitlement.toLowerCase().includes(query) ||
        r.carryOver.toLowerCase().includes(query) ||
        r.approvalNote.toLowerCase().includes(query)
    );
  }, [doc.leavePolicyRules, query]);

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
      {/* Policy Header Banner */}
      <div className="bg-gradient-to-r from-[#0B2A4A] to-[#0F7C80] text-white p-5 sm:p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-white/15 font-mono-num font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              {doc.policyCode || 'HR-POL'}
            </span>
            {doc.policyVersion && (
              <span className="px-2 py-1 rounded bg-white/15 tabular-nums font-medium">
                {doc.policyVersion}
              </span>
            )}
            {doc.documentNumber && (
              <span className="px-2 py-1 rounded bg-white/15 font-mono-num">
                {doc.documentNumber}
              </span>
            )}
          </div>
          <DocumentStatusBadge status={doc.status} lang={lang} />
        </div>

        <div>
          <h2 className="text-lg sm:text-xl font-bold leading-snug lao-prose">
            {doc.title || t(lang, 'docTypeHrPolicy')}
          </h2>
          {doc.subject && (
            <p className="mt-1 text-sm text-white/90 lao-prose">{doc.subject}</p>
          )}
        </div>

        <div className="pt-2 border-t border-white/15 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-white/90">
          <div className="flex items-center gap-1.5">
            <CalendarClock className="w-3.5 h-3.5 shrink-0" />
            <span>
              {t(lang, 'fieldEffectiveDate')}:{' '}
              <strong className="tabular-nums">
                {formatDateDDMMYYYY(doc.effectiveDate || doc.date, useBE)}
              </strong>
            </span>
          </div>
          <div className="flex items-start gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span className="lao-prose">
              {t(lang, 'fieldPolicyScope')}: {doc.policyScope || '—'}
            </span>
          </div>
        </div>
      </div>

      <div className="p-5 sm:p-6 space-y-6">
        {/* Legal Basis */}
        {doc.legalBasis.filter((b) => b.trim()).length > 0 && (
          <section className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wide text-[#0B2A4A] flex items-center gap-1.5">
              <Scale className="w-4 h-4 text-[#0F7C80]" />
              {t(lang, 'fieldLegalBasis')}
            </h3>
            <ul className="space-y-1.5 text-sm text-slate-700 lao-prose">
              {doc.legalBasis
                .filter((b) => b.trim())
                .map((basis, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-[#0F7C80] font-bold">•</span>
                    <span>{basis}</span>
                  </li>
                ))}
            </ul>
          </section>
        )}

        {/* Leave Entitlements & Policy Rules Matrix */}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-bold text-[#0B2A4A] lao-prose flex items-center gap-2">
              <BookOpenCheck className="w-4 h-4 text-[#0F7C80]" />
              {t(lang, 'fieldLeavePolicyTable')}
            </h3>
            <span className="text-xs text-slate-500 tabular-nums">
              {filteredRules.length}
            </span>
          </div>

          {filteredRules.length === 0 ? (
            <p className="text-sm text-slate-500 italic py-2">{t(lang, 'hrPolicyNoMatch')}</p>
          ) : (
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#0B2A4A] text-white text-xs">
                  <tr>
                    <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">
                      {t(lang, 'colLeaveCategory')}
                    </th>
                    <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">
                      {t(lang, 'colEntitlement')}
                    </th>
                    <th className="px-3.5 py-2.5 font-semibold">
                      {t(lang, 'colCarryOverRule')}
                    </th>
                    <th className="px-3.5 py-2.5 font-semibold">
                      {t(lang, 'colApprovalRule')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredRules.map((rule) => (
                    <tr key={rule.id} className="hover:bg-slate-50/70">
                      <td className="px-3.5 py-3 font-semibold text-[#0B2A4A] lao-name">
                        {rule.leaveType || '—'}
                      </td>
                      <td className="px-3.5 py-3 text-[#0F7C80] font-medium lao-prose">
                        {rule.entitlement || '—'}
                      </td>
                      <td className="px-3.5 py-3 text-slate-700 lao-prose">
                        {rule.carryOver || '—'}
                      </td>
                      <td className="px-3.5 py-3 text-slate-600 lao-prose">
                        {rule.approvalNote || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Regulation Articles */}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-bold text-[#0B2A4A] lao-prose">
              {t(lang, 'fieldPolicyChapters')}
            </h3>
            <span className="text-xs text-slate-500 tabular-nums">
              {filteredArticles.length}
            </span>
          </div>

          {filteredArticles.length === 0 ? (
            <p className="text-sm text-slate-500 italic py-2">{t(lang, 'hrPolicyNoMatch')}</p>
          ) : (
            <div className="space-y-2.5">
              {filteredArticles.map(({ art, number }) => (
                <article
                  key={art.id}
                  className="border border-slate-200 rounded-lg p-3.5 bg-slate-50/50 space-y-1"
                >
                  <p className="text-xs font-bold text-[#0F7C80] uppercase tracking-wide">
                    {t(lang, 'articlePrefix')} {number}
                  </p>
                  <p className="text-sm text-slate-800 lao-prose">
                    {art.text || t(lang, 'toConfirm')}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Approval Signatory & Distribution */}
        <section className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
          <div>
            <span className="font-semibold text-slate-700">{t(lang, 'fieldSigner')}: </span>
            <span className="lao-name">
              {signer
                ? lang === 'lo'
                  ? `${signer.titleLo} — ${signer.nameLo}`
                  : `${signer.titleEn} — ${signer.nameEn}`
                : '—'}
            </span>
          </div>
          {doc.copyTo.filter((c) => c.trim()).length > 0 && (
            <div className="lao-prose">
              <span className="font-semibold text-slate-700">{t(lang, 'labelCopyTo')} </span>
              <span>{doc.copyTo.filter((c) => c.trim()).join(', ')}</span>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

interface HrPoliciesScreenProps {
  lang: Language;
  useBE: boolean;
  onOpenInEditor: (docId: string) => void;
  onCreatePolicy: () => void;
}

export const HrPoliciesScreen: React.FC<HrPoliciesScreenProps> = ({
  lang,
  useBE,
  onOpenInEditor,
  onCreatePolicy,
}) => {
  const [policies, setPolicies] = useState<OfficialDocument[]>([]);
  const [signers, setSigners] = useState<Signer[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [readerTab, setReaderTab] = useState<'structured' | 'a4' | 'quiz'>('structured');
  const [loading, setLoading] = useState(true);
  const [wordError, setWordError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const [allDocs, signList] = await Promise.all([
        getRegister({ type: DocumentType.HR_POLICY }),
        listSigners(),
      ]);
      setPolicies(allDocs);
      setSigners(signList);
      setSelectedId(allDocs[0]?.id || null);
      setLoading(false);
    })();
  }, []);

  const selectedPolicy = policies.find((p) => p.id === selectedId) || policies[0] || null;

  const handleExportWord = async () => {
    if (!selectedPolicy) return;
    try {
      setWordError(null);
      const signer = signers.find((s) => s.id === selectedPolicy.signerId);
      await exportDocumentToWord(selectedPolicy, signer, lang, useBE);
    } catch {
      setWordError(t(lang, 'wordTooltipUnavailable'));
    }
  };

  if (loading) return <LoadingState lang={lang} />;

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0B2A4A] lao-prose">
            {t(lang, 'hrPoliciesHeading')}
          </h1>
          <p className="text-sm text-slate-600 lao-prose">{t(lang, 'hrPoliciesSubheading')}</p>
        </div>
        <button
          type="button"
          onClick={onCreatePolicy}
          className="px-4 py-2 text-xs font-semibold rounded-md bg-[#0F7C80] text-white hover:bg-[#0c6569] inline-flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          {t(lang, 'hrPolicyCreateNewBtn')}
        </button>
      </div>

      {policies.length === 0 ? (
        <EmptyState
          lang={lang}
          actionLabel={t(lang, 'hrPolicyCreateNewBtn')}
          onAction={onCreatePolicy}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Policy List & Search */}
          <aside className="no-print lg:col-span-4 space-y-3">
            <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t(lang, 'hrPolicySearchPlaceholder')}
                  className="w-full border border-slate-300 rounded-md pl-8 pr-3 py-1.5 text-sm"
                />
              </div>

              <div className="space-y-2">
                {policies.map((pol) => {
                  const isActive = pol.id === selectedPolicy?.id;
                  return (
                    <button
                      key={pol.id}
                      type="button"
                      onClick={() => setSelectedId(pol.id)}
                      className={`w-full text-left p-3 rounded-lg border transition-colors space-y-1.5 ${
                        isActive
                          ? 'border-[#0F7C80] bg-[#0F7C80]/5'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-mono-num text-[#0F7C80] font-semibold">
                          {pol.policyCode || pol.documentNumber || '—'}
                        </span>
                        <DocumentStatusBadge status={pol.status} lang={lang} />
                      </div>
                      <p className="text-sm font-semibold text-[#0B2A4A] lao-prose">
                        {pol.title || t(lang, 'docTypeHrPolicy')}
                      </p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {t(lang, 'fieldEffectiveDate')}:{' '}
                        {formatDateDDMMYYYY(pol.effectiveDate || pol.date, useBE)}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>

          {/* Policy Viewer Area */}
          {selectedPolicy && (
            <div className="lg:col-span-8 space-y-3">
              <div className="no-print bg-white border border-slate-200 rounded-lg p-3 flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex flex-wrap rounded-md border border-slate-200 bg-slate-100 p-0.5 text-xs font-medium">
                  <button
                    type="button"
                    onClick={() => setReaderTab('structured')}
                    className={`px-3 py-1.5 rounded transition-colors whitespace-nowrap shrink-0 ${
                      readerTab === 'structured'
                        ? 'bg-white text-[#0B2A4A] shadow-xs font-semibold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t(lang, 'viewerTabPolicyReader')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setReaderTab('a4')}
                    className={`px-3 py-1.5 rounded transition-colors whitespace-nowrap shrink-0 ${
                      readerTab === 'a4'
                        ? 'bg-white text-[#0B2A4A] shadow-xs font-semibold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t(lang, 'viewerTabA4')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setReaderTab('quiz')}
                    className={`px-3 py-1.5 rounded transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                      readerTab === 'quiz'
                        ? 'bg-[#0F7C80] text-white shadow-xs font-semibold'
                        : 'text-slate-700 hover:text-slate-900'
                    }`}
                  >
                    <Award className="w-3.5 h-3.5 shrink-0" />
                    <span>{t(lang, 'viewerTabPolicyQuiz')}</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenInEditor(selectedPolicy.id)}
                    className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 inline-flex items-center gap-1.5"
                  >
                    <FilePenLine className="w-3.5 h-3.5" />
                    {t(lang, 'hrPolicyEditInEditor')}
                  </button>
                  <button
                    type="button"
                    onClick={handleExportWord}
                    title={wordError || t(lang, 'exportWord')}
                    className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 inline-flex items-center gap-1.5"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    {t(lang, 'exportWord')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setReaderTab('a4');
                      setTimeout(() => window.print(), 100);
                    }}
                    className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {t(lang, 'exportPdf')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setReaderTab('a4');
                      setTimeout(() => window.print(), 100);
                    }}
                    className="px-3 py-1.5 text-xs font-medium rounded-md bg-[#0B2A4A] text-white hover:bg-[#09213a] inline-flex items-center gap-1.5"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    {t(lang, 'print')}
                  </button>
                </div>
              </div>

              {readerTab === 'structured' ? (
                <div className="space-y-4">
                  <HrPolicyReaderCard
                    doc={selectedPolicy}
                    signers={signers}
                    lang={lang}
                    useBE={useBE}
                    searchQuery={search}
                  />

                  {/* Interactive Knowledge Quiz Callout */}
                  <div className="no-print bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <h3 className="text-sm sm:text-base font-bold text-[#0B2A4A] lao-prose flex items-center gap-2">
                        <Award className="w-4 h-4 text-[#0F7C80] shrink-0" />
                        <span>{t(lang, 'quizStartFromPolicyTitle')}</span>
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600 lao-prose">
                        {t(lang, 'quizStartFromPolicyDesc')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setReaderTab('quiz')}
                      className="min-h-[42px] px-4 py-2 text-xs font-semibold rounded-md bg-[#0F7C80] text-white hover:bg-[#0c6569] inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                    >
                      <Award className="w-4 h-4" />
                      <span>{t(lang, 'quizStartBtn')}</span>
                    </button>
                  </div>
                </div>
              ) : readerTab === 'quiz' ? (
                <LeavePolicyQuiz lang={lang} onBackToPolicy={() => setReaderTab('structured')} />
              ) : (
                <A4Preview doc={selectedPolicy} signers={signers} lang={lang} useBE={useBE} />
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
