import React from 'react';
import { Home, Calendar, Layers, MapPin, HelpCircle } from 'lucide-react';
import { motion } from 'motion/react';
import { useI18n } from '../utils/i18n';

interface BottomNavProps {
  currentPage: string;
  setCurrentPage: (page: string) => void;
  bookmarksCount?: number;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  currentPage,
  setCurrentPage,
}) => {
  const { language, t } = useI18n();

  const navItems = [
    { id: 'home', label: t.navHome, icon: Home },
    { id: 'schedule', label: t.navSchedule, icon: Calendar },
    { id: 'classes', label: t.navClasses, icon: Layers },
    { id: 'map', label: t.navMap, icon: MapPin },
    { id: 'faq', label: language === 'en' ? 'Q&A' : 'Q＆A', icon: HelpCircle },
  ];

  return (
    <nav className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-lg border-t border-slate-200/90 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] px-1.5 pt-1 pb-[max(0.375rem,env(safe-area-inset-bottom))]">
      <div className="flex items-center justify-around">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentPage === item.id;
          return (
            <button
              key={item.id}
              id={`bottom-nav-${item.id}`}
              onClick={() => {
                setCurrentPage(item.id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              aria-label={item.label}
              aria-current={isActive ? 'page' : undefined}
              className="relative flex min-h-[46px] min-w-0 flex-1 flex-col items-center justify-center rounded-lg px-1 py-1 transition-all cursor-pointer"
            >
              <div className="relative">
                <Icon
                  className={`w-5 h-5 transition-transform duration-200 ${
                    isActive
                      ? 'text-emerald-900 scale-110'
                      : 'text-slate-400'
                  }`}
                />
              </div>
              <span
                className={`text-[10px] mt-0.5 max-w-full truncate font-bold tracking-tight transition-colors ${
                  isActive
                    ? 'text-emerald-900'
                    : 'text-slate-400'
                }`}
              >
                {item.label}
              </span>
              {isActive && (
                <motion.div
                  layoutId="bottomNavIndicator"
                  className="absolute -top-1 w-6 h-0.5 rounded-full bg-emerald-600"
                  transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
