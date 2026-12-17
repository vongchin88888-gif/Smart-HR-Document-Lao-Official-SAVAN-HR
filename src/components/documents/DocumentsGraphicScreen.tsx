import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { t } from '../../i18n/dictionary';
import { DocumentsDashboardData, getDashboard } from '../../services/documents';
import { Language } from '../../types';
import { EN_MONTHS, LAO_MONTHS } from '../../utils/format';
import { getDocTypeLabel } from './DocumentsDashboard';
import {
  DemoStateToolbar,
  EmptyState,
  ErrorState,
  LoadingState,
  ViewStateMode,
} from '../common/StateViews';

interface DocumentsGraphicScreenProps {
  lang: Language;
}

export const DocumentsGraphicScreen: React.FC<DocumentsGraphicScreenProps> = ({ lang }) => {
  const [data, setData] = useState<DocumentsDashboardData | null>(null);
  const [viewMode, setViewMode] = useState<ViewStateMode>('normal');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      setData(await getDashboard());
      setLoading(false);
    })();
  }, []);

  const effectiveMode: ViewStateMode = loading ? 'loading' : viewMode;

  const byTypeRows =
    data?.byType.map((item) => ({
      name: getDocTypeLabel(item.type, lang),
      count: item.count,
    })) || [];

  const byMonthRows =
    data?.issuedByMonth.map((item) => ({
      name: (lang === 'lo' ? LAO_MONTHS[item.monthIndex] : EN_MONTHS[item.monthIndex]).slice(0, 6),
      fullName: lang === 'lo' ? LAO_MONTHS[item.monthIndex] : EN_MONTHS[item.monthIndex],
      count: item.count,
    })) || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0B2A4A] lao-prose">
            {t(lang, 'graphicHeading')}
          </h1>
          <p className="text-xs text-slate-500">
            {t(lang, 'navGraphic')} · {t(lang, 'navGraphicSub')}
          </p>
        </div>
        <DemoStateToolbar lang={lang} mode={viewMode} onChange={setViewMode} />
      </div>

      {effectiveMode === 'loading' && <LoadingState lang={lang} />}
      {effectiveMode === 'error' && <ErrorState lang={lang} onRetry={() => setViewMode('normal')} />}
      {effectiveMode === 'empty' && (
        <EmptyState lang={lang} actionLabel={t(lang, 'resetState')} onAction={() => setViewMode('normal')} />
      )}

      {effectiveMode === 'normal' && data && (
        <div className="space-y-6">
          {/* Chart 1: By Type + Data Table */}
          <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-[#0B2A4A] lao-prose">
                {t(lang, 'chartByTypeTitle')}
              </h2>
              <p className="text-sm text-slate-600 lao-prose">{t(lang, 'chartByTypeDesc')}</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-7 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={byTypeRows} margin={{ top: 10, right: 16, left: 0, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} interval={0} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                    <Tooltip />
                    <Bar dataKey="count" name={t(lang, 'countLabel')} fill="#0F7C80" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="lg:col-span-5 overflow-x-auto">
                <table className="w-full text-sm border border-slate-200">
                  <thead className="bg-slate-50 text-xs text-slate-600">
                    <tr>
                      <th className="px-3 py-2 text-left">{t(lang, 'colDocType')}</th>
                      <th className="px-3 py-2 text-right">{t(lang, 'countLabel')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {byTypeRows.map((row) => (
                      <tr key={row.name}>
                        <td className="px-3 py-2 text-slate-800">{row.name}</td>
                        <td className="px-3 py-2 text-right font-semibold tabular-nums text-[#0B2A4A]">
                          {row.count}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* Chart 2: Issued By Month + Data Table */}
          <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-[#0B2A4A] lao-prose">
                {t(lang, 'chartByMonthTitle')}
              </h2>
              <p className="text-sm text-slate-600 lao-prose">{t(lang, 'chartByMonthDesc')}</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-7 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={byMonthRows} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                    <Tooltip />
                    <Bar dataKey="count" name={t(lang, 'countLabel')} fill="#2E9E5B" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="lg:col-span-5 overflow-x-auto max-h-72 overflow-y-auto">
                <table className="w-full text-sm border border-slate-200">
                  <thead className="bg-slate-50 text-xs text-slate-600">
                    <tr>
                      <th className="px-3 py-2 text-left">{t(lang, 'colDate')}</th>
                      <th className="px-3 py-2 text-right">{t(lang, 'countLabel')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {byMonthRows.map((row) => (
                      <tr key={row.fullName}>
                        <td className="px-3 py-1.5 text-slate-800">{row.fullName}</td>
                        <td className="px-3 py-1.5 text-right font-semibold tabular-nums text-[#2E9E5B]">
                          {row.count}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
