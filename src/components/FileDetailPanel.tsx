import React, { useDeferredValue, useEffect, useMemo, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  Maximize2,
  Mic,
  Search,
  X,
} from 'lucide-react';
import { Messages } from '../i18n';
import { FileResult } from '../types/analyzer';
import { formatBytes, triggerTextDownload } from '../utils/fileIo';
import {
  serializeSingleFileCsv,
  serializeSingleFileJson,
} from '../utils/reportSerializers';

type DetailTab = 'counter' | 'preview' | 'details';

interface FileDetailPanelProps {
  t: Messages;
  file: FileResult;
  onNotify?: (tone: 'success' | 'info' | 'error', text: string) => void;
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function renderHighlightedText(
  content: string,
  query: string,
  useRegex: boolean
): { nodes: React.ReactNode; matchCount: number; error: string | null } {
  const trimmed = query.trim();
  if (!trimmed) {
    return { nodes: content, matchCount: 0, error: null };
  }

  let regex: RegExp;
  try {
    regex = new RegExp(useRegex ? trimmed : escapeRegExp(trimmed), 'gi');
  } catch (err) {
    return {
      nodes: content,
      matchCount: 0,
      error: err instanceof Error ? err.message : 'Regex نامعتبر',
    };
  }

  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let matchCount = 0;
  const MAX_HIGHLIGHTS = 2000;

  let match: RegExpExecArray | null;
  while (
    (match = regex.exec(content)) !== null &&
    matchCount < MAX_HIGHLIGHTS
  ) {
    if (match[0].length === 0) {
      regex.lastIndex += 1;
      continue;
    }
    if (match.index > lastIndex) {
      nodes.push(
        <React.Fragment key={`t-${lastIndex}`}>
          {content.slice(lastIndex, match.index)}
        </React.Fragment>
      );
    }
    nodes.push(
      <mark
        key={`m-${match.index}`}
        className="rounded-sm bg-[#FFE082] px-0.5 text-[#1A1A1A] dark:bg-[#4CC2FF]/35 dark:text-[#FFFFFF]"
      >
        {match[0]}
      </mark>
    );
    matchCount++;
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < content.length) {
    nodes.push(
      <React.Fragment key={`t-${lastIndex}`}>
        {content.slice(lastIndex)}
      </React.Fragment>
    );
  }

  return {
    nodes: nodes.length > 0 ? nodes : content,
    matchCount,
    error: null,
  };
}

export const FileDetailPanel: React.FC<FileDetailPanelProps> = ({
  t,
  file,
  onNotify,
}) => {
  const [detailTab, setDetailTab] = useState<DetailTab>('counter');
  const [previewMode, setPreviewMode] = useState<'readable' | 'raw'>(
    'readable'
  );
  const [previewSearch, setPreviewSearch] = useState('');
  const [previewRegex, setPreviewRegex] = useState(false);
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

  const {
    nodes: highlightedNodes,
    matchCount,
    error: regexError,
  } = useMemo(
    () =>
      renderHighlightedText(previewText, deferredPreviewSearch, previewRegex),
    [previewText, deferredPreviewSearch, previewRegex]
  );

  const safeBaseName = file.file_name.replace(/\.[^.]+$/, '');

  const handleExportSingleJson = () => {
    triggerTextDownload(
      serializeSingleFileJson(file),
      `${safeBaseName}.report.json`,
      'application/json;charset=utf-8'
    );
    onNotify?.('success', t.singleJsonToast(file.file_name));
  };

  const handleExportSingleCsv = () => {
    triggerTextDownload(
      serializeSingleFileCsv(file),
      `${safeBaseName}.words.csv`,
      'text/csv;charset=utf-8'
    );
    onNotify?.('success', t.singleCsvToast(file.file_name));
  };

  const renderPreviewBody = (heightClass: string) => (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1 rounded-md border border-black/[0.08] bg-black/[0.03] p-0.5 dark:border-white/[0.08] dark:bg-white/[0.04]">
          <button
            type="button"
            onClick={() => setPreviewMode('readable')}
            className={`cursor-pointer rounded border px-2 py-1 text-[11px] font-medium transition-colors ${
              previewMode === 'readable'
                ? 'border-black/[0.08] bg-[#FFFFFF] text-[#0067C0] dark:border-white/[0.1] dark:bg-[#3A3D44] dark:text-[#4CC2FF]'
                : 'border-transparent text-[#555961] hover:text-[#1A1A1A] dark:text-[#B4BAC4] dark:hover:text-[#FFFFFF]'
            }`}
          >
            {t.previewCleaned}
          </button>
          <button
            type="button"
            onClick={() => setPreviewMode('raw')}
            className={`cursor-pointer rounded border px-2 py-1 text-[11px] font-medium transition-colors ${
              previewMode === 'raw'
                ? 'border-black/[0.08] bg-[#FFFFFF] text-[#0067C0] dark:border-white/[0.1] dark:bg-[#3A3D44] dark:text-[#4CC2FF]'
                : 'border-transparent text-[#555961] hover:text-[#1A1A1A] dark:text-[#B4BAC4] dark:hover:text-[#FFFFFF]'
            }`}
          >
            {t.previewRaw}
          </button>
        </div>

        <div className="flex items-center gap-2">
          {previewSearch.trim() && !regexError && (
            <span className="font-mono text-[11px] text-[#0067C0] tabular-nums dark:text-[#4CC2FF]">
              {t.previewMatches(matchCount)}
            </span>
          )}
          {!expanded && (
            <button
              type="button"
              onClick={() => setExpanded(true)}
              aria-label={t.expandPreviewAria}
              title={t.expandPreviewTitle}
              className="winui-btn-subtle inline-flex cursor-pointer items-center rounded p-1"
            >
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div className="relative">
        <Search
          className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7A818D] dark:text-[#98A0AE]"
          aria-hidden="true"
        />
        <input
          type="text"
          value={previewSearch}
          onChange={(e) => setPreviewSearch(e.target.value)}
          placeholder={
            previewRegex
              ? t.previewRegexPlaceholder
              : t.previewSearchPlaceholder
          }
          className={`w-full rounded-md border bg-black/[0.02] py-1.5 ps-8 pe-10 text-xs text-[#1A1A1A] placeholder-[#787F8C] focus:outline-none dark:bg-black/[0.2] dark:text-[#F2F2F2] dark:placeholder-[#8C94A4] ${
            regexError
              ? 'border-[#C42B1C] dark:border-[#FF99A4]'
              : 'border-black/[0.1] focus:border-[#0067C0] dark:border-white/[0.1] dark:focus:border-[#4CC2FF]'
          }`}
        />
        <button
          type="button"
          onClick={() => setPreviewRegex((prev) => !prev)}
          aria-pressed={previewRegex}
          title={t.toggleRegexTitle}
          className={`absolute end-1.5 top-1/2 -translate-y-1/2 cursor-pointer rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold transition-colors ${
            previewRegex
              ? 'bg-[#0067C0]/15 text-[#0067C0] dark:bg-[#4CC2FF]/20 dark:text-[#4CC2FF]'
              : 'text-[#666C78] hover:bg-black/[0.05] dark:text-[#98A0AE] dark:hover:bg-white/[0.08]'
          }`}
        >
          .*
        </button>
      </div>

      {regexError && (
        <div className="text-[11px] text-[#C42B1C] dark:text-[#FF99A4]">
          {t.previewRegexInvalid}
        </div>
      )}

      <div
        dir={previewMode === 'raw' && file.file_type !== 'txt' ? 'ltr' : 'auto'}
        className={`${heightClass} overflow-auto rounded-md border border-black/[0.06] bg-black/[0.025] p-3 text-xs leading-6 whitespace-pre-wrap text-[#1F1F1F] dark:border-white/[0.07] dark:bg-black/[0.28] dark:text-[#E2E6EE] ${
          previewMode === 'raw' && file.file_type !== 'txt'
            ? 'text-left font-mono text-[11.5px] leading-5'
            : 'text-start font-sans'
        }`}
      >
        {previewText.length === 0 ? (
          <span className="text-[#6E7480] dark:text-[#8E95A4]">
            {t.emptyFileText}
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
              {t.detailHeading}
            </div>
            <h2 className="text-start font-mono text-sm font-semibold text-[#1A1A1A] dark:text-[#F5F5F5]">
              <bdi dir="ltr">{file.file_name}</bdi>
            </h2>
            <div className="text-xs text-[#565A62] dark:text-[#B4BAC4]">
              <bdi dir="ltr" className="font-mono uppercase">
                .{file.file_type}
              </bdi>
              <span aria-hidden="true"> · </span>
              <bdi dir="ltr" className="font-mono">
                {formatBytes(file.size_bytes ?? 0)}
              </bdi>
              <span aria-hidden="true"> · </span>
              <span className="font-mono tabular-nums">
                {file.line_count}
              </span>{' '}
              {t.linesUnit}
              <span aria-hidden="true"> · </span>
              <span className="font-mono tabular-nums">
                {file.word_count}
              </span>{' '}
              {t.wordUnit}
            </div>

            <div className="grid grid-cols-3 gap-1.5 rounded-md border border-black/[0.06] bg-black/[0.02] p-2 text-center text-[11px] dark:border-white/[0.06] dark:bg-white/[0.03]">
              <div>
                <div className="text-[#666C78] dark:text-[#9CA4B2]">
                  {t.uniqueWordsLabel}
                </div>
                <div className="font-mono font-semibold text-[#1A1A1A] tabular-nums dark:text-[#F2F2F2]">
                  {file.unique_word_count ?? 0}
                </div>
              </div>
              <div>
                <div className="text-[#666C78] dark:text-[#9CA4B2]">
                  {t.lexicalDiversityLabel}
                </div>
                <bdi
                  dir="ltr"
                  className="font-mono font-semibold text-[#0067C0] tabular-nums dark:text-[#4CC2FF]"
                >
                  {(file.lexical_diversity_pct ?? 0).toFixed(1)}%
                </bdi>
              </div>
              <div>
                <div className="text-[#666C78] dark:text-[#9CA4B2]">
                  {t.avgLengthLabel}
                </div>
                <div className="font-mono font-semibold text-[#1A1A1A] tabular-nums dark:text-[#F2F2F2]">
                  {(file.avg_word_length ?? 0).toFixed(1)}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <button
                type="button"
                onClick={handleExportSingleJson}
                className="winui-btn-subtle inline-flex h-7 cursor-pointer items-center justify-center gap-1 rounded px-2 text-[11px] leading-none font-medium whitespace-nowrap"
              >
                <Download className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>{t.fileJsonBtn}</span>
              </button>
              <button
                type="button"
                onClick={handleExportSingleCsv}
                className="winui-btn-subtle inline-flex h-7 cursor-pointer items-center justify-center gap-1 rounded px-2 text-[11px] leading-none font-medium whitespace-nowrap"
              >
                <FileSpreadsheet
                  className="h-3 w-3 shrink-0"
                  aria-hidden="true"
                />
                <span>{t.fileCsvBtn}</span>
              </button>
            </div>
          </div>

          {file.trs_speakers && file.trs_speakers.length > 0 && (
            <div className="space-y-1.5 rounded-md border border-[#9D5D00]/20 bg-[#FDF5E7]/70 p-2.5 text-xs dark:border-[#F7B955]/25 dark:bg-[#3A2F1C]/45">
              <div className="flex items-center justify-between gap-2 font-medium text-[#874F00] dark:text-[#F9CB78]">
                <span className="inline-flex items-center gap-1.5">
                  <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.trsSpeakersTitle}
                </span>
                {typeof file.trs_duration_sec === 'number' &&
                  file.trs_duration_sec > 0 && (
                    <bdi
                      dir="ltr"
                      className="font-mono text-[11px] tabular-nums"
                    >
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
                    <span className="shrink-0 font-mono whitespace-nowrap tabular-nums">
                      {t.trsTurns(sp.turns)} ·{' '}
                      <bdi dir="ltr">{sp.duration_sec.toFixed(1)}s</bdi>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div
            role="tablist"
            aria-label={t.detailTabsAria}
            className="grid grid-cols-3 gap-1 rounded-md border border-black/[0.08] bg-black/[0.035] p-1 dark:border-white/[0.08] dark:bg-white/[0.05]"
          >
            {(
              [
                { id: 'counter', label: t.tabWords },
                { id: 'preview', label: t.tabPreview },
                { id: 'details', label: t.tabDetails },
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
                  className={`cursor-pointer rounded border px-2 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'border-black/[0.08] bg-[#FFFFFF] text-[#0067C0] dark:border-white/[0.1] dark:bg-[#3A3D44] dark:text-[#4CC2FF]'
                      : 'border-transparent text-[#555961] hover:text-[#1A1A1A] dark:text-[#B4BAC4] dark:hover:text-[#FFFFFF]'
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
                {t.topWordsHeading}
              </div>
              {file.top_words.length === 0 ? (
                <p className="text-xs leading-6 text-[#565A62] dark:text-[#B4BAC4]">
                  {t.noWordsInFile}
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
                          <span className="font-mono font-medium text-[#565A62] tabular-nums dark:text-[#B4BAC4]">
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

          {detailTab === 'details' && (
            <div className="winui-enter space-y-1.5">
              <div className="text-xs font-semibold text-[#1A1A1A] dark:text-[#EFEFEF]">
                {t.jsonSummaryHeading}
              </div>
              <pre
                dir="ltr"
                className="m-0 overflow-x-auto rounded-md border border-black/[0.06] bg-black/[0.025] p-2.5 text-left font-mono text-[11.5px] leading-5 text-[#1F1F1F] dark:border-white/[0.07] dark:bg-black/[0.25] dark:text-[#E0E0E0]"
              >
                {serializeSingleFileJson(file)}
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
          aria-label={t.expandedPreviewAria(file.file_name)}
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
                  {t.expandedPreviewTitle}
                </div>
                <h3 className="truncate font-mono text-sm font-semibold text-[#1A1A1A] dark:text-[#F5F5F5]">
                  <bdi dir="ltr">{file.file_name}</bdi>
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label={t.closePreviewAria}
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
