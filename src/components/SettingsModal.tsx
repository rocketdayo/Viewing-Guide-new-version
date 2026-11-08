import React, { useEffect } from 'react';
import {
  X,
  Clock,
  Type,
  Moon,
  Sun,
  Monitor,
  Sparkles,
  Languages,
  RotateCcw,
  Check,
  BookOpen,
  Contrast,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { motion, AnimatePresence, useDragControls } from 'motion/react';
import { useI18n } from '../utils/i18n';
import {
  useSettings,
  updateSettings,
  resetSettings,
  formatTimeText,
  type FontSize,
  type MotionMode,
  type ContrastMode,
  type ThemeMode,
  type TimeFormat,
} from '../utils/settings';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface Option<T extends string> {
  value: T;
  label: string;
  icon?: LucideIcon;
}

interface RowProps {
  icon: LucideIcon;
  title: string;
  children: React.ReactNode;
}

const Row: React.FC<RowProps> = ({ icon: Icon, title, children }) => (
  <div className="flex flex-col gap-2 border-b border-slate-100 px-4 py-3.5 last:border-b-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
    <div className="flex items-center gap-2 text-slate-700">
      <Icon className="h-4 w-4 shrink-0 text-emerald-700" strokeWidth={1.9} />
      <span className="text-[13px] font-bold">{title}</span>
    </div>
    <div className="shrink-0">{children}</div>
  </div>
);

function Segmented<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
}: {
  options: Option<T>[];
  value: T;
  onChange: (next: T) => void;
  ariaLabel: string;
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="flex w-full flex-wrap gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 sm:w-auto"
    >
      {options.map((option) => {
        const Icon = option.icon;
        const isActive = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            aria-pressed={isActive}
            className={`flex min-w-0 flex-1 items-center justify-center gap-1 rounded-lg px-2.5 py-1.5 text-[11.5px] font-bold transition-colors sm:flex-none ${
              isActive
                ? 'bg-white text-slate-900 shadow-2xs ring-1 ring-slate-200'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            {isActive ? <Check className="h-3 w-3 text-emerald-600" /> : Icon ? <Icon className="h-3.5 w-3.5" /> : null}
            <span className="truncate">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const { language, setLanguage, t } = useI18n();
  const settings = useSettings();
  const dragControls = useDragControls();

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

  const locale = language === 'en' ? 'en-US' : 'ja-JP';

  const timeOptions: Option<TimeFormat>[] = [
    { value: '24h', label: t.settingsTime24 },
    { value: '12h', label: t.settingsTime12 },
  ];

  const fontOptions: Option<FontSize>[] = [
    { value: 'small', label: t.settingsSizeSmall },
    { value: 'medium', label: t.settingsSizeMedium },
    { value: 'large', label: t.settingsSizeLarge },
  ];

  const themeOptions: Option<ThemeMode>[] = [
    { value: 'light', label: t.settingsThemeLight, icon: Sun },
    { value: 'dark', label: t.settingsThemeDark, icon: Moon },
    { value: 'system', label: t.settingsThemeSystem, icon: Monitor },
  ];

  const motionOptions: Option<MotionMode>[] = [
    { value: 'full', label: t.settingsMotionFull, icon: Sparkles },
    { value: 'reduced', label: t.settingsMotionReduced },
  ];

  const furiganaOptions: Option<'on' | 'off'>[] = [
    { value: 'on', label: t.settingsFuriganaOn },
    { value: 'off', label: t.settingsFuriganaOff },
  ];

  const contrastOptions: Option<ContrastMode>[] = [
    { value: 'normal', label: t.settingsContrastNormal },
    { value: 'high', label: t.settingsContrastHigh },
  ];

  const fontPreviewClass =
    settings.fontSize === 'small' ? 'text-[12px]' : settings.fontSize === 'large' ? 'text-[16px]' : 'text-[14px]';

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[60]">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="absolute inset-0 bg-slate-950/50 backdrop-blur-[2px]"
            onClick={onClose}
            aria-label={t.close}
          />

          <div
            className="absolute inset-0 flex items-end justify-center sm:items-center sm:p-6"
            onClick={(e) => {
              if (e.target === e.currentTarget) onClose();
            }}
          >
            <motion.div
              initial={{ y: '100%', opacity: 0.6 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: '100%', opacity: 0.4 }}
              transition={{ type: 'spring', stiffness: 320, damping: 34, mass: 0.85 }}
              drag="y"
              dragListener={false}
              dragControls={dragControls}
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.3 }}
              onDragEnd={(_, info) => {
                if (info.offset.y > 110 || info.velocity.y > 620) onClose();
              }}
              className="relative flex max-h-[88vh] w-full flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white shadow-2xl sm:max-w-lg sm:rounded-2xl"
              role="dialog"
              aria-modal="true"
              aria-label={t.settingsTitle}
            >
              <div
                onPointerDown={(e) => dragControls.start(e)}
                className="shrink-0 touch-none select-none border-b border-slate-100 sm:cursor-default"
              >
                <div className="mx-auto mt-2 h-1 w-9 rounded-full bg-slate-300 sm:hidden" />
                <div className="flex items-start justify-between gap-3 px-4 pb-3 pt-2.5">
                <div className="min-w-0">
                  <h2 className="font-serif text-base font-bold text-slate-900">{t.settingsTitle}</h2>
                  <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
                    <Monitor className="h-3 w-3 text-slate-400" />
                    {t.settingsSubtitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={t.close}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition-colors hover:bg-slate-100 active:scale-95"
                >
                  <X className="h-4 w-4" />
                </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto overscroll-contain">
                <Row icon={Languages} title={t.settingsLanguage}>
                  <Segmented
                    ariaLabel={t.settingsLanguage}
                    value={language}
                    onChange={(next) => setLanguage(next)}
                    options={[
                      { value: 'ja', label: '日本語' },
                      { value: 'en', label: 'English' },
                    ]}
                  />
                </Row>

                <Row icon={Clock} title={t.settingsTimeFormat}>
                  <div className="flex flex-col items-stretch gap-1.5 sm:items-end">
                    <Segmented
                      ariaLabel={t.settingsTimeFormat}
                      value={settings.timeFormat}
                      onChange={(next) => updateSettings({ timeFormat: next })}
                      options={timeOptions}
                    />
                    <span className="font-mono text-[11px] font-bold text-slate-500">
                      {formatTimeText('14:30', settings.timeFormat, locale)}
                    </span>
                  </div>
                </Row>

                <Row icon={Type} title={t.settingsTextSize}>
                  <div className="flex flex-col items-stretch gap-1.5 sm:items-end">
                    <Segmented
                      ariaLabel={t.settingsTextSize}
                      value={settings.fontSize}
                      onChange={(next) => updateSettings({ fontSize: next })}
                      options={fontOptions}
                    />
                    <span className={`font-bold text-slate-500 ${fontPreviewClass}`}>SGfes 2026</span>
                  </div>
                </Row>

                <Row icon={settings.theme === 'dark' ? Moon : Sun} title={t.settingsTheme}>
                  <Segmented
                    ariaLabel={t.settingsTheme}
                    value={settings.theme}
                    onChange={(next) => updateSettings({ theme: next })}
                    options={themeOptions}
                  />
                </Row>

                <Row icon={Sparkles} title={t.settingsMotion}>
                  <Segmented
                    ariaLabel={t.settingsMotion}
                    value={settings.motion}
                    onChange={(next) => updateSettings({ motion: next })}
                    options={motionOptions}
                  />
                </Row>

                <Row icon={BookOpen} title={t.settingsFurigana}>
                  <div className="flex flex-col items-stretch gap-1.5 sm:items-end">
                    <Segmented
                      ariaLabel={t.settingsFurigana}
                      value={settings.furigana ? 'on' : 'off'}
                      onChange={(next) => updateSettings({ furigana: next === 'on' })}
                      options={furiganaOptions}
                    />
                    <span className="text-[12px] font-bold text-slate-500">
                      {settings.furigana ? (
                        <ruby>
                          合唱部
                          <rt>がっしょうぶ</rt>
                        </ruby>
                      ) : (
                        '合唱部'
                      )}
                    </span>
                  </div>
                </Row>

                <Row icon={Contrast} title={t.settingsContrast}>
                  <Segmented
                    ariaLabel={t.settingsContrast}
                    value={settings.contrast}
                    onChange={(next) => updateSettings({ contrast: next })}
                    options={contrastOptions}
                  />
                </Row>
              </div>

              <div className="flex shrink-0 items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/60 px-4 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
                <button
                  type="button"
                  onClick={() => resetSettings()}
                  className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-600 transition-colors hover:bg-slate-100 active:scale-95"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-slate-500" />
                  <span>{t.settingsReset}</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg bg-slate-900 px-4 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-slate-800 active:scale-95"
                >
                  {t.close}
                </button>
              </div>
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
};
