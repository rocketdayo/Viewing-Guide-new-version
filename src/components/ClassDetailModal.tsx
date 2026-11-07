import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  MapPin,
  Share2,
  Bookmark,
  CheckCircle2,
  Ticket,
  Sparkles,
  Layers,
  Info,
  ExternalLink,
  QrCode,
  Check,
  Users,
  Hourglass,
  Utensils,
  FileText,
  ArrowRight
} from 'lucide-react';
import { motion, AnimatePresence, useDragControls, useScroll, useSpring } from 'motion/react';
import { ClassProject, CongestionLevel } from '../types';
import { useI18n, translateCategory, translateGrade } from '../utils/i18n';
import { ClassPosterSection } from './ClassPosterSection';

interface ClassDetailModalProps {
  project: ClassProject | null;
  onClose: () => void;
  isBookmarked: boolean;
  onToggleBookmark: (id: string) => void;
  onNavigateToCongestion: () => void;
}

type DetailTab = 'overview' | 'ticket' | 'poster';

const levelTone: Record<CongestionLevel, { dot: string; text: string; soft: string; border: string }> = {
  smooth: { dot: 'bg-emerald-500', text: 'text-emerald-800', soft: 'bg-emerald-50', border: 'border-emerald-200' },
  moderate: { dot: 'bg-amber-500', text: 'text-amber-800', soft: 'bg-amber-50', border: 'border-amber-200' },
  crowded: { dot: 'bg-rose-500', text: 'text-rose-800', soft: 'bg-rose-50', border: 'border-rose-200' },
  ticket: { dot: 'bg-purple-500', text: 'text-purple-800', soft: 'bg-purple-50', border: 'border-purple-200' },
  closed: { dot: 'bg-slate-400', text: 'text-slate-700', soft: 'bg-slate-100', border: 'border-slate-200' },
};

export const ClassDetailModal: React.FC<ClassDetailModalProps> = ({
  project,
  onClose,
  isBookmarked,
  onToggleBookmark,
  onNavigateToCongestion,
}) => {
  const { language, t } = useI18n();
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<DetailTab>('overview');
  const contentRef = useRef<HTMLDivElement | null>(null);
  const dragControls = useDragControls();
  const { scrollYProgress } = useScroll({ container: contentRef });
  const progress = useSpring(scrollYProgress, { stiffness: 220, damping: 38, mass: 0.35 });

  useEffect(() => {
    setActiveTab('overview');
    setCopied(false);
  }, [project?.id]);

  useEffect(() => {
    if (!project) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [project, onClose]);

  if (!project) return null;

  const isOnlineTicketClass =
    ['p-1b', 'p-1d', 'p-2a', 'p-2d', 'p-2e', 'p-2j'].includes(project.id) ||
    Boolean(project.onlineTicketUrl || project.onlineTicketNote);

  const statusLabel = (level: CongestionLevel) => {
    switch (level) {
      case 'smooth':
        return t.statusSmooth;
      case 'moderate':
        return t.statusModerate;
      case 'crowded':
        return t.statusCrowded;
      case 'ticket':
        return t.statusTicket;
      default:
        return t.statusClosed;
    }
  };

  const tone = levelTone[project.congestion.level] || levelTone.closed;
  const waitTime = project.congestion.waitTimeMinutes;
  const tabs: { id: DetailTab; label: string; icon: React.ElementType }[] = [
    { id: 'overview', label: language === 'en' ? 'Overview' : '概要', icon: Layers },
    { id: 'ticket', label: language === 'en' ? 'Wait & Tickets' : '混雑・整理券', icon: Ticket },
    { id: 'poster', label: language === 'en' ? 'Poster' : 'ポスター', icon: FileText },
  ];

  const handleShare = async () => {
    const shareText = `【2026 Seikyo Festival】${project.classNumber} "${project.title}"\n${project.catchphrase}\n${t.detailLocation}: ${project.location}`;
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const notice = project.congestion.detailNote || project.congestion.statusNote;

  const renderOverview = () => (
    <div className="space-y-4 pb-6">
      <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 px-3.5 py-3">
        <div className="flex items-start gap-2">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
          <p className="text-[13px] font-semibold leading-relaxed text-emerald-900">
            {project.catchphrase}
          </p>
        </div>
      </div>

      {(project.duration || project.capacity || project.menuPrice) && (
        <div className="grid grid-cols-3 gap-2">
          {project.duration && (
            <div className="rounded-xl border border-slate-200 bg-white px-2.5 py-2">
              <span className="flex items-center gap-1 text-[10px] font-semibold text-slate-500">
                <Hourglass className="h-3 w-3 text-indigo-500" />
                {language === 'en' ? 'Length' : '所要時間'}
              </span>
              <p className="mt-0.5 text-xs font-bold text-slate-800">{project.duration}</p>
            </div>
          )}
          {project.capacity && (
            <div className="rounded-xl border border-slate-200 bg-white px-2.5 py-2">
              <span className="flex items-center gap-1 text-[10px] font-semibold text-slate-500">
                <Users className="h-3 w-3 text-blue-500" />
                {language === 'en' ? 'Capacity' : '人数'}
              </span>
              <p className="mt-0.5 text-xs font-bold text-slate-800">{project.capacity}</p>
            </div>
          )}
          {project.menuPrice && (
            <div className="rounded-xl border border-slate-200 bg-white px-2.5 py-2">
              <span className="flex items-center gap-1 text-[10px] font-semibold text-slate-500">
                <Utensils className="h-3 w-3 text-amber-500" />
                {language === 'en' ? 'Price' : '価格'}
              </span>
              <p className="mt-0.5 text-xs font-bold text-slate-800">{project.menuPrice}</p>
            </div>
          )}
        </div>
      )}

      <section className="space-y-1.5">
        <h3 className="text-[13px] font-bold text-slate-900">
          {language === 'en' ? 'About this project' : '企画について'}
        </h3>
        <p className="whitespace-pre-line rounded-xl border border-slate-200 bg-white p-4 text-[13px] leading-7 text-slate-700">
          {project.fullDetails || project.description}
        </p>
      </section>

      {project.highlights && project.highlights.length > 0 && (
        <section className="space-y-1.5">
          <h3 className="text-[13px] font-bold text-slate-900">
            {language === 'en' ? 'Highlights' : '見どころ'}
          </h3>
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {project.highlights.map((item, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: Math.min(idx * 0.04, 0.24) }}
                className="flex items-start gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-700"
              >
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                <span>{item}</span>
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {project.rules && project.rules.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <h3 className="mb-1.5 text-xs font-bold text-slate-800">{t.detailRules}</h3>
          <ul className="space-y-1 text-[11.5px] leading-relaxed text-slate-600">
            {project.rules.map((rule, idx) => (
              <li key={idx} className="flex gap-1.5">
                <span className="text-slate-400">・</span>
                <span>{rule}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {notice && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3.5">
          <span className="flex items-center gap-1 text-[11px] font-bold text-amber-800">
            <Info className="h-3.5 w-3.5" />
            {language === 'en' ? 'Notice from the class' : 'クラスからのお知らせ'}
          </span>
          <p className="mt-1 text-xs leading-relaxed text-amber-900">{notice}</p>
        </div>
      )}
    </div>
  );

  const renderTicket = () => (
    <div className="space-y-3 pb-6">
      <div className={`rounded-xl border p-4 ${tone.soft} ${tone.border}`}>
        <div className="flex items-center justify-between gap-3">
          <div>
            <span className={`flex items-center gap-1.5 text-[11px] font-bold ${tone.text}`}>
              <span className={`h-2 w-2 rounded-full ${tone.dot}`} />
              {statusLabel(project.congestion.level)}
            </span>
            <p className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              {t.waitTime}
            </p>
          </div>
          <div className="text-right">
            <span className={`text-3xl font-black tabular-nums leading-none ${tone.text}`}>
              {waitTime}
            </span>
            <span className={`ml-1 text-xs font-bold ${tone.text}`}>{t.minutes}</span>
          </div>
        </div>
        {project.congestion.ticketDistributionTime && (
          <p className="mt-2.5 border-t border-white/60 pt-2 text-[11px] font-semibold text-slate-600">
            {language === 'en' ? 'Ticket distribution' : '整理券配布'}: {project.congestion.ticketDistributionTime}
          </p>
        )}
      </div>

      {notice && (
        <div className="rounded-xl border border-slate-200 bg-white p-3.5">
          <span className="flex items-center gap-1 text-[11px] font-bold text-slate-700">
            <Info className="h-3.5 w-3.5 text-amber-500" />
            {language === 'en' ? 'Latest update' : '最新の状況' }
          </span>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">{notice}</p>
        </div>
      )}

      {isOnlineTicketClass && (
        <div className="space-y-3 rounded-xl border border-purple-200 bg-purple-50/70 p-4">
          <div className="flex items-center gap-1.5">
            <span className="flex items-center gap-1 rounded-md bg-purple-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
              <QrCode className="h-3 w-3" />
              QR TICKET
            </span>
            <span className="text-[11px] font-bold text-purple-800">
              {language === 'en' ? 'Numbered ticket' : '整理券が必要です'}
            </span>
          </div>
          <p className="text-[13px] font-bold leading-relaxed text-purple-950">
            {language === 'en'
              ? 'Scan the QR code posted near the classroom to get your ticket.'
              : '教室の近くに掲示されたQRコードを読み取って整理券を取得してください。'}
          </p>
          <p className="text-[11.5px] leading-relaxed text-purple-900">
            {project.onlineTicketNote ||
              (language === 'en'
                ? 'A QR code is posted near this classroom. Scan it with your smartphone camera to obtain your numbered ticket.'
                : '各教室の近くにQRコードを掲示しています。スマートフォンのカメラで読み取り、整理券を取得してください。')}
          </p>
          <div className="flex items-start gap-2 rounded-lg border border-purple-200 bg-white p-2.5">
            <QrCode className="mt-0.5 h-4 w-4 shrink-0 text-purple-700" />
            <p className="text-[11px] leading-relaxed text-purple-800">
              {language === 'en'
                ? '1. Go to the classroom  2. Scan the posted QR code  3. Come back at your assigned time'
                : '1. 教室へ向かう  2. 掲示のQRコードを読み取る  3. 指定された時間に戻る'}
            </p>
          </div>
          {project.onlineTicketUrl && (
            <a
              href={project.onlineTicketUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-1.5 rounded-lg bg-purple-600 px-3 py-2.5 text-xs font-bold text-white transition-colors hover:bg-purple-700"
            >
              <Ticket className="h-3.5 w-3.5" />
              <span>{t.detailGetOnlineTicket}</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      )}

      {project.ticketText && (
        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-3">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
            <Ticket className="h-3.5 w-3.5 text-purple-500" />
            {language === 'en' ? 'Ticket' : '整理券'}
          </span>
          <span className="text-xs font-bold text-slate-800">{project.ticketText}</span>
        </div>
      )}

      <motion.button
        whileTap={{ scale: 0.98 }}
        onClick={() => {
          onClose();
          onNavigateToCongestion();
        }}
        className="flex w-full items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-left"
      >
        <span className="flex items-center gap-2 text-xs font-bold text-emerald-900">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600" />
          </span>
          {t.liveCongestionMonitor}
        </span>
        <ArrowRight className="h-4 w-4 text-emerald-700" />
      </motion.button>
    </div>
  );

  return (
    <AnimatePresence>
      <motion.div
        key="class-detail-layer"
        id="class-detail-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 backdrop-blur-sm sm:items-center sm:p-6"
        onClick={onClose}
      >
        <motion.div
          id="class-detail-modal"
          initial={{ opacity: 0, y: 40, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 60 }}
          transition={{ type: 'spring', stiffness: 320, damping: 32, mass: 0.7 }}
          drag="y"
          dragListener={false}
          dragControls={dragControls}
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0, bottom: 0.28 }}
          onDragEnd={(_, info) => {
            if (info.offset.y > 110 || info.velocity.y > 620) onClose();
          }}
          onClick={(e) => e.stopPropagation()}
          className="flex h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:h-auto sm:max-h-[88vh] sm:rounded-2xl"
        >
          <div
            onPointerDown={(e) => dragControls.start(e)}
            className="shrink-0 touch-none select-none border-b border-slate-200/80 bg-white"
          >
            <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
              <span className="h-1 w-10 rounded-full bg-slate-300" />
            </div>

            <div className="flex items-start justify-between gap-2 px-4 pt-1 pb-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="rounded-md bg-emerald-100 px-1.5 py-0.5 text-[11px] font-black tracking-wide text-emerald-950">
                    {project.classNumber}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-500">
                    {translateGrade(project.grade, language)}
                  </span>
                  <span className="text-[10px] text-slate-300">|</span>
                  <span className="truncate text-[10px] font-semibold text-slate-500">
                    {project.rawCategory || translateCategory(project.category, language)}
                  </span>
                </div>
                <h2 className="mt-1 truncate text-lg font-black leading-tight tracking-tight text-slate-900">
                  {project.title}
                </h2>
              </div>
              <div className="flex shrink-0 items-center gap-1" onPointerDown={(e) => e.stopPropagation()}>
                <button
                  onClick={() => onToggleBookmark(project.id)}
                  aria-label={isBookmarked ? t.detailBookmarkRemove : t.detailBookmarkAdd}
                  className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
                    isBookmarked
                      ? 'border-amber-300 bg-amber-50 text-amber-600'
                      : 'border-slate-200 bg-white text-slate-400 hover:text-slate-700'
                  }`}
                >
                  <Bookmark className={`h-4 w-4 ${isBookmarked ? 'fill-amber-500 text-amber-500' : ''}`} />
                </button>
                <button
                  id="close-class-detail-btn"
                  onClick={onClose}
                  aria-label={t.close}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition-colors hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 px-4 pb-2.5">
              <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold ${tone.soft} ${tone.text} ${tone.border}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} />
                {statusLabel(project.congestion.level)}
                {project.congestion.level !== 'closed' && (
                  <span className="tabular-nums">
                    {waitTime}
                    {t.minutes}
                  </span>
                )}
              </span>
              <span className="flex min-w-0 items-center gap-1 text-[11px] font-semibold text-slate-500">
                <MapPin className="h-3 w-3 shrink-0 text-rose-500" />
                <span className="truncate">{project.location}</span>
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1 border-b border-slate-200/80 bg-white/95 px-2 backdrop-blur">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id);
                    contentRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`relative flex flex-1 items-center justify-center gap-1.5 px-2 py-2.5 text-[11.5px] font-bold transition-colors ${
                    isActive ? 'text-emerald-900' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                  {isActive && (
                    <motion.span
                      layoutId="detail-tab-underline"
                      className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-emerald-700"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="relative flex-1 overflow-hidden">
            <motion.div
              style={{ scaleX: progress }}
              className="absolute inset-x-0 top-0 z-10 h-0.5 origin-left bg-emerald-600/70"
            />
            <div ref={contentRef} className="h-full overflow-y-auto overscroll-contain px-4 pt-3">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                >
                  {activeTab === 'overview' && renderOverview()}
                  {activeTab === 'ticket' && renderTicket()}
                  {activeTab === 'poster' && (
                    <div className="pb-6">
                      <ClassPosterSection project={project} />
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 border-t border-slate-200 bg-white px-4 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => onToggleBookmark(project.id)}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold transition-colors ${
                isBookmarked
                  ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-300'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Bookmark className={`h-4 w-4 ${isBookmarked ? 'fill-amber-500 text-amber-500' : ''}`} />
              <span>{isBookmarked ? t.detailBookmarkRemove : t.detailBookmarkAdd}</span>
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={handleShare}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2.5 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-200"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Share2 className="h-4 w-4" />}
              <span className="hidden sm:inline">{copied ? t.detailCopied : t.detailShare}</span>
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={onClose}
              className="flex items-center justify-center rounded-xl bg-emerald-900 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-emerald-950"
            >
              {t.close}
            </motion.button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
