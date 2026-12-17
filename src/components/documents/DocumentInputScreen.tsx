import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Check,
  Download,
  FileCheck,
  FileText,
  Plus,
  Printer,
  Send,
  Trash2,
  XCircle,
} from 'lucide-react';
import { t } from '../../i18n/dictionary';
import {
  DocumentStatus,
  DocumentType,
  Language,
  LunarHoliday,
  OfficialDocument,
  Signer,
} from '../../types';
import {
  cancelDocument,
  createDraft,
  getRegister,
  issueDocument,
  listLunarHolidays,
  listSigners,
  saveLunarHolidays,
  updateDraft,
  validateDocumentRequiredFields,
} from '../../services/documents';
import { exportDocumentToWord } from '../../utils/docxExport';
import { checkDateWarnings, countSentences, formatDateDDMMYYYY } from '../../utils/format';
import { A4Preview } from './A4Preview';
import { HrPolicyReaderCard } from './HrPolicyViewer';
import { getDocTypeLabel, renderStatusBadge } from './DocumentsDashboard';
import {
  DemoStateToolbar,
  EmptyState,
  ErrorState,
  LoadingState,
  ViewStateMode,
} from '../common/StateViews';

interface DocumentInputScreenProps {
  lang: Language;
  useBE: boolean;
  activeDocId: string | null;
  onSelectDocId: (id: string) => void;
}

export const DocumentInputScreen: React.FC<DocumentInputScreenProps> = ({
  lang,
  useBE,
  activeDocId,
  onSelectDocId,
}) => {
  const [doc, setDoc] = useState<OfficialDocument | null>(null);
  const [allDocs, setAllDocs] = useState<OfficialDocument[]>([]);
  const [signers, setSigners] = useState<Signer[]>([]);
  const [lunarHolidays, setLunarHolidays] = useState<LunarHoliday[]>([]);
  const [newHolidayDate, setNewHolidayDate] = useState('2026-12-25');
  const [newHolidayNameLo, setNewHolidayNameLo] = useState('');
  const [showHolidayEditor, setShowHolidayEditor] = useState(false);

  const [savedNotice, setSavedNotice] = useState(false);
  const [pdfHintVisible, setPdfHintVisible] = useState(false);
  const [wordExportError, setWordExportError] = useState<string | null>(null);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelError, setCancelError] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

  const [viewMode, setViewMode] = useState<ViewStateMode>('normal');
  const [previewTab, setPreviewTab] = useState<'a4' | 'policy'>('a4');
  const [loading, setLoading] = useState(true);
  const autosaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async () => {
    setLoading(true);
    const [docs, signList, holidays] = await Promise.all([
      getRegister(),
      listSigners(),
      listLunarHolidays(),
    ]);
    setAllDocs(docs);
    setSigners(signList);
    setLunarHolidays(holidays);
    const found = activeDocId ? docs.find((d) => d.id === activeDocId) : docs[0];
    setDoc(found || docs[0] || null);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [activeDocId]);

  const scheduleAutosave = (updatedDoc: OfficialDocument) => {
    if (updatedDoc.status === DocumentStatus.ISSUED) return;
    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = setTimeout(async () => {
      try {
        await updateDraft(updatedDoc.id, updatedDoc);
        setSavedNotice(true);
        setTimeout(() => setSavedNotice(false), 2200);
      } catch {
        // Ignore if status changed to read-only
      }
    }, 650);
  };

  const patchDoc = (patch: Partial<OfficialDocument>) => {
    if (!doc || doc.status === DocumentStatus.ISSUED) return;
    const next = { ...doc, ...patch };
    setDoc(next);
    setActionError(null);
    scheduleAutosave(next);
  };

  const handleCreateType = async (type: DocumentType) => {
    const created = await createDraft(type);
    const docs = await getRegister();
    setAllDocs(docs);
    setDoc(created);
    onSelectDocId(created.id);
  };

  const handleSaveDraft = async () => {
    if (!doc || doc.status === DocumentStatus.ISSUED) return;
    const saved = await updateDraft(doc.id, doc);
    setDoc(saved);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2200);
  };

  const handleSubmitForReview = async () => {
    if (!doc || doc.status === DocumentStatus.ISSUED) return;
    const updated = await updateDraft(doc.id, {
      ...doc,
      status: DocumentStatus.IN_REVIEW,
    });
    setDoc(updated);
    setAllDocs(await getRegister());
  };

  const handleIssue = async () => {
    if (!doc) return;
    try {
      await updateDraft(doc.id, doc);
      const issued = await issueDocument(doc.id);
      setDoc(issued);
      setAllDocs(await getRegister());
      setActionError(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : t(lang, 'requiredError'));
    }
  };

  const handleCancelSubmit = async () => {
    if (!doc) return;
    if (!cancelReason.trim()) {
      setCancelError(t(lang, 'cancelReasonRequired'));
      return;
    }
    const cancelled = await cancelDocument(doc.id, cancelReason);
    setDoc(cancelled);
    setAllDocs(await getRegister());
    setCancelModalOpen(false);
    setCancelReason('');
    setCancelError('');
  };

  const handlePrint = () => {
    setPdfHintVisible(false);
    window.print();
  };

  const handleExportPdf = () => {
    setPdfHintVisible(true);
    setTimeout(() => window.print(), 150);
  };

  const handleExportWord = async () => {
    if (!doc) return;
    try {
      setWordExportError(null);
      const signer = signers.find((s) => s.id === doc.signerId);
      await exportDocumentToWord(doc, signer, lang, useBE);
    } catch {
      setWordExportError(t(lang, 'wordTooltipUnavailable'));
    }
  };

  const handleAddLunarHoliday = async () => {
    if (!newHolidayDate || !newHolidayNameLo.trim()) return;
    const next = [
      ...lunarHolidays,
      {
        id: `lh-${Date.now()}`,
        date: newHolidayDate,
        nameLo: newHolidayNameLo.trim(),
        nameEn: newHolidayNameLo.trim(),
      },
    ];
    const saved = await saveLunarHolidays(next);
    setLunarHolidays(saved);
    setNewHolidayNameLo('');
  };

  const handleRemoveLunarHoliday = async (id: string) => {
    const saved = await saveLunarHolidays(lunarHolidays.filter((h) => h.id !== id));
    setLunarHolidays(saved);
  };

  const effectiveMode: ViewStateMode = loading ? 'loading' : viewMode;
  const isReadOnly =
    doc?.status === DocumentStatus.ISSUED || doc?.status === DocumentStatus.CANCELLED;
  const missingFields = doc ? validateDocumentRequiredFields(doc) : [];
  const reportSummarySentences = doc ? countSentences(doc.reportSummary) : 0;
  const reportTooLong = doc?.type === DocumentType.REPORT && reportSummarySentences > 3;
  const canIssue =
    doc &&
    !isReadOnly &&
    missingFields.length === 0 &&
    !reportTooLong;

  const dateWarning = doc ? checkDateWarnings(doc.date, lunarHolidays) : null;

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0B2A4A] lao-prose">
            {t(lang, 'navInput')} · {t(lang, 'navInputSub')}
          </h1>
          <p className="text-xs text-slate-500">
            {doc ? `${getDocTypeLabel(doc.type, lang)} · ${doc.documentNumber || '—'}` : ''}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <DemoStateToolbar lang={lang} mode={viewMode} onChange={setViewMode} />
        </div>
      </div>

      {effectiveMode === 'loading' && <LoadingState lang={lang} />}
      {effectiveMode === 'error' && <ErrorState lang={lang} onRetry={() => setViewMode('normal')} />}
      {effectiveMode === 'empty' && (
        <EmptyState
          lang={lang}
          actionLabel={t(lang, 'createDraftAction')}
          onAction={() => {
            setViewMode('normal');
            handleCreateType(DocumentType.LETTER);
          }}
        />
      )}

      {effectiveMode === 'normal' && doc && (
        <>
          {/* Document selector & quick new type bar */}
          <div className="no-print bg-white border border-slate-200 rounded-lg p-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label={t(lang, 'docFormHeading')}
                value={doc.id}
                onChange={(e) => onSelectDocId(e.target.value)}
                className="border border-slate-300 rounded-md px-3 py-1.5 text-sm bg-white text-slate-800 max-w-full"
              >
                {allDocs.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.documentNumber || '—'} · {getDocTypeLabel(d.type, lang)} ·{' '}
                    {d.subject || d.title || d.holderName || d.id}
                  </option>
                ))}
              </select>
              {renderStatusBadge(doc.status, lang)}
              {savedNotice && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#2E9E5B]">
                  <Check className="w-3.5 h-3.5" />
                  {t(lang, 'savedIndicator')}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label={t(lang, 'newDocumentHeading')}
                value=""
                onChange={(e) => {
                  if (e.target.value) handleCreateType(e.target.value as DocumentType);
                }}
                className="border border-[#0F7C80] text-[#0F7C80] rounded-md px-3 py-1.5 text-sm font-medium bg-white"
              >
                <option value="">+ {t(lang, 'createDraftAction')}</option>
                {Object.values(DocumentType).map((type) => (
                  <option key={type} value={type}>
                    {getDocTypeLabel(type, lang)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {isReadOnly && (
            <div className="no-print bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-lg px-4 py-2.5 text-sm flex items-center gap-2">
              <FileCheck className="w-4 h-4 text-[#2E9E5B] shrink-0" />
              <span className="lao-prose">{t(lang, 'readOnlyIssuedBanner')}</span>
            </div>
          )}

          {pdfHintVisible && (
            <div className="no-print bg-teal-50 border border-teal-200 text-teal-900 rounded-lg px-4 py-2.5 text-sm">
              {t(lang, 'pdfHint')}
            </div>
          )}

          {actionError && (
            <div className="no-print bg-red-50 border border-red-200 text-[#C62828] rounded-lg px-4 py-2.5 text-sm">
              {actionError}
            </div>
          )}

          {/* Main Split: Left Form + Right Live A4 Preview */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Left Form */}
            <div className="no-print xl:col-span-5 bg-white border border-slate-200 rounded-lg p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="text-base font-semibold text-[#0B2A4A] lao-prose">
                  {t(lang, 'docFormHeading')} · {getDocTypeLabel(doc.type, lang)}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowHolidayEditor((v) => !v)}
                  className="text-xs text-[#0F7C80] hover:underline flex items-center gap-1 whitespace-nowrap"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  {t(lang, 'lunarHolidaysTitle')}
                </button>
              </div>

              {showHolidayEditor && (
                <div className="bg-slate-50 border border-slate-200 rounded-md p-3 space-y-2 text-xs">
                  <p className="font-semibold text-slate-700">{t(lang, 'lunarHolidaysTitle')}</p>
                  <ul className="space-y-1">
                    {lunarHolidays.map((h) => (
                      <li key={h.id} className="flex items-center justify-between gap-2">
                        <span className="tabular-nums">
                          {formatDateDDMMYYYY(h.date, useBE)} — {lang === 'lo' ? h.nameLo : h.nameEn}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveLunarHoliday(h.id)}
                          className="text-[#C62828] hover:underline"
                        >
                          {t(lang, 'remove')}
                        </button>
                      </li>
                    ))}
                  </ul>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <input
                      type="date"
                      value={newHolidayDate}
                      onChange={(e) => setNewHolidayDate(e.target.value)}
                      className="border border-slate-300 rounded px-2 py-1 text-xs"
                    />
                    <input
                      type="text"
                      value={newHolidayNameLo}
                      onChange={(e) => setNewHolidayNameLo(e.target.value)}
                      placeholder={t(lang, 'addLunarHoliday')}
                      className="border border-slate-300 rounded px-2 py-1 text-xs flex-1 min-w-[120px]"
                    />
                    <button
                      type="button"
                      onClick={handleAddLunarHoliday}
                      className="px-2.5 py-1 bg-[#0F7C80] text-white rounded text-xs font-medium"
                    >
                      {t(lang, 'add')}
                    </button>
                  </div>
                </div>
              )}

              {/* Common Header Fields */}
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t(lang, 'fieldOrgName')} <span className="text-[#C62828]">*</span>
                  </label>
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={lang === 'lo' ? doc.orgNameLo : doc.orgNameEn}
                    onChange={(e) =>
                      patchDoc(lang === 'lo' ? { orgNameLo: e.target.value } : { orgNameEn: e.target.value })
                    }
                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm disabled:bg-slate-50"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {t(lang, 'fieldLocation')}
                    </label>
                    <input
                      type="text"
                      disabled={isReadOnly}
                      value={lang === 'lo' ? doc.locationLo : doc.locationEn}
                      onChange={(e) =>
                        patchDoc(lang === 'lo' ? { locationLo: e.target.value } : { locationEn: e.target.value })
                      }
                      className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm disabled:bg-slate-50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {t(lang, 'fieldDate')} <span className="text-[#C62828]">*</span>
                    </label>
                    <input
                      type="date"
                      disabled={isReadOnly}
                      value={doc.date}
                      onChange={(e) => patchDoc({ date: e.target.value })}
                      className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm disabled:bg-slate-50"
                    />
                    <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                      {formatDateDDMMYYYY(doc.date, useBE)} ({useBE ? t(lang, 'beToggleLabel') : t(lang, 'ceLabel')})
                    </p>
                  </div>
                </div>

                {dateWarning && (
                  <div className="bg-amber-50 border border-amber-200 rounded-md p-2.5 text-xs text-amber-900 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-[#B7791F] shrink-0 mt-0.5" />
                    <div className="lao-prose">
                      {dateWarning.isWeekend && (
                        <p>
                          {t(lang, 'dateWarningWeekend')} ({lang === 'lo' ? dateWarning.weekdayLo : dateWarning.weekdayEn})
                        </p>
                      )}
                      {dateWarning.holidayNameLo && (
                        <p>
                          {t(lang, 'dateWarningHoliday')}:{' '}
                          {lang === 'lo' ? dateWarning.holidayNameLo : dateWarning.holidayNameEn} (
                          {lang === 'lo' ? dateWarning.weekdayLo : dateWarning.weekdayEn})
                        </p>
                      )}
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t(lang, 'fieldSigner')} <span className="text-[#C62828]">*</span>
                  </label>
                  <select
                    disabled={isReadOnly}
                    value={doc.signerId}
                    onChange={(e) => patchDoc({ signerId: e.target.value })}
                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm bg-white disabled:bg-slate-50"
                  >
                    {signers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {lang === 'lo' ? `${s.titleLo} — ${s.nameLo}` : `${s.titleEn} — ${s.nameEn}`}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Type-specific Fields */}
                {(doc.type === DocumentType.LETTER || doc.type === DocumentType.INVITATION) && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {t(lang, 'fieldTo')} <span className="text-[#C62828]">*</span>
                    </label>
                    <input
                      type="text"
                      disabled={isReadOnly}
                      value={doc.to || ''}
                      onChange={(e) => patchDoc({ to: e.target.value })}
                      className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm disabled:bg-slate-50"
                    />
                    {!doc.to?.trim() && (
                      <p className="text-xs text-[#C62828] mt-0.5">{t(lang, 'requiredError')}</p>
                    )}
                  </div>
                )}

                {(doc.type === DocumentType.NOTICE ||
                  doc.type === DocumentType.DECISION ||
                  doc.type === DocumentType.REPORT ||
                  doc.type === DocumentType.MINUTES ||
                  doc.type === DocumentType.HR_POLICY) && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {t(lang, 'fieldTitle')} <span className="text-[#C62828]">*</span>
                    </label>
                    <input
                      type="text"
                      disabled={isReadOnly}
                      value={doc.title || ''}
                      onChange={(e) => patchDoc({ title: e.target.value })}
                      className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm disabled:bg-slate-50"
                    />
                  </div>
                )}

                {(doc.type === DocumentType.LETTER ||
                  doc.type === DocumentType.INVITATION ||
                  doc.type === DocumentType.DECISION ||
                  doc.type === DocumentType.HR_POLICY) && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {t(lang, 'fieldSubject')}{' '}
                      {doc.type !== DocumentType.HR_POLICY && (
                        <span className="text-[#C62828]">*</span>
                      )}
                    </label>
                    <input
                      type="text"
                      disabled={isReadOnly}
                      value={doc.subject || ''}
                      onChange={(e) => patchDoc({ subject: e.target.value })}
                      className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm disabled:bg-slate-50"
                    />
                    {doc.type !== DocumentType.HR_POLICY && !doc.subject?.trim() && (
                      <p className="text-xs text-[#C62828] mt-0.5">{t(lang, 'requiredError')}</p>
                    )}
                  </div>
                )}

                {(doc.type === DocumentType.NOTICE || doc.type === DocumentType.HR_POLICY) && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {t(lang, 'fieldEffectiveDate')} <span className="text-[#C62828]">*</span>
                    </label>
                    <input
                      type="date"
                      disabled={isReadOnly}
                      value={doc.effectiveDate || ''}
                      onChange={(e) => patchDoc({ effectiveDate: e.target.value })}
                      className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm disabled:bg-slate-50"
                    />
                  </div>
                )}

                {doc.type === DocumentType.INVITATION && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {t(lang, 'fieldEventDate')} <span className="text-[#C62828]">*</span>
                      </label>
                      <input
                        type="date"
                        disabled={isReadOnly}
                        value={doc.eventDate || ''}
                        onChange={(e) => patchDoc({ eventDate: e.target.value })}
                        className="w-full border border-slate-300 rounded-md px-2.5 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {t(lang, 'fieldEventTime')} <span className="text-[#C62828]">*</span>
                      </label>
                      <input
                        type="text"
                        disabled={isReadOnly}
                        value={doc.eventTime || ''}
                        onChange={(e) => patchDoc({ eventTime: e.target.value })}
                        className="w-full border border-slate-300 rounded-md px-2.5 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {t(lang, 'fieldEventPlace')} <span className="text-[#C62828]">*</span>
                      </label>
                      <input
                        type="text"
                        disabled={isReadOnly}
                        value={doc.eventPlace || ''}
                        onChange={(e) => patchDoc({ eventPlace: e.target.value })}
                        className="w-full border border-slate-300 rounded-md px-2.5 py-2 text-sm"
                      />
                    </div>
                  </div>
                )}

                {/* References list for Letter / Invitation */}
                {(doc.type === DocumentType.LETTER || doc.type === DocumentType.INVITATION) && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-medium text-slate-700">
                        {t(lang, 'fieldReferences')}
                      </label>
                      {!isReadOnly && (
                        <button
                          type="button"
                          onClick={() => patchDoc({ references: [...doc.references, ''] })}
                          className="text-xs text-[#0F7C80] hover:underline flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" /> {t(lang, 'add')}
                        </button>
                      )}
                    </div>
                    {doc.references.map((ref, idx) => (
                      <div key={idx} className="flex gap-2">
                        <input
                          type="text"
                          disabled={isReadOnly}
                          value={ref}
                          onChange={(e) => {
                            const next = [...doc.references];
                            next[idx] = e.target.value;
                            patchDoc({ references: next });
                          }}
                          className="flex-1 border border-slate-300 rounded-md px-3 py-1.5 text-sm"
                        />
                        {!isReadOnly && (
                          <button
                            type="button"
                            onClick={() =>
                              patchDoc({ references: doc.references.filter((_, i) => i !== idx) })
                            }
                            className="p-1.5 text-slate-400 hover:text-[#C62828]"
                            aria-label={t(lang, 'remove')}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Body Paragraphs & Numbered List */}
                {(doc.type === DocumentType.LETTER ||
                  doc.type === DocumentType.INVITATION ||
                  doc.type === DocumentType.NOTICE) && (
                  <>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-medium text-slate-700">
                          {t(lang, 'fieldBodyParagraphs')} <span className="text-[#C62828]">*</span>
                        </label>
                        {!isReadOnly && (
                          <button
                            type="button"
                            onClick={() =>
                              patchDoc({ bodyParagraphs: [...doc.bodyParagraphs, ''] })
                            }
                            className="text-xs text-[#0F7C80] hover:underline flex items-center gap-1"
                          >
                            <Plus className="w-3.5 h-3.5" /> {t(lang, 'add')}
                          </button>
                        )}
                      </div>
                      {doc.bodyParagraphs.map((para, idx) => (
                        <div key={idx} className="flex gap-2 items-start">
                          <textarea
                            rows={3}
                            disabled={isReadOnly}
                            value={para}
                            onChange={(e) => {
                              const next = [...doc.bodyParagraphs];
                              next[idx] = e.target.value;
                              patchDoc({ bodyParagraphs: next });
                            }}
                            className="flex-1 border border-slate-300 rounded-md px-3 py-2 text-sm lao-prose"
                          />
                          {!isReadOnly && doc.bodyParagraphs.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                patchDoc({
                                  bodyParagraphs: doc.bodyParagraphs.filter((_, i) => i !== idx),
                                })
                              }
                              className="p-1.5 text-slate-400 hover:text-[#C62828]"
                              aria-label={t(lang, 'remove')}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-medium text-slate-700">
                          {t(lang, 'fieldNumberedItems')}
                        </label>
                        {!isReadOnly && (
                          <button
                            type="button"
                            onClick={() =>
                              patchDoc({ numberedItems: [...doc.numberedItems, ''] })
                            }
                            className="text-xs text-[#0F7C80] hover:underline flex items-center gap-1"
                          >
                            <Plus className="w-3.5 h-3.5" /> {t(lang, 'add')}
                          </button>
                        )}
                      </div>
                      {doc.numberedItems.map((item, idx) => (
                        <div key={idx} className="flex gap-2 items-center">
                          <span className="text-xs text-slate-500 w-5 tabular-nums">{idx + 1}.</span>
                          <input
                            type="text"
                            disabled={isReadOnly}
                            value={item}
                            onChange={(e) => {
                              const next = [...doc.numberedItems];
                              next[idx] = e.target.value;
                              patchDoc({ numberedItems: next });
                            }}
                            className="flex-1 border border-slate-300 rounded-md px-3 py-1.5 text-sm"
                          />
                          {!isReadOnly && (
                            <button
                              type="button"
                              onClick={() =>
                                patchDoc({
                                  numberedItems: doc.numberedItems.filter((_, i) => i !== idx),
                                })
                              }
                              className="p-1.5 text-slate-400 hover:text-[#C62828]"
                              aria-label={t(lang, 'remove')}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {/* DECISION */}
                {doc.type === DocumentType.DECISION && (
                  <>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-medium text-slate-700">
                          {t(lang, 'fieldLegalBasis')}
                        </label>
                        {!isReadOnly && (
                          <button
                            type="button"
                            onClick={() => patchDoc({ legalBasis: [...doc.legalBasis, ''] })}
                            className="text-xs text-[#0F7C80] hover:underline flex items-center gap-1"
                          >
                            <Plus className="w-3.5 h-3.5" /> {t(lang, 'add')}
                          </button>
                        )}
                      </div>
                      {doc.legalBasis.map((b, idx) => (
                        <div key={idx} className="flex gap-2">
                          <input
                            type="text"
                            disabled={isReadOnly}
                            value={b}
                            onChange={(e) => {
                              const next = [...doc.legalBasis];
                              next[idx] = e.target.value;
                              patchDoc({ legalBasis: next });
                            }}
                            className="flex-1 border border-slate-300 rounded-md px-3 py-1.5 text-sm"
                          />
                          {!isReadOnly && (
                            <button
                              type="button"
                              onClick={() =>
                                patchDoc({ legalBasis: doc.legalBasis.filter((_, i) => i !== idx) })
                              }
                              className="p-1.5 text-slate-400 hover:text-[#C62828]"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-medium text-slate-700">
                          {t(lang, 'fieldArticles')} <span className="text-[#C62828]">*</span>
                        </label>
                        {!isReadOnly && (
                          <button
                            type="button"
                            onClick={() =>
                              patchDoc({
                                articles: [...doc.articles, { id: `art-${Date.now()}`, text: '' }],
                              })
                            }
                            className="text-xs text-[#0F7C80] hover:underline flex items-center gap-1"
                          >
                            <Plus className="w-3.5 h-3.5" /> {t(lang, 'add')}
                          </button>
                        )}
                      </div>
                      {doc.articles.map((art, idx) => (
                        <div key={art.id} className="flex gap-2 items-start">
                          <span className="text-xs font-semibold text-slate-600 pt-2 whitespace-nowrap">
                            {t(lang, 'articlePrefix')} {idx + 1}
                          </span>
                          <textarea
                            rows={2}
                            disabled={isReadOnly}
                            value={art.text}
                            onChange={(e) => {
                              const next = [...doc.articles];
                              next[idx] = { ...art, text: e.target.value };
                              patchDoc({ articles: next });
                            }}
                            className="flex-1 border border-slate-300 rounded-md px-3 py-1.5 text-sm"
                          />
                          {!isReadOnly && doc.articles.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                patchDoc({
                                  articles: doc.articles.filter((a) => a.id !== art.id),
                                })
                              }
                              className="p-1.5 text-slate-400 hover:text-[#C62828]"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {/* CERTIFICATE */}
                {doc.type === DocumentType.CERTIFICATE && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {t(lang, 'fieldHolderName')} <span className="text-[#C62828]">*</span>
                      </label>
                      <input
                        type="text"
                        disabled={isReadOnly}
                        value={doc.holderName || ''}
                        onChange={(e) => patchDoc({ holderName: e.target.value })}
                        className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {t(lang, 'fieldHolderPosition')} <span className="text-[#C62828]">*</span>
                      </label>
                      <input
                        type="text"
                        disabled={isReadOnly}
                        value={doc.holderPosition || ''}
                        onChange={(e) => patchDoc({ holderPosition: e.target.value })}
                        className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {t(lang, 'fieldCertifiedStatement')} <span className="text-[#C62828]">*</span>
                      </label>
                      <textarea
                        rows={3}
                        disabled={isReadOnly}
                        value={doc.certifiedStatement || ''}
                        onChange={(e) => patchDoc({ certifiedStatement: e.target.value })}
                        className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          {t(lang, 'fieldStartDate')} <span className="text-[#C62828]">*</span>
                        </label>
                        <input
                          type="date"
                          disabled={isReadOnly}
                          value={doc.startDate || ''}
                          onChange={(e) => patchDoc({ startDate: e.target.value })}
                          className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          {t(lang, 'fieldEndDate')} <span className="text-[#C62828]">*</span>
                        </label>
                        <input
                          type="date"
                          disabled={isReadOnly}
                          value={doc.endDate || ''}
                          onChange={(e) => patchDoc({ endDate: e.target.value })}
                          className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* REPORT */}
                {doc.type === DocumentType.REPORT && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          {t(lang, 'fieldReportPeriod')} <span className="text-[#C62828]">*</span>
                        </label>
                        <input
                          type="text"
                          disabled={isReadOnly}
                          value={doc.reportPeriod || ''}
                          onChange={(e) => patchDoc({ reportPeriod: e.target.value })}
                          className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          {t(lang, 'fieldReportAuthor')} <span className="text-[#C62828]">*</span>
                        </label>
                        <input
                          type="text"
                          disabled={isReadOnly}
                          value={doc.reportAuthor || ''}
                          onChange={(e) => patchDoc({ reportAuthor: e.target.value })}
                          className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-medium text-slate-700">
                          {t(lang, 'fieldReportSummary')} <span className="text-[#C62828]">*</span>
                        </label>
                        <span
                          className={`text-xs tabular-nums ${
                            reportTooLong ? 'text-[#C62828] font-semibold' : 'text-slate-500'
                          }`}
                        >
                          {t(lang, 'sentenceCountLabel')}: {reportSummarySentences}/3
                        </span>
                      </div>
                      <textarea
                        rows={3}
                        disabled={isReadOnly}
                        value={doc.reportSummary || ''}
                        onChange={(e) => patchDoc({ reportSummary: e.target.value })}
                        className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                      />
                      {reportTooLong && (
                        <p className="text-xs text-[#C62828] mt-0.5">
                          {t(lang, 'sentenceLimitWarning')}
                        </p>
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {t(lang, 'fieldReportResults')} <span className="text-[#C62828]">*</span>
                      </label>
                      <textarea
                        rows={2}
                        disabled={isReadOnly}
                        value={doc.reportResults || ''}
                        onChange={(e) => patchDoc({ reportResults: e.target.value })}
                        className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {t(lang, 'fieldReportProblems')}
                      </label>
                      <textarea
                        rows={2}
                        disabled={isReadOnly}
                        value={doc.reportProblems || ''}
                        onChange={(e) => patchDoc({ reportProblems: e.target.value })}
                        className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {t(lang, 'fieldReportNextSteps')}
                      </label>
                      <textarea
                        rows={2}
                        disabled={isReadOnly}
                        value={doc.reportNextSteps || ''}
                        onChange={(e) => patchDoc({ reportNextSteps: e.target.value })}
                        className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                )}

                {/* MINUTES */}
                {doc.type === DocumentType.MINUTES && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          {t(lang, 'fieldMeetingTime')} <span className="text-[#C62828]">*</span>
                        </label>
                        <input
                          type="text"
                          disabled={isReadOnly}
                          value={doc.meetingTime || ''}
                          onChange={(e) => patchDoc({ meetingTime: e.target.value })}
                          className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          {t(lang, 'fieldMeetingPlace')} <span className="text-[#C62828]">*</span>
                        </label>
                        <input
                          type="text"
                          disabled={isReadOnly}
                          value={doc.meetingPlace || ''}
                          onChange={(e) => patchDoc({ meetingPlace: e.target.value })}
                          className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          {t(lang, 'fieldMeetingChair')} <span className="text-[#C62828]">*</span>
                        </label>
                        <input
                          type="text"
                          disabled={isReadOnly}
                          value={doc.meetingChair || ''}
                          onChange={(e) => patchDoc({ meetingChair: e.target.value })}
                          className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          {t(lang, 'fieldMeetingSecretary')}
                        </label>
                        <input
                          type="text"
                          disabled={isReadOnly}
                          value={doc.meetingSecretary || ''}
                          onChange={(e) => patchDoc({ meetingSecretary: e.target.value })}
                          className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-medium text-slate-700">
                          {t(lang, 'fieldAttendees')} <span className="text-[#C62828]">*</span>
                        </label>
                        {!isReadOnly && (
                          <button
                            type="button"
                            onClick={() => patchDoc({ attendees: [...doc.attendees, ''] })}
                            className="text-xs text-[#0F7C80] hover:underline flex items-center gap-1"
                          >
                            <Plus className="w-3.5 h-3.5" /> {t(lang, 'add')}
                          </button>
                        )}
                      </div>
                      <div className="space-y-1.5">
                        {doc.attendees.map((att, idx) => (
                          <div key={idx} className="flex gap-2">
                            <input
                              type="text"
                              disabled={isReadOnly}
                              value={att}
                              onChange={(e) => {
                                const next = [...doc.attendees];
                                next[idx] = e.target.value;
                                patchDoc({ attendees: next });
                              }}
                              className="flex-1 border border-slate-300 rounded-md px-3 py-1.5 text-sm"
                            />
                            {!isReadOnly && (
                              <button
                                type="button"
                                onClick={() =>
                                  patchDoc({ attendees: doc.attendees.filter((_, i) => i !== idx) })
                                }
                                className="p-1.5 text-slate-400 hover:text-[#C62828]"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-medium text-slate-700">
                          {t(lang, 'fieldAgenda')} <span className="text-[#C62828]">*</span>
                        </label>
                        {!isReadOnly && (
                          <button
                            type="button"
                            onClick={() => patchDoc({ agenda: [...doc.agenda, ''] })}
                            className="text-xs text-[#0F7C80] hover:underline flex items-center gap-1"
                          >
                            <Plus className="w-3.5 h-3.5" /> {t(lang, 'add')}
                          </button>
                        )}
                      </div>
                      <div className="space-y-1.5">
                        {doc.agenda.map((ag, idx) => (
                          <div key={idx} className="flex gap-2">
                            <input
                              type="text"
                              disabled={isReadOnly}
                              value={ag}
                              onChange={(e) => {
                                const next = [...doc.agenda];
                                next[idx] = e.target.value;
                                patchDoc({ agenda: next });
                              }}
                              className="flex-1 border border-slate-300 rounded-md px-3 py-1.5 text-sm"
                            />
                            {!isReadOnly && (
                              <button
                                type="button"
                                onClick={() =>
                                  patchDoc({ agenda: doc.agenda.filter((_, i) => i !== idx) })
                                }
                                className="p-1.5 text-slate-400 hover:text-[#C62828]"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {t(lang, 'fieldDiscussionSummary')}
                      </label>
                      <textarea
                        rows={2}
                        disabled={isReadOnly}
                        value={doc.discussionSummary || ''}
                        onChange={(e) => patchDoc({ discussionSummary: e.target.value })}
                        className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-medium text-slate-700">
                          {t(lang, 'fieldActionItems')}
                        </label>
                        {!isReadOnly && (
                          <button
                            type="button"
                            onClick={() =>
                              patchDoc({
                                actionItems: [
                                  ...doc.actionItems,
                                  { id: `ai-${Date.now()}`, who: '', what: '', byWhen: '' },
                                ],
                              })
                            }
                            className="text-xs text-[#0F7C80] hover:underline flex items-center gap-1"
                          >
                            <Plus className="w-3.5 h-3.5" /> {t(lang, 'add')}
                          </button>
                        )}
                      </div>
                      <div className="space-y-2">
                        {doc.actionItems.map((ai, idx) => (
                          <div key={ai.id} className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                            <input
                              type="text"
                              disabled={isReadOnly}
                              placeholder={t(lang, 'actionWho')}
                              value={ai.who}
                              onChange={(e) => {
                                const next = [...doc.actionItems];
                                next[idx] = { ...ai, who: e.target.value };
                                patchDoc({ actionItems: next });
                              }}
                              className="border border-slate-300 rounded px-2 py-1 text-xs"
                            />
                            <input
                              type="text"
                              disabled={isReadOnly}
                              placeholder={t(lang, 'actionWhat')}
                              value={ai.what}
                              onChange={(e) => {
                                const next = [...doc.actionItems];
                                next[idx] = { ...ai, what: e.target.value };
                                patchDoc({ actionItems: next });
                              }}
                              className="border border-slate-300 rounded px-2 py-1 text-xs"
                            />
                            <div className="flex gap-1">
                              <input
                                type="text"
                                disabled={isReadOnly}
                                placeholder={t(lang, 'actionByWhen')}
                                value={ai.byWhen}
                                onChange={(e) => {
                                  const next = [...doc.actionItems];
                                  next[idx] = { ...ai, byWhen: e.target.value };
                                  patchDoc({ actionItems: next });
                                }}
                                className="flex-1 border border-slate-300 rounded px-2 py-1 text-xs"
                              />
                              {!isReadOnly && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    patchDoc({
                                      actionItems: doc.actionItems.filter((x) => x.id !== ai.id),
                                    })
                                  }
                                  className="text-slate-400 hover:text-[#C62828] px-1"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* HR_POLICY */}
                {doc.type === DocumentType.HR_POLICY && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          {t(lang, 'fieldPolicyCode')}
                        </label>
                        <input
                          type="text"
                          disabled={isReadOnly}
                          value={doc.policyCode || ''}
                          onChange={(e) => patchDoc({ policyCode: e.target.value })}
                          className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm font-mono-num disabled:bg-slate-50"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          {t(lang, 'fieldPolicyVersion')}
                        </label>
                        <input
                          type="text"
                          disabled={isReadOnly}
                          value={doc.policyVersion || ''}
                          onChange={(e) => patchDoc({ policyVersion: e.target.value })}
                          className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm disabled:bg-slate-50"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {t(lang, 'fieldPolicyScope')} <span className="text-[#C62828]">*</span>
                      </label>
                      <input
                        type="text"
                        disabled={isReadOnly}
                        value={doc.policyScope || ''}
                        onChange={(e) => patchDoc({ policyScope: e.target.value })}
                        className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm disabled:bg-slate-50"
                      />
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-medium text-slate-700">
                          {t(lang, 'fieldLegalBasis')}
                        </label>
                        {!isReadOnly && (
                          <button
                            type="button"
                            onClick={() => patchDoc({ legalBasis: [...doc.legalBasis, ''] })}
                            className="text-xs text-[#0F7C80] hover:underline flex items-center gap-1"
                          >
                            <Plus className="w-3.5 h-3.5" /> {t(lang, 'add')}
                          </button>
                        )}
                      </div>
                      {doc.legalBasis.map((b, idx) => (
                        <div key={idx} className="flex gap-2">
                          <input
                            type="text"
                            disabled={isReadOnly}
                            value={b}
                            onChange={(e) => {
                              const next = [...doc.legalBasis];
                              next[idx] = e.target.value;
                              patchDoc({ legalBasis: next });
                            }}
                            className="flex-1 border border-slate-300 rounded-md px-3 py-1.5 text-sm disabled:bg-slate-50"
                          />
                          {!isReadOnly && (
                            <button
                              type="button"
                              onClick={() =>
                                patchDoc({ legalBasis: doc.legalBasis.filter((_, i) => i !== idx) })
                              }
                              className="p-1.5 text-slate-400 hover:text-[#C62828]"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-medium text-slate-700">
                          {t(lang, 'fieldPolicyChapters')} <span className="text-[#C62828]">*</span>
                        </label>
                        {!isReadOnly && (
                          <button
                            type="button"
                            onClick={() =>
                              patchDoc({
                                articles: [...doc.articles, { id: `hr-art-${Date.now()}`, text: '' }],
                              })
                            }
                            className="text-xs text-[#0F7C80] hover:underline flex items-center gap-1"
                          >
                            <Plus className="w-3.5 h-3.5" /> {t(lang, 'add')}
                          </button>
                        )}
                      </div>
                      {doc.articles.map((art, idx) => (
                        <div key={art.id} className="flex gap-2 items-start">
                          <span className="text-xs font-semibold text-slate-600 pt-2 whitespace-nowrap">
                            {t(lang, 'articlePrefix')} {idx + 1}
                          </span>
                          <textarea
                            rows={2}
                            disabled={isReadOnly}
                            value={art.text}
                            onChange={(e) => {
                              const next = [...doc.articles];
                              next[idx] = { ...art, text: e.target.value };
                              patchDoc({ articles: next });
                            }}
                            className="flex-1 border border-slate-300 rounded-md px-3 py-1.5 text-sm lao-prose disabled:bg-slate-50"
                          />
                          {!isReadOnly && doc.articles.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                patchDoc({
                                  articles: doc.articles.filter((a) => a.id !== art.id),
                                })
                              }
                              className="p-1.5 text-slate-400 hover:text-[#C62828]"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="space-y-2 pt-1">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-medium text-slate-700">
                          {t(lang, 'fieldLeavePolicyTable')} <span className="text-[#C62828]">*</span>
                        </label>
                        {!isReadOnly && (
                          <button
                            type="button"
                            onClick={() =>
                              patchDoc({
                                leavePolicyRules: [
                                  ...doc.leavePolicyRules,
                                  {
                                    id: `lpr-${Date.now()}`,
                                    leaveType: '',
                                    entitlement: '',
                                    carryOver: '',
                                    approvalNote: '',
                                  },
                                ],
                              })
                            }
                            className="text-xs text-[#0F7C80] hover:underline flex items-center gap-1"
                          >
                            <Plus className="w-3.5 h-3.5" /> {t(lang, 'addPolicyRule')}
                          </button>
                        )}
                      </div>
                      <div className="space-y-2">
                        {doc.leavePolicyRules.map((rule, idx) => (
                          <div
                            key={rule.id}
                            className="p-2.5 bg-slate-50 border border-slate-200 rounded-md space-y-1.5"
                          >
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                              <input
                                type="text"
                                disabled={isReadOnly}
                                placeholder={t(lang, 'colLeaveCategory')}
                                value={rule.leaveType}
                                onChange={(e) => {
                                  const next = [...doc.leavePolicyRules];
                                  next[idx] = { ...rule, leaveType: e.target.value };
                                  patchDoc({ leavePolicyRules: next });
                                }}
                                className="border border-slate-300 rounded px-2 py-1 text-xs bg-white disabled:bg-slate-100"
                              />
                              <input
                                type="text"
                                disabled={isReadOnly}
                                placeholder={t(lang, 'colEntitlement')}
                                value={rule.entitlement}
                                onChange={(e) => {
                                  const next = [...doc.leavePolicyRules];
                                  next[idx] = { ...rule, entitlement: e.target.value };
                                  patchDoc({ leavePolicyRules: next });
                                }}
                                className="border border-slate-300 rounded px-2 py-1 text-xs bg-white disabled:bg-slate-100"
                              />
                            </div>
                            <div className="flex gap-1.5">
                              <input
                                type="text"
                                disabled={isReadOnly}
                                placeholder={t(lang, 'colCarryOverRule')}
                                value={rule.carryOver}
                                onChange={(e) => {
                                  const next = [...doc.leavePolicyRules];
                                  next[idx] = { ...rule, carryOver: e.target.value };
                                  patchDoc({ leavePolicyRules: next });
                                }}
                                className="flex-1 border border-slate-300 rounded px-2 py-1 text-xs bg-white disabled:bg-slate-100"
                              />
                              <input
                                type="text"
                                disabled={isReadOnly}
                                placeholder={t(lang, 'colApprovalRule')}
                                value={rule.approvalNote}
                                onChange={(e) => {
                                  const next = [...doc.leavePolicyRules];
                                  next[idx] = { ...rule, approvalNote: e.target.value };
                                  patchDoc({ leavePolicyRules: next });
                                }}
                                className="flex-1 border border-slate-300 rounded px-2 py-1 text-xs bg-white disabled:bg-slate-100"
                              />
                              {!isReadOnly && doc.leavePolicyRules.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    patchDoc({
                                      leavePolicyRules: doc.leavePolicyRules.filter(
                                        (r) => r.id !== rule.id
                                      ),
                                    })
                                  }
                                  className="text-slate-400 hover:text-[#C62828] px-1"
                                  aria-label={t(lang, 'remove')}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Copy-to list */}
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-medium text-slate-700">
                      {t(lang, 'fieldCopyTo')}
                    </label>
                    {!isReadOnly && (
                      <button
                        type="button"
                        onClick={() => patchDoc({ copyTo: [...doc.copyTo, ''] })}
                        className="text-xs text-[#0F7C80] hover:underline flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" /> {t(lang, 'add')}
                      </button>
                    )}
                  </div>
                  {doc.copyTo.map((cc, idx) => (
                    <div key={idx} className="flex gap-2">
                      <input
                        type="text"
                        disabled={isReadOnly}
                        value={cc}
                        onChange={(e) => {
                          const next = [...doc.copyTo];
                          next[idx] = e.target.value;
                          patchDoc({ copyTo: next });
                        }}
                        className="flex-1 border border-slate-300 rounded-md px-3 py-1.5 text-sm"
                      />
                      {!isReadOnly && (
                        <button
                          type="button"
                          onClick={() =>
                            patchDoc({ copyTo: doc.copyTo.filter((_, i) => i !== idx) })
                          }
                          className="p-1.5 text-slate-400 hover:text-[#C62828]"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-slate-200 flex flex-wrap gap-2">
                {!isReadOnly && (
                  <>
                    <button
                      type="button"
                      onClick={handleSaveDraft}
                      className="px-3.5 py-2 text-xs font-medium rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 whitespace-nowrap"
                    >
                      {t(lang, 'btnSaveDraft')}
                    </button>
                    {doc.status === DocumentStatus.DRAFT && (
                      <button
                        type="button"
                        onClick={handleSubmitForReview}
                        className="px-3.5 py-2 text-xs font-medium rounded-md border border-[#0F7C80] text-[#0F7C80] bg-white hover:bg-[#0F7C80]/5 inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <Send className="w-3.5 h-3.5" />
                        {t(lang, 'btnSubmitReview')}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={!canIssue}
                      onClick={handleIssue}
                      className="px-4 py-2 text-xs font-medium rounded-md bg-[#0F7C80] text-white hover:bg-[#0b6164] disabled:opacity-45 disabled:cursor-not-allowed inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <FileCheck className="w-3.5 h-3.5" />
                      {t(lang, 'btnIssue')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setCancelModalOpen(true)}
                      className="px-3.5 py-2 text-xs font-medium rounded-md border border-red-200 text-[#C62828] hover:bg-red-50 inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      {t(lang, 'btnCancelDoc')}
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={handleExportPdf}
                  className="px-3.5 py-2 text-xs font-medium rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  {t(lang, 'exportPdf')}
                </button>
                <button
                  type="button"
                  onClick={handleExportWord}
                  title={wordExportError || t(lang, 'exportWord')}
                  className="px-3.5 py-2 text-xs font-medium rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <FileText className="w-3.5 h-3.5" />
                  {t(lang, 'exportWord')}
                </button>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="px-3.5 py-2 text-xs font-medium rounded-md bg-[#0B2A4A] text-white hover:bg-[#09213a] inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5" />
                  {t(lang, 'print')}
                </button>
              </div>
            </div>

            {/* Right Live A4 Preview / Policy Reader */}
            <div className="xl:col-span-7 space-y-2">
              <div className="no-print flex flex-wrap items-center justify-between gap-2 px-1">
                <h2 className="text-sm font-semibold text-[#0B2A4A] lao-prose">
                  {doc.type === DocumentType.HR_POLICY && previewTab === 'policy'
                    ? t(lang, 'viewerTabPolicyReader')
                    : t(lang, 'a4PreviewHeading')}
                </h2>
                <div className="flex items-center gap-2">
                  {doc.type === DocumentType.HR_POLICY && (
                    <div className="inline-flex rounded-md border border-slate-200 bg-slate-100 p-0.5 text-xs font-medium">
                      <button
                        type="button"
                        onClick={() => setPreviewTab('a4')}
                        className={`px-2.5 py-1 rounded transition-colors ${
                          previewTab === 'a4'
                            ? 'bg-white text-[#0B2A4A] shadow-xs font-semibold'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {t(lang, 'viewerTabA4')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewTab('policy')}
                        className={`px-2.5 py-1 rounded transition-colors ${
                          previewTab === 'policy'
                            ? 'bg-white text-[#0B2A4A] shadow-xs font-semibold'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {t(lang, 'viewerTabPolicyReader')}
                      </button>
                    </div>
                  )}
                  <span className="text-xs text-slate-500">A4 · 210 × 297 mm (20/20/20/30 mm)</span>
                </div>
              </div>
              {doc.type === DocumentType.HR_POLICY && previewTab === 'policy' ? (
                <HrPolicyReaderCard doc={doc} signers={signers} lang={lang} useBE={useBE} />
              ) : (
                <A4Preview doc={doc} signers={signers} lang={lang} useBE={useBE} />
              )}
            </div>
          </div>

          {/* Cancel Modal */}
          {cancelModalOpen && (
            <div className="no-print fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
              <div className="bg-white rounded-lg border border-slate-200 max-w-md w-full p-5 space-y-4">
                <h3 className="text-base font-bold text-[#0B2A4A]">{t(lang, 'btnCancelDoc')}</h3>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t(lang, 'cancelReasonPrompt')} <span className="text-[#C62828]">*</span>
                  </label>
                  <textarea
                    rows={3}
                    value={cancelReason}
                    onChange={(e) => {
                      setCancelReason(e.target.value);
                      setCancelError('');
                    }}
                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                  />
                  {cancelError && <p className="text-xs text-[#C62828] mt-1">{cancelError}</p>}
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setCancelModalOpen(false)}
                    className="px-4 py-2 text-sm border border-slate-300 rounded-md"
                  >
                    {t(lang, 'close')}
                  </button>
                  <button
                    type="button"
                    onClick={handleCancelSubmit}
                    className="px-4 py-2 text-sm bg-[#C62828] text-white rounded-md font-medium"
                  >
                    {t(lang, 'confirm')}
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
