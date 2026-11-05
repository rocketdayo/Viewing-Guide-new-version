import React, { useEffect, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Bookmark,
  Calendar,
  ChevronRight,
  Clock3,
  Compass,
  GraduationCap,
  HelpCircle,
  Layers,
  LayoutGrid,
  MapPin,
  Megaphone,
  MessageSquare,
  Search,
  Shield,
  Smartphone,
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
  alert?: boolean;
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

const sectionIds = [
  'greetings-section',
  'announcements-section',
  'campus-tour-section',
  'alumni-section',
  'stamprally-section',
  'student-portal-section',
];

const readSectionFromHash = (): string | null => {
  if (typeof window === 'undefined') return null;
  const id = window.location.hash.replace(/^#/, '');
  return sectionIds.includes(id) ? id : null;
};

export const HomeView: React.FC<HomeViewProps> = ({
  appData,
  onNavigate,
  onOpenToc,
  onOpenSearch,
  onOpenPwaModal,
  bookmarks = [],
}) => {
  const { language, t } = useI18n();
  const [activeSection, setActiveSection] = useState<string | null>(() => readSectionFromHash());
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
    const syncSection = () => setActiveSection(readSectionFromHash());

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('hashchange', syncSection);
    window.addEventListener('popstate', syncSection);
    window.addEventListener('app-route-change', syncSection);

    const timer = window.setInterval(() => setNow(new Date()), 15000);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('hashchange', syncSection);
      window.removeEventListener('popstate', syncSection);
      window.removeEventListener('app-route-change', syncSection);
      window.clearInterval(timer);
    };
  }, []);

  const projects = appData?.projects || [];
  const activeGreeting =
    (appData?.greetings || []).find((g) => g.id === selectedGreetingTab) ||
    (appData?.greetings || [])[0];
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

  const openSection = (id: string) => {
    setActiveSection(id);
    onNavigate('home', id);
  };

  const closeSection = () => {
    setActiveSection(null);
    onNavigate('home');
  };

  const shortcuts: Shortcut[] = [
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
      id: 'bookmarks',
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
      id: 'announcements',
      label: t.announcementsShort,
      icon: Megaphone,
      tone: 'amber',
      badge: announcementsCount ? String(announcementsCount) : undefined,
      alert: true,
      onClick: () => openSection('announcements-section'),
    },
    {
      id: 'greetings',
      label: t.greetingsShort,
      icon: MessageSquare,
      tone: 'teal',
      onClick: () => openSection('greetings-section'),
    },
    {
      id: 'tour',
      label: t.tourShort,
      icon: Compass,
      tone: 'sky',
      onClick: () => openSection('campus-tour-section'),
    },
    {
      id: 'stamprally',
      label: t.stampShort,
      icon: Stamp,
      tone: 'lime',
      onClick: () => openSection('stamprally-section'),
    },
    {
      id: 'alumni',
      label: t.alumniShort,
      icon: GraduationCap,
      tone: 'violet',
      onClick: () => openSection('alumni-section'),
    },
    {
      id: 'student',
      label: t.studentShort,
      icon: Users,
      tone: 'slate',
      onClick: () => openSection('student-portal-section'),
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
      tone: 'emerald',
      onClick: () => onOpenPwaModal?.(),
    },
    {
      id: 'admin',
      label: t.navAdmin,
      icon: Shield,
      tone: 'slate',
      onClick: () => onNavigate('admin'),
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
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: Math.min(index * 0.02, 0.18), ease: [0.16, 1, 0.3, 1] }}
        className={`app-tile ${toneClass[item.tone]} group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700`}
      >
        <span className={`app-icon ${toneClass[item.tone]}`}>
          <Icon className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={1.8} />
          {item.badge && (
            <span className={`app-badge ${item.alert ? 'app-badge-alert' : ''}`}>{item.badge}</span>
          )}
          {item.live && (
            <span className="absolute -right-0.5 -top-0.5 z-10 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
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
                  className="font-bold text-slate-900 underline decoration-emerald-400 decoration-2 underline-offset-4"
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

  const renderGreetings = () => (
    <section id="greetings-section" className="scroll-mt-20 border-b border-slate-200 bg-white py-10 sm:py-12">
      <div className="mx-auto max-w-4xl space-y-6 px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-4 md:flex-row md:items-end">
          <div>
            <span className="section-eyebrow">GREETINGS</span>
            <h2 className="mt-1 font-serif text-2xl font-bold text-slate-900">{t.greetingsTitle}</h2>
            <p className="mt-1 text-xs text-slate-500">{t.greetingsSubtitle}</p>
          </div>

          <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
            {(appData?.greetings || []).map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setSelectedGreetingTab(g.id)}
                className={`rounded-lg px-3 py-1.5 text-[11px] font-semibold transition ${
                  selectedGreetingTab === g.id
                    ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200'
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
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8"
          >
            <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
              <div>
                <div className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-teal-700">
                  {activeGreeting.role}
                </div>
                <h3 className="mt-1 font-serif text-xl font-bold text-slate-900 sm:text-2xl">
                  {activeGreeting.themeTitle ||
                    (activeGreeting as { title?: string }).title ||
                    (language === 'en'
                      ? `Message from the ${activeGreeting.role}`
                      : `${activeGreeting.role}からのごあいさつ`)}
                </h3>
                <div className="mt-1 text-sm font-bold text-slate-700">{activeGreeting.name}</div>
              </div>
              <div className="flex items-center gap-3">
                {activeGreeting.logoUrl && (
                  <img
                    src={activeGreeting.logoUrl}
                    alt={language === 'en' ? '75th anniversary logo' : '創立75周年記念ロゴ'}
                    className="h-20 w-20 rounded-xl border border-slate-200 bg-slate-50/70 object-contain p-1 sm:h-24 sm:w-24"
                  />
                )}
                {activeGreeting.message.includes('確認中') && (
                  <span className="self-start rounded-lg border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900 sm:self-auto">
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
  );

  const renderSection = () => {
    if (activeSection === 'greetings-section') return renderGreetings();
    if (activeSection === 'announcements-section') {
      return (
        <AnnouncementsSection
          announcements={appData?.announcements || []}
          onOpenPwaModal={onOpenPwaModal}
        />
      );
    }
    if (activeSection === 'student-portal-section') return <StudentInfoSection />;
    if (activeSection === 'campus-tour-section') return <CampusTourSection onNavigate={onNavigate} />;
    if (activeSection === 'alumni-section') return <AlumniSection />;
    if (activeSection === 'stamprally-section') return <StampRallySection onNavigate={onNavigate} />;
    return null;
  };

  return (
    <div className="bg-[#f7f8fa] text-slate-900">
      <section className="home-top">
        <div className="relative z-10 mx-auto max-w-5xl px-4 pb-16 pt-6 sm:px-6 sm:pb-20 sm:pt-8">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-cormorant text-2xl font-bold leading-none tracking-tight text-slate-900 sm:text-3xl">
                  SGfes
                </span>
                <span className="rounded-md border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-500">
                  {t.academicYear}
                </span>
              </div>
              <p className="mt-2 font-shippori text-sm font-semibold leading-snug text-slate-700 sm:text-base">
                {appData?.festivalTheme || t.themeLabel}
              </p>
              <p className="mt-1 max-w-md text-[11.5px] leading-relaxed text-slate-500">
                {t.heroLead}
              </p>
            </div>

            <div className="shrink-0 text-right">
              <div className="font-mono text-lg font-bold tabular-nums leading-none text-slate-900 sm:text-xl">
                {clockLabel}
              </div>
              <div className="mt-1 flex items-center justify-end gap-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                <Clock3 className="h-3 w-3" />
                <span>{dateLabel}</span>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="home-chip">
              <Calendar className="h-3 w-3 text-teal-600" />
              {appData?.dates}
            </span>
            <span className="home-chip">
              <MapPin className="h-3 w-3 text-teal-600" />
              {language === 'en' ? 'Seikyo Gakuen' : '清教学園'}
            </span>
            <span className="home-chip">
              <Layers className="h-3 w-3 text-teal-600" />
              {projects.length} {language === 'en' ? 'projects' : '企画'}
            </span>
            {isOffline && (
              <span className="home-chip border-amber-200 bg-amber-50 text-amber-800">
                <WifiOff className="h-3 w-3" />
                {t.offlineMode}
              </span>
            )}
          </div>

          <button
            id="home-search-trigger"
            type="button"
            onClick={() => onOpenSearch?.()}
            className="home-search mt-4 max-w-xl"
            aria-label={t.search}
          >
            <Search className="h-4 w-4 shrink-0 text-slate-400" />
            <span className="flex-1 truncate text-[13px] font-medium text-slate-500">
              {t.homeSearchHint}
            </span>
            <span className="hidden items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-500 sm:inline-flex">
              {t.homeOpen}
              <ChevronRight className="h-3 w-3" />
            </span>
          </button>
        </div>
      </section>

      {activeSection ? (
        <div>
          <div className="mx-auto max-w-4xl px-4 pt-5 sm:px-6">
            <button
              type="button"
              onClick={closeSection}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-[11px] font-bold text-slate-600 shadow-sm transition hover:border-slate-300 hover:text-slate-900 active:scale-[0.98]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {t.navHome}
            </button>
          </div>
          {renderSection()}
        </div>
      ) : (
        <div className="launcher-shell">
          <div className="launcher-card">
            <div className="flex items-center justify-between gap-3 px-1 sm:px-2">
              <h2 className="font-serif text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                {t.launcherTitle}
              </h2>
              <button
                type="button"
                onClick={onOpenToc}
                aria-label={t.launcherAllFeatures}
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-600 transition hover:border-slate-300 hover:text-slate-900 active:scale-[0.98]"
              >
                <LayoutGrid className="h-3.5 w-3.5 text-slate-400" />
                <span className="hidden sm:inline">{t.launcherAllFeatures}</span>
                <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
              </button>
            </div>

            <div className="mt-3 grid grid-cols-4 gap-x-1 gap-y-2.5 sm:mt-4 sm:grid-cols-6 lg:grid-cols-8">
              {shortcuts.map(renderShortcut)}
            </div>

            {isOffline && (
              <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs text-amber-950">
                <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <div>
                  <p className="font-bold">{t.offlineMode}</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-amber-900">{t.offlineDesc}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
