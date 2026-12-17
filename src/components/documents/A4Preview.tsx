import React from 'react';
import { t } from '../../i18n/dictionary';
import { DocumentStatus, DocumentType, Language, OfficialDocument, Signer } from '../../types';
import { formatDateDDMMYYYY, formatOfficialDateline } from '../../utils/format';

interface A4PreviewProps {
  doc: OfficialDocument;
  signers: Signer[];
  lang: Language;
  useBE: boolean;
}

export const A4Preview: React.FC<A4PreviewProps> = ({ doc, signers, lang, useBE }) => {
  const signer = signers.find((s) => s.id === doc.signerId);
  const toConfirm = t(lang, 'toConfirm');
  const val = (v?: string) => (v && v.trim() ? v : toConfirm);
  const isDraftWatermark = doc.status !== DocumentStatus.ISSUED;

  const orgName = lang === 'lo' ? doc.orgNameLo : doc.orgNameEn;
  const location = lang === 'lo' ? doc.locationLo : doc.locationEn;
  const docNumDisplay = doc.documentNumber
    ? doc.documentNumber
    : `${t(lang, 'docNumberPrefix')} ${toConfirm}`;
  const datelineDisplay = formatOfficialDateline(doc.date, location, lang, useBE);

  return (
    <div className="w-full overflow-x-auto pb-2">
      <div className="min-w-[320px] flex justify-center">
        <div
          className="a4-sheet border border-slate-200 shadow-md print-only-container origin-top"
          style={{
            maxWidth: '100%',
          }}
        >
          {/* Draft watermark only when NOT issued */}
          {isDraftWatermark && (
            <div
              aria-hidden="true"
              className="a4-watermark pointer-events-none select-none absolute inset-0 flex items-center justify-center overflow-hidden"
            >
              <span className="text-5xl md:text-6xl font-bold tracking-widest text-amber-700/15 -rotate-35 whitespace-nowrap">
                {t(lang, 'draftWatermark')}
              </span>
            </div>
          )}

          {/* 1. National Header (non-repeating on subsequent printed pages) */}
          {doc.hasNationalHeader && (
            <header className="text-center font-bold mb-4 relative z-10">
              <p>{t(lang, 'nationalMottoLine1')}</p>
              <p>{t(lang, 'nationalMottoLine2')}</p>
              <p className="mt-1 tracking-wider">{t(lang, 'nationalOrnament')}</p>
            </header>
          )}

          {/* 2. Org name left (bold), Document Number & Dateline right */}
          <div className="flex flex-col sm:flex-row justify-between items-start gap-2 mb-5 relative z-10">
            <div className="font-bold max-w-[55%] lao-name">{val(orgName)}</div>
            <div className="text-right self-end sm:self-auto">
              <p className="tabular-nums">{docNumDisplay}</p>
              <p className="tabular-nums">{datelineDisplay}</p>
            </div>
          </div>

          {/* 3. Optional centred title + ຮຽນ, ເລື່ອງ, ອ້າງອີງ */}
          <div className="mb-4 relative z-10 space-y-1">
            {(doc.title || doc.type === DocumentType.CERTIFICATE) && (
              <h2 className="a4-sheet-title text-center mb-3">
                {doc.type === DocumentType.CERTIFICATE
                  ? lang === 'lo'
                    ? 'ໃບຢັ້ງຢືນ'
                    : 'CERTIFICATE'
                  : val(doc.title)}
              </h2>
            )}

            {(doc.type === DocumentType.LETTER || doc.type === DocumentType.INVITATION) && (
              <p>
                <span className="font-bold">{t(lang, 'labelTo')} </span>
                <span>{val(doc.to)}</span>
              </p>
            )}

            {(doc.type === DocumentType.LETTER ||
              doc.type === DocumentType.INVITATION ||
              doc.type === DocumentType.DECISION ||
              doc.type === DocumentType.HR_POLICY) && (
              <p>
                <span className="font-bold">{t(lang, 'labelSubject')} </span>
                <span>{val(doc.subject)}</span>
              </p>
            )}

            {doc.references.filter((r) => r.trim()).length > 0 && (
              <div>
                {doc.references
                  .filter((r) => r.trim())
                  .map((ref, idx) => (
                    <p key={idx}>
                      <span className="font-bold">{idx === 0 ? `${t(lang, 'labelReference')} ` : '           '}</span>
                      <span>{ref}</span>
                    </p>
                  ))}
              </div>
            )}
          </div>

          {/* 4. Body */}
          <div className="relative z-10 space-y-3 text-justify">
            {(doc.type === DocumentType.LETTER ||
              doc.type === DocumentType.INVITATION ||
              doc.type === DocumentType.NOTICE) && (
              <>
                {doc.type === DocumentType.NOTICE && doc.effectiveDate && (
                  <p className="a4-indent">
                    <span className="font-bold">{t(lang, 'fieldEffectiveDate')}: </span>
                    <span className="tabular-nums">{formatDateDDMMYYYY(doc.effectiveDate, useBE)}</span>
                  </p>
                )}

                {doc.bodyParagraphs.map((para, i) => (
                  <p key={i} className="a4-indent">
                    {val(para)}
                  </p>
                ))}

                {doc.type === DocumentType.INVITATION && (
                  <ol className="a4-list-indent list-decimal space-y-1">
                    <li>
                      <span className="font-bold">{t(lang, 'fieldEventDate')}: </span>
                      <span className="tabular-nums">{formatDateDDMMYYYY(doc.eventDate, useBE)}</span>
                    </li>
                    <li>
                      <span className="font-bold">{t(lang, 'fieldEventTime')}: </span>
                      <span>{val(doc.eventTime)}</span>
                    </li>
                    <li>
                      <span className="font-bold">{t(lang, 'fieldEventPlace')}: </span>
                      <span>{val(doc.eventPlace)}</span>
                    </li>
                  </ol>
                )}

                {doc.numberedItems.filter((item) => item.trim()).length > 0 && (
                  <ol className="a4-list-indent list-decimal space-y-1">
                    {doc.numberedItems
                      .filter((item) => item.trim())
                      .map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                  </ol>
                )}
              </>
            )}

            {doc.type === DocumentType.DECISION && (
              <>
                {doc.legalBasis.filter((b) => b.trim()).map((basis, idx) => (
                  <p key={idx} className="a4-indent">
                    {basis}
                  </p>
                ))}
                <div className="space-y-2 pt-2">
                  {doc.articles.map((art, idx) => (
                    <p key={art.id} className="a4-indent">
                      <span className="font-bold">
                        {t(lang, 'articlePrefix')} {idx + 1}:{' '}
                      </span>
                      <span>{val(art.text)}</span>
                    </p>
                  ))}
                </div>
              </>
            )}

            {doc.type === DocumentType.CERTIFICATE && (
              <div className="space-y-3 pt-2">
                <p className="a4-indent">
                  <span className="font-bold">{t(lang, 'fieldHolderName')}: </span>
                  <span className="font-bold lao-name">{val(doc.holderName)}</span>
                </p>
                <p className="a4-indent">
                  <span className="font-bold">{t(lang, 'fieldHolderPosition')}: </span>
                  <span>{val(doc.holderPosition)}</span>
                </p>
                <p className="a4-indent">{val(doc.certifiedStatement)}</p>
                <p className="a4-indent tabular-nums">
                  <span>{t(lang, 'fieldStartDate')}: </span>
                  <span>{formatDateDDMMYYYY(doc.startDate, useBE)}</span>
                  <span> — </span>
                  <span>{t(lang, 'fieldEndDate')}: </span>
                  <span>{formatDateDDMMYYYY(doc.endDate, useBE)}</span>
                </p>
                <p className="a4-indent pt-1">{t(lang, 'certificateFixedClosing')}</p>
              </div>
            )}

            {doc.type === DocumentType.REPORT && (
              <div className="space-y-2.5">
                <p className="a4-indent">
                  <span className="font-bold">{t(lang, 'fieldReportPeriod')}: </span>
                  <span>{val(doc.reportPeriod)}</span>
                  {' · '}
                  <span className="font-bold">{t(lang, 'fieldReportAuthor')}: </span>
                  <span>{val(doc.reportAuthor)}</span>
                </p>
                <p className="a4-indent">{val(doc.reportSummary)}</p>
                <p className="a4-indent">
                  <span className="font-bold">{t(lang, 'fieldReportResults')}: </span>
                  <span>{val(doc.reportResults)}</span>
                </p>
                {doc.reportProblems && (
                  <p className="a4-indent">
                    <span className="font-bold">{t(lang, 'fieldReportProblems')}: </span>
                    <span>{doc.reportProblems}</span>
                  </p>
                )}
                {doc.reportNextSteps && (
                  <p className="a4-indent">
                    <span className="font-bold">{t(lang, 'fieldReportNextSteps')}: </span>
                    <span>{doc.reportNextSteps}</span>
                  </p>
                )}
              </div>
            )}

            {doc.type === DocumentType.MINUTES && (
              <div className="space-y-2.5 text-left">
                <p>
                  <span className="font-bold">{t(lang, 'fieldMeetingTime')}: </span>
                  <span>{val(doc.meetingTime)}</span>
                  {' · '}
                  <span className="font-bold">{t(lang, 'fieldMeetingPlace')}: </span>
                  <span>{val(doc.meetingPlace)}</span>
                </p>
                <p>
                  <span className="font-bold">{t(lang, 'fieldMeetingChair')}: </span>
                  <span className="lao-name">{val(doc.meetingChair)}</span>
                </p>
                <div>
                  <span className="font-bold">{t(lang, 'fieldAttendees')}: </span>
                  <span>{doc.attendees.filter((a) => a.trim()).join(', ') || toConfirm}</span>
                </div>
                <div>
                  <p className="font-bold">{t(lang, 'fieldAgenda')}:</p>
                  <ol className="a4-list-indent list-decimal">
                    {doc.agenda.filter((a) => a.trim()).map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ol>
                </div>
                {doc.discussionSummary && (
                  <p className="a4-indent text-justify">{doc.discussionSummary}</p>
                )}
                {doc.decisions.filter((d) => d.trim()).length > 0 && (
                  <div>
                    <p className="font-bold">{t(lang, 'fieldDecisions')}:</p>
                    <ol className="a4-list-indent list-decimal">
                      {doc.decisions.filter((d) => d.trim()).map((d, idx) => (
                        <li key={idx}>{d}</li>
                      ))}
                    </ol>
                  </div>
                )}
                {doc.actionItems.length > 0 && (
                  <div className="pt-1">
                    <p className="font-bold mb-1">{t(lang, 'fieldActionItems')}:</p>
                    <table className="w-full border-collapse border border-slate-400 text-[11pt]">
                      <thead>
                        <tr className="bg-slate-100">
                          <th className="border border-slate-400 px-2 py-1 text-left">{t(lang, 'actionWho')}</th>
                          <th className="border border-slate-400 px-2 py-1 text-left">{t(lang, 'actionWhat')}</th>
                          <th className="border border-slate-400 px-2 py-1 text-left">{t(lang, 'actionByWhen')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {doc.actionItems.map((item) => (
                          <tr key={item.id}>
                            <td className="border border-slate-400 px-2 py-1">{val(item.who)}</td>
                            <td className="border border-slate-400 px-2 py-1">{val(item.what)}</td>
                            <td className="border border-slate-400 px-2 py-1 tabular-nums">{val(item.byWhen)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {doc.type === DocumentType.HR_POLICY && (
              <div className="space-y-3 text-left">
                <p className="text-[11pt]">
                  <span className="font-bold">{t(lang, 'fieldPolicyCode')}: </span>
                  <span className="font-mono-num">{val(doc.policyCode)}</span>
                  {' · '}
                  <span className="font-bold">{t(lang, 'fieldPolicyVersion')}: </span>
                  <span className="tabular-nums">{val(doc.policyVersion)}</span>
                  {' · '}
                  <span className="font-bold">{t(lang, 'fieldEffectiveDate')}: </span>
                  <span className="tabular-nums">{formatDateDDMMYYYY(doc.effectiveDate, useBE)}</span>
                </p>

                <p className="text-justify">
                  <span className="font-bold">{t(lang, 'fieldPolicyScope')}: </span>
                  <span>{val(doc.policyScope)}</span>
                </p>

                {doc.legalBasis.filter((b) => b.trim()).length > 0 && (
                  <div className="space-y-1 text-justify">
                    {doc.legalBasis
                      .filter((b) => b.trim())
                      .map((basis, idx) => (
                        <p key={idx} className="a4-indent">
                          {basis}
                        </p>
                      ))}
                  </div>
                )}

                <div className="space-y-2 pt-1 text-justify">
                  {doc.articles.map((art, idx) => (
                    <p key={art.id} className="a4-indent">
                      <span className="font-bold">
                        {t(lang, 'articlePrefix')} {idx + 1}:{' '}
                      </span>
                      <span>{val(art.text)}</span>
                    </p>
                  ))}
                </div>

                {doc.leavePolicyRules.length > 0 && (
                  <div className="pt-2">
                    <p className="font-bold mb-1.5">{t(lang, 'fieldLeavePolicyTable')}:</p>
                    <table className="w-full border-collapse border border-slate-400 text-[10.5pt]">
                      <thead>
                        <tr className="bg-slate-100">
                          <th className="border border-slate-400 px-2 py-1 text-left">
                            {t(lang, 'colLeaveCategory')}
                          </th>
                          <th className="border border-slate-400 px-2 py-1 text-left">
                            {t(lang, 'colEntitlement')}
                          </th>
                          <th className="border border-slate-400 px-2 py-1 text-left">
                            {t(lang, 'colCarryOverRule')}
                          </th>
                          <th className="border border-slate-400 px-2 py-1 text-left">
                            {t(lang, 'colApprovalRule')}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {doc.leavePolicyRules.map((rule) => (
                          <tr key={rule.id}>
                            <td className="border border-slate-400 px-2 py-1 font-semibold">
                              {val(rule.leaveType)}
                            </td>
                            <td className="border border-slate-400 px-2 py-1">
                              {val(rule.entitlement)}
                            </td>
                            <td className="border border-slate-400 px-2 py-1">
                              {val(rule.carryOver)}
                            </td>
                            <td className="border border-slate-400 px-2 py-1">
                              {val(rule.approvalNote)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* 5. Closing courtesy line (not used for CERTIFICATE) */}
            {doc.type !== DocumentType.CERTIFICATE && doc.type !== DocumentType.MINUTES && (
              <p className="a4-indent pt-2">{doc.closing || t(lang, 'defaultCourtesyClosing')}</p>
            )}
          </div>

          {/* 6. Signature Block */}
          {doc.type === DocumentType.MINUTES ? (
            <div className="mt-8 grid grid-cols-2 gap-6 relative z-10 text-center">
              <div>
                <p className="font-bold">{t(lang, 'fieldMeetingSecretary')}</p>
                <div className="h-16" aria-hidden="true" />
                <p className="font-bold lao-name">{val(doc.meetingSecretary)}</p>
              </div>
              <div>
                <p className="font-bold">{t(lang, 'fieldMeetingChair')}</p>
                <div className="h-16" aria-hidden="true" />
                <p className="font-bold lao-name">{val(doc.meetingChair)}</p>
              </div>
            </div>
          ) : (
            <div className="mt-8 flex justify-end relative z-10">
              <div className="w-1/2 text-center">
                <p className="font-bold">
                  {signer ? (lang === 'lo' ? signer.titleLo : signer.titleEn) : toConfirm}
                </p>
                {/* Four blank lines for signature and stamp */}
                <div className="h-16" aria-hidden="true" />
                <p className="font-bold lao-name">
                  {signer ? (lang === 'lo' ? signer.nameLo : signer.nameEn) : toConfirm}
                </p>
              </div>
            </div>
          )}

          {/* 7. Copy-to list at bottom left, 11pt */}
          {doc.copyTo.filter((c) => c.trim()).length > 0 && (
            <div className="mt-8 text-[11pt] relative z-10">
              <p className="font-bold">{t(lang, 'labelCopyTo')}</p>
              <ul className="pl-3 space-y-0.5">
                {doc.copyTo
                  .filter((c) => c.trim())
                  .map((cc, idx) => (
                    <li key={idx}>- {cc}</li>
                  ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
