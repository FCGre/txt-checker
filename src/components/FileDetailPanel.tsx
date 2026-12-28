import React, { useDeferredValue, useEffect, useMemo, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  Maximize2,
  Mic,
  Search,
  X,
} from 'lucide-react';
import { FileResult } from '../types/analyzer';
import { triggerTextDownload } from '../utils/fileIo';
import {
  serializeSingleFileCsv,
  serializeSingleFileJson,
} from '../utils/reportSerializers';

type DetailTab = 'counter' | 'preview' | 'dataclass';

interface FileDetailPanelProps {
  file: FileResult;
  onNotify?: (tone: 'success' | 'info' | 'error', text: string) => void;
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function renderHighlightedText(
  content: string,
  query: string
): { nodes: React.ReactNode; matchCount: number } {
  const trimmed = query.trim();
  if (!trimmed) {
    return { nodes: content, matchCount: 0 };
  }

  const regex = new RegExp(`(${escapeRegExp(trimmed)})`, 'gi');
  const parts = content.split(regex);
  let matchCount = 0;

  const nodes = parts.map((part, idx) => {
    if (idx % 2 === 1) {
      matchCount++;
      return (
        <mark
          key={idx}
          className="rounded-sm bg-[#FFE082] px-0.5 text-[#1A1A1A] dark:bg-[#4CC2FF]/35 dark:text-[#FFFFFF]"
        >
          {part}
        </mark>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });

  return { nodes, matchCount };
}

export const FileDetailPanel: React.FC<FileDetailPanelProps> = ({
  file,
  onNotify,
}) => {
  const [detailTab, setDetailTab] = useState<DetailTab>('counter');
  const [previewMode, setPreviewMode] = useState<'readable' | 'raw'>('readable');
  const [previewSearch, setPreviewSearch] = useState('');
  const [expanded, setExpanded] = useState(false);

  const deferredPreviewSearch = useDeferredValue(previewSearch);

  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [expanded]);

  const previewText =
    previewMode === 'raw' ? file.raw_preview : file.readable_preview;

  const { nodes: highlightedNodes, matchCount } = useMemo(
    () => renderHighlightedText(previewText, deferredPreviewSearch),
    [previewText, deferredPreviewSearch]
  );

  const safeBaseName = file.file_name.replace(/\.[^.]+$/, '');

  const handleExportSingleJson = () => {
    triggerTextDownload(
      serializeSingleFileJson(file),
      `${safeBaseName}.report.json`,
      'application/json;charset=utf-8'
    );
    onNotify?.('success', `گزارش JSON فایل «${file.file_name}» دانلود شد.`);
  };

  const handleExportSingleCsv = () => {
    triggerTextDownload(
      serializeSingleFileCsv(file),
      `${safeBaseName}.words.csv`,
      'text/csv;charset=utf-8'
    );
    onNotify?.('success', `فایل CSV کلمات «${file.file_name}» دانلود شد.`);
  };

  const renderPreviewBody = (heightClass: string) => (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1 rounded-md border border-black/[0.08] bg-black/[0.03] p-0.5 dark:border-white/[0.08] dark:bg-white/[0.04]">
          <button
            type="button"
            onClick={() => setPreviewMode('readable')}
            className={`cursor-pointer rounded px-2 py-1 text-[11px] font-medium transition-colors ${
              previewMode === 'readable'
                ? 'bg-[#FFFFFF] text-[#0067C0] shadow-xs dark:bg-[#3A3D44] dark:text-[#4CC2FF]'
                : 'text-[#555961] hover:text-[#1A1A1A] dark:text-[#B4BAC4] dark:hover:text-[#FFFFFF]'
            }`}
          >
            متن تمیزشده
          </button>
          <button
            type="button"
            onClick={() => setPreviewMode('raw')}
            className={`cursor-pointer rounded px-2 py-1 text-[11px] font-medium transition-colors ${
              previewMode === 'raw'
                ? 'bg-[#FFFFFF] text-[#0067C0] shadow-xs dark:bg-[#3A3D44] dark:text-[#4CC2FF]'
                : 'text-[#555961] hover:text-[#1A1A1A] dark:text-[#B4BAC4] dark:hover:text-[#FFFFFF]'
            }`}
          >
            متن خام
          </button>
        </div>

        <div className="flex items-center gap-2">
          {previewSearch.trim() && (
            <span className="font-mono text-[11px] tabular-nums text-[#0067C0] dark:text-[#4CC2FF]">
              {matchCount} مورد
            </span>
          )}
          {!expanded && (
            <button
              type="button"
              onClick={() => setExpanded(true)}
              aria-label="باز کردن نمایش بزرگ"
              title="نمایش بزرگ‌تر"
              className="winui-btn-subtle inline-flex cursor-pointer items-center rounded p-1"
            >
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div className="relative">
        <Search
          className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7A818D] dark:text-[#98A0AE]"
          aria-hidden="true"
        />
        <input
          type="text"
          value={previewSearch}
          onChange={(e) => setPreviewSearch(e.target.value)}
          placeholder="جستجو داخل متن این فایل..."
          className="w-full rounded-md border border-black/[0.1] bg-black/[0.02] py-1.5 pr-8 pl-3 text-xs text-[#1A1A1A] placeholder-[#787F8C] focus:border-[#0067C0] focus:outline-none dark:border-white/[0.1] dark:bg-black/[0.2] dark:text-[#F2F2F2] dark:placeholder-[#8C94A4] dark:focus:border-[#4CC2FF]"
        />
      </div>

      <div
        dir={previewMode === 'raw' && file.file_type !== 'txt' ? 'ltr' : 'auto'}
        className={`${heightClass} overflow-auto whitespace-pre-wrap rounded-md border border-black/[0.06] bg-black/[0.025] p-3 text-xs leading-6 text-[#1F1F1F] dark:border-white/[0.07] dark:bg-black/[0.28] dark:text-[#E2E6EE] ${
          previewMode === 'raw' && file.file_type !== 'txt'
            ? 'text-left font-mono text-[11.5px] leading-5'
            : 'text-right font-sans'
        }`}
      >
        {previewText.length === 0 ? (
          <span className="text-[#6E7480] dark:text-[#8E95A4]">
            این فایل خالی است.
          </span>
        ) : (
          highlightedNodes
        )}
      </div>
    </div>
  );

  return (
    <>
      <div className="winui-card rounded-lg p-4 xl:sticky xl:top-16 xl:col-span-4">
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="text-xs text-[#565A62] dark:text-[#B4BAC4]">
              جزئیات فایل انتخاب‌شده (<bdi dir="ltr" className="font-mono">FileResult</bdi>)
            </div>
            <h2 className="text-right font-mono text-sm font-semibold text-[#1A1A1A] dark:text-[#F5F5F5]">
              <bdi dir="ltr">{file.file_name}</bdi>
            </h2>
            <div className="text-xs text-[#565A62] dark:text-[#B4BAC4]">
              <bdi dir="ltr" className="font-mono uppercase">
                {file.file_type}
              </bdi>
              <span aria-hidden="true"> · </span>
              <span className="font-mono tabular-nums">{file.line_count}</span> خط
              <span aria-hidden="true"> · </span>
              <span className="font-mono tabular-nums">{file.word_count}</span> کلمه
              <span aria-hidden="true"> · </span>
              نخ <span className="font-mono tabular-nums">{file.worker_id}</span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <button
                type="button"
                onClick={handleExportSingleJson}
                className="winui-btn-subtle inline-flex cursor-pointer items-center gap-1 rounded px-2 py-1 text-[11px] font-medium"
              >
                <Download className="h-3 w-3" aria-hidden="true" />
                <span>JSON فایل</span>
              </button>
              <button
                type="button"
                onClick={handleExportSingleCsv}
                className="winui-btn-subtle inline-flex cursor-pointer items-center gap-1 rounded px-2 py-1 text-[11px] font-medium"
              >
                <FileSpreadsheet className="h-3 w-3" aria-hidden="true" />
                <span>CSV کلمات</span>
              </button>
            </div>
          </div>

          {file.trs_speakers && file.trs_speakers.length > 0 && (
            <div className="space-y-1.5 rounded-md border border-[#9D5D00]/20 bg-[#FDF5E7]/70 p-2.5 text-xs dark:border-[#F7B955]/25 dark:bg-[#3A2F1C]/45">
              <div className="flex items-center justify-between gap-2 font-medium text-[#874F00] dark:text-[#F9CB78]">
                <span className="inline-flex items-center gap-1.5">
                  <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                  گوینده‌های فایل TRS
                </span>
                {typeof file.trs_duration_sec === 'number' && file.trs_duration_sec > 0 && (
                  <bdi dir="ltr" className="font-mono text-[11px] tabular-nums">
                    {file.trs_duration_sec.toFixed(1)}s
                  </bdi>
                )}
              </div>
              <div className="space-y-1">
                {file.trs_speakers.map((sp) => (
                  <div
                    key={sp.name}
                    className="flex items-center justify-between gap-2 text-[11px] text-[#5C4520] dark:text-[#E5D3B3]"
                  >
                    <bdi className="truncate font-medium">{sp.name}</bdi>
                    <span className="shrink-0 whitespace-nowrap font-mono tabular-nums">
                      {sp.turns} نوبت · <bdi dir="ltr">{sp.duration_sec.toFixed(1)}s</bdi>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div
            role="tablist"
            aria-label="بخش‌های جزئیات فایل"
            className="grid grid-cols-3 gap-1 rounded-md border border-black/[0.08] bg-black/[0.035] p-1 dark:border-white/[0.08] dark:bg-white/[0.05]"
          >
            {(
              [
                { id: 'counter', label: 'کلمات' },
                { id: 'preview', label: 'پیش‌نمایش' },
                { id: 'dataclass', label: 'مدل داده' },
              ] as { id: DetailTab; label: string }[]
            ).map((tab) => {
              const active = detailTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setDetailTab(tab.id)}
                  className={`cursor-pointer rounded px-2 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[#FFFFFF] text-[#0067C0] shadow-xs dark:bg-[#3A3D44] dark:text-[#4CC2FF]'
                      : 'text-[#555961] hover:text-[#1A1A1A] dark:text-[#B4BAC4] dark:hover:text-[#FFFFFF]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {detailTab === 'counter' && (
            <div className="winui-enter space-y-2.5">
              <div className="text-xs font-semibold text-[#1A1A1A] dark:text-[#EFEFEF]">
                پرتکرارترین کلمات (<bdi dir="ltr" className="font-mono">Counter.most_common</bdi>)
              </div>
              {file.top_words.length === 0 ? (
                <p className="text-xs leading-6 text-[#565A62] dark:text-[#B4BAC4]">
                  کلمه‌ای پس از اعمال فیلترهای فعلی در این فایل یافت نشد.
                </p>
              ) : (
                <div className="space-y-2">
                  {file.top_words.slice(0, 8).map((entry) => {
                    const maxCount = file.top_words[0].count || 1;
                    const ratio = Math.max(8, (entry.count / maxCount) * 100);
                    return (
                      <div key={entry.word} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <bdi className="font-medium text-[#1A1A1A] dark:text-[#F0F0F0]">
                            {entry.word}
                          </bdi>
                          <span className="font-mono font-medium tabular-nums text-[#565A62] dark:text-[#B4BAC4]">
                            {entry.count}
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/[0.07] dark:bg-white/[0.1]">
                          <div
                            className="h-full rounded-full bg-[#0067C0] transition-all duration-300 dark:bg-[#4CC2FF]"
                            style={{ width: `${ratio}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {detailTab === 'preview' && (
            <div className="winui-enter">{renderPreviewBody('max-h-72')}</div>
          )}

          {detailTab === 'dataclass' && (
            <div className="winui-enter space-y-1.5">
              <div className="text-xs font-semibold text-[#1A1A1A] dark:text-[#EFEFEF]">
                ساختار <bdi dir="ltr" className="font-mono">dataclass</bdi> این فایل
              </div>
              <pre
                dir="ltr"
                className="m-0 overflow-x-auto rounded-md border border-black/[0.06] bg-black/[0.025] p-2.5 text-left font-mono text-[11.5px] leading-5 text-[#1F1F1F] dark:border-white/[0.07] dark:bg-black/[0.25] dark:text-[#E0E0E0]"
              >
                {JSON.stringify(
                  {
                    file_name: file.file_name,
                    relative_path: file.relative_path,
                    file_type: file.file_type,
                    line_count: file.line_count,
                    word_count: file.word_count,
                    most_common_word: file.most_common_word,
                    most_common_count: file.most_common_count,
                    ...(file.trs_speakers && file.trs_speakers.length > 0
                      ? {
                          trs_duration_sec: file.trs_duration_sec ?? 0,
                          trs_speakers: file.trs_speakers,
                        }
                      : {}),
                  },
                  null,
                  2
                )}
              </pre>
            </div>
          )}
        </div>
      </div>

      {/* Expanded Acrylic Reader Modal */}
      {expanded && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`پیش‌نمایش کامل ${file.file_name}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setExpanded(false)}
        >
          <div
            className="winui-acrylic winui-popover flex max-h-[88vh] w-full max-w-4xl flex-col gap-4 rounded-xl p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs text-[#565A62] dark:text-[#B4BAC4]">
                  پیش‌نمایش گسترده فایل
                </div>
                <h3 className="truncate font-mono text-sm font-semibold text-[#1A1A1A] dark:text-[#F5F5F5]">
                  <bdi dir="ltr">{file.file_name}</bdi>
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label="بستن پیش‌نمایش"
                className="winui-btn-subtle inline-flex cursor-pointer items-center rounded-md p-1.5"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            {renderPreviewBody('max-h-[62vh]')}
          </div>
        </div>
      )}
    </>
  );
};
