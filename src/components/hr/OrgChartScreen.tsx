import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Building2,
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  GitBranch,
  Network,
  Search,
  UserCheck,
  Users,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { t } from '../../i18n/dictionary';
import { getOrgChartTree } from '../../services/hr';
import {
  EmployeeStatus,
  Language,
  OrgChartNode,
  OrgNodeRoleLevel,
  UserRole,
} from '../../types';
import { formatDateDDMMYYYY, getInitials } from '../../utils/format';
import { renderEmployeeStatus } from './EmployeesScreen';
import {
  DemoStateToolbar,
  EmptyState,
  ErrorState,
  LoadingState,
  NoPermissionState,
  ViewStateMode,
} from '../common/StateViews';

interface OrgChartScreenProps {
  lang: Language;
  useBE: boolean;
  role: UserRole;
  initialFocusEmployeeId?: string | null;
  onSelectEmployee: (empId: string) => void;
}

type OrgDisplayMode = 'REPORTING' | 'DEPARTMENT';

interface IndexedTree {
  nodeMap: Map<string, OrgChartNode>;
  allNodes: OrgChartNode[];
  realEmployeeNodes: OrgChartNode[];
  maxDepth: number;
}

function indexTree(roots: OrgChartNode[]): IndexedTree {
  const nodeMap = new Map<string, OrgChartNode>();
  const allNodes: OrgChartNode[] = [];
  let maxDepth = 0;

  const walk = (node: OrgChartNode, depth: number) => {
    if (depth > maxDepth) maxDepth = depth;
    nodeMap.set(node.id, node);
    allNodes.push(node);
    node.children.forEach((child) => walk(child, depth + 1));
  };

  roots.forEach((root) => walk(root, 1));
  const realEmployeeNodes = allNodes.filter((n) => n.employeeId !== null);
  return { nodeMap, allNodes, realEmployeeNodes, maxDepth };
}

function getAncestorIds(nodeId: string, nodeMap: Map<string, OrgChartNode>): Set<string> {
  const ids = new Set<string>();
  let current = nodeMap.get(nodeId);
  while (current?.parentId) {
    ids.add(current.parentId);
    current = nodeMap.get(current.parentId);
  }
  return ids;
}

function getReportingChain(nodeId: string, nodeMap: Map<string, OrgChartNode>): OrgChartNode[] {
  const chain: OrgChartNode[] = [];
  let current = nodeMap.get(nodeId);
  while (current) {
    chain.unshift(current);
    current = current.parentId ? nodeMap.get(current.parentId) : undefined;
  }
  return chain;
}

function getRoleLevelLabel(level: OrgNodeRoleLevel, lang: Language): string {
  switch (level) {
    case 'EXECUTIVE':
      return t(lang, 'orgRoleExecutive');
    case 'MANAGER':
      return t(lang, 'orgRoleManager');
    case 'SUPERVISOR':
      return t(lang, 'orgRoleSupervisor');
    case 'STAFF':
      return t(lang, 'orgRoleStaff');
  }
}

function getAvatarTone(level: OrgNodeRoleLevel, status: EmployeeStatus): string {
  if (status === EmployeeStatus.TERMINATED) return 'bg-slate-400 text-white';
  if (level === 'EXECUTIVE' || level === 'MANAGER') return 'bg-[#0B2A4A] text-white';
  if (level === 'SUPERVISOR') return 'bg-[#0F7C80] text-white';
  return 'bg-slate-700 text-white';
}

export const OrgChartScreen: React.FC<OrgChartScreenProps> = ({
  lang,
  useBE,
  role,
  initialFocusEmployeeId,
  onSelectEmployee,
}) => {
  const [roots, setRoots] = useState<OrgChartNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<ViewStateMode>('normal');
  const [displayMode, setDisplayMode] = useState<OrgDisplayMode>('REPORTING');
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState<string>('ALL');
  const [includeTerminated, setIncludeTerminated] = useState(false);
  const [highlightSupervisors, setHighlightSupervisors] = useState(false);
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(new Set());
  const [selectedNodeId, setSelectedNodeId] = useState<string>('emp-2');
  const [zoomPercent, setZoomPercent] = useState<number>(100);

  const hasPermission =
    role === UserRole.HR_OFFICER || role === UserRole.MANAGER || role === UserRole.ADMIN;

  useEffect(() => {
    if (!hasPermission) return;
    let active = true;
    (async () => {
      setLoading(true);
      const tree = await getOrgChartTree(role, includeTerminated);
      if (!active) return;
      setRoots(tree);
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [role, includeTerminated, hasPermission]);

  const indexed = useMemo(() => indexTree(roots), [roots]);

  // Keep selected node valid when role/data changes or initialFocusEmployeeId arrives
  useEffect(() => {
    if (indexed.allNodes.length === 0) return;
    if (initialFocusEmployeeId && indexed.nodeMap.has(initialFocusEmployeeId)) {
      setSelectedNodeId(initialFocusEmployeeId);
      // Ensure ancestors are expanded
      const ancestors = getAncestorIds(initialFocusEmployeeId, indexed.nodeMap);
      setCollapsedIds((prev) => {
        const next = new Set(prev);
        ancestors.forEach((a) => next.delete(a));
        return next;
      });
      return;
    }
    if (!indexed.nodeMap.has(selectedNodeId)) {
      setSelectedNodeId(roots[0]?.id ?? indexed.allNodes[0].id);
    }
  }, [indexed, initialFocusEmployeeId, roots, selectedNodeId]);

  const departments = useMemo(() => {
    const map = new Map<string, { code: string; nameLo: string; nameEn: string }>();
    indexed.realEmployeeNodes.forEach((n) => {
      if (!map.has(n.departmentCode)) {
        map.set(n.departmentCode, {
          code: n.departmentCode,
          nameLo: n.departmentLo,
          nameEn: n.departmentEn,
        });
      }
    });
    return Array.from(map.values());
  }, [indexed]);

  const hasActiveFilter = search.trim().length > 0 || deptFilter !== 'ALL';

  const matchingNodeIds = useMemo(() => {
    const q = search.trim().toLowerCase();
    const matches = new Set<string>();
    indexed.allNodes.forEach((node) => {
      if (deptFilter !== 'ALL' && node.departmentCode !== deptFilter) {
        return;
      }
      if (q) {
        const hit =
          node.nameLo.toLowerCase().includes(q) ||
          node.nameEn.toLowerCase().includes(q) ||
          node.staffId.toLowerCase().includes(q) ||
          node.positionLo.toLowerCase().includes(q) ||
          node.positionEn.toLowerCase().includes(q) ||
          node.departmentLo.toLowerCase().includes(q) ||
          node.departmentEn.toLowerCase().includes(q);
        if (!hit) return;
      }
      matches.add(node.id);
    });
    return matches;
  }, [indexed, search, deptFilter]);

  // Auto-expand paths to matching nodes when search or department filter changes
  useEffect(() => {
    if (!hasActiveFilter) return;
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      matchingNodeIds.forEach((id) => {
        const ancestors = getAncestorIds(id, indexed.nodeMap);
        ancestors.forEach((a) => next.delete(a));
      });
      return next;
    });
  }, [hasActiveFilter, matchingNodeIds, indexed.nodeMap]);

  const selectedNode = indexed.nodeMap.get(selectedNodeId) ?? roots[0] ?? null;
  const reportingChain = useMemo(
    () => (selectedNode ? getReportingChain(selectedNode.id, indexed.nodeMap) : []),
    [selectedNode, indexed.nodeMap]
  );
  const selectedAncestorSet = useMemo(
    () => (selectedNode ? getAncestorIds(selectedNode.id, indexed.nodeMap) : new Set<string>()),
    [selectedNode, indexed.nodeMap]
  );
  const selectedChildSet = useMemo(
    () => new Set(selectedNode ? selectedNode.children.map((c) => c.id) : []),
    [selectedNode]
  );

  const supervisorsCount = useMemo(
    () => indexed.allNodes.filter((n) => n.roleLevel !== 'STAFF').length,
    [indexed.allNodes]
  );

  const toggleCollapse = (nodeId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(nodeId)) {
        next.delete(nodeId);
      } else {
        next.add(nodeId);
      }
      return next;
    });
  };

  const handleExpandAll = () => {
    setCollapsedIds(new Set());
  };

  const handleCollapseAll = () => {
    const next = new Set<string>();
    indexed.allNodes.forEach((node) => {
      if (node.children.length > 0 && node.parentId !== null) {
        next.add(node.id);
      }
    });
    setCollapsedIds(next);
  };

  const handleSelectNode = (nodeId: string) => {
    setSelectedNodeId(nodeId);
    const ancestors = getAncestorIds(nodeId, indexed.nodeMap);
    if (ancestors.size > 0) {
      setCollapsedIds((prev) => {
        const next = new Set(prev);
        ancestors.forEach((a) => next.delete(a));
        return next;
      });
    }
  };

  // Department grouped view
  const departmentGroups = useMemo(() => {
    const groups = new Map<
      string,
      {
        code: string;
        nameLo: string;
        nameEn: string;
        members: OrgChartNode[];
        lead: OrgChartNode | null;
      }
    >();

    indexed.realEmployeeNodes.forEach((node) => {
      if (deptFilter !== 'ALL' && node.departmentCode !== deptFilter) return;
      if (hasActiveFilter && !matchingNodeIds.has(node.id)) return;

      const existing = groups.get(node.departmentCode);
      if (existing) {
        existing.members.push(node);
      } else {
        groups.set(node.departmentCode, {
          code: node.departmentCode,
          nameLo: node.departmentLo,
          nameEn: node.departmentEn,
          members: [node],
          lead: null,
        });
      }
    });

    const rank: Record<OrgNodeRoleLevel, number> = {
      EXECUTIVE: 0,
      MANAGER: 1,
      SUPERVISOR: 2,
      STAFF: 3,
    };

    groups.forEach((g) => {
      g.members.sort((a, b) => rank[a.roleLevel] - rank[b.roleLevel] || a.staffId.localeCompare(b.staffId));
      g.lead = g.members.find((m) => m.roleLevel !== 'STAFF') ?? g.members[0] ?? null;
    });

    return Array.from(groups.values());
  }, [indexed.realEmployeeNodes, deptFilter, hasActiveFilter, matchingNodeIds]);

  if (!hasPermission) {
    return <NoPermissionState lang={lang} />;
  }

  const noMatchesInFilter =
    hasActiveFilter &&
    matchingNodeIds.size === 0;

  const effectiveMode: ViewStateMode = loading
    ? 'loading'
    : viewMode !== 'normal'
      ? viewMode
      : indexed.allNodes.length === 0 || noMatchesInFilter
        ? 'empty'
        : 'normal';

  const isNodeDimmed = (node: OrgChartNode): boolean => {
    if (highlightSupervisors && node.roleLevel === 'STAFF') return true;
    if (hasActiveFilter && !matchingNodeIds.has(node.id)) return true;
    return false;
  };

  const renderNodeCard = (node: OrgChartNode, compactMobile = false) => {
    const isSelected = selectedNode?.id === node.id;
    const isOnSelectedChain =
      selectedAncestorSet.has(node.id) || selectedChildSet.has(node.id);
    const isCollapsed = collapsedIds.has(node.id);
    const hasChildren = node.children.length > 0;
    const dimmed = isNodeDimmed(node);
    const isSupervisory = node.roleLevel !== 'STAFF';

    return (
      <div
        role="button"
        tabIndex={0}
        onClick={() => handleSelectNode(node.id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleSelectNode(node.id);
          }
        }}
        className={`text-left rounded-lg border bg-white transition-all cursor-pointer select-none ${
          compactMobile ? 'w-full p-3' : 'w-60 p-3.5'
        } ${
          isSelected
            ? 'border-[#0F7C80] ring-2 ring-[#0F7C80]/20 bg-teal-50/25'
            : isOnSelectedChain
              ? 'border-[#0B2A4A]/50 bg-slate-50/70'
              : 'border-slate-200 hover:border-slate-300'
        } ${dimmed ? 'opacity-45' : ''}`}
      >
        <div className="flex items-start gap-2.5">
          <div
            className={`w-9 h-9 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${getAvatarTone(
              node.roleLevel,
              node.status
            )}`}
          >
            {node.id === 'org-executive' ? (
              <Building2 className="w-4 h-4" />
            ) : (
              getInitials(node.nameEn)
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#0B2A4A] lao-name leading-snug">
              {lang === 'lo' ? node.nameLo : node.nameEn}
            </p>
            <p className="text-xs text-slate-600 lao-prose mt-0.5">
              {lang === 'lo' ? node.positionLo : node.positionEn}
            </p>
          </div>
        </div>

        {/* Inline metadata row (zero pills) */}
        <div className="mt-2.5 pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[11px] text-slate-600">
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <span className="font-mono-num font-semibold text-slate-700">{node.staffId}</span>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-slate-700">{node.departmentCode}</span>
            {node.employeeId && (
              <>
                <span aria-hidden="true">·</span>
                {renderEmployeeStatus(node.status, lang)}
              </>
            )}
          </div>
        </div>

        {/* Supervisory role & expand/collapse trigger */}
        <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px]">
          <span
            className={`inline-flex items-center gap-1 font-medium ${
              isSupervisory ? 'text-[#0F7C80]' : 'text-slate-500'
            }`}
          >
            {isSupervisory && <UserCheck className="w-3 h-3 shrink-0" />}
            <span>{getRoleLevelLabel(node.roleLevel, lang)}</span>
          </span>

          {hasChildren && (
            <button
              type="button"
              onClick={(e) => toggleCollapse(node.id, e)}
              aria-expanded={!isCollapsed}
              aria-label={isCollapsed ? t(lang, 'orgExpandAll') : t(lang, 'orgCollapseAll')}
              className="px-1.5 py-0.5 rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-mono-num inline-flex items-center gap-0.5"
            >
              {isCollapsed ? (
                <ChevronRight className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
              <span>{node.directReportsCount}</span>
            </button>
          )}
        </div>
      </div>
    );
  };

  // Recursive Desktop Tree Branch Renderer with orthogonal connectors
  const renderDesktopTreeNode = (node: OrgChartNode): React.ReactNode => {
    const isCollapsed = collapsedIds.has(node.id);
    const hasVisibleChildren = node.children.length > 0 && !isCollapsed;

    return (
      <div key={node.id} className="flex flex-col items-center">
        {renderNodeCard(node, false)}

        {hasVisibleChildren && (
          <>
            {/* Vertical stem down from parent */}
            <div className="w-px h-6 bg-slate-300" aria-hidden="true" />

            {/* Children row with horizontal connector bar */}
            <div className="flex items-start justify-center">
              {node.children.map((child, idx) => {
                const isFirst = idx === 0;
                const isLast = idx === node.children.length - 1;
                const isOnly = node.children.length === 1;

                return (
                  <div key={child.id} className="flex flex-col items-center px-2.5">
                    {/* Top horizontal bridge + vertical drop stem */}
                    <div className="relative w-full h-5 flex justify-center" aria-hidden="true">
                      {!isOnly && (
                        <>
                          <div
                            className={`absolute top-0 left-0 right-1/2 h-px ${
                              isFirst ? 'bg-transparent' : 'bg-slate-300'
                            }`}
                          />
                          <div
                            className={`absolute top-0 left-1/2 right-0 h-px ${
                              isLast ? 'bg-transparent' : 'bg-slate-300'
                            }`}
                          />
                        </>
                      )}
                      <div className="w-px h-5 bg-slate-300" />
                    </div>

                    {renderDesktopTreeNode(child)}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    );
  };

  // Recursive Mobile Indented Tree Renderer (safe at 360px width)
  const renderMobileTreeNode = (node: OrgChartNode, depth = 0): React.ReactNode => {
    const isCollapsed = collapsedIds.has(node.id);
    const hasVisibleChildren = node.children.length > 0 && !isCollapsed;

    return (
      <div key={node.id} className={depth > 0 ? 'pl-4 border-l border-slate-300 ml-2.5' : ''}>
        <div className="py-1.5">{renderNodeCard(node, true)}</div>
        {hasVisibleChildren && (
          <div className="space-y-0.5">
            {node.children.map((child) => renderMobileTreeNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0B2A4A] lao-prose flex items-center gap-2">
            <Network className="w-5 h-5 text-[#0F7C80] shrink-0" />
            <span>{t(lang, 'orgChartHeading')}</span>
          </h1>
          <p className="text-xs text-slate-500 lao-prose mt-0.5">
            {t(lang, 'orgChartSubheading')}
          </p>
        </div>
        <DemoStateToolbar lang={lang} mode={viewMode} onChange={setViewMode} />
      </div>

      {/* KPI Overview Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-lg p-3.5">
          <p className="text-xs text-slate-500">{t(lang, 'headcountLabel')}</p>
          <p className="text-xl font-bold text-[#0B2A4A] tabular-nums mt-0.5">
            {indexed.realEmployeeNodes.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-3.5">
          <p className="text-xs text-slate-500">{t(lang, 'orgSupervisorsCount')}</p>
          <p className="text-xl font-bold text-[#0F7C80] tabular-nums mt-0.5">
            {supervisorsCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-3.5">
          <p className="text-xs text-slate-500">{t(lang, 'orgDepartmentsCount')}</p>
          <p className="text-xl font-bold text-[#0B2A4A] tabular-nums mt-0.5">
            {departments.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-3.5">
          <p className="text-xs text-slate-500">{t(lang, 'orgTreeLevelsCount')}</p>
          <p className="text-xl font-bold text-[#0B2A4A] tabular-nums mt-0.5">
            {indexed.maxDepth}
          </p>
        </div>
      </div>

      {/* Interactive Filter & View Toolbar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* View Mode Switcher */}
          <div className="inline-flex p-1 bg-slate-100 border border-slate-200 rounded-lg self-start">
            <button
              type="button"
              onClick={() => setDisplayMode('REPORTING')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 transition-colors ${
                displayMode === 'REPORTING'
                  ? 'bg-[#0F7C80] text-white'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              <GitBranch className="w-3.5 h-3.5" />
              <span>{t(lang, 'orgViewReportingTree')}</span>
            </button>
            <button
              type="button"
              onClick={() => setDisplayMode('DEPARTMENT')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 transition-colors ${
                displayMode === 'DEPARTMENT'
                  ? 'bg-[#0F7C80] text-white'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>{t(lang, 'orgViewDepartmentTree')}</span>
            </button>
          </div>

          {/* Tree Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {displayMode === 'REPORTING' && (
              <>
                <button
                  type="button"
                  onClick={handleExpandAll}
                  className="px-2.5 py-1.5 text-xs font-medium border border-slate-300 rounded-md bg-white hover:bg-slate-50 text-slate-700 inline-flex items-center gap-1"
                >
                  <ChevronsUpDown className="w-3.5 h-3.5" />
                  <span>{t(lang, 'orgExpandAll')}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCollapseAll}
                  className="px-2.5 py-1.5 text-xs font-medium border border-slate-300 rounded-md bg-white hover:bg-slate-50 text-slate-700 inline-flex items-center gap-1"
                >
                  <ChevronsDownUp className="w-3.5 h-3.5" />
                  <span>{t(lang, 'orgCollapseAll')}</span>
                </button>
                <div className="hidden md:inline-flex items-center border border-slate-300 rounded-md overflow-hidden bg-white">
                  <button
                    type="button"
                    onClick={() => setZoomPercent((z) => Math.max(75, z - 10))}
                    aria-label="Zoom out"
                    className="px-2 py-1.5 text-slate-600 hover:bg-slate-50"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-2 text-xs font-mono-num text-slate-700 border-x border-slate-200">
                    {zoomPercent}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoomPercent((z) => Math.min(115, z + 10))}
                    aria-label="Zoom in"
                    className="px-2 py-1.5 text-slate-600 hover:bg-slate-50"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Search, Department Filter, and Highlight Options */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="relative md:col-span-4">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t(lang, 'searchPlaceholder')}
              className="w-full border border-slate-300 rounded-md pl-9 pr-3 py-1.5 text-sm"
            />
          </div>

          <div className="md:col-span-3">
            <select
              aria-label={t(lang, 'filterDepartment')}
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="w-full border border-slate-300 rounded-md px-3 py-1.5 text-sm bg-white"
            >
              <option value="ALL">
                {t(lang, 'filterDepartment')}: {t(lang, 'allOption')}
              </option>
              {departments.map((d) => (
                <option key={d.code} value={d.code}>
                  {d.code} · {lang === 'lo' ? d.nameLo : d.nameEn}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-5 flex flex-wrap items-center gap-4 text-xs text-slate-700">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={highlightSupervisors}
                onChange={(e) => setHighlightSupervisors(e.target.checked)}
                className="rounded border-slate-300 text-[#0F7C80]"
              />
              <span>{t(lang, 'orgSupervisorsOnly')}</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={includeTerminated}
                onChange={(e) => setIncludeTerminated(e.target.checked)}
                className="rounded border-slate-300 text-[#0F7C80]"
              />
              <span>{t(lang, 'orgShowSeparated')}</span>
            </label>
          </div>
        </div>
      </div>

      {/* State Handling */}
      {effectiveMode === 'loading' && <LoadingState lang={lang} />}
      {effectiveMode === 'error' && (
        <ErrorState lang={lang} onRetry={() => setViewMode('normal')} />
      )}
      {effectiveMode === 'empty' && (
        <EmptyState
          lang={lang}
          actionLabel={t(lang, 'resetState')}
          onAction={() => {
            setViewMode('normal');
            setSearch('');
            setDeptFilter('ALL');
          }}
        />
      )}

      {/* Main Split Workspace: Interactive Tree + Inspector */}
      {effectiveMode === 'normal' && (
        <div className="flex flex-col xl:flex-row gap-5 items-start">
          {/* Tree / Department Hierarchy Canvas */}
          <div className="w-full xl:flex-1 min-w-0 bg-white border border-slate-200 rounded-lg p-4 sm:p-5">
            {displayMode === 'REPORTING' ? (
              <>
                {/* Desktop & Tablet Visual Tree Canvas */}
                <div className="hidden md:block overflow-x-auto pb-4">
                  <div
                    className="inline-flex min-w-full justify-center py-2 transition-transform origin-top"
                    style={{
                      transform: zoomPercent !== 100 ? `scale(${zoomPercent / 100})` : undefined,
                    }}
                  >
                    <div className="flex flex-col items-center gap-8">
                      {roots.map((root) => renderDesktopTreeNode(root))}
                    </div>
                  </div>
                </div>

                {/* Mobile Responsive Indented Tree (360px safe) */}
                <div className="md:hidden space-y-2">
                  {roots.map((root) => renderMobileTreeNode(root, 0))}
                </div>
              </>
            ) : (
              /* Department Hierarchy View */
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {departmentGroups.map((dept) => (
                  <div
                    key={dept.code}
                    className="border border-slate-200 rounded-lg p-4 bg-slate-50/40 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-200">
                      <div>
                        <p className="text-sm font-bold text-[#0B2A4A] lao-prose">
                          {dept.code} · {lang === 'lo' ? dept.nameLo : dept.nameEn}
                        </p>
                        {dept.lead && (
                          <p className="text-xs text-slate-600 mt-0.5 lao-name">
                            {t(lang, 'orgDeptHeadLabel')}:{' '}
                            <span className="font-medium text-[#0F7C80]">
                              {lang === 'lo' ? dept.lead.nameLo : dept.lead.nameEn}
                            </span>
                          </p>
                        )}
                      </div>
                      <span className="text-xs font-mono-num font-semibold text-slate-700 whitespace-nowrap">
                        {dept.members.length} {lang === 'lo' ? 'ຄົນ' : 'staff'}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {dept.members.map((member) => {
                        const parentNode = member.parentId
                          ? indexed.nodeMap.get(member.parentId)
                          : undefined;
                        const isSelected = selectedNode?.id === member.id;
                        const dimmed = highlightSupervisors && member.roleLevel === 'STAFF';

                        return (
                          <button
                            key={member.id}
                            type="button"
                            onClick={() => handleSelectNode(member.id)}
                            className={`w-full text-left p-3 rounded-md border bg-white transition-colors ${
                              isSelected
                                ? 'border-[#0F7C80] ring-1 ring-[#0F7C80]/30 bg-teal-50/20'
                                : 'border-slate-200 hover:border-slate-300'
                            } ${dimmed ? 'opacity-45' : ''}`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-start gap-2.5 min-w-0">
                                <div
                                  className={`w-8 h-8 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${getAvatarTone(
                                    member.roleLevel,
                                    member.status
                                  )}`}
                                >
                                  {getInitials(member.nameEn)}
                                </div>
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold text-[#0B2A4A] lao-name">
                                    {lang === 'lo' ? member.nameLo : member.nameEn}
                                  </p>
                                  <p className="text-xs text-slate-600 lao-prose">
                                    {lang === 'lo' ? member.positionLo : member.positionEn}
                                  </p>
                                </div>
                              </div>
                              {renderEmployeeStatus(member.status, lang)}
                            </div>

                            <div className="mt-2 pt-1.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                              <span className="inline-flex items-center gap-1 font-medium text-[#0F7C80]">
                                {member.roleLevel !== 'STAFF' && (
                                  <UserCheck className="w-3 h-3" />
                                )}
                                {getRoleLevelLabel(member.roleLevel, lang)}
                                {member.directReportsCount > 0 && (
                                  <span className="font-mono-num text-slate-600">
                                    · {member.directReportsCount} {t(lang, 'orgDirectReportsLabel')}
                                  </span>
                                )}
                              </span>

                              {parentNode && (
                                <span className="text-slate-500 lao-name">
                                  {t(lang, 'orgReportsToLabel')}:{' '}
                                  {lang === 'lo' ? parentNode.nameLo : parentNode.nameEn}
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Interactive Node Inspector Sidebar */}
          <aside className="w-full xl:w-96 shrink-0 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <h2 className="text-sm font-bold text-[#0B2A4A] flex items-center gap-2">
              <Users className="w-4 h-4 text-[#0F7C80]" />
              <span>{t(lang, 'orgInspectorTitle')}</span>
            </h2>

            {!selectedNode ? (
              <p className="text-xs text-slate-500 lao-prose">{t(lang, 'orgSelectNodeHint')}</p>
            ) : (
              <div className="space-y-4">
                {/* Reporting Chain Breadcrumb */}
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1.5">
                    {t(lang, 'orgReportingChainLabel')}
                  </p>
                  <div className="flex flex-wrap items-center gap-1 text-xs">
                    {reportingChain.map((step, i) => (
                      <React.Fragment key={step.id}>
                        {i > 0 && <span className="text-slate-400">→</span>}
                        <button
                          type="button"
                          onClick={() => handleSelectNode(step.id)}
                          className={`lao-name text-left hover:underline ${
                            step.id === selectedNode.id
                              ? 'font-semibold text-[#0F7C80]'
                              : 'text-slate-600'
                          }`}
                        >
                          {lang === 'lo' ? step.nameLo : step.nameEn}
                        </button>
                      </React.Fragment>
                    ))}
                  </div>
                </div>

                {/* Selected Node Summary */}
                <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60 space-y-2.5">
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-11 h-11 rounded-full text-sm font-bold flex items-center justify-center shrink-0 ${getAvatarTone(
                        selectedNode.roleLevel,
                        selectedNode.status
                      )}`}
                    >
                      {selectedNode.id === 'org-executive' ? (
                        <Building2 className="w-5 h-5" />
                      ) : (
                        getInitials(selectedNode.nameEn)
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-[#0B2A4A] lao-name">
                        {lang === 'lo' ? selectedNode.nameLo : selectedNode.nameEn}
                      </p>
                      <p className="text-xs text-slate-600 lao-prose">
                        {lang === 'lo' ? selectedNode.positionLo : selectedNode.positionEn}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200 text-xs">
                    <div>
                      <p className="text-slate-500">{t(lang, 'colStaffId')}</p>
                      <p className="font-mono-num font-semibold text-slate-800">
                        {selectedNode.staffId}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">{t(lang, 'colDepartment')}</p>
                      <p className="font-medium text-slate-800 lao-prose">
                        {selectedNode.departmentCode} ·{' '}
                        {lang === 'lo' ? selectedNode.departmentLo : selectedNode.departmentEn}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">{t(lang, 'orgDirectReportsLabel')}</p>
                      <p className="font-mono-num font-semibold text-[#0F7C80]">
                        {selectedNode.directReportsCount}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">{t(lang, 'orgTotalTeamLabel')}</p>
                      <p className="font-mono-num font-semibold text-[#0B2A4A]">
                        {selectedNode.totalSubtreeCount}
                      </p>
                    </div>
                    {selectedNode.hireDate && (
                      <div className="col-span-2">
                        <p className="text-slate-500">{t(lang, 'hireDateLabel')}</p>
                        <p className="font-mono-num text-slate-800">
                          {formatDateDDMMYYYY(selectedNode.hireDate, useBE)}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Reports To (Supervisor) */}
                <div>
                  <p className="text-xs font-semibold text-slate-700 mb-1.5">
                    {t(lang, 'orgReportsToLabel')}
                  </p>
                  {selectedNode.parentId && indexed.nodeMap.get(selectedNode.parentId) ? (
                    (() => {
                      const sup = indexed.nodeMap.get(selectedNode.parentId)!;
                      return (
                        <button
                          type="button"
                          onClick={() => handleSelectNode(sup.id)}
                          className="w-full text-left p-2.5 rounded-md border border-slate-200 hover:border-[#0F7C80] bg-white flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#0B2A4A] lao-name">
                              {lang === 'lo' ? sup.nameLo : sup.nameEn}
                            </p>
                            <p className="text-[11px] text-slate-500 lao-prose">
                              {lang === 'lo' ? sup.positionLo : sup.positionEn}
                            </p>
                          </div>
                          <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                        </button>
                      );
                    })()
                  ) : (
                    <p className="text-xs text-slate-500">{t(lang, 'orgTopLevelRoot')}</p>
                  )}
                </div>

                {/* Direct Reports List */}
                <div>
                  <p className="text-xs font-semibold text-slate-700 mb-1.5">
                    {t(lang, 'orgDirectReportsLabel')} ({selectedNode.children.length})
                  </p>
                  {selectedNode.children.length === 0 ? (
                    <p className="text-xs text-slate-500">{t(lang, 'orgNoDirectReports')}</p>
                  ) : (
                    <div className="space-y-1.5 max-h-60 overflow-y-auto pr-0.5">
                      {selectedNode.children.map((child) => (
                        <button
                          key={child.id}
                          type="button"
                          onClick={() => handleSelectNode(child.id)}
                          className="w-full text-left p-2.5 rounded-md border border-slate-200 hover:border-[#0F7C80] bg-white flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#0B2A4A] lao-name">
                              {lang === 'lo' ? child.nameLo : child.nameEn}
                            </p>
                            <p className="text-[11px] text-slate-500 lao-prose">
                              {child.departmentCode} ·{' '}
                              {lang === 'lo' ? child.positionLo : child.positionEn}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            {child.directReportsCount > 0 && (
                              <span className="text-[11px] font-mono-num text-[#0F7C80] block">
                                +{child.directReportsCount}
                              </span>
                            )}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Open Employee Profile Action */}
                {selectedNode.employeeId && (
                  <button
                    type="button"
                    onClick={() => onSelectEmployee(selectedNode.employeeId!)}
                    className="w-full px-3.5 py-2 text-xs font-semibold rounded-md bg-[#0F7C80] text-white hover:bg-[#0c6569] inline-flex items-center justify-center gap-1.5"
                  >
                    <span>{t(lang, 'viewProfile')}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
};
