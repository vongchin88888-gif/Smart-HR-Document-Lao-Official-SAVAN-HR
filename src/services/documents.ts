import {
  DocumentStatus,
  DocumentTemplate,
  DocumentType,
  LunarHoliday,
  OfficialDocument,
  Signer,
} from '../types';

const OFFICE_CODE = 'ຫກ';
const CURRENT_YEAR = 2026;
let nextSequenceNumber = 12;

export const MOCK_SIGNERS: Signer[] = [
  {
    id: 'signer-1',
    titleLo: 'ອຳນວຍການໃຫຍ່',
    titleEn: 'Managing Director',
    nameLo: 'ທ່ານ ຕົວຢ່າງ ກ',
    nameEn: 'Mr. Sample A',
  },
  {
    id: 'signer-2',
    titleLo: 'ຫົວໜ້າຫ້ອງການບໍລິຫານ',
    titleEn: 'Head of Administration',
    nameLo: 'ທ່ານ ຕົວຢ່າງ ຂ',
    nameEn: 'Mr. Sample B',
  },
  {
    id: 'signer-3',
    titleLo: 'ຫົວໜ້າພະແນກຊັບພະຍາກອນມະນຸດ',
    titleEn: 'Head of Human Resources',
    nameLo: 'ທ່ານ ນາງ ຕົວຢ່າງ ຄ',
    nameEn: 'Ms. Sample C',
  },
];

export const DOCUMENT_TEMPLATES: DocumentTemplate[] = [
  {
    type: DocumentType.LETTER,
    labelLo: 'ໜັງສື',
    labelEn: 'Official Letter',
    descriptionLo: 'ໜັງສືພົວພັນວຽກທາງການ',
    descriptionEn: 'Formal correspondence letter',
    hasNationalHeader: true,
  },
  {
    type: DocumentType.INVITATION,
    labelLo: 'ໜັງສືເຊີນ',
    labelEn: 'Invitation',
    descriptionLo: 'ໜັງສືເຊີນເຂົ້າຮ່ວມກອງປະຊຸມ ຫຼື ງານ',
    descriptionEn: 'Formal event or meeting invitation',
    hasNationalHeader: true,
  },
  {
    type: DocumentType.NOTICE,
    labelLo: 'ແຈ້ງການ',
    labelEn: 'Notice',
    descriptionLo: 'ແຈ້ງການພາຍໃນ ຫຼື ທົ່ວໄປ',
    descriptionEn: 'Official company notice',
    hasNationalHeader: true,
  },
  {
    type: DocumentType.DECISION,
    labelLo: 'ຂໍ້ຕົກລົງ',
    labelEn: 'Decision',
    descriptionLo: 'ຂໍ້ຕົກລົງແຕ່ງຕັ້ງ ຫຼື ອະນຸມັດ',
    descriptionEn: 'Formal executive decision with articles',
    hasNationalHeader: true,
  },
  {
    type: DocumentType.CERTIFICATE,
    labelLo: 'ໃບຢັ້ງຢືນ',
    labelEn: 'Certificate',
    descriptionLo: 'ໃບຢັ້ງຢືນການເຮັດວຽກ ຫຼື ສະຖານະ',
    descriptionEn: 'Official employment verification certificate',
    hasNationalHeader: true,
  },
  {
    type: DocumentType.REPORT,
    labelLo: 'ບົດລາຍງານ',
    labelEn: 'Report',
    descriptionLo: 'ບົດລາຍງານສະຫຼຸບວຽກງານປະຈຳໄລຍະ',
    descriptionEn: 'Periodic executive summary report',
    hasNationalHeader: true,
  },
  {
    type: DocumentType.MINUTES,
    labelLo: 'ບົດບັນທຶກກອງປະຊຸມ',
    labelEn: 'Meeting Minutes',
    descriptionLo: 'ບົດບັນທຶກວາລະ, ມະຕິ ແລະ ວຽກຕ້ອງປະຕິບັດ',
    descriptionEn: 'Meeting minutes with decisions and action items',
    hasNationalHeader: true,
  },
];

let lunarHolidaysStore: LunarHoliday[] = [
  { id: 'lh-1', date: '2026-10-26', nameLo: 'ບຸນອອກພັນສາ (ຕົວຢ່າງ)', nameEn: 'Boun Ok Phansa (Sample)' },
  { id: 'lh-2', date: '2026-11-24', nameLo: 'ບຸນທາດຫຼວງ (ຕົວຢ່າງ)', nameEn: 'That Luang Festival (Sample)' },
];

let documentsStore: OfficialDocument[] = [
  {
    id: 'doc-1',
    type: DocumentType.LETTER,
    status: DocumentStatus.ISSUED,
    documentNumber: 'ເລກທີ 008/ຫກ',
    sequenceNumber: 8,
    officeCode: OFFICE_CODE,
    year: CURRENT_YEAR,
    orgNameLo: 'ບໍລິສັດ ສະຫວັນ ເອັສອາ ຕົວຢ່າງ ຈຳກັດ',
    orgNameEn: 'SAVAN HR Sample Co., Ltd.',
    locationLo: 'ນະຄອນຫຼວງວຽງຈັນ',
    locationEn: 'Vientiane Capital',
    date: '2026-11-18',
    hasNationalHeader: true,
    signerId: 'signer-1',
    updatedAt: '2026-11-18T10:15:00Z',
    createdAt: '2026-11-17T09:00:00Z',
    to: 'ຫົວໜ້າພະແນກແຮງງານ ແລະ ສະຫວັດດີການສັງຄົມ',
    subject: 'ຂໍອະນຸມັດສົ່ງແຜນຝຶກອົບຮົມພະນັກງານປະຈຳປີ 2026',
    references: ['ອີງຕາມ ກົດໝາຍວ່າດ້ວຍແຮງງານ ສະບັບເລກທີ 43/ສພຊ'],
    bodyParagraphs: [
      'ບໍລິສັດ ສະຫວັນ ເອັສອາ ຕົວຢ່າງ ຈຳກັດ ຂໍຖືເປັນກຽດລາຍງານມາຍັງທ່ານຊາບກ່ຽວກັບແຜນການຝຶກອົບຮົມຍົກລະດັບສີມືແຮງງານ ໃຫ້ແກ່ພະນັກງານພາຍໃນບໍລິສັດ.',
      'ການຝຶກອົບຮົມຄັ້ງນີ້ແນໃສ່ເພີ່ມປະສິດທິພາບການເຮັດວຽກ ແລະ ຄວາມປອດໄພໃນສະຖານທີ່ເຮັດວຽກ ຕາມລາຍລະອຽດລຸ່ມນີ້:',
    ],
    numberedItems: [
      'ຫຼັກສູດການບໍລິຫານຊັບພະຍາກອນມະນຸດສະໄໝໃໝ່',
      'ຫຼັກສູດຄວາມປອດໄພ ແລະ ສຸຂະອະນາໄມແຮງງານ',
    ],
    closing: 'ຂໍສະແດງຄວາມນັບຖືຢ່າງສູງ.',
    copyTo: ['ຫ້ອງການບໍລິຫານ', 'ພະແນກຊັບພະຍາກອນມະນຸດ', 'ເກັບມ້ຽນ'],
    legalBasis: [],
    articles: [],
    attendees: [],
    agenda: [],
    decisions: [],
    actionItems: [],
  },
  {
    id: 'doc-2',
    type: DocumentType.INVITATION,
    status: DocumentStatus.ISSUED,
    documentNumber: 'ເລກທີ 009/ຫກ',
    sequenceNumber: 9,
    officeCode: OFFICE_CODE,
    year: CURRENT_YEAR,
    orgNameLo: 'ບໍລິສັດ ສະຫວັນ ເອັສອາ ຕົວຢ່າງ ຈຳກັດ',
    orgNameEn: 'SAVAN HR Sample Co., Ltd.',
    locationLo: 'ນະຄອນຫຼວງວຽງຈັນ',
    locationEn: 'Vientiane Capital',
    date: '2026-12-03',
    hasNationalHeader: true,
    signerId: 'signer-2',
    updatedAt: '2026-12-03T14:20:00Z',
    createdAt: '2026-12-02T11:00:00Z',
    to: 'ຄະນະອຳນວຍການ ແລະ ຫົວໜ້າພະແນກທຸກພາກສ່ວນ',
    subject: 'ຂໍເຊີນເຂົ້າຮ່ວມກອງປະຊຸມສະຫຼຸບວຽກງານປະຈຳປີ 2026',
    references: ['ອີງຕາມ ແຜນການປະຊຸມປະຈຳໄຕມາດ IV/2026'],
    bodyParagraphs: [
      'ຫ້ອງການບໍລິຫານ ຂໍຖືເປັນກຽດຮຽນເຊີນທ່ານເຂົ້າຮ່ວມກອງປະຊຸມສະຫຼຸບຜົນງານປະຈຳປີ ແລະ ວາງແຜນທິດທາງປີ 2027 ຕາມກຳນົດເວລາ ແລະ ສະຖານທີ່ດັ່ງນີ້:',
    ],
    numberedItems: [],
    eventDate: '2026-12-18',
    eventTime: '08:30 - 11:30',
    eventPlace: 'ຫ້ອງປະຊຸມໃຫຍ່ ຊັ້ນ 3, ອາຄານ A',
    closing: 'ຂໍສະແດງຄວາມນັບຖືຢ່າງສູງ.',
    copyTo: ['ຄະນະອຳນວຍການ', 'ເກັບມ້ຽນ'],
    legalBasis: [],
    articles: [],
    attendees: [],
    agenda: [],
    decisions: [],
    actionItems: [],
  },
  {
    id: 'doc-3',
    type: DocumentType.NOTICE,
    status: DocumentStatus.ISSUED,
    documentNumber: 'ເລກທີ 010/ຫກ',
    sequenceNumber: 10,
    officeCode: OFFICE_CODE,
    year: CURRENT_YEAR,
    orgNameLo: 'ບໍລິສັດ ສະຫວັນ ເອັສອາ ຕົວຢ່າງ ຈຳກັດ',
    orgNameEn: 'SAVAN HR Sample Co., Ltd.',
    locationLo: 'ນະຄອນຫຼວງວຽງຈັນ',
    locationEn: 'Vientiane Capital',
    date: '2026-12-08',
    hasNationalHeader: true,
    signerId: 'signer-3',
    updatedAt: '2026-12-08T09:30:00Z',
    createdAt: '2026-12-07T16:00:00Z',
    title: 'ແຈ້ງການ ກ່ຽວກັບການປິດສຳນັກງານຊົ່ວຄາວເນື່ອງໃນວັນຂຶ້ນປີໃໝ່ສາກົນ',
    effectiveDate: '2027-01-01',
    references: [],
    bodyParagraphs: [
      'ພະແນກຊັບພະຍາກອນມະນຸດ ຂໍແຈ້ງມາຍັງພະນັກງານທຸກທ່ານຊາບວ່າ ບໍລິສັດຈະຢຸດພັກການເຮັດວຽກໃນວັນທີ 01/01/2027 ເນື່ອງໃນວັນຂຶ້ນປີໃໝ່ສາກົນ.',
      'ພະນັກງານທຸກພາກສ່ວນຈະກັບມາປະຕິບັດໜ້າທີ່ປົກກະຕິໃນວັນທີ 04/01/2027.',
    ],
    numberedItems: [],
    closing: 'ຂໍສະແດງຄວາມນັບຖືຢ່າງສູງ.',
    copyTo: ['ພະແນກການທັງໝົດ', 'ຕິດປະກາດ'],
    legalBasis: [],
    articles: [],
    attendees: [],
    agenda: [],
    decisions: [],
    actionItems: [],
  },
  {
    id: 'doc-4',
    type: DocumentType.DECISION,
    status: DocumentStatus.ISSUED,
    documentNumber: 'ເລກທີ 011/ຫກ',
    sequenceNumber: 11,
    officeCode: OFFICE_CODE,
    year: CURRENT_YEAR,
    orgNameLo: 'ບໍລິສັດ ສະຫວັນ ເອັສອາ ຕົວຢ່າງ ຈຳກັດ',
    orgNameEn: 'SAVAN HR Sample Co., Ltd.',
    locationLo: 'ນະຄອນຫຼວງວຽງຈັນ',
    locationEn: 'Vientiane Capital',
    date: '2026-12-10',
    hasNationalHeader: true,
    signerId: 'signer-1',
    updatedAt: '2026-12-10T11:45:00Z',
    createdAt: '2026-12-09T10:00:00Z',
    title: 'ຂໍ້ຕົກລົງ',
    subject: 'ວ່າດ້ວຍ ການແຕ່ງຕັ້ງຄະນະກຳມະການກວດສອບເງິນເດືອນປະຈຳປີ 2026',
    references: [],
    bodyParagraphs: [],
    numberedItems: [],
    legalBasis: [
      'ອີງຕາມ ກົດລະບຽບພາຍໃນຂອງບໍລິສັດ ສະບັບປັບປຸງປີ 2025;',
      'ອີງຕາມ ການສະເໜີຂອງພະແນກຊັບພະຍາກອນມະນຸດ ແລະ ການເງິນ.',
    ],
    articles: [
      { id: 'art-1', text: 'ແຕ່ງຕັ້ງຄະນະກຳມະການກວດສອບຂໍ້ມູນການຈ່າຍເງິນເດືອນ ປະກອບດ້ວຍຜູ້ຕາງໜ້າຈາກພະແນກ HR ແລະ ພະແນກການເງິນ.' },
      { id: 'art-2', text: 'ຄະນະກຳມະການມີໜ້າທີ່ກວດສອບຄວາມຖືກຕ້ອງກ່ອນການລັອກງວດເງິນເດືອນໃນແຕ່ລະເດືອນ.' },
      { id: 'art-3', text: 'ຂໍ້ຕົກລົງສະບັບນີ້ມີຜົນສັກສິດນັບແຕ່ວັນລົງລາຍເຊັນເປັນຕົ້ນໄປ.' },
    ],
    closing: 'ຂໍສະແດງຄວາມນັບຖືຢ່າງສູງ.',
    copyTo: ['ຜູ້ຖືກແຕ່ງຕັ້ງ', 'ພະແນກ HR', 'ເກັບມ້ຽນ'],
    attendees: [],
    agenda: [],
    decisions: [],
    actionItems: [],
  },
  {
    id: 'doc-5',
    type: DocumentType.CERTIFICATE,
    status: DocumentStatus.IN_REVIEW,
    documentNumber: null,
    sequenceNumber: null,
    officeCode: OFFICE_CODE,
    year: CURRENT_YEAR,
    orgNameLo: 'ບໍລິສັດ ສະຫວັນ ເອັສອາ ຕົວຢ່າງ ຈຳກັດ',
    orgNameEn: 'SAVAN HR Sample Co., Ltd.',
    locationLo: 'ນະຄອນຫຼວງວຽງຈັນ',
    locationEn: 'Vientiane Capital',
    date: '2026-12-14',
    hasNationalHeader: true,
    signerId: 'signer-3',
    updatedAt: '2026-12-14T15:00:00Z',
    createdAt: '2026-12-14T13:30:00Z',
    holderName: 'ທ້າວ ສົມຊາຍ ຕົວຢ່າງ',
    holderPosition: 'ພະນັກງານວິຊາການ HR',
    certifiedStatement: 'ເປັນພະນັກງານປະຈຳການຂອງບໍລິສັດ ສະຫວັນ ເອັສອາ ຕົວຢ່າງ ຈຳກັດ ແລະ ໄດ້ປະຕິບັດໜ້າທີ່ດ້ວຍຄວາມຮັບຜິດຊອບສູງ.',
    startDate: '2023-03-01',
    endDate: '2026-12-14',
    references: [],
    bodyParagraphs: [],
    numberedItems: [],
    copyTo: ['ຜູ້ກ່ຽວ', 'ເກັບມ້ຽນ'],
    legalBasis: [],
    articles: [],
    attendees: [],
    agenda: [],
    decisions: [],
    actionItems: [],
  },
  {
    id: 'doc-6',
    type: DocumentType.REPORT,
    status: DocumentStatus.DRAFT,
    documentNumber: null,
    sequenceNumber: null,
    officeCode: OFFICE_CODE,
    year: CURRENT_YEAR,
    orgNameLo: 'ບໍລິສັດ ສະຫວັນ ເອັສອາ ຕົວຢ່າງ ຈຳກັດ',
    orgNameEn: 'SAVAN HR Sample Co., Ltd.',
    locationLo: 'ນະຄອນຫຼວງວຽງຈັນ',
    locationEn: 'Vientiane Capital',
    date: '2026-12-15',
    hasNationalHeader: true,
    signerId: 'signer-3',
    updatedAt: '2026-12-15T16:45:00Z',
    createdAt: '2026-12-15T14:10:00Z',
    title: 'ບົດລາຍງານການປະຕິບັດວຽກງານບຸກຄະລາກອນ ປະຈຳເດືອນ 12/2026',
    reportPeriod: '01/12/2026 - 15/12/2026',
    reportAuthor: 'ທ່ານ ນາງ ຕົວຢ່າງ ຄ',
    reportSummary: 'ການຄຸ້ມຄອງບຸກຄະລາກອນໃນເດືອນທັນວາດຳເນີນໄປຢ່າງເປັນລະບຽບ. ອັດຕາການມາວຽກຂອງພະນັກງານບັນລຸ 96%. ຂໍ້ມູນສັນຍາແຮງງານໄດ້ຮັບການທົບທວນຄົບຖ້ວນ.',
    reportResults: 'ສຳເລັດການກວດສອບສັນຍາພະນັກງານ 12 ຄົນ ແລະ ກະກຽມຂໍ້ມູນປິດງວດເງິນເດືອນ.',
    reportProblems: 'ຍັງມີຄຳຮ້ອງລາພັກ 1 ລາຍການທີ່ລໍຖ້າການຢືນຢັນຈາກຫົວໜ້າພະແນກ.',
    reportNextSteps: 'ດຳເນີນການຄິດໄລ່ເງິນເດືອນງວດ 12/2026 ແລະ ສົ່ງກວດສອບຕາມຂັ້ນຕອນ.',
    references: [],
    bodyParagraphs: [],
    numberedItems: [],
    closing: 'ຂໍສະແດງຄວາມນັບຖືຢ່າງສູງ.',
    copyTo: ['ຄະນະອຳນວຍການ', 'ເກັບມ້ຽນ'],
    legalBasis: [],
    articles: [],
    attendees: [],
    agenda: [],
    decisions: [],
    actionItems: [],
  },
  {
    id: 'doc-7',
    type: DocumentType.MINUTES,
    status: DocumentStatus.DRAFT,
    documentNumber: null,
    sequenceNumber: null,
    officeCode: OFFICE_CODE,
    year: CURRENT_YEAR,
    orgNameLo: 'ບໍລິສັດ ສະຫວັນ ເອັສອາ ຕົວຢ່າງ ຈຳກັດ',
    orgNameEn: 'SAVAN HR Sample Co., Ltd.',
    locationLo: 'ນະຄອນຫຼວງວຽງຈັນ',
    locationEn: 'Vientiane Capital',
    date: '2026-12-16',
    hasNationalHeader: true,
    signerId: 'signer-2',
    updatedAt: '2026-12-16T11:20:00Z',
    createdAt: '2026-12-16T09:00:00Z',
    title: 'ບົດບັນທຶກກອງປະຊຸມກະກຽມປິດງວດເງິນເດືອນ 12/2026',
    meetingTime: '09:00 - 10:30',
    meetingPlace: 'ຫ້ອງປະຊຸມຊັ້ນ 2',
    meetingChair: 'ທ່ານ ຕົວຢ່າງ ຂ',
    meetingSecretary: 'ທ້າວ ສົມຊາຍ ຕົວຢ່າງ',
    attendees: ['ທ່ານ ຕົວຢ່າງ ກ', 'ທ່ານ ຕົວຢ່າງ ຂ', 'ທ່ານ ນາງ ຕົວຢ່າງ ຄ'],
    agenda: ['ກວດກາຂໍ້ມູນເຂົ້າ-ອອກວຽກ', 'ກວດສອບລາຍການປັບປຸງເງິນເດືອນ'],
    discussionSummary: 'ກອງປະຊຸມໄດ້ທົບທວນຄວາມພ້ອມຂອງລະບົບການຄິດໄລ່ເງິນເດືອນ ແລະ ການແບ່ງແຍກໜ້າທີ່ລະຫວ່າງ Maker ແລະ Checker.',
    decisions: ['ເຫັນດີໃຫ້ສຳເລັດການກວດຂໍ້ມູນກ່ອນວັນທີ 20/12/2026', 'ກວດສອບບັນຊີທະນາຄານຂອງພະນັກງານໃໝ່'],
    actionItems: [
      { id: 'ai-1', who: 'ພະແນກ HR', what: 'ຢືນຢັນຍອດວັນລາທັງໝົດ', byWhen: '18/12/2026' },
      { id: 'ai-2', who: 'ການເງິນ', what: 'ກວດສອບຂໍ້ຍົກເວັ້ນ ແລະ ອະນຸມັດ', byWhen: '22/12/2026' },
    ],
    references: [],
    bodyParagraphs: [],
    numberedItems: [],
    copyTo: ['ຜູ້ເຂົ້າຮ່ວມປະຊຸມ', 'ເກັບມ້ຽນ'],
    legalBasis: [],
    articles: [],
  },
  {
    id: 'doc-8',
    type: DocumentType.LETTER,
    status: DocumentStatus.CANCELLED,
    documentNumber: null,
    sequenceNumber: null,
    officeCode: OFFICE_CODE,
    year: CURRENT_YEAR,
    orgNameLo: 'ບໍລິສັດ ສະຫວັນ ເອັສອາ ຕົວຢ່າງ ຈຳກັດ',
    orgNameEn: 'SAVAN HR Sample Co., Ltd.',
    locationLo: 'ນະຄອນຫຼວງວຽງຈັນ',
    locationEn: 'Vientiane Capital',
    date: '2026-10-12',
    hasNationalHeader: true,
    signerId: 'signer-2',
    cancelReason: 'ປ່ຽນແປງກຳນົດການຈັດກອງປະຊຸມ ແລະ ສ້າງສະບັບໃໝ່ແທນ',
    updatedAt: '2026-10-13T08:40:00Z',
    createdAt: '2026-10-12T08:00:00Z',
    to: 'ພະແນກໄອທີ ແລະ ລະບົບຂໍ້ມູນ',
    subject: 'ຂໍອະນຸມັດປັບປຸງລະບົບເຄືອຂ່າຍຊົ່ວຄາວ (ສະບັບຍົກເລີກ)',
    references: [],
    bodyParagraphs: ['ຂໍສະເໜີປັບປຸງອຸປະກອນເຄືອຂ່າຍໃນວັນທີ 15/10/2026.'],
    numberedItems: [],
    closing: 'ຂໍສະແດງຄວາມນັບຖືຢ່າງສູງ.',
    copyTo: ['ເກັບມ້ຽນ'],
    legalBasis: [],
    articles: [],
    attendees: [],
    agenda: [],
    decisions: [],
    actionItems: [],
  },
];

export async function listTemplates(): Promise<DocumentTemplate[]> {
  return [...DOCUMENT_TEMPLATES];
}

export async function listSigners(): Promise<Signer[]> {
  return [...MOCK_SIGNERS];
}

export async function listLunarHolidays(): Promise<LunarHoliday[]> {
  return [...lunarHolidaysStore];
}

export async function saveLunarHolidays(holidays: LunarHoliday[]): Promise<LunarHoliday[]> {
  lunarHolidaysStore = [...holidays];
  return [...lunarHolidaysStore];
}

export function getDocumentDisplaySubject(doc: OfficialDocument): string {
  if (doc.type === DocumentType.CERTIFICATE) {
    return doc.holderName ? `${doc.holderName}` : '[TO CONFIRM]';
  }
  return doc.subject || doc.title || '[TO CONFIRM]';
}

export function validateDocumentRequiredFields(doc: OfficialDocument): string[] {
  const missing: string[] = [];
  if (!doc.orgNameLo.trim()) missing.push('orgName');
  if (!doc.date.trim()) missing.push('date');
  if (!doc.signerId.trim()) missing.push('signerId');

  switch (doc.type) {
    case DocumentType.LETTER:
      if (!doc.to?.trim()) missing.push('to');
      if (!doc.subject?.trim()) missing.push('subject');
      if (!doc.bodyParagraphs.some((p) => p.trim())) missing.push('bodyParagraphs');
      break;
    case DocumentType.INVITATION:
      if (!doc.to?.trim()) missing.push('to');
      if (!doc.subject?.trim()) missing.push('subject');
      if (!doc.eventDate?.trim()) missing.push('eventDate');
      if (!doc.eventTime?.trim()) missing.push('eventTime');
      if (!doc.eventPlace?.trim()) missing.push('eventPlace');
      break;
    case DocumentType.NOTICE:
      if (!doc.title?.trim()) missing.push('title');
      if (!doc.effectiveDate?.trim()) missing.push('effectiveDate');
      if (!doc.bodyParagraphs.some((p) => p.trim())) missing.push('bodyParagraphs');
      break;
    case DocumentType.DECISION:
      if (!doc.subject?.trim()) missing.push('subject');
      if (!doc.articles.some((a) => a.text.trim())) missing.push('articles');
      break;
    case DocumentType.CERTIFICATE:
      if (!doc.holderName?.trim()) missing.push('holderName');
      if (!doc.holderPosition?.trim()) missing.push('holderPosition');
      if (!doc.certifiedStatement?.trim()) missing.push('certifiedStatement');
      if (!doc.startDate?.trim()) missing.push('startDate');
      if (!doc.endDate?.trim()) missing.push('endDate');
      break;
    case DocumentType.REPORT:
      if (!doc.title?.trim()) missing.push('title');
      if (!doc.reportPeriod?.trim()) missing.push('reportPeriod');
      if (!doc.reportAuthor?.trim()) missing.push('reportAuthor');
      if (!doc.reportSummary?.trim()) missing.push('reportSummary');
      if (!doc.reportResults?.trim()) missing.push('reportResults');
      break;
    case DocumentType.MINUTES:
      if (!doc.title?.trim()) missing.push('title');
      if (!doc.meetingTime?.trim()) missing.push('meetingTime');
      if (!doc.meetingPlace?.trim()) missing.push('meetingPlace');
      if (!doc.meetingChair?.trim()) missing.push('meetingChair');
      if (!doc.attendees.some((a) => a.trim())) missing.push('attendees');
      if (!doc.agenda.some((a) => a.trim())) missing.push('agenda');
      break;
  }
  return missing;
}

export async function createDraft(type: DocumentType): Promise<OfficialDocument> {
  const tpl = DOCUMENT_TEMPLATES.find((item) => item.type === type);
  const nowIso = new Date().toISOString();
  const today = '2026-12-16';
  const newDoc: OfficialDocument = {
    id: `doc-${Date.now()}`,
    type,
    status: DocumentStatus.DRAFT,
    documentNumber: null,
    sequenceNumber: null,
    officeCode: OFFICE_CODE,
    year: CURRENT_YEAR,
    orgNameLo: 'ບໍລິສັດ ສະຫວັນ ເອັສອາ ຕົວຢ່າງ ຈຳກັດ',
    orgNameEn: 'SAVAN HR Sample Co., Ltd.',
    locationLo: 'ນະຄອນຫຼວງວຽງຈັນ',
    locationEn: 'Vientiane Capital',
    date: today,
    hasNationalHeader: tpl?.hasNationalHeader ?? true,
    signerId: MOCK_SIGNERS[0].id,
    updatedAt: nowIso,
    createdAt: nowIso,
    to: type === DocumentType.LETTER || type === DocumentType.INVITATION ? '' : undefined,
    subject: type === DocumentType.DECISION ? 'ວ່າດ້ວຍ ' : '',
    title:
      type === DocumentType.DECISION
        ? 'ຂໍ້ຕົກລົງ'
        : type === DocumentType.NOTICE
          ? 'ແຈ້ງການ'
          : type === DocumentType.REPORT
            ? 'ບົດລາຍງານ'
            : type === DocumentType.MINUTES
              ? 'ບົດບັນທຶກກອງປະຊຸມ'
              : '',
    references: [],
    bodyParagraphs: [''],
    numberedItems: [],
    closing: type === DocumentType.CERTIFICATE ? undefined : 'ຂໍສະແດງຄວາມນັບຖືຢ່າງສູງ.',
    copyTo: ['ເກັບມ້ຽນ'],
    legalBasis: type === DocumentType.DECISION ? ['ອີງຕາມ ກົດລະບຽບພາຍໃນຂອງບໍລິສັດ'] : [],
    articles: type === DocumentType.DECISION ? [{ id: `art-${Date.now()}`, text: '' }] : [],
    attendees: type === DocumentType.MINUTES ? [''] : [],
    agenda: type === DocumentType.MINUTES ? [''] : [],
    decisions: type === DocumentType.MINUTES ? [''] : [],
    actionItems: type === DocumentType.MINUTES ? [{ id: `ai-${Date.now()}`, who: '', what: '', byWhen: '' }] : [],
    eventDate: type === DocumentType.INVITATION ? today : undefined,
    eventTime: type === DocumentType.INVITATION ? '09:00' : undefined,
    eventPlace: type === DocumentType.INVITATION ? '' : undefined,
    effectiveDate: type === DocumentType.NOTICE ? today : undefined,
    startDate: type === DocumentType.CERTIFICATE ? '2024-01-01' : undefined,
    endDate: type === DocumentType.CERTIFICATE ? today : undefined,
  };
  documentsStore = [newDoc, ...documentsStore];
  return { ...newDoc };
}

export async function updateDraft(
  id: string,
  patch: Partial<OfficialDocument>
): Promise<OfficialDocument> {
  const idx = documentsStore.findIndex((d) => d.id === id);
  if (idx === -1) {
    throw new Error('Document not found');
  }
  const current = documentsStore[idx];
  if (current.status === DocumentStatus.ISSUED) {
    throw new Error('Issued documents are read-only');
  }
  const updated: OfficialDocument = {
    ...current,
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  documentsStore[idx] = updated;
  return { ...updated };
}

export async function issueDocument(id: string): Promise<OfficialDocument> {
  const idx = documentsStore.findIndex((d) => d.id === id);
  if (idx === -1) {
    throw new Error('Document not found');
  }
  const current = documentsStore[idx];
  if (current.status === DocumentStatus.ISSUED) {
    return { ...current };
  }
  if (current.status === DocumentStatus.CANCELLED) {
    throw new Error('Cancelled document cannot be issued');
  }
  const missing = validateDocumentRequiredFields(current);
  if (missing.length > 0) {
    throw new Error(`Missing required fields: ${missing.join(', ')}`);
  }

  // Only assign and increment sequence after validation succeeds
  const seq = nextSequenceNumber;
  nextSequenceNumber += 1;
  const padded = String(seq).padStart(3, '0');
  const docNum = `ເລກທີ ${padded}/${current.officeCode}`;

  const issued: OfficialDocument = {
    ...current,
    status: DocumentStatus.ISSUED,
    sequenceNumber: seq,
    documentNumber: docNum,
    updatedAt: new Date().toISOString(),
  };
  documentsStore[idx] = issued;
  return { ...issued };
}

export async function cancelDocument(id: string, reason: string): Promise<OfficialDocument> {
  if (!reason.trim()) {
    throw new Error('Cancellation reason is required');
  }
  const idx = documentsStore.findIndex((d) => d.id === id);
  if (idx === -1) {
    throw new Error('Document not found');
  }
  const current = documentsStore[idx];
  if (current.status === DocumentStatus.ISSUED) {
    throw new Error('Issued documents cannot be cancelled');
  }
  const cancelled: OfficialDocument = {
    ...current,
    status: DocumentStatus.CANCELLED,
    cancelReason: reason.trim(),
    updatedAt: new Date().toISOString(),
  };
  documentsStore[idx] = cancelled;
  return { ...cancelled };
}

export interface RegisterFilter {
  dateFrom?: string;
  dateTo?: string;
  type?: DocumentType | 'ALL';
  status?: DocumentStatus | 'ALL';
  search?: string;
}

export async function getRegister(filter?: RegisterFilter): Promise<OfficialDocument[]> {
  let list = [...documentsStore];
  if (filter) {
    if (filter.dateFrom) {
      list = list.filter((d) => d.date >= filter.dateFrom!);
    }
    if (filter.dateTo) {
      list = list.filter((d) => d.date <= filter.dateTo!);
    }
    if (filter.type && filter.type !== 'ALL') {
      list = list.filter((d) => d.type === filter.type);
    }
    if (filter.status && filter.status !== 'ALL') {
      list = list.filter((d) => d.status === filter.status);
    }
    if (filter.search && filter.search.trim()) {
      const q = filter.search.trim().toLowerCase();
      list = list.filter((d) => {
        const subject = getDocumentDisplaySubject(d).toLowerCase();
        const num = (d.documentNumber || '').toLowerCase();
        const to = (d.to || '').toLowerCase();
        return subject.includes(q) || num.includes(q) || to.includes(q);
      });
    }
  }
  return list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export interface DocumentsDashboardData {
  kpis: {
    drafts: number;
    inReview: number;
    issuedThisMonth: number;
    cancelled: number;
  };
  recentDocuments: OfficialDocument[];
  byType: Array<{ type: DocumentType; count: number }>;
  issuedByMonth: Array<{ monthIndex: number; count: number }>;
}

export async function getDashboard(): Promise<DocumentsDashboardData> {
  const all = [...documentsStore].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const drafts = all.filter((d) => d.status === DocumentStatus.DRAFT).length;
  const inReview = all.filter((d) => d.status === DocumentStatus.IN_REVIEW).length;
  const issuedThisMonth = all.filter(
    (d) => d.status === DocumentStatus.ISSUED && d.date.startsWith('2026-12')
  ).length;
  const cancelled = all.filter((d) => d.status === DocumentStatus.CANCELLED).length;

  const byType = Object.values(DocumentType).map((type) => ({
    type,
    count: all.filter((d) => d.type === type).length,
  }));

  const issuedByMonth = Array.from({ length: 12 }, (_, idx) => {
    const mm = String(idx + 1).padStart(2, '0');
    const prefix = `2026-${mm}`;
    return {
      monthIndex: idx,
      count: all.filter((d) => d.status === DocumentStatus.ISSUED && d.date.startsWith(prefix)).length,
    };
  });

  return {
    kpis: {
      drafts,
      inReview,
      issuedThisMonth,
      cancelled,
    },
    recentDocuments: all.slice(0, 10),
    byType,
    issuedByMonth,
  };
}
