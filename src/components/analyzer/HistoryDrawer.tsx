import React, { useMemo, useState } from 'react';
import { GitCompareArrows, History, Trash2, X } from 'lucide-react';
import { AppLang, Messages } from '../../i18n';
import { computeGlobalTopWords } from '../../utils/analyzerCore';
import { HistoryEntry } from '../../utils/historyStore';

interface HistoryDrawerProps {
  lang: AppLang;
  t: Messages;
  items: HistoryEntry[];
  onRestore: (entry: HistoryEntry) => void;
  onRemove: (id: string) => void;
  onClearAll: () => void;
}

function formatSavedTime(iso: string, lang: AppLang): string {
  try {
    return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'fa-IR', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function formatDelta(val: number): string {
  if (val > 0) return `+${val}`;
  return String(val);
}

export const HistoryDrawer: React.FC<HistoryDrawerProps> = ({
  lang,
  t,
  items,
  onRestore,
  onRemove,
  onClearAll,
}) => {
  const [compareIds, setCompareIds] = useState<string[]>([]);

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const diffResult = useMemo(() => {
    if (compareIds.length !== 2) return null;
    const first = items.find((i) => i.id === compareIds[0]);
    const second = items.find((i) => i.id === compareIds[1]);
    if (!first || !second) return null;

    // Older is base (a), newer is target (b)
    const [base, next] =
      first.savedAt <= second.savedAt ? [first, second] : [second, first];

    const baseWordsList =
      base.report.top_words_global && base.report.top_words_global.length > 0
        ? base.report.top_words_global
        : computeGlobalTopWords(base.report.files, 30);
    const nextWordsList =
      next.report.top_words_global && next.report.top_words_global.length > 0
        ? next.report.top_words_global
        : computeGlobalTopWords(next.report.files, 30);

    const baseWords = new Set(baseWordsList.map((w) => w.word));
    const nextWords = new Set(nextWordsList.map((w) => w.word));

    const addedWords = nextWordsList
      .filter((w) => !baseWords.has(w.word))
      .slice(0, 6);
    const removedWords = baseWordsList
      .filter((w) => !nextWords.has(w.word))
      .slice(0, 6);

    return {
      base,
      next,
      filesDelta: next.totalFiles - base.totalFiles,
      linesDelta: next.totalLines - base.totalLines,
      wordsDelta: next.totalWords - base.totalWords,
      addedWords,
      removedWords,
    };
  }, [compareIds, items]);

  if (items.length === 0) return null;

  return (
    <div className="winui-card winui-enter space-y-3 rounded-lg p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#1A1A1A] dark:text-[#F0F2F5]">
          <History
            className="h-3.5 w-3.5 text-[#0067C0] dark:text-[#4CC2FF]"
            aria-hidden="true"
          />
          <span>{t.historyTitle}</span>
          {items.length >= 2 && (
            <span className="text-[11px] font-normal text-[#666C78] dark:text-[#9CA4B2]">
              {t.historyCompareHint}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onClearAll}
          className="cursor-pointer text-[11px] text-[#5C616B] transition-colors hover:text-[#C42B1C] dark:text-[#AEB5C2] dark:hover:text-[#FF99A4]"
        >
          {t.historyClearAll}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((entry) => {
          const isCompared = compareIds.includes(entry.id);
          return (
            <div
              key={entry.id}
              className={`group flex items-center justify-between gap-2 rounded-md border px-3 py-2 transition-colors ${
                isCompared
                  ? 'border-[#0067C0]/55 bg-[#EAF3FB]/70 dark:border-[#4CC2FF]/55 dark:bg-[#1E3345]/60'
                  : 'border-black/[0.06] bg-black/[0.02] hover:border-[#0067C0]/30 dark:border-white/[0.06] dark:bg-white/[0.03] dark:hover:border-[#4CC2FF]/35'
              }`}
            >
              <button
                type="button"
                onClick={() => onRestore(entry)}
                className="min-w-0 flex-1 cursor-pointer text-start"
              >
                <div className="truncate text-xs font-medium text-[#1A1A1A] dark:text-[#F2F2F2]">
                  <bdi dir="ltr" className="font-mono">
                    {entry.folderPath}
                  </bdi>
                </div>
                <div className="mt-0.5 text-[11px] text-[#565A62] dark:text-[#A8B0BE]">
                  <span className="font-mono tabular-nums">
                    {t.filesCount(entry.totalFiles)}
                  </span>
                  <span aria-hidden="true"> · </span>
                  <span className="font-mono tabular-nums">
                    {entry.totalWords}
                  </span>{' '}
                  {t.wordUnit}
                  <span aria-hidden="true"> · </span>
                  <span>{formatSavedTime(entry.savedAt, lang)}</span>
                </div>
              </button>

              <div className="flex shrink-0 items-center gap-0.5">
                {items.length >= 2 && (
                  <button
                    type="button"
                    onClick={() => toggleCompare(entry.id)}
                    aria-pressed={isCompared}
                    aria-label={t.historyCompareSelectAria}
                    title={t.historyCompareSelectAria}
                    className={`cursor-pointer rounded p-1 transition-colors ${
                      isCompared
                        ? 'bg-[#0067C0]/15 text-[#0067C0] dark:bg-[#4CC2FF]/20 dark:text-[#4CC2FF]'
                        : 'text-[#6C727E] opacity-75 hover:bg-black/[0.06] hover:opacity-100 dark:text-[#9AA2B0] dark:hover:bg-white/[0.08]'
                    }`}
                  >
                    <GitCompareArrows
                      className="h-3.5 w-3.5"
                      aria-hidden="true"
                    />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setCompareIds((prev) =>
                      prev.filter((id) => id !== entry.id)
                    );
                    onRemove(entry.id);
                  }}
                  aria-label={t.historyRemoveAria}
                  className="cursor-pointer rounded p-1 text-[#6C727E] opacity-70 transition-all hover:bg-black/[0.06] hover:text-[#C42B1C] hover:opacity-100 dark:text-[#9AA2B0] dark:hover:bg-white/[0.08] dark:hover:text-[#FF99A4]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {diffResult && (
        <div className="winui-enter space-y-2.5 rounded-md border border-[#0067C0]/25 bg-[#EAF3FB]/55 p-3 text-xs dark:border-[#4CC2FF]/30 dark:bg-[#1A2B3A]/60">
          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5 font-semibold text-[#1A1A1A] dark:text-[#F0F2F5]">
              <GitCompareArrows
                className="h-3.5 w-3.5 text-[#0067C0] dark:text-[#4CC2FF]"
                aria-hidden="true"
              />
              <span>{t.historyCompareHeading}</span>
              <bdi
                dir="ltr"
                className="font-mono text-[#565A62] dark:text-[#B4BAC4]"
              >
                {diffResult.base.folderPath}
              </bdi>
              <span>→</span>
              <bdi
                dir="ltr"
                className="font-mono text-[#0067C0] dark:text-[#4CC2FF]"
              >
                {diffResult.next.folderPath}
              </bdi>
            </div>
            <button
              type="button"
              onClick={() => setCompareIds([])}
              aria-label={t.historyCloseCompareAria}
              className="cursor-pointer rounded p-1 text-[#565A62] hover:bg-black/[0.06] dark:text-[#B4BAC4] dark:hover:bg-white/[0.08]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded border border-black/[0.06] bg-white/60 px-2 py-1.5 dark:border-white/[0.08] dark:bg-black/[0.2]">
              <div className="text-[11px] text-[#565A62] dark:text-[#A8B0BE]">
                {t.historyFilesDelta}
              </div>
              <bdi
                dir="ltr"
                className="font-mono text-xs font-semibold tabular-nums"
              >
                {formatDelta(diffResult.filesDelta)}
              </bdi>
            </div>
            <div className="rounded border border-black/[0.06] bg-white/60 px-2 py-1.5 dark:border-white/[0.08] dark:bg-black/[0.2]">
              <div className="text-[11px] text-[#565A62] dark:text-[#A8B0BE]">
                {t.historyLinesDelta}
              </div>
              <bdi
                dir="ltr"
                className="font-mono text-xs font-semibold tabular-nums"
              >
                {formatDelta(diffResult.linesDelta)}
              </bdi>
            </div>
            <div className="rounded border border-black/[0.06] bg-white/60 px-2 py-1.5 dark:border-white/[0.08] dark:bg-black/[0.2]">
              <div className="text-[11px] text-[#565A62] dark:text-[#A8B0BE]">
                {t.historyWordsDelta}
              </div>
              <bdi
                dir="ltr"
                className="font-mono text-xs font-semibold tabular-nums"
              >
                {formatDelta(diffResult.wordsDelta)}
              </bdi>
            </div>
          </div>

          {(diffResult.addedWords.length > 0 ||
            diffResult.removedWords.length > 0) && (
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-[11px]">
              {diffResult.addedWords.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-medium text-[#0F7B0F] dark:text-[#6CCB5F]">
                    {t.historyAddedWords}
                  </span>
                  {diffResult.addedWords.map((w) => (
                    <span
                      key={w.word}
                      className="rounded border border-[#0F7B0F]/25 bg-[#0F7B0F]/10 px-1.5 py-0.5 text-[#0D6E0D] dark:border-[#6CCB5F]/30 dark:bg-[#6CCB5F]/15 dark:text-[#86DF7A]"
                    >
                      {w.word}
                    </span>
                  ))}
                </div>
              )}
              {diffResult.removedWords.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-medium text-[#C42B1C] dark:text-[#FF99A4]">
                    {t.historyRemovedWords}
                  </span>
                  {diffResult.removedWords.map((w) => (
                    <span
                      key={w.word}
                      className="rounded border border-[#C42B1C]/25 bg-[#C42B1C]/10 px-1.5 py-0.5 text-[#A42619] dark:border-[#FF99A4]/30 dark:bg-[#FF99A4]/15 dark:text-[#FFB3BC]"
                    >
                      {w.word}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
