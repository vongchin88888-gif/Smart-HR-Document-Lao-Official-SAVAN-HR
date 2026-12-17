import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpenCheck,
  CheckCircle2,
  RotateCcw,
  Scale,
  XCircle,
} from 'lucide-react';
import { t } from '../../i18n/dictionary';
import { Language } from '../../types';

export type QuizTopic = 'all' | 'quotas' | 'family' | 'procedures';

interface QuizQuestion {
  id: string;
  topic: Exclude<QuizTopic, 'all'>;
  legalRefLo: string;
  legalRefEn: string;
  questionLo: string;
  questionEn: string;
  optionsLo: [string, string, string, string];
  optionsEn: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanationLo: string;
  explanationEn: string;
}

interface QuizHistoryStats {
  bestPct: number;
  attempts: number;
  lastScoreText: string;
}

const QUIZ_STORAGE_KEY = 'lhse-labor-law-quiz-history';

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'lq-1',
    topic: 'quotas',
    legalRefLo: 'ກົດໝາຍແຮງງານ ສປປ ລາວ ມາດຕາ 57',
    legalRefEn: 'Lao Labor Law No. 43/NA, Art. 57',
    questionLo:
      'ພະນັກງານທົ່ວໄປທີ່ເຮັດວຽກຄົບ 1 ປີເຕັມ ມີສິດລາພັກປະຈຳປີໂດຍໄດ້ຮັບຄ່າຈ້າງປົກກະຕິຢ່າງໜ້ອຍຈັກວັນເຮັດວຽກຕໍ່ປີ?',
    questionEn:
      'After completing 1 full year of service in a standard role, what is the minimum paid Annual Leave entitlement per year?',
    optionsLo: [
      '10 ວັນເຮັດວຽກຕໍ່ປີ',
      '12 ວັນເຮັດວຽກຕໍ່ປີ',
      '15 ວັນເຮັດວຽກຕໍ່ປີ',
      '20 ວັນເຮັດວຽກຕໍ່ປີ',
    ],
    optionsEn: [
      '10 working days per year',
      '12 working days per year',
      '15 working days per year',
      '20 working days per year',
    ],
    correctIndex: 2,
    explanationLo:
      'ອີງຕາມມາດຕາ 57 ຂອງກົດໝາຍແຮງງານ, ພະນັກງານທີ່ເຮັດວຽກຄົບ 1 ປີ ມີສິດລາພັກປະຈຳປີຢ່າງໜ້ອຍ 15 ວັນເຮັດວຽກ ໂດຍໄດ້ຮັບຄ່າຈ້າງເຕັມ.',
    explanationEn:
      'Under Article 57 of the Lao Labor Law, employees who have worked for 12 months are entitled to at least 15 paid working days of Annual Leave per year.',
  },
  {
    id: 'lq-2',
    topic: 'quotas',
    legalRefLo: 'ກົດໝາຍແຮງງານ ສປປ ລາວ ມາດຕາ 57',
    legalRefEn: 'Lao Labor Law No. 43/NA, Art. 57',
    questionLo:
      'ສຳລັບຜູ້ອອກແຮງງານທີ່ປະຕິບັດໜ້າທີ່ໃນວຽກງານທີ່ເປັນອັນຕະລາຍຕໍ່ສຸຂະພາບ ຫຼື ໜັກໜ່ວງ, ສິດລາພັກປະຈຳປີຂັ້ນຕ່ຳແມ່ນຈັກວັນ?',
    questionEn:
      'For employees working in designated hazardous or arduous conditions, what is the minimum statutory Annual Leave quota?',
    optionsLo: [
      '15 ວັນເຮັດວຽກຕໍ່ປີ',
      '18 ວັນເຮັດວຽກຕໍ່ປີ',
      '21 ວັນເຮັດວຽກຕໍ່ປີ',
      '25 ວັນເຮັດວຽກຕໍ່ປີ',
    ],
    optionsEn: [
      '15 working days per year',
      '18 working days per year',
      '21 working days per year',
      '25 working days per year',
    ],
    correctIndex: 1,
    explanationLo:
      'ມາດຕາ 57 ກຳນົດວ່າຜູ້ອອກແຮງງານທີ່ເຮັດວຽກອັນຕະລາຍ ຫຼື ໜັກໜ່ວງ ມີສິດລາພັກປະຈຳປີຢ່າງໜ້ອຍ 18 ວັນເຮັດວຽກຕໍ່ປີ ໂດຍຮັບຄ່າຈ້າງປົກກະຕິ.',
    explanationEn:
      'Article 57 provides at least 18 paid working days of Annual Leave per year for employees performing heavy or hazardous work.',
  },
  {
    id: 'lq-3',
    topic: 'quotas',
    legalRefLo: 'ກົດໝາຍແຮງງານ ສປປ ລາວ ມາດຕາ 56',
    legalRefEn: 'Lao Labor Law No. 43/NA, Art. 56',
    questionLo:
      'ຕາມມາດຕາ 56 ຂອງກົດໝາຍແຮງງານ, ພະນັກງານມີສິດລາປ່ວຍໂດຍໄດ້ຮັບຄ່າຈ້າງປົກກະຕິສູງສຸດຈັກວັນຕໍ່ປີ (ພ້ອມໃບຢັ້ງຢືນແພດ)?',
    questionEn:
      'Under Article 56 of the Lao Labor Law, up to how many days of paid Sick Leave per year may an employee take with a valid medical certificate?',
    optionsLo: [
      '15 ວັນຕໍ່ປີ',
      '20 ວັນຕໍ່ປີ',
      '30 ວັນຕໍ່ປີ',
      '45 ວັນຕໍ່ປີ',
    ],
    optionsEn: [
      '15 days per year',
      '20 days per year',
      '30 days per year',
      '45 days per year',
    ],
    correctIndex: 2,
    explanationLo:
      'ມາດຕາ 56 ລະບຸວ່າພະນັກງານສາມາດລາປ່ວຍໂດຍຮັບຄ່າຈ້າງໄດ້ບໍ່ເກີນ 30 ວັນຕໍ່ປີ ເມື່ອມີໃບຢັ້ງຢືນຈາກແພດ (ສຳລັບພະນັກງານລາຍວັນຕ້ອງເຮັດວຽກເກີນ 90 ວັນ).',
    explanationEn:
      'Article 56 grants up to 30 paid days of Sick Leave per year upon submission of a certified medical certificate (daily-wage staff must have > 90 days of service).',
  },
  {
    id: 'lq-4',
    topic: 'family',
    legalRefLo: 'ກົດໝາຍແຮງງານ ສປປ ລາວ ມາດຕາ 98',
    legalRefEn: 'Lao Labor Law No. 43/NA, Art. 98',
    questionLo:
      'ພະນັກງານຍິງທີ່ເກີດລູກມີສິດລາພັກເກີດລູກໄດ້ຢ່າງໜ້ອຍຈັກວັນ (ແລະ ເກີດລູກແຝດຈັກວັນ) ຕາມມາດຕາ 98?',
    questionEn:
      'Under Article 98, what is the statutory Maternity Leave entitlement for a single birth vs. twins/multiple births?',
    optionsLo: [
      '90 ວັນ (ແຝດ 105 ວັນ)',
      '105 ວັນ (ແຝດ 120 ວັນ), ຫຼັງເກີດຢ່າງໜ້ອຍ 42 ວັນ',
      '60 ວັນ (ແຝດ 90 ວັນ)',
      '120 ວັນ (ແຝດ 150 ວັນ)',
    ],
    optionsEn: [
      '90 days (105 days for twins)',
      '105 days (120 days for twins), at least 42 days post-natal',
      '60 days (90 days for twins)',
      '120 days (150 days for twins)',
    ],
    correctIndex: 1,
    explanationLo:
      'ມາດຕາ 98 ກຳນົດໃຫ້ພະນັກງານຍິງພັກກ່ອນ ແລະ ຫຼັງເກີດລູກຢ່າງໜ້ອຍ 105 ວັນ (ໂດຍຕ້ອງພັກຫຼັງເກີດຢ່າງໜ້ອຍ 42 ວັນ) ແລະ ເພີ່ມເປັນ 120 ວັນ ຖ້າເກີດລູກແຝດ.',
    explanationEn:
      'Article 98 guarantees at least 105 paid days of Maternity Leave (with a minimum of 42 days taken after childbirth), increased to 120 days for multiple births.',
  },
  {
    id: 'lq-5',
    topic: 'family',
    legalRefLo: 'ກົດໝາຍແຮງງານ ສປປ ລາວ ມາດຕາ 58',
    legalRefEn: 'Lao Labor Law No. 43/NA, Art. 58',
    questionLo:
      'ເມື່ອພັນລະຍາຂອງພະນັກງານຊາຍເກີດລູກ ຫຼື ຫຼຸລູກ, ພະນັກງານຊາຍມີສິດລາພັກເບິ່ງເມຍເກີດລູກໂດຍຮັບຄ່າຈ້າງຢ່າງໜ້ອຍຈັກວັນ?',
    questionEn:
      'When an employee’s wife gives birth or suffers a miscarriage, how many paid days of Paternity Leave is granted under Article 58?',
    optionsLo: [
      '1 ວັນ',
      'ຢ່າງໜ້ອຍ 3 ວັນ ໂດຍຮັບຄ່າຈ້າງປົກກະຕິ',
      '7 ວັນ',
      '15 ວັນ ໂດຍບໍ່ຮັບຄ່າຈ້າງ',
    ],
    optionsEn: [
      '1 day',
      'At least 3 days with full regular pay',
      '7 days',
      '15 days unpaid',
    ],
    correctIndex: 1,
    explanationLo:
      'ອີງຕາມມາດຕາ 58 ຂອງກົດໝາຍແຮງງານ, ພະນັກງານຊາຍມີສິດລາພັກເບິ່ງເມຍເກີດລູກ ຫຼື ຫຼຸລູກ ໄດ້ຢ່າງໜ້ອຍ 3 ວັນ ໂດຍຍັງໄດ້ຮັບຄ່າຈ້າງປົກກະຕິ.',
    explanationEn:
      'Article 58 provides at least 3 paid working days of Paternity Leave when an employee’s spouse gives birth or experiences a miscarriage.',
  },
  {
    id: 'lq-6',
    topic: 'family',
    legalRefLo: 'ກົດໝາຍແຮງງານ ສປປ ລາວ ມາດຕາ 58',
    legalRefEn: 'Lao Labor Law No. 43/NA, Art. 58',
    questionLo:
      'ກໍລະນີໃດຕໍ່ໄປນີ້ແມ່ນລວມຢູ່ໃນສິດລາກິດຈຳເປັນຢ່າງໜ້ອຍ 3 ວັນໂດຍຮັບຄ່າຈ້າງ ຕາມມາດຕາ 58?',
    questionEn:
      'Which combination of life events qualifies for at least 3 paid days of statutory personal/special leave under Article 58?',
    optionsLo: [
      'ການແຕ່ງງານຂອງຕົນເອງ, ງານສົບພໍ່/ແມ່/ຜົວ/ເມຍ/ລູກ, ແລະ ຄອບຄົວເຈັບປ່ວຍໜັກຫຼືໄພພິບັດ',
      'ການເດີນທາງທ່ອງທ່ຽວຕ່າງປະເທດປະຈຳປີເທົ່ານັ້ນ',
      'ສະເພາະກໍລະນີປ່ວຍທົ່ວໄປເທົ່ານັ້ນ',
      'ການຝຶກອົບຮົມສ່ວນຕົວທີ່ບໍ່ກ່ຽວຂ້ອງກັບວຽກ',
    ],
    optionsEn: [
      'Employee’s own marriage, bereavement of parent/spouse/child, and urgent family illness or disaster',
      'Annual overseas leisure travel only',
      'Routine personal sickness only',
      'Unrelated private hobby workshops',
    ],
    correctIndex: 0,
    explanationLo:
      'ມາດຕາ 58 ຄຸ້ມຄອງສິດລາຢ່າງໜ້ອຍ 3 ວັນໂດຍຮັບຄ່າຈ້າງ ສຳລັບ: ພະນັກງານແຕ່ງງານເອງ, ພໍ່/ແມ່/ຜົວ/ເມຍ/ລູກເສຍຊີວິດ, ພັນລະຍາເກີດລູກ, ແລະ ຄອບຄົວປ່ວຍໜັກຫຼືໄພພິບັດ.',
    explanationEn:
      'Article 58 protects at least 3 paid days for the employee’s own marriage, death of an immediate family member (parent/spouse/child), spouse childbirth, and serious family emergencies or disasters.',
  },
  {
    id: 'lq-7',
    topic: 'procedures',
    legalRefLo: 'ລະບຽບພາຍໃນ HR-POL-2026-01 ມາດຕາ 2',
    legalRefEn: 'Company Policy HR-POL-2026-01, Art. 2',
    questionLo:
      'ຕາມລະບຽບພາຍໃນຂອງບໍລິສັດ, ວັນພັກປະຈຳປີທີ່ເຫຼືອສາມາດຍົກຍອດຂ້າມປີໄດ້ສູງສຸດຈັກວັນ ແລະ ຕ້ອງນຳໃຊ້ກ່ອນວັນທີໃດ?',
    questionEn:
      'Under company leave policy rules, what is the maximum Annual Leave carry-over limit and expiry cutoff date?',
    optionsLo: [
      'ຍົກຍອດໄດ້ 3 ວັນ, ໝົດກຳນົດ 31/01',
      'ຍົກຍອດໄດ້ສູງສຸດ 5 ວັນ, ຕ້ອງນຳໃຊ້ກ່ອນ 31/03 ຂອງປີຖັດໄປ',
      'ຍົກຍອດໄດ້ 15 ວັນ, ບໍ່ມີກຳນົດໝົດອາຍຸ',
      'ບໍ່ອະນຸຍາດໃຫ້ຍົກຍອດວັນພັກປະຈຳປີໃນທຸກກໍລະນີ',
    ],
    optionsEn: [
      'Max 3 days, expires 31 Jan',
      'Max 5 days, must be used before 31 March of the following year',
      'Max 15 days with no expiry cutoff',
      'Annual leave carry-over is strictly prohibited',
    ],
    correctIndex: 1,
    explanationLo:
      'ຕາມລະບຽບ HR-POL-2026-01 ມາດຕາ 2, ວັນພັກປະຈຳປີທີ່ເຫຼືອສາມາດຍົກຍອດຂ້າມປີໄດ້ສູງສຸດ 5 ວັນ ແລະ ຕ້ອງນຳໃຊ້ກ່ອນວັນທີ 31/03 ຂອງປີຖັດໄປ.',
    explanationEn:
      'Company Policy Article 2 permits carrying over up to 5 unused Annual Leave days into the new year, which must be used before 31/03.',
  },
  {
    id: 'lq-8',
    topic: 'procedures',
    legalRefLo: 'ລະບຽບພາຍໃນ HR-POL-2026-01 ມາດຕາ 3',
    legalRefEn: 'Company Policy HR-POL-2026-01, Art. 3',
    questionLo:
      'ການຂໍອະນຸມັດລາພັກປະຈຳປີ ຫຼື ລາກິດຕາມແຜນ ຕ້ອງຍື່ນຄຳຮ້ອງຜ່ານລະບົບລ່ວງໜ້າຢ່າງໜ້ອຍຈັກວັນເຮັດວຽກ?',
    questionEn:
      'How many working days in advance must a planned Annual Leave or Personal Leave request be submitted in the HR system?',
    optionsLo: [
      'ຢ່າງໜ້ອຍ 1 ວັນເຮັດວຽກ',
      'ຢ່າງໜ້ອຍ 3 ວັນເຮັດວຽກ',
      'ຢ່າງໜ້ອຍ 14 ວັນເຮັດວຽກ',
      'ສາມາດຍື່ນຫຼັງຈາກກັບມາເຮັດວຽກແລ້ວ',
    ],
    optionsEn: [
      'At least 1 working day in advance',
      'At least 3 working days in advance',
      'At least 14 working days in advance',
      'May be submitted after returning to work',
    ],
    correctIndex: 1,
    explanationLo:
      'ມາດຕາ 3 ກຳນົດໃຫ້ຍື່ນຄຳຮ້ອງລ່ວງໜ້າຜ່ານລະບົບຢ່າງໜ້ອຍ 3 ວັນເຮັດວຽກ ເພື່ອໃຫ້ຫົວໜ້າສາຍງານ ແລະ HR ກວດສອບການຄອບຄຸມວຽກ ແລະ ອະນຸມັດ.',
    explanationEn:
      'Policy Article 3 requires submitting planned Annual or Personal Leave at least 3 working days in advance so managers and HR can review coverage and approve.',
  },
  {
    id: 'lq-9',
    topic: 'procedures',
    legalRefLo: 'ລະບຽບພາຍໃນ HR-POL-2026-01 ມາດຕາ 4',
    legalRefEn: 'Company Policy HR-POL-2026-01, Art. 4',
    questionLo:
      'ຖ້າພະນັກງານລາປ່ວຍຕິດຕໍ່ກັນເກີນຈັກວັນເຮັດວຽກ ຈຶ່ງຈຳເປັນຕ້ອງແນບໃບຢັ້ງຢືນແພດຈາກໂຮງໝໍທີ່ໄດ້ຮັບອະນຸຍາດ (ແລະ ຕ້ອງແຈ້ງກ່ອນຈັກໂມງ)?',
    questionEn:
      'By what time must Sick Leave be reported on the day of absence, and after how many consecutive working days is a hospital medical certificate mandatory?',
    optionsLo: [
      'ແຈ້ງກ່ອນ 09:00 ໂມງ; ຕ້ອງມີໃບຢັ້ງຢືນແພດເມື່ອລາປ່ວຍເກີນ 2 ວັນເຮັດວຽກຕິດຕໍ່ກັນ',
      'ແຈ້ງກ່ອນ 12:00 ໂມງ; ຕ້ອງມີໃບຢັ້ງຢືນແພດເມື່ອລາປ່ວຍເກີນ 5 ວັນ',
      'ແຈ້ງກ່ອນ 17:00 ໂມງ; ບໍ່ຈຳເປັນຕ້ອງມີໃບຢັ້ງຢືນແພດ',
      'ແຈ້ງພາຍໃນ 3 ວັນຫຼັງຫາຍດີ',
    ],
    optionsEn: [
      'Notify before 09:00 AM; medical certificate required if exceeding 2 consecutive working days',
      'Notify before 12:00 PM; medical certificate required after 5 days',
      'Notify before 17:00 PM; medical certificate never required',
      'Notify within 3 days after recovery',
    ],
    correctIndex: 0,
    explanationLo:
      'ມາດຕາ 4 ລະບຸໃຫ້ພະນັກງານແຈ້ງຫົວໜ້າພະແນກກ່ອນ 09:00 ໂມງຂອງວັນລາປ່ວຍ ແລະ ແນບໃບຢັ້ງຢືນແພດເມື່ອລາປ່ວຍຕິດຕໍ່ກັນເກີນ 2 ວັນເຮັດວຽກ.',
    explanationEn:
      'Company Policy Article 4 states employees must notify their supervisor before 09:00 AM on the sick day and attach a licensed hospital certificate for absences exceeding 2 consecutive working days.',
  },
  {
    id: 'lq-10',
    topic: 'quotas',
    legalRefLo: 'ລະບຽບພາຍໃນອົງກອນ (ລາພັກບວດ & ລາບໍ່ຮັບເງິນເດືອນ)',
    legalRefEn: 'Company Policy (Ordination & Unpaid Leave)',
    questionLo:
      'ຂໍ້ໃດຕໍ່ໄປນີ້ຖືກຕ້ອງກ່ຽວກັບ "ລາພັກບວດ" ແລະ "ລາພັກບໍ່ຮັບເງິນເດືອນ" ໃນລະບຽບຂອງບໍລິສັດ?',
    questionEn:
      'Which statement accurately describes Ordination Leave and Unpaid Leave under company regulations?',
    optionsLo: [
      'ລາພັກບວດໄດ້ 15 ວັນຕາມລະບຽບພາຍໃນ (ແຈ້ງລ່ວງໜ້າ ≥ 7 ວັນ); ລາບໍ່ຮັບເງິນເດືອນຕ້ອງໄດ້ຮັບການຕົກລົງອະນຸມັດຮ່ວມ ແລະ ບໍ່ຈ່າຍເງິນເດືອນ',
      'ລາພັກບວດໄດ້ 90 ວັນໂດຍອັດຕະໂນມັດບໍ່ຕ້ອງອະນຸມັດ',
      'ລາພັກບໍ່ຮັບເງິນເດືອນຍັງໄດ້ຮັບເງິນເດືອນພື້ນຖານ 50%',
      'ທັງສອງປະເພດສາມາດຍົກຍອດຂ້າມປີໄດ້',
    ],
    optionsEn: [
      'Ordination Leave grants 15 days per internal policy (≥ 7 days notice); Unpaid Leave requires mutual approval and carries no salary',
      'Ordination Leave automatically grants 90 days without approval',
      'Unpaid Leave still pays 50% of base salary',
      'Both categories can be carried over to the next calendar year',
    ],
    correctIndex: 0,
    explanationLo:
      'ລາພັກບວດແມ່ນສິດທິຕາມຮີດຄອງປະເພນີ ແລະ ລະບຽບພາຍໃນ (15 ວັນ, ຍື່ນລ່ວງໜ້າ ≥ 7 ວັນ), ສ່ວນລາບໍ່ຮັບເງິນເດືອນຕ້ອງຕົກລົງກັບຜູ້ໃຊ້ແຮງງານ ແລະ ບໍ່ມີການຍົກຍອດຂ້າມປີ.',
    explanationEn:
      'Ordination Leave is a 15-day internal company benefit (requiring ≥ 7 days advance notice), while Unpaid Leave requires mutual employer-employee approval with no salary paid and no carry-over.',
  },
];

function readQuizHistory(): QuizHistoryStats | null {
  try {
    const raw = window.localStorage.getItem(QUIZ_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<QuizHistoryStats>;
    if (typeof parsed.bestPct === 'number' && typeof parsed.attempts === 'number') {
      return {
        bestPct: parsed.bestPct,
        attempts: parsed.attempts,
        lastScoreText: typeof parsed.lastScoreText === 'string' ? parsed.lastScoreText : '',
      };
    }
    return null;
  } catch {
    return null;
  }
}

function saveQuizHistory(stats: QuizHistoryStats) {
  try {
    window.localStorage.setItem(QUIZ_STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage failures in restricted contexts
  }
}

interface LeavePolicyQuizProps {
  lang: Language;
  onBackToPolicy?: () => void;
}

export const LeavePolicyQuiz: React.FC<LeavePolicyQuizProps> = ({ lang, onBackToPolicy }) => {
  const [topic, setTopic] = useState<QuizTopic>('all');
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [selectedChoices, setSelectedChoices] = useState<Record<string, number>>({});
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});
  const [showResults, setShowResults] = useState<boolean>(false);
  const [reviewMissedOnly, setReviewMissedOnly] = useState<boolean>(false);
  const [history, setHistory] = useState<QuizHistoryStats | null>(() => readQuizHistory());

  const activeQuestions = useMemo(() => {
    if (topic === 'all') return QUIZ_QUESTIONS;
    return QUIZ_QUESTIONS.filter((q) => q.topic === topic);
  }, [topic]);

  // Ensure index stays valid when filter changes
  useEffect(() => {
    setCurrentIdx(0);
    setSelectedChoices({});
    setCheckedIds({});
    setShowResults(false);
    setReviewMissedOnly(false);
  }, [topic]);

  const currentQ = activeQuestions[currentIdx] ?? activeQuestions[0];
  const selectedChoice = currentQ ? selectedChoices[currentQ.id] : undefined;
  const isChecked = currentQ ? Boolean(checkedIds[currentQ.id]) : false;
  const isCurrentCorrect =
    currentQ && isChecked ? selectedChoice === currentQ.correctIndex : false;

  const answeredCount = activeQuestions.filter((q) => checkedIds[q.id]).length;
  const correctCount = activeQuestions.filter(
    (q) => checkedIds[q.id] && selectedChoices[q.id] === q.correctIndex
  ).length;

  const progressPct =
    activeQuestions.length > 0
      ? Math.round(((currentIdx + (isChecked ? 1 : 0)) / activeQuestions.length) * 100)
      : 0;

  const handleSelectOption = (optionIdx: number) => {
    if (!currentQ || isChecked) return;
    setSelectedChoices((prev) => ({ ...prev, [currentQ.id]: optionIdx }));
  };

  const handleCheckAnswer = () => {
    if (!currentQ || selectedChoice === undefined) return;
    setCheckedIds((prev) => ({ ...prev, [currentQ.id]: true }));
  };

  const handleFinishQuiz = () => {
    // Ensure current question is marked checked if user picked an option
    const updatedChecked = { ...checkedIds };
    if (currentQ && selectedChoice !== undefined) {
      updatedChecked[currentQ.id] = true;
      setCheckedIds(updatedChecked);
    }

    const total = activeQuestions.length;
    const score = activeQuestions.filter(
      (q) => updatedChecked[q.id] && selectedChoices[q.id] === q.correctIndex
    ).length;
    const pct = total > 0 ? Math.round((score / total) * 100) : 0;

    const nextHistory: QuizHistoryStats = {
      bestPct: Math.max(history?.bestPct ?? 0, pct),
      attempts: (history?.attempts ?? 0) + 1,
      lastScoreText: `${score}/${total} (${pct}%)`,
    };
    setHistory(nextHistory);
    saveQuizHistory(nextHistory);
    setShowResults(true);
  };

  const handleRetake = () => {
    setCurrentIdx(0);
    setSelectedChoices({});
    setCheckedIds({});
    setShowResults(false);
    setReviewMissedOnly(false);
  };

  const topicLabel = (tp: Exclude<QuizTopic, 'all'>) => {
    if (tp === 'quotas') return t(lang, 'quizTopicQuotas');
    if (tp === 'family') return t(lang, 'quizTopicFamily');
    return t(lang, 'quizTopicProcedures');
  };

  const topicBreakdown = useMemo(() => {
    const categories: Array<Exclude<QuizTopic, 'all'>> = ['quotas', 'family', 'procedures'];
    return categories
      .map((cat) => {
        const items = activeQuestions.filter((q) => q.topic === cat);
        const correct = items.filter((q) => selectedChoices[q.id] === q.correctIndex).length;
        return {
          cat,
          total: items.length,
          correct,
          pct: items.length > 0 ? Math.round((correct / items.length) * 100) : 0,
        };
      })
      .filter((row) => row.total > 0);
  }, [activeQuestions, selectedChoices]);

  const optionLetters = ['A', 'B', 'C', 'D'] as const;

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
      {/* Quiz Header */}
      <div className="bg-gradient-to-r from-[#0B2A4A] to-[#0F7C80] text-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs text-white/80 font-medium flex items-center gap-1.5">
              <Scale className="w-3.5 h-3.5 shrink-0" />
              <span>{t(lang, 'statutoryBadgeLabel')}</span>
              {history && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {t(lang, 'quizBestScoreLabel')}: {history.bestPct}%
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {t(lang, 'quizAttemptsLabel')}: {history.attempts}
                  </span>
                </>
              )}
            </p>
            <h2 className="text-lg sm:text-xl font-bold leading-snug lao-prose">
              {t(lang, 'quizHeading')}
            </h2>
            <p className="text-xs sm:text-sm text-white/90 lao-prose">
              {t(lang, 'quizSubheading')}
            </p>
          </div>

          {onBackToPolicy && (
            <button
              type="button"
              onClick={onBackToPolicy}
              className="px-3.5 py-2 text-xs font-semibold rounded-md bg-white/15 hover:bg-white/25 text-white inline-flex items-center gap-1.5 self-start whitespace-nowrap shrink-0 transition-colors"
            >
              <BookOpenCheck className="w-3.5 h-3.5" />
              <span>{t(lang, 'quizBackToPolicyBtn')}</span>
            </button>
          )}
        </div>

        {/* Interactive Topic Filter Tabs */}
        <div
          role="tablist"
          aria-label={t(lang, 'quizHeading')}
          className="inline-flex flex-wrap gap-1 p-1 rounded-lg bg-black/20"
        >
          {(
            [
              { id: 'all', label: t(lang, 'quizTopicAll') },
              { id: 'quotas', label: t(lang, 'quizTopicQuotas') },
              { id: 'family', label: t(lang, 'quizTopicFamily') },
              { id: 'procedures', label: t(lang, 'quizTopicProcedures') },
            ] as const
          ).map((item) => {
            const active = topic === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTopic(item.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-[#0B2A4A] font-semibold shadow-xs'
                    : 'text-white/85 hover:text-white hover:bg-white/10'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content Body */}
      <div className="p-5 sm:p-6 space-y-5">
        {!showResults && currentQ && (
          <>
            {/* Question Progress Metadata & Bar */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                <div className="flex flex-wrap items-center gap-2 font-medium tabular-nums">
                  <span className="text-[#0B2A4A] font-semibold">
                    {t(lang, 'quizQuestionLabel')} {currentIdx + 1} {t(lang, 'quizOfLabel')}{' '}
                    {activeQuestions.length}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#0F7C80]">{topicLabel(currentQ.topic)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="lao-prose">
                    {lang === 'lo' ? currentQ.legalRefLo : currentQ.legalRefEn}
                  </span>
                </div>
                <span className="tabular-nums text-slate-500">
                  {t(lang, 'quizCorrectCountLabel')}:{' '}
                  <strong className="text-[#0B2A4A]">
                    {correctCount}/{answeredCount || activeQuestions.length}
                  </strong>
                </span>
              </div>

              <svg
                className="w-full h-2 rounded-full overflow-hidden block"
                viewBox="0 0 100 6"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <rect x="0" y="0" width="100" height="6" fill="#E2E8F0" />
                <rect x="0" y="0" width={progressPct} height="6" fill="#0F7C80" />
              </svg>
            </div>

            {/* Question Prompt */}
            <div className="space-y-4">
              <h3 className="text-base sm:text-lg font-bold text-[#0B2A4A] leading-relaxed lao-prose">
                {lang === 'lo' ? currentQ.questionLo : currentQ.questionEn}
              </h3>

              {/* Options List */}
              <div className="space-y-2.5" role="radiogroup" aria-label={t(lang, 'quizQuestionLabel')}>
                {(lang === 'lo' ? currentQ.optionsLo : currentQ.optionsEn).map((optText, idx) => {
                  const isSelected = selectedChoice === idx;
                  const isOptionCorrect = idx === currentQ.correctIndex;

                  let buttonClasses =
                    'border-slate-200 bg-white hover:border-[#0F7C80] hover:bg-slate-50 text-slate-800';
                  let letterClasses = 'bg-slate-100 text-slate-700 border-slate-200';

                  if (!isChecked && isSelected) {
                    buttonClasses =
                      'border-[#0F7C80] bg-[#0F7C80]/8 text-[#0B2A4A] ring-1 ring-[#0F7C80]';
                    letterClasses = 'bg-[#0F7C80] text-white border-[#0F7C80]';
                  } else if (isChecked) {
                    if (isOptionCorrect) {
                      buttonClasses =
                        'border-[#2E9E5B] bg-emerald-50/70 text-[#0B2A4A] ring-1 ring-[#2E9E5B]/40';
                      letterClasses = 'bg-[#2E9E5B] text-white border-[#2E9E5B]';
                    } else if (isSelected && !isOptionCorrect) {
                      buttonClasses =
                        'border-[#C62828] bg-red-50/70 text-[#991B1B] ring-1 ring-[#C62828]/40';
                      letterClasses = 'bg-[#C62828] text-white border-[#C62828]';
                    } else {
                      buttonClasses = 'border-slate-200 bg-slate-50/50 text-slate-500';
                      letterClasses = 'bg-slate-100 text-slate-400 border-slate-200';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      disabled={isChecked}
                      onClick={() => handleSelectOption(idx)}
                      className={`w-full min-h-[48px] text-left px-4 py-3 rounded-lg border transition-colors flex items-center justify-between gap-3 focus-visible:outline-2 focus-visible:outline-[#0F7C80] ${buttonClasses}`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <span
                          className={`w-6 h-6 rounded-md border text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums ${letterClasses}`}
                        >
                          {optionLetters[idx]}
                        </span>
                        <span className="text-sm leading-relaxed lao-prose font-medium">
                          {optText}
                        </span>
                      </div>

                      {isChecked && isOptionCorrect && (
                        <CheckCircle2 className="w-5 h-5 text-[#2E9E5B] shrink-0" />
                      )}
                      {isChecked && isSelected && !isOptionCorrect && (
                        <XCircle className="w-5 h-5 text-[#C62828] shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Instant Feedback & Lao Labor Law Explanation */}
            {isChecked ? (
              <div
                className={`rounded-lg border p-4 space-y-2 ${
                  isCurrentCorrect
                    ? 'border-emerald-200 bg-emerald-50/60'
                    : 'border-red-200 bg-red-50/60'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 text-sm font-bold ${
                      isCurrentCorrect ? 'text-[#2E9E5B]' : 'text-[#C62828]'
                    }`}
                  >
                    {isCurrentCorrect ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <XCircle className="w-4 h-4 shrink-0" />
                    )}
                    <span>
                      {isCurrentCorrect
                        ? t(lang, 'quizCorrectBadge')
                        : t(lang, 'quizIncorrectBadge')}
                    </span>
                  </span>
                  <span className="text-xs font-medium text-slate-600 lao-prose">
                    {t(lang, 'quizLegalRefPrefix')}:{' '}
                    <strong className="text-[#0B2A4A]">
                      {lang === 'lo' ? currentQ.legalRefLo : currentQ.legalRefEn}
                    </strong>
                  </span>
                </div>
                <p className="text-xs font-semibold text-[#0B2A4A]">
                  {t(lang, 'quizExplanationHeading')}
                </p>
                <p className="text-sm text-slate-700 leading-relaxed lao-prose">
                  {lang === 'lo' ? currentQ.explanationLo : currentQ.explanationEn}
                </p>
              </div>
            ) : (
              <p className="text-xs text-slate-500 lao-prose">{t(lang, 'quizSelectOptionHint')}</p>
            )}

            {/* Navigation & Check Controls */}
            <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="min-h-[42px] px-4 py-2 text-xs font-semibold rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{t(lang, 'quizPrevQuestionBtn')}</span>
              </button>

              <div className="flex flex-wrap items-center gap-2">
                {!isChecked ? (
                  <button
                    type="button"
                    disabled={selectedChoice === undefined}
                    onClick={handleCheckAnswer}
                    className="min-h-[42px] px-5 py-2 text-xs font-semibold rounded-md bg-[#0F7C80] text-white hover:bg-[#0c6569] disabled:opacity-45 disabled:cursor-not-allowed inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{t(lang, 'quizCheckAnswerBtn')}</span>
                  </button>
                ) : currentIdx < activeQuestions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setCurrentIdx((i) => Math.min(activeQuestions.length - 1, i + 1))}
                    className="min-h-[42px] px-5 py-2 text-xs font-semibold rounded-md bg-[#0B2A4A] text-white hover:bg-[#09213a] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                  >
                    <span>{t(lang, 'quizNextQuestionBtn')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleFinishQuiz}
                    className="min-h-[42px] px-5 py-2 text-xs font-semibold rounded-md bg-[#2E9E5B] text-white hover:bg-[#25844b] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                  >
                    <Award className="w-4 h-4" />
                    <span>{t(lang, 'quizFinishBtn')}</span>
                  </button>
                )}
              </div>
            </div>
          </>
        )}

        {/* Final Assessment Summary & Review */}
        {showResults && (
          <div className="space-y-6">
            {(() => {
              const total = activeQuestions.length;
              const pct = total > 0 ? Math.round((correctCount / total) * 100) : 0;
              const passed = pct >= 80;

              return (
                <div
                  className={`rounded-lg border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                    passed
                      ? 'border-emerald-200 bg-emerald-50/50'
                      : 'border-amber-200 bg-amber-50/50'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div
                      className={`inline-flex items-center gap-2 text-sm font-bold ${
                        passed ? 'text-[#2E9E5B]' : 'text-[#B7791F]'
                      }`}
                    >
                      {passed ? (
                        <Award className="w-5 h-5 shrink-0" />
                      ) : (
                        <BookOpenCheck className="w-5 h-5 shrink-0" />
                      )}
                      <span>
                        {passed ? t(lang, 'quizPassLabel') : t(lang, 'quizNeedsReviewLabel')}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-[#0B2A4A] lao-prose">
                      {t(lang, 'quizScoreTitle')}
                    </h3>
                    <p className="text-sm text-slate-700 tabular-nums">
                      {t(lang, 'quizCorrectCountLabel')}:{' '}
                      <strong className="text-[#0B2A4A]">
                        {correctCount} / {total} ({pct}%)
                      </strong>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleRetake}
                      className="min-h-[42px] px-4 py-2 text-xs font-semibold rounded-md bg-[#0F7C80] text-white hover:bg-[#0c6569] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{t(lang, 'quizRetakeBtn')}</span>
                    </button>
                    {onBackToPolicy && (
                      <button
                        type="button"
                        onClick={onBackToPolicy}
                        className="min-h-[42px] px-4 py-2 text-xs font-semibold rounded-md border border-slate-300 bg-white text-[#0B2A4A] hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                      >
                        <BookOpenCheck className="w-3.5 h-3.5" />
                        <span>{t(lang, 'quizBackToPolicyBtn')}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* Topic Breakdown */}
            <div className="space-y-2.5">
              <h4 className="text-sm font-bold text-[#0B2A4A] lao-prose">
                {t(lang, 'quizTopicBreakdownTitle')}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {topicBreakdown.map((row) => (
                  <div
                    key={row.cat}
                    className="border border-slate-200 rounded-lg p-3.5 bg-slate-50/50 space-y-2"
                  >
                    <p className="text-xs font-semibold text-[#0B2A4A] lao-prose">
                      {topicLabel(row.cat)}
                    </p>
                    <div className="flex items-baseline justify-between text-xs tabular-nums">
                      <span className="font-bold text-base text-[#0F7C80]">{row.pct}%</span>
                      <span className="text-slate-600">
                        {row.correct}/{row.total}
                      </span>
                    </div>
                    <svg
                      className="w-full h-1.5 rounded-full overflow-hidden block"
                      viewBox="0 0 100 6"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                    >
                      <rect x="0" y="0" width="100" height="6" fill="#E2E8F0" />
                      <rect
                        x="0"
                        y="0"
                        width={row.pct}
                        height="6"
                        fill={row.pct >= 80 ? '#2E9E5B' : '#B7791F'}
                      />
                    </svg>
                  </div>
                ))}
              </div>
            </div>

            {/* Answer Review List */}
            <div className="space-y-3 pt-2 border-t border-slate-200">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-[#0B2A4A] lao-prose">
                  {t(lang, 'quizAnswerKeyTitle')}
                </h4>
                <div className="inline-flex p-0.5 rounded-md border border-slate-200 bg-slate-100 text-xs">
                  <button
                    type="button"
                    onClick={() => setReviewMissedOnly(false)}
                    className={`px-3 py-1 rounded transition-colors whitespace-nowrap ${
                      !reviewMissedOnly
                        ? 'bg-white text-[#0B2A4A] font-semibold shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t(lang, 'quizReviewAllBtn')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setReviewMissedOnly(true)}
                    className={`px-3 py-1 rounded transition-colors whitespace-nowrap ${
                      reviewMissedOnly
                        ? 'bg-white text-[#0B2A4A] font-semibold shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t(lang, 'quizReviewMissedBtn')}
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {activeQuestions
                  .map((q, index) => ({ q, index }))
                  .filter(({ q }) =>
                    reviewMissedOnly ? selectedChoices[q.id] !== q.correctIndex : true
                  )
                  .map(({ q, index }) => {
                    const userChoice = selectedChoices[q.id];
                    const correct = userChoice === q.correctIndex;
                    const options = lang === 'lo' ? q.optionsLo : q.optionsEn;

                    return (
                      <div
                        key={q.id}
                        className="border border-slate-200 rounded-lg p-4 space-y-2 bg-white"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-medium text-slate-500 tabular-nums">
                            {t(lang, 'quizQuestionLabel')} {index + 1} ·{' '}
                            {lang === 'lo' ? q.legalRefLo : q.legalRefEn}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 font-semibold ${
                              correct ? 'text-[#2E9E5B]' : 'text-[#C62828]'
                            }`}
                          >
                            {correct ? (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            ) : (
                              <XCircle className="w-3.5 h-3.5" />
                            )}
                            <span>
                              {correct
                                ? t(lang, 'quizCorrectBadge')
                                : t(lang, 'quizIncorrectBadge')}
                            </span>
                          </span>
                        </div>

                        <p className="text-sm font-semibold text-[#0B2A4A] lao-prose">
                          {lang === 'lo' ? q.questionLo : q.questionEn}
                        </p>

                        {!correct && (
                          <p className="text-xs text-[#C62828] lao-prose">
                            {t(lang, 'quizYourAnswerLabel')}:{' '}
                            {userChoice !== undefined ? options[userChoice] : '—'}
                          </p>
                        )}
                        <p className="text-xs text-[#2E9E5B] font-medium lao-prose">
                          {t(lang, 'quizCorrectAnswerLabel')}: {options[q.correctIndex]}
                        </p>
                        <p className="text-xs text-slate-600 leading-relaxed lao-prose pt-1 border-t border-slate-100">
                          {lang === 'lo' ? q.explanationLo : q.explanationEn}
                        </p>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
