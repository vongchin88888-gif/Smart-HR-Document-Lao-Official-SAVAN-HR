import {
  AlignmentType,
  Document,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
  BorderStyle,
  convertMillimetersToTwip,
} from 'docx';
import { t } from '../i18n/dictionary';
import { DocumentType, Language, OfficialDocument, Signer } from '../types';
import { formatDateDDMMYYYY, formatOfficialDateline } from './format';

const FONT_NAME = 'Phetsarath OT';
const BODY_SIZE = 24; // 12pt in half-points
const TITLE_SIZE = 28; // 14pt in half-points
const CC_SIZE = 22; // 11pt in half-points

function noBorder() {
  return {
    top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  };
}

export async function exportDocumentToWord(
  doc: OfficialDocument,
  signer: Signer | undefined,
  lang: Language,
  useBE: boolean
): Promise<void> {
  const children: Array<Paragraph | Table> = [];
  const orConfirm = (val: string | undefined) => (val && val.trim() ? val : t(lang, 'toConfirm'));

  if (doc.hasNationalHeader) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 40 },
        children: [new TextRun({ text: t(lang, 'nationalMottoLine1'), bold: true, size: BODY_SIZE, font: FONT_NAME })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 40 },
        children: [new TextRun({ text: t(lang, 'nationalMottoLine2'), bold: true, size: BODY_SIZE, font: FONT_NAME })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 180 },
        children: [new TextRun({ text: t(lang, 'nationalOrnament'), bold: true, size: BODY_SIZE, font: FONT_NAME })],
      })
    );
  }

  const orgName = lang === 'lo' ? doc.orgNameLo : doc.orgNameEn;
  const location = lang === 'lo' ? doc.locationLo : doc.locationEn;
  const docNumText = doc.documentNumber
    ? doc.documentNumber
    : `${t(lang, 'docNumberPrefix')} ${t(lang, 'toConfirm')}`;
  const datelineText = formatOfficialDateline(doc.date, location, lang, useBE);

  // Header metadata two-column borderless table
  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              borders: noBorder(),
              width: { size: 50, type: WidthType.PERCENTAGE },
              children: [
                new Paragraph({
                  children: [new TextRun({ text: orConfirm(orgName), bold: true, size: BODY_SIZE, font: FONT_NAME })],
                }),
              ],
            }),
            new TableCell({
              borders: noBorder(),
              width: { size: 50, type: WidthType.PERCENTAGE },
              children: [
                new Paragraph({
                  alignment: AlignmentType.RIGHT,
                  children: [new TextRun({ text: docNumText, size: BODY_SIZE, font: FONT_NAME })],
                }),
                new Paragraph({
                  alignment: AlignmentType.RIGHT,
                  children: [new TextRun({ text: datelineText, size: BODY_SIZE, font: FONT_NAME })],
                }),
              ],
            }),
          ],
        }),
      ],
    })
  );

  children.push(new Paragraph({ text: '', spacing: { after: 120 } }));

  if (doc.title || doc.type === DocumentType.CERTIFICATE) {
    const titleStr =
      doc.type === DocumentType.CERTIFICATE
        ? lang === 'lo'
          ? 'ໃບຢັ້ງຢືນ'
          : 'CERTIFICATE'
        : doc.title || '';
    if (titleStr) {
      children.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 120 },
          children: [new TextRun({ text: titleStr, bold: true, size: TITLE_SIZE, font: FONT_NAME })],
        })
      );
    }
  }

  if (doc.type === DocumentType.LETTER || doc.type === DocumentType.INVITATION) {
    children.push(
      new Paragraph({
        spacing: { after: 60 },
        children: [
          new TextRun({ text: `${t(lang, 'labelTo')} `, bold: true, size: BODY_SIZE, font: FONT_NAME }),
          new TextRun({ text: orConfirm(doc.to), size: BODY_SIZE, font: FONT_NAME }),
        ],
      })
    );
  }

  if (
    doc.type === DocumentType.LETTER ||
    doc.type === DocumentType.INVITATION ||
    doc.type === DocumentType.DECISION ||
    doc.type === DocumentType.HR_POLICY
  ) {
    children.push(
      new Paragraph({
        spacing: { after: 60 },
        children: [
          new TextRun({ text: `${t(lang, 'labelSubject')} `, bold: true, size: BODY_SIZE, font: FONT_NAME }),
          new TextRun({ text: orConfirm(doc.subject), size: BODY_SIZE, font: FONT_NAME }),
        ],
      })
    );
  }

  doc.references.filter(Boolean).forEach((ref) => {
    children.push(
      new Paragraph({
        spacing: { after: 60 },
        children: [
          new TextRun({ text: `${t(lang, 'labelReference')} `, bold: true, size: BODY_SIZE, font: FONT_NAME }),
          new TextRun({ text: ref, size: BODY_SIZE, font: FONT_NAME }),
        ],
      })
    );
  });

  // Body by type
  if (
    doc.type === DocumentType.LETTER ||
    doc.type === DocumentType.INVITATION ||
    doc.type === DocumentType.NOTICE
  ) {
    doc.bodyParagraphs.forEach((p) => {
      children.push(
        new Paragraph({
          alignment: AlignmentType.BOTH,
          indent: { firstLine: convertMillimetersToTwip(12.5) },
          spacing: { after: 100, line: 276 },
          children: [new TextRun({ text: orConfirm(p), size: BODY_SIZE, font: FONT_NAME })],
        })
      );
    });
    if (doc.type === DocumentType.INVITATION) {
      const eventLines = [
        `${t(lang, 'fieldEventDate')}: ${formatDateDDMMYYYY(doc.eventDate, useBE)}`,
        `${t(lang, 'fieldEventTime')}: ${orConfirm(doc.eventTime)}`,
        `${t(lang, 'fieldEventPlace')}: ${orConfirm(doc.eventPlace)}`,
      ];
      eventLines.forEach((line, idx) => {
        children.push(
          new Paragraph({
            indent: { left: convertMillimetersToTwip(10) },
            spacing: { after: 60 },
            children: [new TextRun({ text: `${idx + 1}. ${line}`, size: BODY_SIZE, font: FONT_NAME })],
          })
        );
      });
    }
    doc.numberedItems.filter(Boolean).forEach((item, idx) => {
      children.push(
        new Paragraph({
          indent: { left: convertMillimetersToTwip(10) },
          spacing: { after: 60 },
          children: [new TextRun({ text: `${idx + 1}. ${item}`, size: BODY_SIZE, font: FONT_NAME })],
        })
      );
    });
  } else if (doc.type === DocumentType.DECISION) {
    doc.legalBasis.filter(Boolean).forEach((b) => {
      children.push(
        new Paragraph({
          alignment: AlignmentType.BOTH,
          indent: { firstLine: convertMillimetersToTwip(12.5) },
          spacing: { after: 60 },
          children: [new TextRun({ text: b, size: BODY_SIZE, font: FONT_NAME })],
        })
      );
    });
    doc.articles.forEach((art, idx) => {
      children.push(
        new Paragraph({
          alignment: AlignmentType.BOTH,
          indent: { firstLine: convertMillimetersToTwip(12.5) },
          spacing: { after: 80 },
          children: [
            new TextRun({
              text: `${t(lang, 'articlePrefix')} ${idx + 1}: `,
              bold: true,
              size: BODY_SIZE,
              font: FONT_NAME,
            }),
            new TextRun({ text: orConfirm(art.text), size: BODY_SIZE, font: FONT_NAME }),
          ],
        })
      );
    });
  } else if (doc.type === DocumentType.CERTIFICATE) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.BOTH,
        indent: { firstLine: convertMillimetersToTwip(12.5) },
        spacing: { after: 100 },
        children: [
          new TextRun({
            text: `${t(lang, 'fieldHolderName')}: ${orConfirm(doc.holderName)} (${orConfirm(doc.holderPosition)})`,
            size: BODY_SIZE,
            font: FONT_NAME,
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.BOTH,
        indent: { firstLine: convertMillimetersToTwip(12.5) },
        spacing: { after: 100 },
        children: [new TextRun({ text: orConfirm(doc.certifiedStatement), size: BODY_SIZE, font: FONT_NAME })],
      }),
      new Paragraph({
        alignment: AlignmentType.BOTH,
        indent: { firstLine: convertMillimetersToTwip(12.5) },
        spacing: { after: 100 },
        children: [
          new TextRun({
            text: `${t(lang, 'fieldStartDate')}: ${formatDateDDMMYYYY(doc.startDate, useBE)} — ${t(lang, 'fieldEndDate')}: ${formatDateDDMMYYYY(doc.endDate, useBE)}`,
            size: BODY_SIZE,
            font: FONT_NAME,
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.BOTH,
        indent: { firstLine: convertMillimetersToTwip(12.5) },
        spacing: { after: 140 },
        children: [new TextRun({ text: t(lang, 'certificateFixedClosing'), size: BODY_SIZE, font: FONT_NAME })],
      })
    );
  } else if (doc.type === DocumentType.REPORT) {
    const sections = [
      `${t(lang, 'fieldReportPeriod')}: ${orConfirm(doc.reportPeriod)} | ${t(lang, 'fieldReportAuthor')}: ${orConfirm(doc.reportAuthor)}`,
      orConfirm(doc.reportSummary),
      `${t(lang, 'fieldReportResults')}: ${orConfirm(doc.reportResults)}`,
      `${t(lang, 'fieldReportProblems')}: ${doc.reportProblems || '—'}`,
      `${t(lang, 'fieldReportNextSteps')}: ${doc.reportNextSteps || '—'}`,
    ];
    sections.forEach((sec) => {
      children.push(
        new Paragraph({
          alignment: AlignmentType.BOTH,
          indent: { firstLine: convertMillimetersToTwip(12.5) },
          spacing: { after: 80 },
          children: [new TextRun({ text: sec, size: BODY_SIZE, font: FONT_NAME })],
        })
      );
    });
  } else if (doc.type === DocumentType.MINUTES) {
    children.push(
      new Paragraph({
        spacing: { after: 60 },
        children: [
          new TextRun({
            text: `${t(lang, 'fieldMeetingTime')}: ${orConfirm(doc.meetingTime)} | ${t(lang, 'fieldMeetingPlace')}: ${orConfirm(doc.meetingPlace)}`,
            size: BODY_SIZE,
            font: FONT_NAME,
          }),
        ],
      }),
      new Paragraph({
        spacing: { after: 60 },
        children: [
          new TextRun({
            text: `${t(lang, 'fieldMeetingChair')}: ${orConfirm(doc.meetingChair)}`,
            size: BODY_SIZE,
            font: FONT_NAME,
          }),
        ],
      }),
      new Paragraph({
        spacing: { after: 60 },
        children: [
          new TextRun({
            text: `${t(lang, 'fieldAttendees')}: ${doc.attendees.filter(Boolean).join(', ') || t(lang, 'toConfirm')}`,
            size: BODY_SIZE,
            font: FONT_NAME,
          }),
        ],
      })
    );
    if (doc.discussionSummary) {
      children.push(
        new Paragraph({
          alignment: AlignmentType.BOTH,
          indent: { firstLine: convertMillimetersToTwip(12.5) },
          spacing: { after: 80 },
          children: [new TextRun({ text: doc.discussionSummary, size: BODY_SIZE, font: FONT_NAME })],
        })
      );
    }
  } else if (doc.type === DocumentType.HR_POLICY) {
    children.push(
      new Paragraph({
        spacing: { after: 60 },
        children: [
          new TextRun({
            text: `${t(lang, 'fieldPolicyCode')}: ${orConfirm(doc.policyCode)} | ${t(lang, 'fieldPolicyVersion')}: ${orConfirm(doc.policyVersion)} | ${t(lang, 'fieldEffectiveDate')}: ${formatDateDDMMYYYY(doc.effectiveDate, useBE)}`,
            size: BODY_SIZE,
            font: FONT_NAME,
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.BOTH,
        spacing: { after: 80 },
        children: [
          new TextRun({ text: `${t(lang, 'fieldPolicyScope')}: `, bold: true, size: BODY_SIZE, font: FONT_NAME }),
          new TextRun({ text: orConfirm(doc.policyScope), size: BODY_SIZE, font: FONT_NAME }),
        ],
      })
    );

    doc.legalBasis.filter(Boolean).forEach((b) => {
      children.push(
        new Paragraph({
          alignment: AlignmentType.BOTH,
          indent: { firstLine: convertMillimetersToTwip(12.5) },
          spacing: { after: 60 },
          children: [new TextRun({ text: b, size: BODY_SIZE, font: FONT_NAME })],
        })
      );
    });

    doc.articles.forEach((art, idx) => {
      children.push(
        new Paragraph({
          alignment: AlignmentType.BOTH,
          indent: { firstLine: convertMillimetersToTwip(12.5) },
          spacing: { after: 80 },
          children: [
            new TextRun({
              text: `${t(lang, 'articlePrefix')} ${idx + 1}: `,
              bold: true,
              size: BODY_SIZE,
              font: FONT_NAME,
            }),
            new TextRun({ text: orConfirm(art.text), size: BODY_SIZE, font: FONT_NAME }),
          ],
        })
      );
    });

    if (doc.leavePolicyRules.length > 0) {
      children.push(
        new Paragraph({
          spacing: { before: 120, after: 80 },
          children: [
            new TextRun({
              text: `${t(lang, 'fieldLeavePolicyTable')}:`,
              bold: true,
              size: BODY_SIZE,
              font: FONT_NAME,
            }),
          ],
        })
      );

      const headerRow = new TableRow({
        children: [
          t(lang, 'colLeaveCategory'),
          t(lang, 'colEntitlement'),
          t(lang, 'colCarryOverRule'),
          t(lang, 'colApprovalRule'),
        ].map(
          (headerText) =>
            new TableCell({
              children: [
                new Paragraph({
                  children: [new TextRun({ text: headerText, bold: true, size: CC_SIZE, font: FONT_NAME })],
                }),
              ],
            })
        ),
      });

      const bodyRows = doc.leavePolicyRules.map(
        (rule) =>
          new TableRow({
            children: [
              orConfirm(rule.leaveType),
              orConfirm(rule.entitlement),
              orConfirm(rule.carryOver),
              orConfirm(rule.approvalNote),
            ].map(
              (cellText, cellIdx) =>
                new TableCell({
                  children: [
                    new Paragraph({
                      children: [
                        new TextRun({
                          text: cellText,
                          bold: cellIdx === 0,
                          size: CC_SIZE,
                          font: FONT_NAME,
                        }),
                      ],
                    }),
                  ],
                })
            ),
          })
      );

      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [headerRow, ...bodyRows],
        })
      );
    }
  }

  if (doc.type !== DocumentType.CERTIFICATE) {
    children.push(
      new Paragraph({
        indent: { firstLine: convertMillimetersToTwip(12.5) },
        spacing: { before: 80, after: 180 },
        children: [
          new TextRun({
            text: doc.closing || t(lang, 'defaultCourtesyClosing'),
            size: BODY_SIZE,
            font: FONT_NAME,
          }),
        ],
      })
    );
  }

  // Signature block
  const signerTitle = signer ? (lang === 'lo' ? signer.titleLo : signer.titleEn) : t(lang, 'toConfirm');
  const signerName = signer ? (lang === 'lo' ? signer.nameLo : signer.nameEn) : t(lang, 'toConfirm');

  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              borders: noBorder(),
              width: { size: 50, type: WidthType.PERCENTAGE },
              children: [new Paragraph({ text: '' })],
            }),
            new TableCell({
              borders: noBorder(),
              width: { size: 50, type: WidthType.PERCENTAGE },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [new TextRun({ text: signerTitle, bold: true, size: BODY_SIZE, font: FONT_NAME })],
                }),
                new Paragraph({ text: '' }),
                new Paragraph({ text: '' }),
                new Paragraph({ text: '' }),
                new Paragraph({ text: '' }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [new TextRun({ text: signerName, bold: true, size: BODY_SIZE, font: FONT_NAME })],
                }),
              ],
            }),
          ],
        }),
      ],
    })
  );

  // Copy-to at bottom left (11pt)
  if (doc.copyTo.filter(Boolean).length > 0) {
    children.push(
      new Paragraph({
        spacing: { before: 180, after: 40 },
        children: [new TextRun({ text: t(lang, 'labelCopyTo'), bold: true, size: CC_SIZE, font: FONT_NAME })],
      })
    );
    doc.copyTo.filter(Boolean).forEach((cc) => {
      children.push(
        new Paragraph({
          spacing: { after: 20 },
          children: [new TextRun({ text: `- ${cc}`, size: CC_SIZE, font: FONT_NAME })],
        })
      );
    });
  }

  const wordDoc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              width: convertMillimetersToTwip(210),
              height: convertMillimetersToTwip(297),
            },
            margin: {
              top: convertMillimetersToTwip(20),
              bottom: convertMillimetersToTwip(20),
              right: convertMillimetersToTwip(20),
              left: convertMillimetersToTwip(30),
            },
          },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(wordDoc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${doc.documentNumber || doc.id}.docx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
