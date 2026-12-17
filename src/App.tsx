import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpenCheck,
  Briefcase,
  Calendar,
  CalendarDays,
  CheckSquare,
  Clock,
  CreditCard,
  FilePlus2,
  FileSpreadsheet,
  FileText,
  Home,
  LayoutDashboard,
  MapPin,
  Network,
  ScrollText,
  Settings,
  Shield,
  User,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { t } from './i18n/dictionary';
import { createDraft } from './services/documents';
import { ROLE_USER_PROFILE } from './services/hr';
import {
  DocScreen,
  DocumentStatus,
  DocumentType,
  HrScreen,
  Language,
  ModuleSection,
  UserRole,
} from './types';
import { DocumentsDashboard } from './components/documents/DocumentsDashboard';
import { DocumentInputScreen } from './components/documents/DocumentInputScreen';
import { DocumentsRegisterScreen } from './components/documents/DocumentsRegisterScreen';
import { DocumentsGraphicScreen } from './components/documents/DocumentsGraphicScreen';
import { HrPoliciesScreen } from './components/documents/HrPolicyViewer';
import { EmployeesScreen } from './components/hr/EmployeesScreen';
import { OrgChartScreen } from './components/hr/OrgChartScreen';
import { EmployeeProfileScreen } from './components/hr/EmployeeProfileScreen';
import { PayslipScreen } from './components/hr/PayslipScreen';
import { ApprovalsScreen } from './components/hr/ApprovalsScreen';
import { EmployeeHomeScreen } from './components/hr/EmployeeHomeScreen';
import { PayrollRunScreen } from './components/hr/PayrollRunScreen';
import { RoleDashboardScreen } from './components/hr/RoleDashboardScreen';
import { ReportsScreen } from './components/hr/ReportsScreen';
import { AdminScreen } from './components/hr/AdminScreen';
import { TeamLeaveCalendarScreen } from './components/hr/TeamLeaveCalendarScreen';
import { OfficeGeofenceMap } from './components/hr/OfficeGeofenceMap';

interface PageTheme {
  mainBg: string;
  accentBar: string;
  navActive: string;
  mobileActive: string;
  asideBg: string;
}

const DEFAULT_PAGE_THEME: PageTheme = {
  mainBg: 'bg-[#F2F8FA]',
  accentBar: 'bg-[#0F7C80]',
  navActive: 'bg-[#0F7C80]/10 text-[#0F7C80] ring-1 ring-[#0F7C80]/20',
  mobileActive: 'bg-[#0F7C80] text-white',
  asideBg: 'bg-[#FAFCFD]',
};

// Distinct, low-saturation, eye-friendly surface palette per page layout
const PAGE_THEMES: Record<string, PageTheme> = {
  // Documents & Policies module (5 pages)
  'doc-dashboard': {
    mainBg: 'bg-[#F1F8FA]',
    accentBar: 'bg-[#0F7C80]',
    navActive: 'bg-[#0F7C80]/10 text-[#0F7C80] ring-1 ring-[#0F7C80]/20',
    mobileActive: 'bg-[#0F7C80] text-white',
    asideBg: 'bg-[#FAFDFE]',
  },
  'doc-input': {
    mainBg: 'bg-[#FAF7F1]',
    accentBar: 'bg-[#9A6B2F]',
    navActive: 'bg-amber-900/10 text-[#8A5A1E] ring-1 ring-amber-800/20',
    mobileActive: 'bg-[#9A6B2F] text-white',
    asideBg: 'bg-[#FEFCF9]',
  },
  'doc-report': {
    mainBg: 'bg-[#F2F5FA]',
    accentBar: 'bg-[#2B547E]',
    navActive: 'bg-sky-900/10 text-[#1E446B] ring-1 ring-sky-800/20',
    mobileActive: 'bg-[#2B547E] text-white',
    asideBg: 'bg-[#FAFBFD]',
  },
  'doc-graphic': {
    mainBg: 'bg-[#F5F3FA]',
    accentBar: 'bg-[#5E4B8B]',
    navActive: 'bg-violet-900/10 text-[#533F80] ring-1 ring-violet-800/20',
    mobileActive: 'bg-[#5E4B8B] text-white',
    asideBg: 'bg-[#FCFBFD]',
  },
  'doc-policies': {
    mainBg: 'bg-[#F1F8F4]',
    accentBar: 'bg-[#2E7D5B]',
    navActive: 'bg-emerald-900/10 text-[#23694B] ring-1 ring-emerald-800/20',
    mobileActive: 'bg-[#2E7D5B] text-white',
    asideBg: 'bg-[#FAFCFB]',
  },

  // HR & Payroll module (18 pages)
  'hr-dashboard': {
    mainBg: 'bg-[#F1F5FB]',
    accentBar: 'bg-[#234E82]',
    navActive: 'bg-blue-900/10 text-[#1F4675] ring-1 ring-blue-800/20',
    mobileActive: 'bg-[#234E82] text-white',
    asideBg: 'bg-[#FAFBFD]',
  },
  'hr-home': {
    mainBg: 'bg-[#F0F9F7]',
    accentBar: 'bg-[#0F7C80]',
    navActive: 'bg-teal-900/10 text-[#0D6B6F] ring-1 ring-teal-800/20',
    mobileActive: 'bg-[#0F7C80] text-white',
    asideBg: 'bg-[#F9FCFC]',
  },
  'hr-profile': {
    mainBg: 'bg-[#F3F4FB]',
    accentBar: 'bg-[#3E4E88]',
    navActive: 'bg-indigo-900/10 text-[#36447A] ring-1 ring-indigo-800/20',
    mobileActive: 'bg-[#3E4E88] text-white',
    asideBg: 'bg-[#FBFCFE]',
  },
  'hr-attendance': {
    mainBg: 'bg-[#EFF8F8]',
    accentBar: 'bg-[#136F75]',
    navActive: 'bg-cyan-900/10 text-[#105F64] ring-1 ring-cyan-800/20',
    mobileActive: 'bg-[#136F75] text-white',
    asideBg: 'bg-[#FAFDFD]',
  },
  'hr-leave': {
    mainBg: 'bg-[#F2F9F3]',
    accentBar: 'bg-[#2A7B56]',
    navActive: 'bg-emerald-900/10 text-[#226647] ring-1 ring-emerald-800/20',
    mobileActive: 'bg-[#2A7B56] text-white',
    asideBg: 'bg-[#FAFDFB]',
  },
  'hr-payslip': {
    mainBg: 'bg-[#FAF7F0]',
    accentBar: 'bg-[#936521]',
    navActive: 'bg-amber-900/10 text-[#7F561A] ring-1 ring-amber-800/20',
    mobileActive: 'bg-[#936521] text-white',
    asideBg: 'bg-[#FEFCF8]',
  },
  'hr-requests': {
    mainBg: 'bg-[#FAF3F6]',
    accentBar: 'bg-[#8D4B63]',
    navActive: 'bg-rose-900/10 text-[#7A3F54] ring-1 ring-rose-800/20',
    mobileActive: 'bg-[#8D4B63] text-white',
    asideBg: 'bg-[#FEFBFD]',
  },
  'hr-team': {
    mainBg: 'bg-[#F0F6FC]',
    accentBar: 'bg-[#29608F]',
    navActive: 'bg-sky-900/10 text-[#22517A] ring-1 ring-sky-800/20',
    mobileActive: 'bg-[#29608F] text-white',
    asideBg: 'bg-[#FAFCFE]',
  },
  'hr-team_calendar': {
    mainBg: 'bg-[#F5F3FB]',
    accentBar: 'bg-[#5D4B92]',
    navActive: 'bg-purple-900/10 text-[#4F3F7E] ring-1 ring-purple-800/20',
    mobileActive: 'bg-[#5D4B92] text-white',
    asideBg: 'bg-[#FCFBFE]',
  },
  'hr-office_map': {
    mainBg: 'bg-[#EFF9F4]',
    accentBar: 'bg-[#1F7A5C]',
    navActive: 'bg-emerald-900/10 text-[#19664C] ring-1 ring-emerald-800/20',
    mobileActive: 'bg-[#1F7A5C] text-white',
    asideBg: 'bg-[#F9FDFB]',
  },
  'hr-approvals': {
    mainBg: 'bg-[#FBF6F1]',
    accentBar: 'bg-[#9B5B2A]',
    navActive: 'bg-orange-900/10 text-[#864D22] ring-1 ring-orange-800/20',
    mobileActive: 'bg-[#9B5B2A] text-white',
    asideBg: 'bg-[#FEFCFA]',
  },
  'hr-employees': {
    mainBg: 'bg-[#EFF7FA]',
    accentBar: 'bg-[#1D6B87]',
    navActive: 'bg-cyan-900/10 text-[#175B73] ring-1 ring-cyan-800/20',
    mobileActive: 'bg-[#1D6B87] text-white',
    asideBg: 'bg-[#FAFCFD]',
  },
  'hr-org_chart': {
    mainBg: 'bg-[#F6F3FA]',
    accentBar: 'bg-[#67468C]',
    navActive: 'bg-violet-900/10 text-[#583B78] ring-1 ring-violet-800/20',
    mobileActive: 'bg-[#67468C] text-white',
    asideBg: 'bg-[#FCFBFE]',
  },
  'hr-payroll': {
    mainBg: 'bg-[#F6F8F1]',
    accentBar: 'bg-[#5A6F2B]',
    navActive: 'bg-lime-900/10 text-[#4B5E22] ring-1 ring-lime-800/20',
    mobileActive: 'bg-[#5A6F2B] text-white',
    asideBg: 'bg-[#FCFDFA]',
  },
  'hr-reports': {
    mainBg: 'bg-[#F8F3F7]',
    accentBar: 'bg-[#76436C]',
    navActive: 'bg-fuchsia-900/10 text-[#64375B] ring-1 ring-fuchsia-800/20',
    mobileActive: 'bg-[#76436C] text-white',
    asideBg: 'bg-[#FDFAFD]',
  },
  'hr-admin_users': {
    mainBg: 'bg-[#F3F5F8]',
    accentBar: 'bg-[#3A4F66]',
    navActive: 'bg-slate-800/10 text-[#2E4054] ring-1 ring-slate-700/20',
    mobileActive: 'bg-[#3A4F66] text-white',
    asideBg: 'bg-[#FBFCFD]',
  },
  'hr-admin_audit': {
    mainBg: 'bg-[#F7F5F2]',
    accentBar: 'bg-[#695948]',
    navActive: 'bg-stone-800/10 text-[#57493B] ring-1 ring-stone-700/20',
    mobileActive: 'bg-[#695948] text-white',
    asideBg: 'bg-[#FCFBFA]',
  },
  'hr-admin_settings': {
    mainBg: 'bg-[#F1F7F8]',
    accentBar: 'bg-[#2B6875]',
    navActive: 'bg-teal-900/10 text-[#235762] ring-1 ring-teal-800/20',
    mobileActive: 'bg-[#2B6875] text-white',
    asideBg: 'bg-[#FAFDFD]',
  },
};

interface NavItem {
  id: string;
  labelLo: string;
  labelEn: string;
  icon: React.ReactNode;
}

export default function App() {
  const [lang, setLang] = useState<Language>('lo');
  const [useBE, setUseBE] = useState<boolean>(false);
  const [moduleSection, setModuleSection] = useState<ModuleSection>('documents');
  const [docScreen, setDocScreen] = useState<DocScreen>('dashboard');
  const [activeDocId, setActiveDocId] = useState<string | null>('doc-1');
  const [registerStatusFilter, setRegisterStatusFilter] = useState<DocumentStatus | 'ALL'>('ALL');

  const [role, setRole] = useState<UserRole>(UserRole.HR_OFFICER);
  const [hrScreen, setHrScreen] = useState<HrScreen>('dashboard');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('emp-1');
  const [orgChartFocusId, setOrgChartFocusId] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState<boolean>(false);
  const [quotaExceeded, setQuotaExceeded] = useState<boolean>(false);

  useEffect(() => {
    const onQuotaExceeded = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  const activeUser = ROLE_USER_PROFILE[role];

  const handleCreateDraft = async (type: DocumentType) => {
    const created = await createDraft(type);
    setActiveDocId(created.id);
    setModuleSection('documents');
    setDocScreen('input');
  };

  const handleOpenDocument = (docId: string) => {
    setActiveDocId(docId);
    setModuleSection('documents');
    setDocScreen('input');
  };

  const handleOpenRegisterWithStatus = (status: DocumentStatus) => {
    setRegisterStatusFilter(status);
    setDocScreen('report');
  };

  const handleRoleChange = (nextRole: UserRole) => {
    setRole(nextRole);
    setSelectedEmployeeId(ROLE_USER_PROFILE[nextRole].employeeId);
    if (nextRole === UserRole.EMPLOYEE) {
      setHrScreen('home');
    } else if (nextRole === UserRole.PAYROLL_OFFICER || nextRole === UserRole.FINANCE) {
      setHrScreen('payroll');
    } else {
      setHrScreen('dashboard');
    }
  };

  const docNavItems: NavItem[] = [
    {
      id: 'dashboard',
      labelLo: t('lo', 'navDashboard'),
      labelEn: t('en', 'navDashboard'),
      icon: <LayoutDashboard className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'input',
      labelLo: t('lo', 'navInput'),
      labelEn: t('en', 'navInput'),
      icon: <FilePlus2 className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'report',
      labelLo: t('lo', 'navReport'),
      labelEn: t('en', 'navReport'),
      icon: <FileSpreadsheet className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'graphic',
      labelLo: t('lo', 'navGraphic'),
      labelEn: t('en', 'navGraphic'),
      icon: <BarChart3 className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'policies',
      labelLo: t('lo', 'navPolicies'),
      labelEn: t('en', 'navPolicies'),
      icon: <BookOpenCheck className="w-4 h-4 shrink-0" />,
    },
  ];

  const hrNavItems: NavItem[] = useMemo(() => {
    const employeeMenu: NavItem[] = [
      { id: 'home', labelLo: t('lo', 'hrNavHome'), labelEn: t('en', 'hrNavHome'), icon: <Home className="w-4 h-4 shrink-0" /> },
      { id: 'profile', labelLo: t('lo', 'hrNavProfile'), labelEn: t('en', 'hrNavProfile'), icon: <User className="w-4 h-4 shrink-0" /> },
      { id: 'attendance', labelLo: t('lo', 'hrNavAttendance'), labelEn: t('en', 'hrNavAttendance'), icon: <Clock className="w-4 h-4 shrink-0" /> },
      { id: 'office_map', labelLo: t('lo', 'hrNavOfficeMap'), labelEn: t('en', 'hrNavOfficeMap'), icon: <MapPin className="w-4 h-4 shrink-0" /> },
      { id: 'leave', labelLo: t('lo', 'hrNavLeave'), labelEn: t('en', 'hrNavLeave'), icon: <Calendar className="w-4 h-4 shrink-0" /> },
      { id: 'payslip', labelLo: t('lo', 'hrNavPayslip'), labelEn: t('en', 'hrNavPayslip'), icon: <CreditCard className="w-4 h-4 shrink-0" /> },
      { id: 'requests', labelLo: t('lo', 'hrNavRequests'), labelEn: t('en', 'hrNavRequests'), icon: <ScrollText className="w-4 h-4 shrink-0" /> },
    ];

    if (role === UserRole.EMPLOYEE) {
      return employeeMenu;
    }

    if (role === UserRole.MANAGER) {
      return [
        { id: 'dashboard', labelLo: t('lo', 'hrNavDashboard'), labelEn: t('en', 'hrNavDashboard'), icon: <LayoutDashboard className="w-4 h-4 shrink-0" /> },
        ...employeeMenu,
        { id: 'team', labelLo: t('lo', 'hrNavTeam'), labelEn: t('en', 'hrNavTeam'), icon: <Users className="w-4 h-4 shrink-0" /> },
        { id: 'team_calendar', labelLo: t('lo', 'hrNavTeamCalendar'), labelEn: t('en', 'hrNavTeamCalendar'), icon: <CalendarDays className="w-4 h-4 shrink-0" /> },
        { id: 'org_chart', labelLo: t('lo', 'hrNavOrgChart'), labelEn: t('en', 'hrNavOrgChart'), icon: <Network className="w-4 h-4 shrink-0" /> },
        { id: 'approvals', labelLo: t('lo', 'hrNavApprovals'), labelEn: t('en', 'hrNavApprovals'), icon: <CheckSquare className="w-4 h-4 shrink-0" /> },
        { id: 'reports', labelLo: t('lo', 'hrNavReports'), labelEn: t('en', 'hrNavReports'), icon: <FileText className="w-4 h-4 shrink-0" /> },
      ];
    }

    if (role === UserRole.HR_OFFICER) {
      return [
        { id: 'dashboard', labelLo: t('lo', 'hrNavDashboard'), labelEn: t('en', 'hrNavDashboard'), icon: <LayoutDashboard className="w-4 h-4 shrink-0" /> },
        ...employeeMenu,
        { id: 'team', labelLo: t('lo', 'hrNavTeam'), labelEn: t('en', 'hrNavTeam'), icon: <Users className="w-4 h-4 shrink-0" /> },
        { id: 'team_calendar', labelLo: t('lo', 'hrNavTeamCalendar'), labelEn: t('en', 'hrNavTeamCalendar'), icon: <CalendarDays className="w-4 h-4 shrink-0" /> },
        { id: 'approvals', labelLo: t('lo', 'hrNavApprovals'), labelEn: t('en', 'hrNavApprovals'), icon: <CheckSquare className="w-4 h-4 shrink-0" /> },
        { id: 'employees', labelLo: t('lo', 'hrNavEmployees'), labelEn: t('en', 'hrNavEmployees'), icon: <Briefcase className="w-4 h-4 shrink-0" /> },
        { id: 'org_chart', labelLo: t('lo', 'hrNavOrgChart'), labelEn: t('en', 'hrNavOrgChart'), icon: <Network className="w-4 h-4 shrink-0" /> },
        { id: 'reports', labelLo: t('lo', 'hrNavReports'), labelEn: t('en', 'hrNavReports'), icon: <FileText className="w-4 h-4 shrink-0" /> },
      ];
    }

    if (role === UserRole.PAYROLL_OFFICER || role === UserRole.FINANCE) {
      return [
        { id: 'dashboard', labelLo: t('lo', 'hrNavDashboard'), labelEn: t('en', 'hrNavDashboard'), icon: <LayoutDashboard className="w-4 h-4 shrink-0" /> },
        { id: 'payroll', labelLo: t('lo', 'hrNavPayroll'), labelEn: t('en', 'hrNavPayroll'), icon: <CreditCard className="w-4 h-4 shrink-0" /> },
        { id: 'office_map', labelLo: t('lo', 'hrNavOfficeMap'), labelEn: t('en', 'hrNavOfficeMap'), icon: <MapPin className="w-4 h-4 shrink-0" /> },
        { id: 'reports', labelLo: t('lo', 'hrNavReports'), labelEn: t('en', 'hrNavReports'), icon: <FileText className="w-4 h-4 shrink-0" /> },
      ];
    }

    // ADMIN
    return [
      { id: 'dashboard', labelLo: t('lo', 'hrNavDashboard'), labelEn: t('en', 'hrNavDashboard'), icon: <LayoutDashboard className="w-4 h-4 shrink-0" /> },
      { id: 'team_calendar', labelLo: t('lo', 'hrNavTeamCalendar'), labelEn: t('en', 'hrNavTeamCalendar'), icon: <CalendarDays className="w-4 h-4 shrink-0" /> },
      { id: 'office_map', labelLo: t('lo', 'hrNavOfficeMap'), labelEn: t('en', 'hrNavOfficeMap'), icon: <MapPin className="w-4 h-4 shrink-0" /> },
      { id: 'org_chart', labelLo: t('lo', 'hrNavOrgChart'), labelEn: t('en', 'hrNavOrgChart'), icon: <Network className="w-4 h-4 shrink-0" /> },
      { id: 'admin_users', labelLo: t('lo', 'hrNavAdminUsers'), labelEn: t('en', 'hrNavAdminUsers'), icon: <Shield className="w-4 h-4 shrink-0" /> },
      { id: 'admin_audit', labelLo: t('lo', 'hrNavAdminAudit'), labelEn: t('en', 'hrNavAdminAudit'), icon: <ScrollText className="w-4 h-4 shrink-0" /> },
      { id: 'admin_settings', labelLo: t('lo', 'hrNavAdminSettings'), labelEn: t('en', 'hrNavAdminSettings'), icon: <Settings className="w-4 h-4 shrink-0" /> },
      { id: 'reports', labelLo: t('lo', 'hrNavReports'), labelEn: t('en', 'hrNavReports'), icon: <FileText className="w-4 h-4 shrink-0" /> },
    ];
  }, [role]);

  const activeNavList = moduleSection === 'documents' ? docNavItems : hrNavItems;
  const activeNavId = moduleSection === 'documents' ? docScreen : hrScreen;
  const activeThemeKey =
    moduleSection === 'documents' ? `doc-${docScreen}` : `hr-${hrScreen}`;
  const pageTheme = PAGE_THEMES[activeThemeKey] ?? DEFAULT_PAGE_THEME;

  const handleSelectNav = (id: string) => {
    if (moduleSection === 'documents') {
      if (id === 'report') setRegisterStatusFilter('ALL');
      setDocScreen(id as DocScreen);
    } else {
      if (id === 'profile') {
        setSelectedEmployeeId(ROLE_USER_PROFILE[role].employeeId);
      }
      if (id === 'org_chart') {
        setOrgChartFocusId(null);
      }
      setHrScreen(id as HrScreen);
    }
  };

  return (
    <div
      className={`min-h-screen flex flex-col text-slate-800 transition-colors duration-300 print:bg-white ${pageTheme.mainBg}`}
    >
      {quotaExceeded && (
        <div className="no-print sticky top-0 z-50 w-full border-b border-amber-300 bg-amber-50 px-4 py-2 text-xs text-amber-950">
          ⚠️ Maps Demo Key quota exceeded. See{' '}
          <a
            href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold underline"
          >
            AI Studio Maps setup
          </a>{' '}
          to add your own key.
        </div>
      )}
      {/* Top Header Bar */}
      <header className="no-print bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-[1440px] mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          {/* App Brand */}
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-base sm:text-lg font-bold text-[#0B2A4A] whitespace-nowrap shrink-0">
              {moduleSection === 'documents'
                ? `${t(lang, 'moduleDocuments')} · ${t(lang, 'appTitle')}`
                : `${t(lang, 'moduleHr')} · ${t(lang, 'appTitle')}`}
            </span>
          </div>

          {/* Module Switcher */}
          <div className="flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => setModuleSection('documents')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                moduleSection === 'documents'
                  ? 'bg-[#0F7C80] text-white'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              {lang === 'lo'
                ? `${t('lo', 'moduleDocuments')} · ${t('en', 'moduleDocuments')}`
                : t('en', 'moduleDocuments')}
            </button>
            <button
              type="button"
              onClick={() => setModuleSection('hr')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                moduleSection === 'hr'
                  ? 'bg-[#0F7C80] text-white'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              {lang === 'lo'
                ? `${t('lo', 'moduleHr')} · ${t('en', 'moduleHr')}`
                : t('en', 'moduleHr')}
            </button>
          </div>

          {/* Utility Controls: Role switcher, Offline toggle, BE toggle, LO/EN toggle, User */}
          <div className="flex flex-wrap items-center gap-2">
            {moduleSection === 'hr' && (
              <>
                <select
                  aria-label={t(lang, 'roleLabel')}
                  value={role}
                  onChange={(e) => handleRoleChange(e.target.value as UserRole)}
                  className="border border-slate-300 rounded-md px-2.5 py-1.5 text-xs font-medium bg-white text-[#0B2A4A]"
                >
                  <option value={UserRole.EMPLOYEE}>{t(lang, 'roleEmployee')}</option>
                  <option value={UserRole.MANAGER}>{t(lang, 'roleManager')}</option>
                  <option value={UserRole.HR_OFFICER}>{t(lang, 'roleHrOfficer')}</option>
                  <option value={UserRole.PAYROLL_OFFICER}>{t(lang, 'rolePayrollOfficer')}</option>
                  <option value={UserRole.FINANCE}>{t(lang, 'roleFinance')}</option>
                  <option value={UserRole.ADMIN}>{t(lang, 'roleAdmin')}</option>
                </select>

                <button
                  type="button"
                  onClick={() => setIsOffline((v) => !v)}
                  title={t(lang, 'offlineDebugLabel')}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md border inline-flex items-center gap-1 whitespace-nowrap ${
                    isOffline
                      ? 'border-[#B7791F] bg-amber-50 text-[#B7791F]'
                      : 'border-slate-300 bg-white text-slate-600'
                  }`}
                >
                  {isOffline ? <WifiOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5" />}
                  <span>{isOffline ? t(lang, 'offlineOn') : t(lang, 'offlineOff')}</span>
                </button>
              </>
            )}

            {/* Buddhist Era Toggle */}
            <button
              type="button"
              onClick={() => setUseBE((v) => !v)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap ${
                useBE
                  ? 'border-[#0F7C80] bg-[#0F7C80]/10 text-[#0F7C80]'
                  : 'border-slate-300 bg-white text-slate-700'
              }`}
            >
              {useBE ? t(lang, 'beToggleLabel') : t(lang, 'ceLabel')}
            </button>

            {/* LO / EN Toggle */}
            <div className="flex items-center border border-slate-300 rounded-md overflow-hidden text-xs font-semibold">
              <button
                type="button"
                onClick={() => setLang('lo')}
                className={`px-2.5 py-1.5 ${
                  lang === 'lo' ? 'bg-[#0B2A4A] text-white' : 'bg-white text-slate-700'
                }`}
              >
                LO
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2.5 py-1.5 ${
                  lang === 'en' ? 'bg-[#0B2A4A] text-white' : 'bg-white text-slate-700'
                }`}
              >
                EN
              </button>
            </div>

            <span className="hidden xl:inline text-xs font-medium text-slate-600 pl-1 lao-name">
              {moduleSection === 'hr'
                ? lang === 'lo'
                  ? activeUser.nameLo
                  : activeUser.nameEn
                : t(lang, 'userLabel')}
            </span>
          </div>
        </div>

        {/* Mobile / <768px Top Tab Bar */}
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-slate-200 bg-slate-50 px-2 py-1.5 overflow-x-auto"
        >
          <div className="flex items-center gap-1 min-w-max">
            {activeNavList.map((item) => {
              const isActive = activeNavId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectNav(item.id)}
                  className={`px-3 py-2 rounded-md text-xs font-medium flex items-center gap-1.5 whitespace-nowrap min-h-[40px] transition-colors ${
                    isActive
                      ? pageTheme.mobileActive
                      : 'text-slate-700 hover:bg-slate-200/70'
                  }`}
                >
                  {item.icon}
                  <span>{lang === 'lo' ? item.labelLo : item.labelEn}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      {/* Main Workspace: Desktop Side Navigation + 1280px Max Content Area */}
      <div className="flex-1 flex max-w-[1540px] w-full mx-auto">
        {/* Desktop Side Navigation (>=768px) */}
        <aside
          className={`no-print hidden md:flex flex-col w-60 shrink-0 border-r border-slate-200 p-3 gap-1 transition-colors duration-300 ${pageTheme.asideBg}`}
        >
          {activeNavList.map((item) => {
            const isActive = activeNavId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectNav(item.id)}
                className={`w-full text-left px-3 py-2.5 rounded-lg flex items-center gap-3 transition-colors ${
                  isActive
                    ? pageTheme.navActive
                    : 'text-slate-700 hover:bg-white/80'
                }`}
              >
                {item.icon}
                <div className="min-w-0">
                  <p className="text-sm font-semibold leading-snug">
                    {lang === 'lo' ? item.labelLo : item.labelEn}
                  </p>
                  {lang === 'lo' && (
                    <p className="text-[11px] text-slate-500 leading-tight">{item.labelEn}</p>
                  )}
                </div>
              </button>
            );
          })}
        </aside>

        {/* Content Container (max-width 1280px) */}
        <main className="flex-1 min-w-0 flex flex-col">
          <div className={`no-print h-1 w-full transition-colors duration-300 ${pageTheme.accentBar}`} />
          <div className="p-4 sm:p-6 flex-1">
            <div className="max-w-[1280px] mx-auto">
            {moduleSection === 'documents' && (
              <>
                {docScreen === 'dashboard' && (
                  <DocumentsDashboard
                    lang={lang}
                    useBE={useBE}
                    onCreateDraft={handleCreateDraft}
                    onOpenDocument={handleOpenDocument}
                    onOpenRegisterWithStatus={handleOpenRegisterWithStatus}
                    onOpenHrPolicies={() => setDocScreen('policies')}
                  />
                )}
                {docScreen === 'input' && (
                  <DocumentInputScreen
                    lang={lang}
                    useBE={useBE}
                    activeDocId={activeDocId}
                    onSelectDocId={setActiveDocId}
                  />
                )}
                {docScreen === 'report' && (
                  <DocumentsRegisterScreen
                    lang={lang}
                    useBE={useBE}
                    initialStatusFilter={registerStatusFilter}
                    onOpenDocument={handleOpenDocument}
                  />
                )}
                {docScreen === 'graphic' && <DocumentsGraphicScreen lang={lang} />}
                {docScreen === 'policies' && (
                  <HrPoliciesScreen
                    lang={lang}
                    useBE={useBE}
                    onOpenInEditor={handleOpenDocument}
                    onCreatePolicy={() => handleCreateDraft(DocumentType.HR_POLICY)}
                  />
                )}
              </>
            )}

            {moduleSection === 'hr' && (
              <>
                {hrScreen === 'dashboard' && (
                  <RoleDashboardScreen lang={lang} useBE={useBE} role={role} />
                )}
                {(hrScreen === 'home' || hrScreen === 'attendance' || hrScreen === 'leave') && (
                  <EmployeeHomeScreen
                    lang={lang}
                    useBE={useBE}
                    employeeId={activeUser.employeeId}
                    activeTab={hrScreen}
                    isOffline={isOffline}
                    onNavigateHr={setHrScreen}
                  />
                )}
                {(hrScreen === 'employees' || hrScreen === 'team') && (
                  <EmployeesScreen
                    lang={lang}
                    role={role}
                    isTeamOnly={hrScreen === 'team'}
                    onSelectEmployee={(empId) => {
                      setSelectedEmployeeId(empId);
                      setHrScreen('profile');
                    }}
                    onOpenOrgChart={() => {
                      setOrgChartFocusId(null);
                      setHrScreen('org_chart');
                    }}
                  />
                )}
                {hrScreen === 'team_calendar' && (
                  <TeamLeaveCalendarScreen
                    lang={lang}
                    useBE={useBE}
                    role={role}
                    onSelectEmployee={(empId) => {
                      setSelectedEmployeeId(empId);
                      setHrScreen('profile');
                    }}
                  />
                )}
                {hrScreen === 'office_map' && (
                  <div className="space-y-4">
                    <div>
                      <h1 className="text-xl font-bold text-[#0B2A4A] lao-prose">
                        {t(lang, 'hrNavOfficeMap')}
                      </h1>
                      <p className="text-xs text-slate-600 lao-prose mt-0.5">
                        {t(lang, 'officeMapSubheading')}
                      </p>
                    </div>
                    <OfficeGeofenceMap lang={lang} />
                  </div>
                )}
                {hrScreen === 'org_chart' && (
                  <OrgChartScreen
                    lang={lang}
                    useBE={useBE}
                    role={role}
                    initialFocusEmployeeId={orgChartFocusId}
                    onSelectEmployee={(empId) => {
                      setSelectedEmployeeId(empId);
                      setHrScreen('profile');
                    }}
                  />
                )}
                {hrScreen === 'profile' && (
                  <EmployeeProfileScreen
                    lang={lang}
                    useBE={useBE}
                    role={role}
                    employeeId={selectedEmployeeId}
                    onBack={
                      role === UserRole.HR_OFFICER || role === UserRole.MANAGER
                        ? () => setHrScreen(role === UserRole.MANAGER ? 'team' : 'employees')
                        : undefined
                    }
                    onOpenOrgChart={
                      role === UserRole.HR_OFFICER ||
                      role === UserRole.MANAGER ||
                      role === UserRole.ADMIN
                        ? (empId) => {
                            setOrgChartFocusId(empId);
                            setHrScreen('org_chart');
                          }
                        : undefined
                    }
                  />
                )}
                {hrScreen === 'payslip' && <PayslipScreen lang={lang} useBE={useBE} />}
                {(hrScreen === 'approvals' || hrScreen === 'requests') && (
                  <ApprovalsScreen
                    lang={lang}
                    useBE={useBE}
                    role={role}
                    myRequestsOnly={hrScreen === 'requests'}
                  />
                )}
                {hrScreen === 'payroll' && (
                  <PayrollRunScreen lang={lang} useBE={useBE} role={role} />
                )}
                {hrScreen === 'reports' && (
                  <ReportsScreen lang={lang} useBE={useBE} role={role} />
                )}
                {(hrScreen === 'admin_users' ||
                  hrScreen === 'admin_audit' ||
                  hrScreen === 'admin_settings') && (
                  <AdminScreen
                    lang={lang}
                    useBE={useBE}
                    role={role}
                    section={hrScreen}
                    isOffline={isOffline}
                    onToggleOffline={() => setIsOffline((v) => !v)}
                  />
                )}
              </>
            )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
