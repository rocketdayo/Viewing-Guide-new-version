import React, { useEffect } from 'react';
import {
  X,
  Layers,
  Calendar,
  Activity,
  MapPin,
  ChevronRight,
  GraduationCap,
  Compass,
  Home,
  Bookmark,
  Search,
  HelpCircle,
  Smartphone,
  Globe,
  Stamp,
  MessageSquare,
  Radio,
  Users,
  Settings
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AppDataState } from '../types';
import { LogoBadge } from './LogoBadge';
import { useI18n } from '../utils/i18n';
import { Furigana } from '../utils/furigana';

interface TableOfContentsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentPage?: string;
  appData: AppDataState;
  onNavigate: (page: string, anchor?: string) => void;
  onSelectProject?: (projectId: string) => void;
  onOpenSearch?: () => void;
  onOpenPwaModal?: () => void;
  bookmarksCount?: number;
  isAdminLoggedIn?: boolean;
  onOpenSettings?: () => void;
}

interface MenuEntry {
  id: string;
  label: string;
  desc?: string;
  icon: LucideIcon;
  action: () => void;
  badge?: string;
}

export const TableOfContentsModal: React.FC<TableOfContentsModalProps> = ({
  isOpen,
  onClose,
  currentPage = 'home',
  appData,
  onNavigate,
  onOpenSearch,
  onOpenPwaModal,
  bookmarksCount = 0,
  onOpenSettings,
}) => {
  const { language, toggleLanguage, t } = useI18n();

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen]);

  const jump = (page: string, anchor?: string) => {
    document.body.style.overflow = '';
    onNavigate(page, anchor);
    onClose();
  };

  const mainEntries: MenuEntry[] = [
    { id: 'home', label: t.navHome, desc: language === 'en' ? 'Top page & highlights' : 'トップ・速報・開催概要', icon: Home, action: () => jump('home') },
    { id: 'schedule', label: t.navSchedule, desc: language === 'en' ? 'Stage timetable' : 'ステージ・公演スケジュール', icon: Calendar, action: () => jump('schedule') },
    { id: 'classes', label: t.navClasses, desc: language === 'en' ? `${appData?.projects?.length || 0} class projects` : `全${appData?.projects?.length || 0}企画の一覧`, icon: Layers, action: () => jump('classes') },
    { id: 'congestion', label: t.navCongestion, desc: language === 'en' ? 'Live wait times' : '現在の待ち時間', icon: Activity, action: () => jump('congestion') },
    { id: 'map', label: t.navMap, desc: language === 'en' ? 'Buildings & floors' : '校内マップ・教室の場所', icon: MapPin, action: () => jump('map') },
    { id: 'bookmarks', label: t.navBookmarks, desc: language === 'en' ? 'Your saved projects' : '保存した企画・巡回路', icon: Bookmark, action: () => jump('bookmarks'), badge: bookmarksCount ? String(bookmarksCount) : undefined },
    { id: 'faq', label: t.navFaq, desc: language === 'en' ? 'Visitor guide & manners' : '来場案内・マナー・よくある質問', icon: HelpCircle, action: () => jump('faq') },
  ];

  const sectionEntries: MenuEntry[] = [
    { id: 'greetings', label: language === 'en' ? 'Official Greetings' : 'ご挨拶', desc: language === 'en' ? 'Chairman, Principal, Students' : '理事長・学校長・生徒会・実行委員長', icon: MessageSquare, action: () => jump('home', 'greetings-section') },
    { id: 'news', label: language === 'en' ? 'News & Alerts' : 'お知らせ・緊急速報', desc: language === 'en' ? 'Updates during the festival' : '文化祭期間中の変更・重要連絡', icon: Radio, action: () => jump('home', 'announcements-section') },
    { id: 'tour', label: language === 'en' ? 'Campus Tour' : '清教学園ツアー', desc: language === 'en' ? 'Day 2 guided tour' : '2日目開催・在校生ガイド', icon: Compass, action: () => jump('home', 'campus-tour-section') },
    { id: 'alumni', label: language === 'en' ? 'Alumni & Guide Dogs' : '同窓会・盲導犬', desc: language === 'en' ? 'Special booths' : '特別企画・先輩グルメ', icon: GraduationCap, action: () => jump('home', 'alumni-section') },
    { id: 'stamp', label: language === 'en' ? 'Stamp Rally' : 'スタンプラリー', desc: language === 'en' ? 'Collect 5 stamps' : '5箇所で景品交換', icon: Stamp, action: () => jump('home', 'stamprally-section') },
    { id: 'student', label: language === 'en' ? 'Student Portal' : '生徒専用ページ', desc: language === 'en' ? 'For @stu.seikyo.ed.jp' : '@stu.seikyo.ed.jp 限定', icon: Users, action: () => jump('home', 'student-portal-section') },
  ];

  const renderRow = (entry: MenuEntry, active: boolean, index: number) => {
    const Icon = entry.icon;
    return (
      <motion.button
        key={entry.id}
        type="button"
        onClick={entry.action}
        initial={{ opacity: 0, x: 10 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.28, delay: Math.min(index * 0.022, 0.24), ease: [0.16, 1, 0.3, 1] }}
        className={`group flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition-colors active:bg-slate-100 ${
          active ? 'bg-emerald-50/70' : 'hover:bg-slate-50'
        }`}
      >
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
            active
              ? 'border-emerald-200 bg-white text-emerald-800'
              : 'border-slate-200/80 bg-slate-50 text-slate-500 group-hover:text-slate-700'
          }`}
        >
          <Icon className="h-4 w-4" strokeWidth={1.8} />
        </span>
        <span className="min-w-0 flex-1">
          <span className={`flex items-center gap-1.5 text-[13px] font-bold ${active ? 'text-emerald-950' : 'text-slate-800'}`}>
            <span className="truncate">
              <Furigana text={entry.label} />
            </span>
            {entry.badge && (
              <span className="rounded-full bg-slate-200/80 px-1.5 py-px text-[10px] font-bold text-slate-600">
                {entry.badge}
              </span>
            )}
          </span>
          {entry.desc && <span className="mt-0.5 block truncate text-[11px] text-slate-500">{entry.desc}</span>}
        </span>
        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-500" />
      </motion.button>
    );
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50">
          <motion.div
            id="menu-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="absolute inset-0 bg-slate-950/45 backdrop-blur-[2px]"
            onClick={onClose}
            aria-label={t.close}
          />

          <motion.div
            id="menu-modal-drawer"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 300, damping: 34, mass: 0.8 }}
            className="absolute inset-y-0 right-0 flex w-full max-w-[22rem] flex-col border-l border-slate-200 bg-white shadow-2xl sm:max-w-sm"
            role="dialog"
            aria-modal="true"
          >
            <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-100 px-4 pb-3 pt-4">
              <div className="flex min-w-0 items-center gap-2.5">
                <LogoBadge className="h-9 w-9 shrink-0" size={36} />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-cormorant text-base font-bold leading-none text-slate-900">SGfes</span>
                    <span className="font-mono text-[9px] font-bold tracking-wider text-slate-400">{t.academicYear}</span>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-slate-500">{t.schoolName}</p>
                </div>
              </div>
              <button
                id="close-menu-drawer-btn"
                onClick={onClose}
                aria-label={t.close}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition-colors hover:bg-slate-100 active:scale-95"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain px-3 pb-4">
              {onOpenSearch && (
                <button
                  type="button"
                  onClick={() => {
                    document.body.style.overflow = '';
                    onOpenSearch();
                  }}
                  className="mt-3 flex w-full items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2.5 text-left text-xs text-slate-500 transition-colors hover:border-slate-300 hover:bg-white"
                >
                  <Search className="h-4 w-4 shrink-0 text-slate-400" />
                  <span className="flex-1 truncate">
                    {language === 'en' ? 'Search projects, classes...' : '企画名・クラスで検索'}
                  </span>
                </button>
              )}

              <div className="mt-4">
                <p className="px-2.5 pb-1 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                  {language === 'en' ? 'Pages' : 'ページ'}
                </p>
                <div className="space-y-0.5">
                  {mainEntries.map((entry, index) => renderRow(entry, currentPage === entry.id, index))}
                </div>
              </div>

              <div className="mt-4 border-t border-slate-100 pt-3">
                <p className="px-2.5 pb-1 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                  {language === 'en' ? 'Sections' : '特設ページ'}
                </p>
                <div className="space-y-0.5">
                  {sectionEntries.map((entry, index) => renderRow(entry, false, index))}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center justify-between gap-2 border-t border-slate-100 bg-white px-3 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={toggleLanguage}
                  className="flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-bold text-slate-600 transition-colors hover:bg-slate-50 active:scale-95"
                >
                  <Globe className="h-3.5 w-3.5 text-emerald-700" />
                  <span>{language === 'ja' ? 'English' : '日本語'}</span>
                </button>
                {onOpenPwaModal && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenPwaModal();
                    }}
                    className="flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-bold text-slate-600 transition-colors hover:bg-slate-50 active:scale-95"
                  >
                    <Smartphone className="h-3.5 w-3.5 text-slate-500" />
                    <span>{language === 'en' ? 'App' : 'アプリ化'}</span>
                  </button>
                )}
                {onOpenSettings && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenSettings();
                    }}
                    aria-label={t.navSettings}
                    className="flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-bold text-slate-600 transition-colors hover:bg-slate-50 active:scale-95"
                  >
                    <Settings className="h-3.5 w-3.5 text-slate-500" />
                    <span>{t.navSettings}</span>
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-slate-800 active:scale-95"
              >
                {t.close}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
