import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Activity,
  RefreshCw,
  Clock,
  Search,
  MapPin,
  Ticket,
  ChevronRight,
  HelpCircle,
  AlertCircle,
  ArrowUpDown,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ClassProject } from '../types';
import { useI18n, translateCategory } from '../utils/i18n';
import { matchProjectSearch } from '../utils/classSearch';

interface CongestionLiveViewProps {
  gasUrl?: string;
  projects: ClassProject[];
  onSelectProject: (projectId: string) => void;
  isSyncing?: boolean;
  lastSyncTime?: string | null;
  syncError?: string | null;
  syncedCount?: number;
  onSyncNow?: () => void;
}

export const CongestionLiveView: React.FC<CongestionLiveViewProps> = ({
  projects = [],
  onSelectProject,
  isSyncing = false,
  lastSyncTime = null,
  syncError = null,
  onSyncNow,
}) => {
  const { language, t } = useI18n();
  const safeProjects = projects || [];
  const [autoRefreshInterval, setAutoRefreshInterval] = useState<number>(60);
  const [secondsLeft, setSecondsLeft] = useState<number>(60);
  const [gradeFilter, setGradeFilter] = useState<string>('all');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<'default' | 'waitAsc' | 'waitDesc'>('waitAsc');

  const onSyncNowRef = useRef(onSyncNow);
  onSyncNowRef.current = onSyncNow;

  useEffect(() => {
    if (autoRefreshInterval <= 0) return;

    setSecondsLeft(autoRefreshInterval);

    const countdownInterval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimeout(() => {
            onSyncNowRef.current?.();
          }, 0);
          return autoRefreshInterval;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      clearInterval(countdownInterval);
    };
  }, [autoRefreshInterval]);

  const handleManualSync = () => {
    if (isSyncing) return;
    onSyncNow?.();
    setSecondsLeft(autoRefreshInterval || 60);
  };

  const isTicketProject = (p: ClassProject) =>
    p.congestion?.level === 'ticket' ||
    p.congestion?.ticketRequired === true ||
    ['p-1b', 'p-1d', 'p-2a', 'p-2d', 'p-2e', 'p-2j'].includes(p.id) ||
    Boolean(p.onlineTicketUrl || p.onlineTicketNote);

  const stats = useMemo(() => {
    let smooth = 0;
    let moderate = 0;
    let crowded = 0;
    let ticket = 0;
    let closed = 0;

    safeProjects.forEach((p) => {
      if (isTicketProject(p)) ticket++;

      const level = p.congestion?.level;
      if (level === 'smooth' || level === 'ticket') smooth++;
      else if (level === 'moderate') moderate++;
      else if (level === 'crowded') crowded++;
      else if (level === 'closed') closed++;
    });

    return { smooth, moderate, crowded, ticket, closed, total: safeProjects.length };
  }, [safeProjects]);

  const gradeOptions = useMemo(() => {
    const count = (grade: string) =>
      grade === 'all' ? safeProjects.length : safeProjects.filter((p) => p.grade === grade).length;
    const grades = ['1年', '2年', 'クラブ・有志'].filter((g) => count(g) > 0);
    const label = (grade: string) => {
      if (grade === 'all') return language === 'en' ? 'All grades' : 'すべての学年';
      if (grade === '1年') return language === 'en' ? '1st year' : '1年生';
      if (grade === '2年') return language === 'en' ? '2nd year' : '2年生';
      return language === 'en' ? 'Clubs' : 'クラブ・有志';
    };
    return [
      { id: 'all', label: label('all') },
      ...grades.map((g) => ({ id: g, label: label(g) })),
    ];
  }, [safeProjects, language]);

  const filteredProjects = useMemo(() => {
    let list = safeProjects.filter((p) => {
      if (gradeFilter !== 'all' && p.grade !== gradeFilter) return false;

      if (selectedStatusFilter !== 'all') {
        if (selectedStatusFilter === 'smooth') {
          if (p.congestion.level !== 'smooth' && p.congestion.level !== 'ticket') return false;
        } else if (selectedStatusFilter === 'ticket') {
          if (!isTicketProject(p) && p.congestion.level !== 'ticket') return false;
        } else if (p.congestion.level !== selectedStatusFilter) {
          return false;
        }
      }

      if (searchQuery.trim() && !matchProjectSearch(p, searchQuery)) return false;

      return true;
    });

    if (sortBy === 'waitAsc') {
      list = [...list].sort((a, b) => a.congestion.waitTimeMinutes - b.congestion.waitTimeMinutes);
    } else if (sortBy === 'waitDesc') {
      list = [...list].sort((a, b) => b.congestion.waitTimeMinutes - a.congestion.waitTimeMinutes);
    }

    return list;
  }, [safeProjects, gradeFilter, selectedStatusFilter, searchQuery, sortBy]);

  const hasFilter = gradeFilter !== 'all' || selectedStatusFilter !== 'all' || Boolean(searchQuery.trim());

  const resetFilters = () => {
    setGradeFilter('all');
    setSelectedStatusFilter('all');
    setSearchQuery('');
  };

  const statusChips = [
    { id: 'all', label: language === 'en' ? 'All' : 'すべて', count: stats.total, dot: 'bg-slate-400', active: 'bg-slate-900 border-slate-900 text-white' },
    { id: 'smooth', label: t.filterSmooth, count: stats.smooth, dot: 'bg-emerald-500', active: 'bg-emerald-600 border-emerald-600 text-white' },
    { id: 'moderate', label: t.filterModerate, count: stats.moderate, dot: 'bg-amber-500', active: 'bg-amber-500 border-amber-500 text-white' },
    { id: 'crowded', label: t.filterCrowded, count: stats.crowded, dot: 'bg-rose-500', active: 'bg-rose-600 border-rose-600 text-white' },
    { id: 'ticket', label: t.filterTicket, count: stats.ticket, dot: 'bg-purple-500', active: 'bg-purple-600 border-purple-600 text-white' },
  ];

  const activeStatusLabel = statusChips.find((chip) => chip.id === selectedStatusFilter)?.label;

  const levelStyle = (level: string) => {
    switch (level) {
      case 'moderate':
        return { label: t.statusModerate, dot: 'bg-amber-500', border: 'border-l-amber-400', text: 'text-amber-700', bg: 'bg-amber-50' };
      case 'crowded':
        return { label: t.statusCrowded, dot: 'bg-rose-500', border: 'border-l-rose-500', text: 'text-rose-700', bg: 'bg-rose-50' };
      case 'ticket':
        return { label: t.statusTicket, dot: 'bg-purple-500', border: 'border-l-purple-500', text: 'text-purple-700', bg: 'bg-purple-50' };
      case 'closed':
        return { label: t.statusClosed, dot: 'bg-slate-400', border: 'border-l-slate-300', text: 'text-slate-500', bg: 'bg-slate-50' };
      default:
        return { label: t.statusSmooth, dot: 'bg-emerald-500', border: 'border-l-emerald-500', text: 'text-emerald-700', bg: 'bg-emerald-50' };
    }
  };

  return (
    <div className="space-y-3 sm:space-y-4">
      <div className="flex items-start justify-between gap-3 pt-1">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            <h1 className="text-[15px] font-black leading-tight tracking-tight text-slate-900 sm:text-2xl">
              {t.congestionTitle}
            </h1>
          </div>
          <p className="mt-1 hidden line-clamp-1 text-xs text-slate-500 sm:block">{t.congestionSubtitle}</p>
          <p className="mt-0.5 text-[11px] text-slate-500 sm:hidden">
            {language === 'en'
              ? `${stats.total} projects · ${stats.crowded} busy now`
              : `全${stats.total}企画・混雑${stats.crowded}件`}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-bold text-slate-600 shadow-2xs">
            <Clock className="h-3.5 w-3.5 text-emerald-600" />
            <select
              value={autoRefreshInterval}
              onChange={(e) => setAutoRefreshInterval(Number(e.target.value))}
              className="cursor-pointer bg-transparent font-bold text-slate-700 focus:outline-none"
              aria-label={t.autoRefresh}
            >
              <option value={30}>30s</option>
              <option value={60}>1m</option>
              <option value={120}>2m</option>
              <option value={180}>3m</option>
              <option value={0}>{language === 'en' ? 'Manual' : '手動'}</option>
            </select>
            {autoRefreshInterval > 0 && (
              <span className="rounded bg-emerald-50 px-1 py-0.5 font-mono text-[10px] text-emerald-700">
                {secondsLeft}
              </span>
            )}
          </div>
          <button
            id="congestion-manual-refresh-btn"
            onClick={handleManualSync}
            disabled={isSyncing}
            aria-label={t.refreshNow}
            className="flex h-9 items-center gap-1.5 rounded-lg bg-emerald-900 px-2.5 text-xs font-bold text-white transition-colors hover:bg-emerald-950 disabled:opacity-50 sm:px-3.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">
              {isSyncing ? (language === 'en' ? 'Updating...' : '更新中...') : t.refreshNow}
            </span>
          </button>
        </div>
      </div>

      <div className="sticky top-[var(--app-header-height)] z-30 -mx-4 border-b border-slate-200/80 bg-slate-50/95 px-4 py-2 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5">
          {statusChips.map((chip) => {
            const active = selectedStatusFilter === chip.id;
            return (
              <button
                key={chip.id}
                onClick={() => setSelectedStatusFilter(active && chip.id !== 'all' ? 'all' : chip.id)}
                aria-pressed={active}
                className={`flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-bold transition-colors ${
                  active ? chip.active : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                }`}
              >
                {chip.id !== 'all' && <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-white/80' : chip.dot}`} />}
                <span>{chip.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                    active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {chip.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-2 flex items-center gap-1.5">
          <div className="relative min-w-0 flex-1">
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-8 text-xs text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                aria-label={language === 'en' ? 'Clear search' : '検索をクリア'}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <select
            value={gradeFilter}
            onChange={(e) => setGradeFilter(e.target.value)}
            aria-label={language === 'en' ? 'Grade' : '学年'}
            className="h-9 shrink-0 rounded-lg border border-slate-200 bg-white px-2 text-xs font-bold text-slate-700 focus:border-emerald-500 focus:outline-none sm:px-3"
          >
            {gradeOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>

          <div className="relative shrink-0">
            <ArrowUpDown className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'default' | 'waitAsc' | 'waitDesc')}
              aria-label={language === 'en' ? 'Sort' : '並び替え'}
              className="h-9 max-w-[7.5rem] appearance-none rounded-lg border border-slate-200 bg-white pl-7 pr-2 text-xs font-bold text-slate-700 focus:border-emerald-500 focus:outline-none sm:max-w-none sm:pr-3"
            >
              <option value="waitAsc">{t.sortWaitAsc}</option>
              <option value="waitDesc">{t.sortWaitDesc}</option>
              <option value="default">{t.sortDefault}</option>
            </select>
          </div>
        </div>
      </div>

      {syncError && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-900">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span className="min-w-0 break-words">{syncError}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 px-0.5 text-[11px] text-slate-500">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <span className="font-bold text-slate-700">
            {filteredProjects.length}
            <span className="ml-0.5 font-normal text-slate-500">{language === 'en' ? ' items' : '件'}</span>
          </span>
          {activeStatusLabel && selectedStatusFilter !== 'all' && (
            <span className="rounded-full bg-slate-200/70 px-2 py-0.5 font-bold text-slate-600">{activeStatusLabel}</span>
          )}
          {gradeFilter !== 'all' && (
            <span className="rounded-full bg-slate-200/70 px-2 py-0.5 font-bold text-slate-600">
              {gradeOptions.find((option) => option.id === gradeFilter)?.label}
            </span>
          )}
          {searchQuery.trim() && (
            <span className="max-w-[9rem] truncate rounded-full bg-slate-200/70 px-2 py-0.5 font-bold text-slate-600">
              {searchQuery}
            </span>
          )}
          {hasFilter && (
            <button onClick={resetFilters} className="font-bold text-emerald-700 hover:underline">
              {t.clearFilter}
            </button>
          )}
        </div>
        <span className="flex items-center gap-1">
          <Activity className="h-3 w-3 text-emerald-600" />
          {lastSyncTime ? `${t.lastUpdated} ${lastSyncTime}` : language === 'en' ? 'Live' : 'ライブ更新'}
        </span>
      </div>

      {filteredProjects.length === 0 ? (
        <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-10 text-center text-slate-500">
          <HelpCircle className="mx-auto h-9 w-9 text-slate-300" />
          <p className="text-sm font-bold">{t.noMatchingProjects}</p>
          <button onClick={resetFilters} className="rounded-lg bg-emerald-900 px-4 py-2 text-xs font-bold text-white">
            {t.allProjects}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3 xl:grid-cols-3">
          <AnimatePresence initial={false}>
            {filteredProjects.map((proj, index) => {
              const style = levelStyle(proj.congestion.level);
              const wait = proj.congestion.waitTimeMinutes ?? 0;
              const note = proj.congestion.detailNote || proj.congestion.statusNote;

              return (
                <motion.button
                  key={proj.id}
                  id={`congestion-card-${proj.id}`}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.2, delay: Math.min(index * 0.015, 0.2) }}
                  onClick={() => onSelectProject(proj.id)}
                  className={`flex w-full items-center gap-3 rounded-xl border border-l-4 border-slate-200/90 bg-white p-3 text-left shadow-2xs transition-all hover:border-slate-300 hover:shadow-sm active:scale-[0.995] sm:p-3.5 ${style.border}`}
                >
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-slate-200 bg-slate-50 font-mono text-[11px] font-black text-slate-700 sm:h-12 sm:w-12 sm:text-xs">
                    {proj.classNumber}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-bold text-slate-900">{proj.title}</span>
                      {isTicketProject(proj) && (
                        <span className="flex shrink-0 items-center gap-0.5 rounded-full border border-purple-200 bg-purple-50 px-1.5 py-0.5 text-[9px] font-bold text-purple-700">
                          <Ticket className="h-2.5 w-2.5" />
                          {language === 'en' ? 'Ticket' : '整理券'}
                        </span>
                      )}
                    </span>
                    <span className="mt-0.5 flex items-center gap-1.5 truncate text-[11px] text-slate-500">
                      <span className="truncate">{translateCategory(proj.category, language)}</span>
                      <span className="text-slate-300">·</span>
                      <MapPin className="h-3 w-3 shrink-0 text-slate-400" />
                      <span className="truncate">{proj.location}</span>
                    </span>
                    {note && <span className="mt-0.5 block truncate text-[11px] font-medium text-slate-600">{note}</span>}
                  </span>

                  <span className="flex shrink-0 flex-col items-end gap-0.5">
                    <span className="flex items-baseline gap-0.5 text-slate-900">
                      <span className="font-mono text-xl font-black leading-none tabular-nums sm:text-2xl">{wait}</span>
                      <span className="text-[10px] font-bold text-slate-500">{t.minutes}</span>
                    </span>
                    <span className={`flex items-center gap-1 text-[10px] font-bold ${style.text}`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
                      {style.label}
                    </span>
                  </span>

                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-300" />
                </motion.button>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
};
