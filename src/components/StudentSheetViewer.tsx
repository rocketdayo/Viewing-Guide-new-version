import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  FileSpreadsheet,
  Info,
  Loader2,
  RefreshCw,
  Search,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useI18n } from '../utils/i18n';
import { formatClockTime, useSettings } from '../utils/settings';
import {
  SheetBlock,
  StudentSheetPayload,
  StudentSheetStatus,
  buildSheetBlocks,
  fetchStudentSheet,
} from '../utils/studentSheet';

interface StudentSheetViewerProps {
  sheetUrl: string;
}

interface SheetSection {
  title: string;
  blocks: SheetBlock[];
}

interface SheetMatch {
  section: string;
  header: string[];
  cells: string[];
}

interface SheetTableProps {
  header: string[];
  rows: string[][];
  columnLabel: (index: number) => string;
}

const isUrl = (value: string) => /^https?:\/\/\S+$/i.test(value.trim());

const SheetCellValue: React.FC<{ value: string }> = ({ value }) => {
  if (isUrl(value)) {
    return (
      <a
        href={value.trim()}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 break-all font-semibold text-emerald-800 underline decoration-emerald-300 underline-offset-2 hover:text-emerald-900"
      >
        {value.trim()}
        <ArrowUpRight className="h-3 w-3 shrink-0" />
      </a>
    );
  }
  return <>{value}</>;
};

const SheetTable: React.FC<SheetTableProps> = ({ header, rows, columnLabel }) => {
  const useDefinitionList = rows.every((row) => row.length <= 2) && header.length <= 2;

  if (useDefinitionList) {
    return (
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {rows.map((row, rowIndex) => (
          <div
            key={rowIndex}
            className="flex flex-col gap-0.5 border-b border-slate-100 px-3 py-2.5 last:border-b-0 sm:flex-row sm:gap-3"
          >
            <span className="shrink-0 text-[11px] font-bold text-slate-500 sm:w-[34%] sm:pt-[1px]">
              {row[0] || '—'}
            </span>
            <span className="min-w-0 whitespace-pre-line break-words text-[12.5px] leading-relaxed text-slate-800">
              <SheetCellValue value={row.slice(1).join('\n')} />
            </span>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {rows.map((row, rowIndex) => {
        const rest = row.slice(1);
        return (
          <div key={rowIndex} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5">
            <p className="text-[13px] font-bold leading-snug text-slate-900">{row[0] || '—'}</p>
            {rest.length > 0 && (
              <div className="mt-1.5 space-y-1">
                {rest.map((cell, cellIndex) =>
                  cell ? (
                    <div key={cellIndex} className="flex gap-2">
                      <span className="w-[62px] shrink-0 pt-[2px] text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400">
                        {header[cellIndex + 1] || columnLabel(cellIndex + 1)}
                      </span>
                      <span className="min-w-0 flex-1 whitespace-pre-line break-words text-[12px] leading-relaxed text-slate-700">
                        <SheetCellValue value={cell} />
                      </span>
                    </div>
                  ) : null
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export const StudentSheetViewer: React.FC<StudentSheetViewerProps> = ({ sheetUrl }) => {
  const { language } = useI18n();
  const settings = useSettings();
  const isEnglish = language === 'en';
  const locale = isEnglish ? 'en-US' : 'ja-JP';

  const [status, setStatus] = useState<StudentSheetStatus>('ok');
  const [payload, setPayload] = useState<StudentSheetPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(0);
  const [query, setQuery] = useState('');
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const current = requestId.current + 1;
    requestId.current = current;
    setLoading(true);
    const result = await fetchStudentSheet();
    if (requestId.current !== current) return;
    setStatus(result.status);
    setPayload(result.payload || null);
    setActiveTab(0);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const sheets = payload?.sheets || [];
  const activeSheet = sheets[Math.min(activeTab, Math.max(sheets.length - 1, 0))];
  const rows = activeSheet?.rows || [];

  const sections = useMemo<SheetSection[]>(() => {
    const blocks = activeSheet?.blocks ?? buildSheetBlocks(rows);
    const list: SheetSection[] = [];
    let current: SheetSection = { title: '', blocks: [] };
    for (const block of blocks) {
      if (block.kind === 'heading') {
        if (current.title || current.blocks.length > 0) list.push(current);
        current = { title: block.text, blocks: [] };
        continue;
      }
      current.blocks.push(block);
    }
    if (current.title || current.blocks.length > 0) list.push(current);
    return list;
  }, [rows, activeSheet]);

  const totalRows = useMemo(
    () => sections.reduce((sum, section) => sum + section.blocks.reduce((inner, block) => inner + (block.kind === 'table' ? block.rows.length : 0), 0), 0),
    [sections]
  );

  const columnLabel = useCallback(
    (index: number) => (isEnglish ? `Column ${index + 1}` : `列${index + 1}`),
    [isEnglish]
  );

  const matches = useMemo<SheetMatch[]>(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return [];
    const found: SheetMatch[] = [];
    for (const section of sections) {
      for (const block of section.blocks) {
        if (block.kind !== 'table') continue;
        for (const row of block.rows) {
          if (row.some((cell) => cell.toLowerCase().includes(needle))) {
            found.push({ section: section.title, header: block.header, cells: row });
            if (found.length >= 60) return found;
          }
        }
      }
    }
    return found;
  }, [query, sections]);

  const fetchedLabel = useMemo(() => {
    if (!payload?.fetchedAt) return '';
    const date = new Date(payload.fetchedAt);
    if (Number.isNaN(date.getTime())) return '';
    return formatClockTime(date, settings.timeFormat, locale);
  }, [payload?.fetchedAt, locale, settings.timeFormat]);

  const jumpTo = (index: number) => {
    const target = document.getElementById(`student-sheet-section-${index}`);
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const renderFallback = () => {
    const isUnconfigured = status === 'unconfigured';
    const isUnauthorized = status === 'unauthorized';
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-4 py-5 text-center">
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-white text-slate-400 shadow-sm">
          {isUnauthorized ? <AlertCircle className="h-5 w-5 text-amber-500" /> : <Info className="h-5 w-5" />}
        </div>
        <p className="mt-2.5 text-[12.5px] font-bold text-slate-800">
          {isUnauthorized
            ? isEnglish
              ? 'Your session expired'
              : 'ログインの有効期限が切れました'
            : isUnconfigured
              ? isEnglish
                ? 'In-page view is not available yet'
                : 'サイト内表示は準備中です'
              : isEnglish
                ? 'Could not load the sheet'
                : 'シートを読み込めませんでした'}
        </p>
        <p className="mx-auto mt-1 max-w-sm text-[11.5px] leading-relaxed text-slate-500">
          {isUnauthorized
            ? isEnglish
              ? 'Reload the page and sign in again with your school account.'
              : 'ページを再読み込みして、もう一度学校のアカウントでログインしてください。'
            : isUnconfigured
              ? isEnglish
                ? 'Open the spreadsheet below for now.'
                : 'いまは下のボタンからスプレッドシートを開いてください。'
              : isEnglish
                ? 'The spreadsheet could not be reached. Try again in a moment.'
                : 'スプレッドシートに接続できませんでした。少し時間をおいて再度お試しください。'}
        </p>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          {!isUnauthorized && (
            <button
              type="button"
              onClick={() => void load()}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-700 transition-colors hover:bg-slate-100 active:scale-95"
            >
              <RefreshCw className="h-3 w-3" />
              {isEnglish ? 'Retry' : '再読み込み'}
            </button>
          )}
          <a
            href={sheetUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-slate-800 px-3 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-slate-900 active:scale-95"
          >
            <FileSpreadsheet className="h-3 w-3" />
            {isEnglish ? 'Open spreadsheet' : 'スプレッドシートを開く'}
            <ArrowUpRight className="h-3 w-3" />
          </a>
        </div>
      </div>
    );
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/80 px-3 py-2.5 sm:px-4">
        <div className="flex min-w-0 items-center gap-2">
          <FileSpreadsheet className="h-4 w-4 shrink-0 text-emerald-700" />
          <p className="truncate text-[12.5px] font-bold text-slate-800">
            {isEnglish ? 'Shared sheet' : '共有シート'}
          </p>
          {fetchedLabel && (
            <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-500">
              {isEnglish ? `Updated ${fetchedLabel}` : `${fetchedLabel} 更新`}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[10.5px] font-bold text-slate-600 transition-colors hover:bg-slate-100 active:scale-95 disabled:opacity-50"
        >
          <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
          {isEnglish ? 'Reload' : '再取得'}
        </button>
      </div>

      {loading && !payload && (
        <div className="space-y-2 p-3 sm:p-4">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="animate-pulse rounded-xl bg-slate-100 p-3">
              <div className="h-2.5 w-20 rounded-full bg-slate-200" />
              <div className="mt-2 h-2.5 w-full rounded-full bg-slate-200/80" />
              <div className="mt-1.5 h-2.5 w-3/4 rounded-full bg-slate-200/60" />
            </div>
          ))}
        </div>
      )}

      {!loading && status !== 'ok' && <div className="p-3 sm:p-4">{renderFallback()}</div>}

      {status === 'ok' && sheets.length === 0 && !loading && (
        <div className="p-4 text-center text-[12px] font-semibold text-slate-500">
          {isEnglish ? 'The sheet is empty.' : 'シートに内容がありません。'}
        </div>
      )}

      {status === 'ok' && sheets.length > 0 && (
        <>
          {sheets.length > 1 && (
            <div className="flex gap-1.5 overflow-x-auto border-b border-slate-100 px-3 py-2 sm:px-4">
              {sheets.map((sheet, index) => (
                <button
                  key={`${sheet.name}-${index}`}
                  type="button"
                  onClick={() => {
                    setActiveTab(index);
                    setQuery('');
                  }}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-[11.5px] font-bold transition-colors ${
                    index === activeTab
                      ? 'bg-emerald-800 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {sheet.name || (isEnglish ? `Sheet ${index + 1}` : `シート${index + 1}`)}
                </button>
              ))}
            </div>
          )}

          {totalRows >= 6 && (
            <div className="border-b border-slate-100 px-3 py-2 sm:px-4">
              <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 focus-within:border-emerald-300 focus-within:bg-white">
                <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={isEnglish ? 'Search this sheet' : 'このシート内を検索'}
                  className="w-full bg-transparent text-[12px] font-medium text-slate-800 outline-none placeholder:text-slate-400"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="shrink-0 text-[10.5px] font-bold text-slate-400 hover:text-slate-600"
                  >
                    {isEnglish ? 'Clear' : 'クリア'}
                  </button>
                )}
              </label>
            </div>
          )}

          {!query && sections.filter((section) => section.title).length >= 2 && (
            <div className="flex gap-1.5 overflow-x-auto border-b border-slate-100 px-3 py-2 sm:px-4">
              {sections.map((section, index) =>
                section.title ? (
                  <button
                    key={`${section.title}-${index}`}
                    type="button"
                    onClick={() => jumpTo(index)}
                    className="shrink-0 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition-colors hover:border-emerald-300 hover:text-emerald-800 active:scale-95"
                  >
                    {section.title}
                  </button>
                ) : null
              )}
            </div>
          )}

          <div className="px-3 py-3 sm:px-4 sm:py-4">
            {query ? (
              matches.length === 0 ? (
                <p className="py-6 text-center text-[12px] font-semibold text-slate-500">
                  {isEnglish ? 'No matching rows.' : '該当する行がありません。'}
                </p>
              ) : (
                <div className="space-y-2">
                  {matches.map((match, index) => (
                    <div key={index} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5">
                      {match.section && (
                        <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.08em] text-emerald-700">
                          {match.section}
                        </p>
                      )}
                      <p className="text-[12.5px] font-bold leading-snug text-slate-900">{match.cells[0]}</p>
                      <div className="mt-1 space-y-0.5">
                        {match.cells.slice(1).map((cell, cellIndex) =>
                          cell ? (
                            <div key={cellIndex} className="flex gap-2">
                              <span className="w-[64px] shrink-0 pt-[2px] text-[10px] font-bold uppercase tracking-[0.06em] text-slate-400">
                                {match.header[cellIndex + 1] || columnLabel(cellIndex + 1)}
                              </span>
                              <span className="min-w-0 flex-1 whitespace-pre-line break-words text-[12px] leading-relaxed text-slate-700">
                                <SheetCellValue value={cell} />
                              </span>
                            </div>
                          ) : null
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )
            ) : (
              <div className="space-y-4">
                {sections.map((section, sectionIndex) => (
                  <motion.section
                    key={`${section.title}-${sectionIndex}`}
                    id={`student-sheet-section-${sectionIndex}`}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.24, delay: Math.min(sectionIndex * 0.03, 0.18) }}
                    className="scroll-mt-24"
                  >
                    {section.title && (
                      <h3 className="mb-1.5 flex items-center gap-1.5 text-[12.5px] font-black tracking-tight text-slate-900">
                        <span className="h-3 w-[3px] rounded-full bg-emerald-700" />
                        {section.title}
                      </h3>
                    )}
                    <div className="space-y-2">
                      {section.blocks.map((block, blockIndex) =>
                        block.kind === 'table' ? (
                          <SheetTable
                            key={blockIndex}
                            header={block.header}
                            rows={block.rows}
                            columnLabel={columnLabel}
                          />
                        ) : block.kind === 'heading' ? (
                          <p key={blockIndex} className="text-[12.5px] font-bold text-slate-800">
                            {block.text}
                          </p>
                        ) : (
                          <p key={blockIndex} className="whitespace-pre-line text-[12px] leading-relaxed text-slate-600">
                            {block.text}
                          </p>
                        )
                      )}
                    </div>
                  </motion.section>
                ))}
              </div>
            )}
          </div>

          <p className="flex items-start gap-1.5 border-t border-slate-100 px-3 py-2.5 text-[10.5px] leading-relaxed text-slate-500 sm:px-4">
            <Info className="mt-0.5 h-3 w-3 shrink-0 text-slate-400" />
            <span>
              {isEnglish
                ? 'Shown from the school spreadsheet. Reload to see the latest edits.'
                : '学校のスプレッドシートの内容を表示しています。最新の編集は「再取得」で反映されます。'}
            </span>
          </p>
        </>
      )}
    </div>
  );
};
