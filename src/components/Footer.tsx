import React from 'react';
import { ChevronUp } from 'lucide-react';
import { AppDataState } from '../types';
import { LogoBadge } from './LogoBadge';
import { useI18n } from '../utils/i18n';

interface FooterProps {
  appData?: AppDataState;
  onNavigate?: (page: string) => void;
  onOpenToc?: () => void;
}

export const Footer: React.FC<FooterProps> = ({ appData }) => {
  const { language } = useI18n();

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-slate-950 text-slate-400 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-3 text-[11px]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <LogoBadge className="w-8 h-8 shrink-0" size={32} />
            <div className="min-w-0">
              <p className="text-xs font-bold text-white truncate">
                {appData?.festivalTitle || '2026 清教学園 中高合同文化祭 SG fes'}
              </p>
              <p className="text-slate-500">
                {language === 'en' ? 'If you find a bug, contact the Core HQ' : '不具合バグが発生した場合はコア本部まで'}
              </p>
            </div>
          </div>

          <button
            onClick={scrollToTop}
            className="self-start sm:self-auto flex items-center gap-1 text-slate-400 hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <span>{language === 'en' ? 'Back to top' : 'ページ上部へ戻る'}</span>
            <ChevronUp className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="pt-2 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-[10px] text-slate-500">
          <p className="font-mono uppercase tracking-widest">
            SYSTEM PRODUCED BY 2026年コアメンバー
          </p>
          <p>© 2026 Seikyo Gakuen Culture Festival</p>
        </div>
      </div>
    </footer>
  );
};
