import React, { useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Bell,
  Bookmark,
  Calendar,
  ChevronRight,
  Clock3,
  Compass,
  ExternalLink,
  GraduationCap,
  HelpCircle,
  Layers,
  LayoutGrid,
  MapPin,
  Megaphone,
  MessageSquare,
  Search,
  Smartphone,
  Sparkles,
  Stamp,
  Users,
  WifiOff,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { motion } from 'motion/react';
import { AppDataState } from '../types';
import { AlumniSection } from './AlumniSection';
import { AnnouncementsSection } from './AnnouncementsSection';
import { StudentInfoSection } from './StudentInfoSection';
import { CampusTourSection } from './CampusTourSection';
import { StampRallySection } from './StampRallySection';
import { useI18n } from '../utils/i18n';

interface HomeViewProps {
  appData: AppDataState;
  onNavigate: (page: string, anchor?: string) => void;
  onSelectProject: (projectId: string) => void;
  onOpenToc: () => void;
  onOpenSearch?: () => void;
  onOpenPwaModal?: () => void;
  bookmarks?: string[];
}

type TileTone =
  | 'emerald'
  | 'sky'
  | 'amber'
  | 'rose'
  | 'violet'
  | 'indigo'
  | 'teal'
  | 'slate'
  | 'lime';

interface Shortcut {
  id: string;
  label: string;
  icon: LucideIcon;
  tone: TileTone;
  badge?: string;
  live?: boolean;
  onClick: () => void;
}

const toneClass: Record<TileTone, string> = {
  emerald: 'tile-emerald',
  sky: 'tile-sky',
  amber: 'tile-amber',
  rose: 'tile-rose',
  violet: 'tile-violet',
  indigo: 'tile-indigo',
  teal: 'tile-teal',
  slate: 'tile-slate',
  lime: 'tile-lime',
};

export const HomeView: React.FC<HomeViewProps> = ({
  appData,
  onNavigate,
  onSelectProject,
  onOpenToc,
  onOpenSearch,
  onOpenPwaModal,
  bookmarks = [],
}) => {
  const { language, t } = useI18n();
  const [selectedGreetingTab, setSelectedGreetingTab] = useState<string>(
    appData?.greetings?.[0]?.id || ''
  );
  const [isOffline, setIsOffline] = useState<boolean>(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    const timer = window.setInterval(() => setNow(new Date()), 15000);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.clearInterval(timer);
    };
  }, []);

  const projects = appData?.projects || [];
  const activeGreeting =
    (appData?.greetings || []).find((g) => g.id === selectedGreetingTab) ||
    (appData?.greetings || [])[0];

  const smoothCount = projects.filter(
    (p) => p.congestion.level === 'smooth' || p.congestion.level === 'ticket'
  ).length;
  const pinnedAnnouncement = appData?.announcements?.find((a) => a.isPinned);
  const announcementsCount = (appData?.announcements || []).length;

  const clockLabel = now.toLocaleTimeString(language === 'en' ? 'en-US' : 'ja-JP', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const dateLabel = now.toLocaleDateString(language === 'en' ? 'en-US' : 'ja-JP', {
    month: 'short',
    day: 'numeric',
    weekday: 'short',
  });

  const primaryShortcuts: Shortcut[] = [
    {
      id: 'classes',
      label: t.navClasses,
      icon: Layers,
      tone: 'emerald',
      badge: projects.length ? String(projects.length) : undefined,
      onClick: () => onNavigate('classes'),
    },
    {
      id: 'congestion',
      label: t.navCongestion,
      icon: Activity,
      tone: 'rose',
      live: true,
      badge: smoothCount ? String(smoothCount) : undefined,
      onClick: () => onNavigate('congestion'),
    },
    {
      id: 'schedule',
      label: t.navSchedule,
      icon: Calendar,
      tone: 'sky',
      onClick: () => onNavigate('schedule'),
    },
    {
      id: 'map',
      label: t.navMap,
      icon: MapPin,
      tone: 'indigo',
      onClick: () => onNavigate('map'),
    },
    {
      id: 'timeline',
      label: t.navBookmarks,
      icon: Bookmark,
      tone: 'violet',
      badge: bookmarks.length ? String(bookmarks.length) : undefined,
      onClick: () => onNavigate('bookmarks'),
    },
    {
      id: 'faq',
      label: t.navFaq,
      icon: HelpCircle,
      tone: 'teal',
      onClick: () => onNavigate('faq'),
    },
    {
      id: 'search',
      label: t.homeSearchShort,
      icon: Search,
      tone: 'slate',
      onClick: () => onOpenSearch?.(),
    },
    {
      id: 'install',
      label: t.homeInstallShort,
      icon: Smartphone,
      tone: 'amber',
      onClick: () => onOpenPwaModal?.(),
    },
  ];

  const guideShortcuts: Shortcut[] = [
    {
      id: 'greetings',
      label: t.greetingsShort,
      icon: MessageSquare,
      tone: 'teal',
      onClick: () => onNavigate('home', 'greetings-section'),
    },
    {
      id: 'announcements',
      label: t.announcementsShort,
      icon: Megaphone,
      tone: 'amber',
      badge: announcementsCount ? String(announcementsCount) : undefined,
      onClick: () => onNavigate('home', 'announcements-section'),
    },
    {
      id: 'tour',
      label: t.tourShort,
      icon: Compass,
      tone: 'sky',
      onClick: () => onNavigate('home', 'campus-tour-section'),
    },
    {
      id: 'alumni',
      label: t.alumniShort,
      icon: GraduationCap,
      tone: 'violet',
      onClick: () => onNavigate('home', 'alumni-section'),
    },
    {
      id: 'stamprally',
      label: t.stampShort,
      icon: Stamp,
      tone: 'lime',
      onClick: () => onNavigate('home', 'stamprally-section'),
    },
    {
      id: 'student',
      label: t.studentShort,
      icon: Users,
      tone: 'slate',
      onClick: () => onNavigate('home', 'student-portal-section'),
    },
  ];

  const renderShortcut = (item: Shortcut, index: number) => {
    const Icon = item.icon;
    return (
      <motion.button
        key={item.id}
        type="button"
        onClick={item.onClick}
        aria-label={item.label}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: Math.min(index * 0.025, 0.2), ease: [0.16, 1, 0.3, 1] }}
        className="app-tile group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
      >
        <span className={`app-icon ${toneClass[item.tone]}`}>
          <Icon className="h-6 w-6 sm:h-7 sm:w-7" strokeWidth={1.9} />
          {item.badge && <span className="app-badge">{item.badge}</span>}
          {item.live && (
            <span className="absolute -bottom-1 -right-1 z-10 h-3 w-3 rounded-full bg-emerald-400 ring-2 ring-white">
              <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400 opacity-75" />
            </span>
          )}
        </span>
        <span className="app-label">{item.label}</span>
      </motion.button>
    );
  };

  const renderFormattedMessage = (text: string) => {
    if (!text) return null;
    const lines = text.split('\n');
    return lines.map((line, lIdx) => {
      if (!line.trim()) {
        return <div key={lIdx} className="h-3" />;
      }
      const parts = line.split(/(\*\*.*?\*\*)/g);
      return (
        <p key={lIdx} className="leading-relaxed">
          {parts.map((part, pIdx) => {
            if (part.startsWith('**') && part.endsWith('**')) {
              const boldText = part.slice(2, -2);
              return (
                <strong
                  key={pIdx}
                  className="font-bold text-slate-950 underline decoration-emerald-500 decoration-2 underline-offset-4"
                >
                  {boldText}
                </strong>
              );
            }
            return <span key={pIdx}>{part}</span>;
          })}
        </p>
      );
    });
  };

  return (
    <div className="bg-white text-slate-900">
      <section className="home-hero">
        <div className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 select-none lg:block">
          <span className="font-cormorant text-[12rem] font-bold leading-none tracking-tight text-white/5">
            SGfes
          </span>
        </div>

        <div className="relative z-10 mx-auto max-w-7xl px-4 pb-16 pt-7 sm:px-6 sm:pb-20 sm:pt-10 lg:px-8">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 space-y-2">
              <span className="inline-flex max-w-[62vw] items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 backdrop-blur sm:max-w-none">
                <span className="relative flex h-1.5 w-1.5 shrink-0">
                  <span className="absolute inset-0 animate-ping rounded-full bg-emerald-300 opacity-75" />
                  <span className="relative h-1.5 w-1.5 rounded-full bg-emerald-300" />
                </span>
                <span className="truncate font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-50/90">
                  {t.heroPortalBadge}
                </span>
              </span>

              <a
                href="https://drive.google.com/file/d/11xl-XJWXqGntX65Mu7l8D2PxbjUuyX3u/view?usp=drive_link"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-100/85 underline decoration-emerald-300/50 underline-offset-4 transition hover:text-white hover:decoration-emerald-200"
              >
                <span>{t.heroJhGuideLink}</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>

            <div className="shrink-0 text-right">
              <div className="font-mono text-xl font-bold tabular-nums leading-none text-emerald-50 sm:text-2xl">
                {clockLabel}
              </div>
              <div className="mt-1 flex items-center justify-end gap-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-emerald-200/70">
                <Clock3 className="h-3 w-3" />
                <span>{dateLabel}</span>
              </div>
            </div>
          </div>

          <div className="mt-7 max-w-2xl space-y-3 sm:mt-9">
            <h1 className="font-cormorant text-4xl font-bold leading-none tracking-tight text-white sm:text-6xl">
              SGfes
              <span className="ml-2 align-middle font-sans text-sm font-bold tracking-[0.18em] text-emerald-200/90 sm:text-base">
                {language === 'en' ? 'OFFICIAL GUIDE' : '公式サイト'}
              </span>
            </h1>
            <p className="font-shippori text-base font-semibold leading-snug tracking-wide text-emerald-50/95 sm:text-xl">
              {t.heroTheme}
            </p>
            <p className="max-w-xl text-[12.5px] leading-relaxed text-emerald-100/75 sm:text-sm">
              {t.heroLead}
            </p>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span className="hero-chip">
              <Calendar className="h-3 w-3 text-emerald-300" />
              {appData.dates}
            </span>
            <span className="hero-chip">
              <MapPin className="h-3 w-3 text-emerald-300" />
              {language === 'en' ? 'Seikyo Gakuen' : '清教学園'}
            </span>
            <span className="hero-chip">
              <Layers className="h-3 w-3 text-emerald-300" />
              {projects.length} {language === 'en' ? 'projects' : '企画'}
            </span>
            {isOffline && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/40 bg-amber-400/15 px-2.5 py-1 text-[10px] font-bold text-amber-100 backdrop-blur">
                <WifiOff className="h-3 w-3" />
                {t.offlineMode}
              </span>
            )}
          </div>

          <button
            id="home-search-trigger"
            type="button"
            onClick={() => onOpenSearch?.()}
            className="glass-search mt-6 max-w-xl"
            aria-label={t.search}
          >
            <Search className="h-4 w-4 shrink-0 text-emerald-200" />
            <span className="flex-1 truncate text-[13px] font-medium text-emerald-50/75">
              {t.homeSearchHint}
            </span>
            <span className="hidden items-center gap-1 rounded-md border border-white/20 bg-white/10 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-100/80 sm:inline-flex">
              {t.homeOpen}
              <ChevronRight className="h-3 w-3" />
            </span>
          </button>

          <div className="mt-3 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('classes')}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-xs font-bold text-emerald-900 shadow-lg shadow-emerald-950/25 transition hover:bg-emerald-50 active:scale-[0.98]"
            >
              <Layers className="h-4 w-4" />
              {t.heroClassesBtn}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('congestion')}
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-xs font-bold text-emerald-50 backdrop-blur transition hover:bg-white/20 active:scale-[0.98]"
            >
              <Activity className="h-4 w-4" />
              {t.heroLiveCongestionBtn}
            </button>
          </div>
        </div>
      </section>

      <div className="launcher-shell">
        <div className="launcher-card">
          <div className="flex items-start justify-between gap-3 px-1 sm:px-2">
            <div>
              <div className="section-eyebrow">
                <LayoutGrid className="h-3 w-3" />
                LAUNCHER
              </div>
              <h2 className="mt-1 font-serif text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                {t.launcherTitle}
              </h2>
              <p className="mt-0.5 text-[11px] text-slate-500">{t.launcherSubtitle}</p>
            </div>
            <button
              type="button"
              onClick={onOpenToc}
              aria-label={t.launcherAllFeatures}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-[11px] font-bold text-slate-700 shadow-sm transition hover:border-emerald-300 hover:text-emerald-800 active:scale-[0.98]"
            >
              <LayoutGrid className="h-3.5 w-3.5 text-emerald-700" />
              <span className="hidden sm:inline">{t.launcherAllFeatures}</span>
              <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
            </button>
          </div>

          <div className="mt-4 grid grid-cols-4 gap-x-1 gap-y-3 sm:mt-5 sm:grid-cols-6 lg:grid-cols-8">
            {primaryShortcuts.map(renderShortcut)}
          </div>

          <div className="mt-5 flex items-center gap-2 px-1 sm:px-2">
            <span className="h-px flex-1 bg-slate-200" />
            <span className="inline-flex items-center gap-1 font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-slate-400">
              <Sparkles className="h-3 w-3 text-amber-500" />
              {t.launcherGuide}
            </span>
            <span className="h-px flex-1 bg-slate-200" />
          </div>

          <div className="mt-2 grid grid-cols-4 gap-x-1 gap-y-3 sm:grid-cols-6">
            {guideShortcuts.map(renderShortcut)}
          </div>

          <div className="mt-5 grid grid-cols-3 gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => onNavigate('congestion')}
              className="stat-card group"
            >
              <span className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-500">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                {t.homeAvailableShort}
              </span>
              <span className="flex items-baseline gap-1">
                <span className="font-serif text-xl font-bold leading-none text-emerald-800">
                  {smoothCount}
                </span>
                <span className="text-[10px] font-medium text-slate-400">
                  / {projects.length}
                </span>
              </span>
              <span className="flex items-center gap-0.5 text-[10px] font-bold text-emerald-700 opacity-0 transition group-hover:opacity-100">
                {t.homeLive}
                <ArrowRight className="h-3 w-3" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('classes')}
              className="stat-card group"
            >
              <span className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-500">
                <Layers className="h-3 w-3 text-slate-400" />
                {t.homeProjectsShort}
              </span>
              <span className="font-serif text-xl font-bold leading-none text-slate-900">
                {projects.length}
              </span>
              <span className="flex items-center gap-0.5 text-[10px] font-bold text-slate-500 opacity-0 transition group-hover:opacity-100">
                {t.viewAllProjects}
                <ArrowRight className="h-3 w-3" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('bookmarks')}
              className="stat-card group"
            >
              <span className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-500">
                <Bookmark className="h-3 w-3 text-slate-400" />
                {t.homeFavoritesShort}
              </span>
              <span className="font-serif text-xl font-bold leading-none text-slate-900">
                {bookmarks.length}
              </span>
              <span className="flex items-center gap-0.5 text-[10px] font-bold text-slate-500 opacity-0 transition group-hover:opacity-100">
                {t.navBookmarks}
                <ArrowRight className="h-3 w-3" />
              </span>
            </button>
          </div>

          {pinnedAnnouncement && (
            <button
              type="button"
              onClick={() => onNavigate('home', 'announcements-section')}
              className="mt-3 flex w-full items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 px-3.5 py-3 text-left transition hover:border-amber-300 hover:bg-amber-50"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-amber-500 text-white shadow-sm">
                <Bell className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-[0.14em] text-amber-700">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-500" />
                  {t.announcementsImportant}
                  <span className="font-mono text-[9px] font-medium normal-case tracking-normal text-amber-600/80">
                    {pinnedAnnouncement.timestamp}
                  </span>
                </span>
                <span className="mt-0.5 block truncate text-xs font-semibold text-amber-950">
                  {pinnedAnnouncement.title}
                </span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-amber-600" />
            </button>
          )}

          {isOffline && (
            <div className="mt-3 flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 px-3.5 py-3 text-xs text-amber-950">
              <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <div>
                <p className="font-bold">{t.offlineMode}</p>
                <p className="mt-0.5 text-[11px] leading-snug text-amber-900">{t.offlineDesc}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      <section
        id="greetings-section"
        className="scroll-mt-20 border-b border-slate-200 bg-white py-14"
      >
        <div className="mx-auto max-w-4xl space-y-7 px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 md:flex-row md:items-end">
            <div>
              <span className="section-eyebrow">GREETINGS</span>
              <h2 className="mt-1 font-serif text-2xl font-bold text-slate-900">
                {t.greetingsTitle}
              </h2>
              <p className="mt-1 text-xs text-slate-500">{t.greetingsSubtitle}</p>
            </div>

            <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
              {(appData?.greetings || []).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setSelectedGreetingTab(g.id)}
                  className={`rounded-lg px-3.5 py-2 text-[11px] font-bold transition ${
                    selectedGreetingTab === g.id
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-white hover:text-slate-900'
                  }`}
                >
                  {g.role} {g.name}
                </button>
              ))}
            </div>
          </div>

          {activeGreeting && (
            <motion.div
              key={activeGreeting.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9"
            >
              <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
                <div>
                  <div className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-800">
                    {activeGreeting.role}
                  </div>
                  <h3 className="mt-1 font-serif text-xl font-bold text-slate-900 sm:text-2xl">
                    {activeGreeting.themeTitle ||
                      (activeGreeting as { title?: string }).title ||
                      (language === 'en'
                        ? `Message from the ${activeGreeting.role}`
                        : `${activeGreeting.role}からのごあいさつ`)}
                  </h3>
                  <div className="mt-1 text-sm font-bold text-slate-700">
                    {activeGreeting.name}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {activeGreeting.logoUrl && (
                    <img
                      src={activeGreeting.logoUrl}
                      alt={language === 'en' ? '75th anniversary logo' : '創立75周年記念ロゴ'}
                      className="h-20 w-20 rounded-xl border border-amber-200 bg-amber-50/50 object-contain p-1 sm:h-24 sm:w-24"
                    />
                  )}
                  {activeGreeting.message.includes('確認中') && (
                    <span className="self-start rounded-lg border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-900 sm:self-auto">
                      {language === 'en' ? 'Pending Confirmation' : '内容確認中'}
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-3 text-sm leading-relaxed text-slate-700 sm:text-[15px]">
                {renderFormattedMessage(activeGreeting.message)}
              </div>

              {activeGreeting.profileNote && (
                <div className="border-t border-slate-100 pt-3 font-mono text-[11px] text-slate-500">
                  {activeGreeting.profileNote}
                </div>
              )}
            </motion.div>
          )}
        </div>
      </section>

      <AnnouncementsSection
        announcements={appData?.announcements || []}
        onOpenPwaModal={onOpenPwaModal}
      />

      <StudentInfoSection />

      <CampusTourSection onNavigate={onNavigate} />

      <AlumniSection />

      <StampRallySection onNavigate={onNavigate} />
    </div>
  );
};
