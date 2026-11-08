import React, { useState, useMemo } from 'react';
import { 
  Layers, 
  Search, 
  MapPin, 
  Bookmark, 
  ChevronRight, 
  Ticket, 
  SlidersHorizontal,
  List,
  LayoutGrid,
  X,
  Radio,
  FileText
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ClassProject, CongestionLevel } from '../types';
import { useI18n, translateCategory, translateBuilding, translateGrade } from '../utils/i18n';
import { Furigana } from '../utils/furigana';
import { matchProjectSearch } from '../utils/classSearch';
import { getClassPosterStem } from '../utils/classPoster';

interface ClassesViewProps {
  projects: ClassProject[];
  onSelectProject: (projectId: string) => void;
  bookmarks: string[];
  onToggleBookmark: (id: string) => void;
  onNavigateToCongestion: () => void;
}

export const ClassesView: React.FC<ClassesViewProps> = ({
  projects = [],
  onSelectProject,
  bookmarks = [],
  onToggleBookmark,
  onNavigateToCongestion,
}) => {
  const { language, t } = useI18n();
  const [selectedGrade, setSelectedGrade] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedBuilding, setSelectedBuilding] = useState<string>('all');
  const [selectedCongestion, setSelectedCongestion] = useState<string>('all');
  const [onlyBookmarks, setOnlyBookmarks] = useState<boolean>(false);
  const [onlyOnlineTickets, setOnlyOnlineTickets] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<'default' | 'waitTime' | 'title'>('default');
  const [viewMode, setViewMode] = useState<'compact' | 'poster'>('compact');
  const [showFilters, setShowFilters] = useState<boolean>(false);

  const resetFilters = () => {
    setSelectedGrade('all');
    setSelectedCategory('all');
    setSelectedBuilding('all');
    setSelectedCongestion('all');
    setOnlyBookmarks(false);
    setOnlyOnlineTickets(false);
    setSearchQuery('');
    setSortBy('default');
  };

  const categories = [
    'all',
    '演劇・劇',
    'アトラクション・体験',
    '展示・研究',
    'カフェ・飲食',
    '縁日・ゲーム',
    'ステージ・音楽',
  ];

  const buildings = [
    'all',
    'C棟',
    'M棟',
  ];

  const grades = ['all', '1年', '2年'];

  const congestionFilters = [
    { label: language === 'en' ? 'All' : 'すべて', value: 'all' },
    { label: language === 'en' ? '🟢 Smooth' : '🟢 空きあり', value: 'smooth' },
    { label: language === 'en' ? '🟡 Moderate' : '🟡 やや混雑', value: 'moderate' },
    { label: language === 'en' ? '🔴 Crowded' : '🔴 大混雑', value: 'crowded' },
    { label: language === 'en' ? '🎫 Ticket Required' : '🎫 整理券制', value: 'ticket' },
  ];

  const onlineTicketClassIds = ['p-1b', 'p-1d', 'p-2a', 'p-2d', 'p-2e', 'p-2j'];

  const safeProjects = projects || [];
  const safeBookmarks = bookmarks || [];

  const filteredProjects = useMemo(() => {
    return safeProjects.filter((p) => {
      if (selectedGrade !== 'all' && p.grade !== selectedGrade) return false;
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
      if (selectedBuilding !== 'all' && p.building !== selectedBuilding) return false;
      if (selectedCongestion !== 'all') {
        if (selectedCongestion === 'smooth') {
          if (p.congestion?.level !== 'smooth' && p.congestion?.level !== 'ticket') return false;
        } else if (selectedCongestion === 'ticket') {
          if (p.congestion?.level !== 'ticket' && !onlineTicketClassIds.includes(p.id) && !p.onlineTicketUrl && !p.onlineTicketNote) {
            return false;
          }
        } else {
          if (p.congestion?.level !== selectedCongestion) return false;
        }
      }
      if (onlyBookmarks && !safeBookmarks.includes(p.id)) return false;
      if (onlyOnlineTickets && !onlineTicketClassIds.includes(p.id) && !p.onlineTicketUrl && !p.onlineTicketNote) {
        return false;
      }
      if (searchQuery.trim() && !matchProjectSearch(p, searchQuery)) {
        return false;
      }
      return true;
    }).sort((a, b) => {
      if (sortBy === 'waitTime') {
        return (a.congestion?.waitTimeMinutes || 0) - (b.congestion?.waitTimeMinutes || 0);
      }
      if (sortBy === 'title') {
        return (a.title || '').localeCompare(b.title || '', 'ja');
      }
      return 0;
    });
  }, [
    safeProjects,
    selectedGrade,
    selectedCategory,
    selectedBuilding,
    selectedCongestion,
    onlyBookmarks,
    onlyOnlineTickets,
    searchQuery,
    sortBy,
    safeBookmarks,
  ]);

  const activeFilterCount = [
    selectedGrade !== 'all',
    selectedCategory !== 'all',
    selectedBuilding !== 'all',
    selectedCongestion !== 'all',
    onlyBookmarks,
    onlyOnlineTickets,
    sortBy !== 'default',
    Boolean(searchQuery.trim()),
  ].filter(Boolean).length;

  const groupedProjects = useMemo(() => {
    const order = ['1年', '2年', '3年', 'クラブ・有志', '同窓会・特別企画'];
    const map = new Map<string, ClassProject[]>();
    filteredProjects.forEach((proj) => {
      const key = order.includes(proj.grade) ? proj.grade : 'その他';
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(proj);
    });
    return order
      .filter((grade) => map.has(grade))
      .map((grade) => ({ grade, items: map.get(grade)! }));
  }, [filteredProjects]);

  const mobileTone = (level: CongestionLevel) => {
    switch (level) {
      case 'smooth':
        return 'bg-emerald-50 text-emerald-700';
      case 'moderate':
        return 'bg-amber-50 text-amber-700';
      case 'crowded':
        return 'bg-rose-50 text-rose-700';
      case 'ticket':
        return 'bg-purple-50 text-purple-700';
      default:
        return 'bg-slate-100 text-slate-600';
    }
  };

  const mobileDot = (level: CongestionLevel) => {
    switch (level) {
      case 'smooth':
        return 'bg-emerald-500';
      case 'moderate':
        return 'bg-amber-500';
      case 'crowded':
        return 'bg-rose-500 animate-pulse';
      case 'ticket':
        return 'bg-purple-500';
      default:
        return 'bg-slate-400';
    }
  };

  const renderCongestionBadge = (level: CongestionLevel, waitTime: number) => {
    switch (level) {
      case 'smooth':
        return (
          <span className="inline-flex items-center space-x-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold px-2 py-0.5 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            <span>{t.statusSmooth} ({waitTime}{t.minutes})</span>
          </span>
        );
      case 'moderate':
        return (
          <span className="inline-flex items-center space-x-1 bg-amber-50 text-amber-700 border border-amber-200 text-[11px] font-bold px-2 py-0.5 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
            <span>{t.statusModerate} ({waitTime}{t.minutes})</span>
          </span>
        );
      case 'crowded':
        return (
          <span className="inline-flex items-center space-x-1 bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-bold px-2 py-0.5 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse"></span>
            <span>{t.statusCrowded} ({waitTime}{t.minutes})</span>
          </span>
        );
      case 'ticket':
        return (
          <span className="inline-flex items-center space-x-1 bg-purple-50 text-purple-700 border border-purple-200 text-[11px] font-bold px-2 py-0.5 rounded-full">
            <Ticket className="w-3 h-3 text-purple-600" />
            <span>{t.statusTicket}</span>
          </span>
        );
      case 'closed':
        return (
          <span className="inline-flex items-center space-x-1 bg-slate-100 text-slate-600 border border-slate-200 text-[11px] font-bold px-2 py-0.5 rounded-full">
            <span>{t.statusClosed}</span>
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 pb-16">
      <motion.div 
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-200 pb-4"
      >
        <div>
          <div className="flex items-center space-x-2">
            <div className="p-2 rounded-xs bg-emerald-50 text-emerald-700">
              <Layers className="w-6 h-6" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              {t.classesTitle}
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {t.classesSubtitle}
          </p>
        </div>

        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={onNavigateToCongestion}
          className="flex items-center space-x-2 px-4 py-2 rounded-xs bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold transition-all shadow-xs self-start md:self-auto cursor-pointer"
        >
          <Radio className="w-3.5 h-3.5 animate-pulse" />
          <span>{t.liveCongestionMonitor}</span>
        </motion.button>
      </motion.div>

      <div className="sticky top-[var(--app-header-height)] z-20 bg-white/95 backdrop-blur border border-slate-200 rounded-xs shadow-xs p-2.5 space-y-2">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="classes-search-input"
              type="text"
              placeholder={t.classesSearchPlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-9 py-1.5 rounded-xs border border-slate-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label={language === 'en' ? 'Clear search' : '検索をクリア'}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`relative shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-xs border text-xs font-bold transition-colors cursor-pointer ${
              showFilters
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{language === 'en' ? 'Filters' : '絞り込み'}</span>
            {activeFilterCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-emerald-600 text-white text-[10px] font-black px-1.5 rounded-full">
                {activeFilterCount}
              </span>
            )}
          </button>

          <div className="shrink-0 flex items-center bg-slate-100 p-0.5 rounded-xs border border-slate-200">
            <button
              onClick={() => setViewMode('compact')}
              className={`p-1.5 rounded-xs transition-colors cursor-pointer ${
                viewMode === 'compact' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
              }`}
              title={language === 'en' ? 'Compact list' : '一覧表示'}
            >
              <List className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setViewMode('poster')}
              className={`p-1.5 rounded-xs transition-colors cursor-pointer ${
                viewMode === 'poster' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
              }`}
              title={language === 'en' ? 'Poster grid' : 'ポスター表示'}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-slate-500 px-0.5">
          <span>
            {t.matchingProjects}: {filteredProjects.length} / {t.totalProjects}: {safeProjects.length}
          </span>
          {activeFilterCount > 0 && (
            <button onClick={resetFilters} className="text-emerald-600 hover:text-emerald-800 cursor-pointer shrink-0">
              {t.clearFilter}
            </button>
          )}
        </div>
      </div>

      {showFilters && (
      <div className="p-4 sm:p-5 rounded-xs bg-white border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3">
            <div className="w-full sm:w-auto">
              <select
                id="sort-select"
                value={sortBy}
                onChange={(e: any) => setSortBy(e.target.value)}
                className="w-full sm:w-auto px-3 py-2 rounded-xs border border-slate-200 text-xs font-medium text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
              >
                <option value="default">{t.sortByDefault}</option>
                <option value="waitTime">{t.sortByWaitTime}</option>
                <option value="title">{t.sortByTitle}</option>
              </select>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                onClick={() => setOnlyOnlineTickets(!onlyOnlineTickets)}
                className={`flex-1 sm:flex-initial flex items-center justify-center space-x-1.5 px-3 py-2 rounded-xs text-xs font-medium border transition-colors cursor-pointer ${
                  onlyOnlineTickets
                    ? 'bg-purple-50 border-purple-300 text-purple-900 font-bold'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Ticket className={`w-3.5 h-3.5 ${onlyOnlineTickets ? 'text-purple-600' : 'text-slate-400'}`} />
                <span>{t.onlineTicketsOnly}</span>
              </button>

              <button
                onClick={() => setOnlyBookmarks(!onlyBookmarks)}
                className={`flex-1 sm:flex-initial flex items-center justify-center space-x-1.5 px-3 py-2 rounded-xs text-xs font-medium border transition-colors cursor-pointer ${
                  onlyBookmarks
                    ? 'bg-amber-50 border-amber-300 text-amber-900 font-bold'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Bookmark className={`w-3.5 h-3.5 ${onlyBookmarks ? 'fill-amber-500 text-amber-500' : 'text-slate-400'}`} />
                <span>{t.bookmarksOnly}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 space-y-3 text-xs">
          <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-none">
            <span className="font-semibold text-slate-400 shrink-0">{t.gradeLabel}:</span>
            {grades.map((g) => (
              <button
                key={g}
                onClick={() => setSelectedGrade(g)}
                className={`px-3 py-1.5 rounded-xs font-medium transition-colors shrink-0 cursor-pointer ${
                  selectedGrade === g
                    ? 'bg-emerald-900 text-white shadow-2xs font-bold'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {translateGrade(g, language)}
              </button>
            ))}
          </div>

          <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-none">
            <span className="font-semibold text-slate-400 shrink-0">{t.genreLabel}:</span>
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setSelectedCategory(c)}
                className={`px-3 py-1.5 rounded-xs font-medium transition-colors shrink-0 cursor-pointer ${
                  selectedCategory === c
                    ? 'bg-emerald-900 text-white shadow-2xs font-bold'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {translateCategory(c, language)}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center space-x-1.5">
              <span className="font-semibold text-slate-400 shrink-0">{t.buildingLabel}:</span>
              <select
                value={selectedBuilding}
                onChange={(e) => setSelectedBuilding(e.target.value)}
                className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 text-xs font-medium cursor-pointer"
              >
                {buildings.map((b) => (
                  <option key={b} value={b}>
                    {translateBuilding(b, language)}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center space-x-1.5">
              <span className="font-semibold text-slate-400 shrink-0">{t.congestionLabel}:</span>
              <select
                value={selectedCongestion}
                onChange={(e) => setSelectedCongestion(e.target.value)}
                className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 text-xs font-medium cursor-pointer"
              >
                {congestionFilters.map((cf) => (
                  <option key={cf.value} value={cf.value}>
                    {cf.label}
                  </option>
                ))}
              </select>
            </div>

            {(selectedGrade !== 'all' ||
              selectedCategory !== 'all' ||
              selectedBuilding !== 'all' ||
              selectedCongestion !== 'all' ||
              onlyBookmarks ||
              onlyOnlineTickets ||
              searchQuery) && (
              <button
                onClick={() => {
                  setSelectedGrade('all');
                  setSelectedCategory('all');
                  setSelectedBuilding('all');
                  setSelectedCongestion('all');
                  setOnlyBookmarks(false);
                  setOnlyOnlineTickets(false);
                  setSearchQuery('');
                }}
                className="text-emerald-600 hover:text-emerald-800 font-bold ml-auto cursor-pointer"
              >
                {t.clearFilter}
              </button>
            )}
          </div>
        </div>
      </div>
      )}

      <div className="space-y-3">
        {filteredProjects.length === 0 ? (
          <div className="p-12 text-center rounded-xs bg-white border border-slate-200 space-y-3">
            <SlidersHorizontal className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">{t.noProjectsFound}</p>
            <p className="text-xs text-slate-400">{t.tryChangingFilters}</p>
            <button
              onClick={() => {
                setSelectedGrade('all');
                setSelectedCategory('all');
                setSelectedBuilding('all');
                setSelectedCongestion('all');
                setOnlyBookmarks(false);
                setOnlyOnlineTickets(false);
                setSearchQuery('');
              }}
              className="px-4 py-2 rounded-xs bg-emerald-50 text-emerald-700 text-xs font-bold hover:bg-emerald-100 transition-colors cursor-pointer"
            >
              {t.showAllProjects}
            </button>
          </div>
        ) : viewMode === 'poster' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <AnimatePresence>
              {filteredProjects.map((proj, idx) => {
                const isBookmarked = bookmarks.includes(proj.id);
                const isOnlineTicket = onlineTicketClassIds.includes(proj.id) || Boolean(proj.onlineTicketUrl || proj.onlineTicketNote);

                return (
                  <motion.div
                    key={proj.id}
                    id={`class-card-${proj.id}`}
                    layout
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.25, delay: Math.min(idx * 0.03, 0.3) }}
                    whileHover={{ y: -3, transition: { duration: 0.15 } }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => onSelectProject(proj.id)}
                    className="p-5 rounded-xs bg-white border border-slate-200/90 hover:border-emerald-400 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between group relative overflow-hidden"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="bg-emerald-50 text-emerald-900 text-xs font-bold px-2.5 py-1 rounded-xs border border-emerald-100">
                            {proj.classNumber}
                          </span>
                          <span className="text-[11px] text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md font-medium">
                            {proj.rawCategory || translateCategory(proj.category, language)}
                          </span>
                          {(isOnlineTicket || proj.ticketText === 'あり' || proj.congestion?.ticketRequired) && (
                            <span className="bg-purple-100 text-purple-800 text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-0.5 border border-purple-200">
                              <Ticket className="w-3 h-3 text-purple-600" />
                              {language === 'en' ? 'Ticket' : '整理券'}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center space-x-1">
                          <button
                            id={`bookmark-btn-${proj.id}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleBookmark(proj.id);
                            }}
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                              isBookmarked
                                ? 'bg-amber-50 text-amber-600'
                                : 'text-slate-300 hover:text-slate-600 hover:bg-slate-100'
                            }`}
                            title={t.bookmarksOnly}
                          >
                            <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-amber-500 text-amber-500' : ''}`} />
                          </button>
                        </div>
                      </div>

                      <div className="flex gap-3 items-start">
                        {getClassPosterStem(proj) && (
                          <div className="w-16 h-[88px] shrink-0 rounded-xs overflow-hidden bg-slate-100 border border-slate-200 shadow-2xs">
                            <img
                              src={`/classposter/${getClassPosterStem(proj)}.png`}
                              alt={`${proj.classNumber} ポスター`}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                              loading="lazy"
                            />
                          </div>
                        )}
                        <div className="flex-1 min-w-0 space-y-1">
                          <h3 className="text-base font-bold text-slate-900 group-hover:text-emerald-600 transition-colors line-clamp-1">
                            <Furigana text={proj.title} />
                          </h3>
                          <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                            {proj.catchphrase}
                          </p>
                        </div>
                      </div>

                      <div className="pt-1">
                        {renderCongestionBadge(proj.congestion.level, proj.congestion.waitTimeMinutes)}
                      </div>
                    </div>

                    <div className="pt-4 mt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                      <div className="flex items-center space-x-3 text-slate-500">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          <span className="truncate max-w-[150px]">{proj.location}</span>
                        </span>
                      </div>

                      <div className="flex items-center space-x-1 font-bold text-emerald-600 group-hover:translate-x-1 transition-transform">
                        <span>{t.viewDetails}</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        ) : (
          <div className="space-y-5">
            {groupedProjects.map((group) => (
              <div key={group.grade} className="space-y-1.5">
                <div className="flex items-center gap-2 px-1">
                  <span className="text-xs font-black text-slate-900">{translateGrade(group.grade, language)}</span>
                  <span className="text-[11px] font-bold text-slate-500">{group.items.length}{language === 'en' ? '' : '件'}</span>
                  <div className="h-px bg-slate-200 flex-1" />
                </div>
                <div className="bg-white border border-slate-200 rounded-xs overflow-hidden divide-y divide-slate-100">
                  {group.items.map((proj, rowIndex) => {
                    const posterStem = getClassPosterStem(proj);
                    const isBookmarked = bookmarks.includes(proj.id);
                    const needsTicket = onlineTicketClassIds.includes(proj.id) || Boolean(proj.onlineTicketUrl || proj.onlineTicketNote) || proj.ticketText === 'あり' || proj.congestion?.ticketRequired;

                    return (
                      <motion.div
                        key={proj.id}
                        id={`class-card-${proj.id}`}
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.24, delay: Math.min(rowIndex * 0.018, 0.18), ease: [0.16, 1, 0.3, 1] }}
                        whileTap={{ scale: 0.995 }}
                        onClick={() => onSelectProject(proj.id)}
                        className="flex items-center gap-2.5 px-2.5 py-2 active:bg-emerald-50/60 hover:bg-emerald-50/40 cursor-pointer group transition-colors"
                      >
                        {posterStem && (
                          <img
                            src={`/classposter/${posterStem}.png`}
                            alt=""
                            loading="lazy"
                            className="w-9 h-12 shrink-0 rounded-xs object-cover border border-slate-200 bg-slate-100"
                          />
                        )}

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="shrink-0 text-[10px] font-black text-emerald-900 bg-emerald-50 border border-emerald-100 px-1.5 py-0.5 rounded-xs">
                              {proj.classNumber}
                            </span>
                            <h3 className="text-sm font-bold text-slate-900 truncate group-hover:text-emerald-700">
                              <Furigana text={proj.title} />
                            </h3>
                            {needsTicket && <Ticket className="w-3 h-3 text-purple-600 shrink-0" />}
                          </div>
                          <p className="text-[11px] text-slate-500 truncate mt-0.5">
                            {proj.catchphrase}
                          </p>
                        </div>

                        <div className="hidden sm:flex items-center gap-1 shrink-0 text-[11px] text-slate-500 max-w-[150px]">
                          <MapPin className="w-3 h-3 shrink-0 text-slate-400" />
                          <span className="truncate">{proj.location}</span>
                        </div>

                        <span className="hidden lg:inline-block shrink-0 text-[10px] font-bold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded-xs">
                          {proj.rawCategory || translateCategory(proj.category, language)}
                        </span>

                        <div className="shrink-0 hidden md:block">
                          {renderCongestionBadge(proj.congestion.level, proj.congestion.waitTimeMinutes)}
                        </div>

                        <span className={`md:hidden inline-flex shrink-0 items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${mobileTone(proj.congestion.level)}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${mobileDot(proj.congestion.level)}`} />
                          {proj.congestion.level === 'closed'
                            ? t.statusClosed
                            : proj.congestion.level === 'ticket'
                              ? (language === 'en' ? 'Ticket' : '整理券')
                              : `${proj.congestion.waitTimeMinutes}${t.minutes}`}
                        </span>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleBookmark(proj.id);
                          }}
                          className={`shrink-0 p-1 rounded transition-colors cursor-pointer ${
                            isBookmarked ? 'text-amber-500' : 'text-slate-300 hover:text-slate-500'
                          }`}
                          title={t.bookmarksOnly}
                        >
                          <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-amber-500' : ''}`} />
                        </button>

                        <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
