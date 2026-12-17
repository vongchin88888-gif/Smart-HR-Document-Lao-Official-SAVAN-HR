import React from 'react';
import { AlertCircle, Inbox, Lock, RefreshCw } from 'lucide-react';
import { t } from '../../i18n/dictionary';
import { Language } from '../../types';

export type ViewStateMode = 'normal' | 'loading' | 'empty' | 'error';

interface StateToolbarProps {
  lang: Language;
  mode: ViewStateMode;
  onChange: (mode: ViewStateMode) => void;
}

export const DemoStateToolbar: React.FC<StateToolbarProps> = ({ lang, mode, onChange }) => {
  return (
    <div className="no-print flex flex-wrap items-center gap-2 text-xs text-slate-500">
      <button
        type="button"
        onClick={() => onChange('normal')}
        className={`px-2.5 py-1 rounded border transition-colors whitespace-nowrap shrink-0 ${
          mode === 'normal'
            ? 'border-[#0F7C80] bg-[#0F7C80]/10 text-[#0F7C80] font-medium'
            : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-600'
        }`}
      >
        {t(lang, 'resetState')}
      </button>
      <button
        type="button"
        onClick={() => onChange('loading')}
        className={`px-2.5 py-1 rounded border transition-colors whitespace-nowrap shrink-0 ${
          mode === 'loading'
            ? 'border-[#0F7C80] bg-[#0F7C80]/10 text-[#0F7C80] font-medium'
            : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-600'
        }`}
      >
        {t(lang, 'simulateLoading')}
      </button>
      <button
        type="button"
        onClick={() => onChange('empty')}
        className={`px-2.5 py-1 rounded border transition-colors whitespace-nowrap shrink-0 ${
          mode === 'empty'
            ? 'border-[#0F7C80] bg-[#0F7C80]/10 text-[#0F7C80] font-medium'
            : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-600'
        }`}
      >
        {t(lang, 'simulateEmpty')}
      </button>
      <button
        type="button"
        onClick={() => onChange('error')}
        className={`px-2.5 py-1 rounded border transition-colors whitespace-nowrap shrink-0 ${
          mode === 'error'
            ? 'border-[#C62828] bg-red-50 text-[#C62828] font-medium'
            : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-600'
        }`}
      >
        {t(lang, 'simulateError')}
      </button>
    </div>
  );
};

export const LoadingState: React.FC<{ lang: Language }> = ({ lang }) => (
  <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4" role="status" aria-live="polite">
    <div className="flex items-center gap-3 text-sm text-slate-500">
      <RefreshCw className="w-4 h-4 animate-spin text-[#0F7C80]" />
      <span>{t(lang, 'loadingText')}</span>
    </div>
    <div className="space-y-2.5 animate-pulse">
      <div className="h-9 bg-slate-100 rounded w-full" />
      <div className="h-9 bg-slate-100 rounded w-full" />
      <div className="h-9 bg-slate-100 rounded w-4/5" />
    </div>
  </div>
);

export const EmptyState: React.FC<{
  lang: Language;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ lang, actionLabel, onAction }) => (
  <div className="bg-white border border-slate-200 rounded-lg p-10 text-center space-y-3">
    <div className="mx-auto w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400">
      <Inbox className="w-5 h-5" />
    </div>
    <p className="text-sm text-slate-600 lao-prose">{t(lang, 'emptyText')}</p>
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="px-4 py-2 text-sm font-medium rounded-lg bg-[#0F7C80] text-white hover:bg-[#0c6569] transition-colors whitespace-nowrap"
      >
        {actionLabel}
      </button>
    )}
  </div>
);

export const ErrorState: React.FC<{
  lang: Language;
  message?: string;
  onRetry?: () => void;
}> = ({ lang, message, onRetry }) => (
  <div className="bg-white border border-red-200 rounded-lg p-8 text-center space-y-3" role="alert">
    <div className="mx-auto w-10 h-10 rounded-lg bg-red-50 flex items-center justify-center text-[#C62828]">
      <AlertCircle className="w-5 h-5" />
    </div>
    <h3 className="text-base font-semibold text-[#C62828]">{t(lang, 'errorTitle')}</h3>
    {message && <p className="text-sm text-slate-600 lao-prose">{message}</p>}
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 transition-colors whitespace-nowrap"
      >
        {t(lang, 'retryButton')}
      </button>
    )}
  </div>
);

export const NoPermissionState: React.FC<{ lang: Language }> = ({ lang }) => (
  <div className="bg-white border border-slate-200 rounded-lg p-10 text-center space-y-3 max-w-xl mx-auto my-8">
    <div className="mx-auto w-11 h-11 rounded-lg bg-amber-50 flex items-center justify-center text-[#B7791F]">
      <Lock className="w-5 h-5" />
    </div>
    <h2 className="text-base font-semibold text-[#0B2A4A] lao-prose">{t(lang, 'noPermission')}</h2>
    <p className="text-sm text-slate-600 lao-prose">{t(lang, 'noPermissionDesc')}</p>
  </div>
);
