import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  FileSpreadsheet,
  ExternalLink,
  ShieldCheck,
  Lock,
  Info,
  Smartphone,
  Calendar,
  Briefcase,
  Copy,
  Check,
  LogOut,
  Loader2,
  AlertCircle,
  KeyRound
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useI18n } from '../utils/i18n';
import {
  StudentConfig,
  StudentSession,
  fetchStudentConfig,
  fetchStudentSession,
  loginStudent,
  logoutStudent,
} from '../utils/studentAuth';

interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleAccountsId {
  initialize: (options: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
    auto_select?: boolean;
    cancel_on_tap_outside?: boolean;
  }) => void;
  renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void;
  disableAutoSelect: () => void;
}

interface GoogleGlobal {
  accounts?: { id?: GoogleAccountsId };
}

const getGoogle = (): GoogleGlobal | undefined =>
  (window as unknown as { google?: GoogleGlobal }).google;

export const StudentInfoSection: React.FC = () => {
  const { language } = useI18n();
  const [config, setConfig] = useState<StudentConfig | null>(null);
  const [session, setSession] = useState<StudentSession | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [copied, setCopied] = useState(false);
  const buttonRef = useRef<HTMLDivElement | null>(null);

  const isEnglish = language === 'en';
  const sheetUrl = session?.sheetUrl || '';
  const allowedDomain = config?.domains?.[0] || 'stu.seikyo.ed.jp';

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchStudentConfig(), fetchStudentSession()]).then(([nextConfig, nextSession]) => {
      if (cancelled) return;
      setConfig(nextConfig);
      setSession(nextSession);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleCredential = useCallback(
    async (response: GoogleCredentialResponse) => {
      if (!response?.credential) return;
      setIsSigningIn(true);
      setError(null);
      const result = await loginStudent(response.credential);
      setIsSigningIn(false);
      if (result.success) {
        setSession({ authenticated: true, email: result.email, sheetUrl: result.sheetUrl });
        return;
      }
      setError(
        isEnglish
          ? `Sign-in failed. Use your @${allowedDomain} Google account.`
          : `ログインできませんでした。@${allowedDomain} のGoogleアカウントでお試しください。`
      );
    },
    [allowedDomain, isEnglish]
  );

  useEffect(() => {
    if (!config?.enabled || !config.clientId || session?.authenticated) return;

    let disposed = false;
    let pollTimer = 0;
    let stopTimer = 0;

    const mountButton = () => {
      if (disposed) return true;
      const googleId = getGoogle()?.accounts?.id;
      const container = buttonRef.current;
      if (!googleId || !container) return false;

      googleId.initialize({
        client_id: config.clientId as string,
        callback: handleCredential,
        auto_select: false,
        cancel_on_tap_outside: true,
      });
      container.replaceChildren();
      googleId.renderButton(container, {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        text: 'signin_with',
        shape: 'pill',
        logo_alignment: 'left',
        locale: isEnglish ? 'en' : 'ja',
        width: Math.min(300, Math.max(200, window.innerWidth - 104)),
      });
      return true;
    };

    if (!mountButton()) {
      pollTimer = window.setInterval(() => {
        if (mountButton()) {
          window.clearInterval(pollTimer);
        }
      }, 350);
      stopTimer = window.setTimeout(() => window.clearInterval(pollTimer), 10000);
    }

    return () => {
      disposed = true;
      window.clearInterval(pollTimer);
      window.clearTimeout(stopTimer);
    };
  }, [config, session?.authenticated, handleCredential, isEnglish]);

  const handleLogout = async () => {
    await logoutStudent();
    getGoogle()?.accounts?.id?.disableAutoSelect();
    setSession({ authenticated: false });
    setCopied(false);
  };

  const handleCopy = async () => {
    if (!sheetUrl || !navigator.clipboard) return;
    await navigator.clipboard.writeText(sheetUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const isLoading = !config || !session;
  const isUnlocked = Boolean(session?.authenticated);

  const renderLoading = () => (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="h-3 w-24 animate-pulse rounded-full bg-slate-100" />
      <div className="h-5 w-48 animate-pulse rounded-full bg-slate-100" />
      <div className="h-3 w-full animate-pulse rounded-full bg-slate-100" />
      <div className="h-10 w-40 animate-pulse rounded-full bg-slate-100" />
    </div>
  );

  const renderLocked = () => (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-slate-600">
        <Lock className="h-3 w-3 text-emerald-700" />
        STUDENT ONLY
      </span>

      <h2 className="mt-3 text-lg font-black tracking-tight text-slate-900 sm:text-xl">
        {isEnglish ? 'Student portal' : '生徒専用ページ'}
      </h2>
      <p className="mt-1.5 text-[12.5px] leading-relaxed text-slate-600 sm:text-[13px]">
        {isEnglish
          ? 'Internal rules, preparation timeline and day-of operations are shared with Seikyo students only. Sign in with your school Google account to continue.'
          : '校内の携帯電話ルール・前日準備・当日の進行は、清教学園の生徒限定で公開しています。学校のGoogleアカウントでログインしてください。'}
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-slate-500">
        <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-1">
          <ShieldCheck className="h-3 w-3 text-emerald-700" />
          @{allowedDomain}
        </span>
        <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-1">
          <KeyRound className="h-3 w-3 text-slate-500" />
          {isEnglish ? 'Google sign-in' : 'Googleログイン'}
        </span>
      </div>

      <div className="mt-4 flex min-h-[46px] items-center">
        <div ref={buttonRef} className="flex justify-start" />
        {isSigningIn && (
          <span className="ml-2 inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            {isEnglish ? 'Verifying...' : '確認中...'}
          </span>
        )}
      </div>

      <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-500">
        <Info className="mt-0.5 h-3 w-3 shrink-0 text-slate-400" />
        <span>
          {isEnglish
            ? 'Only school accounts can open the page. Your password is never shared with this site.'
            : '学校のアカウント以外ではログインできません。パスワードをこのサイトが受け取ることはありません。'}
        </span>
      </p>

      <AnimatePresence>
        {error && (
          <motion.p
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-3 flex items-start gap-1.5 rounded-xl bg-rose-50 px-3 py-2 text-[11.5px] font-semibold leading-relaxed text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{error}</span>
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );

  const renderUnavailable = () => (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-center shadow-sm sm:p-7">
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-500">
        <Lock className="h-5 w-5" />
      </div>
      <h2 className="mt-3 text-base font-black text-slate-900">
        {isEnglish ? 'Student portal is being prepared' : '生徒専用ページは準備中です'}
      </h2>
      <p className="mx-auto mt-1.5 max-w-md text-[12px] leading-relaxed text-slate-600">
        {isEnglish
          ? `Once Google sign-in is configured, students can open this page with their @${allowedDomain} account.`
          : `Googleログインの設定が完了すると、@${allowedDomain} のアカウントで閲覧できるようになります。`}
      </p>
      {import.meta.env.DEV && (
        <p className="mx-auto mt-3 max-w-md rounded-lg bg-slate-50 px-3 py-2 font-mono text-[10px] leading-relaxed text-slate-500">
          GOOGLE_CLIENT_ID / STUDENT_SESSION_SECRET
        </p>
      )}
    </div>
  );

  const renderUnlocked = () => (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-100 bg-emerald-50/70 px-4 py-2.5">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-900">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
          {isEnglish ? 'Signed in as student' : '生徒アカウントでログイン中'}
        </span>
        <div className="flex items-center gap-2">
          <span className="max-w-[190px] truncate rounded-full bg-white px-2 py-0.5 font-mono text-[10px] text-slate-600 sm:max-w-none">
            {session?.email}
          </span>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-white px-2 py-1 text-[10px] font-bold text-emerald-900 transition-colors hover:bg-emerald-100/60 active:scale-95"
          >
            <LogOut className="h-3 w-3" />
            {isEnglish ? 'Sign out' : 'ログアウト'}
          </button>
        </div>
      </div>

      <div className="space-y-4 p-4 sm:p-6">
        <div>
          <h2 className="flex items-start gap-2 text-base font-black leading-snug tracking-tight text-slate-900 sm:text-lg">
            <FileSpreadsheet className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
            <span>
              {isEnglish
                ? 'Internal operations, schedule and rules'
                : '生徒専用 連絡・日程・ルール共有シート'}
            </span>
          </h2>
          <p className="mt-1.5 text-[12px] leading-relaxed text-slate-600">
            {isEnglish
              ? 'Mobile phone rules, preparation timeline, day-of operations and storage areas are kept in the school spreadsheet.'
              : '校内の携帯電話使用ルール、前日準備、当日の全行程、荷物置場などをまとめたスプレッドシートです。'}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
          <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-2.5 py-2 text-[11px] font-semibold text-slate-700">
            <Smartphone className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
            {isEnglish ? 'Phone rules' : '校内携帯ルール'}
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-2.5 py-2 text-[11px] font-semibold text-slate-700">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-blue-600" />
            {isEnglish ? 'Preparation & day-of' : '準備・当日進行'}
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-2.5 py-2 text-[11px] font-semibold text-slate-700">
            <Briefcase className="h-3.5 w-3.5 shrink-0 text-amber-600" />
            {isEnglish ? 'Storage & office' : '荷物置場・生活部'}
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <a
            href={sheetUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-800 px-4 py-3 text-[12.5px] font-bold text-white transition-colors hover:bg-emerald-900 active:scale-[0.99]"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-200" />
            <span>{isEnglish ? 'Open the spreadsheet' : 'スプレッドシートを開く'}</span>
            <ExternalLink className="h-3.5 w-3.5 text-emerald-200" />
          </a>
          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-[12px] font-semibold text-slate-700 transition-colors hover:bg-slate-50 active:scale-[0.99]"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5 text-slate-500" />}
            <span>{copied ? (isEnglish ? 'Copied' : 'コピーしました') : isEnglish ? 'Copy link' : 'URLをコピー'}</span>
          </button>
        </div>

        <p className="flex items-start gap-1.5 border-t border-slate-100 pt-3 text-[11px] leading-relaxed text-slate-500">
          <Info className="mt-0.5 h-3 w-3 shrink-0 text-slate-400" />
          <span>
            {isEnglish
              ? 'If the sheet asks for permission, make sure the browser is signed in with your school account.'
              : '閲覧権限エラーが出る場合は、ブラウザで学校のアカウントに切り替えてから開いてください。'}
          </span>
        </p>
      </div>
    </motion.div>
  );

  return (
    <section id="student-portal-section" className="border-b border-slate-200 bg-slate-50 py-8 sm:py-10">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        {isLoading ? renderLoading() : !config?.enabled ? renderUnavailable() : isUnlocked ? renderUnlocked() : renderLocked()}
      </div>
    </section>
  );
};
