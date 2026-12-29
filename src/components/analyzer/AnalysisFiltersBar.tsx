import React, { useState } from 'react';
import { Plus, SlidersHorizontal, X } from 'lucide-react';
import { Messages } from '../../i18n';
import { AnalysisOptions } from '../../types/analyzer';
import { normalizePersianText } from '../../utils/analyzerCore';

const MIN_LENGTH_OPTIONS = [1, 2, 3, 4, 5];

interface AnalysisFiltersBarProps {
  t: Messages;
  options: AnalysisOptions;
  onOptionsChange: (options: AnalysisOptions) => void;
}

export const AnalysisFiltersBar: React.FC<AnalysisFiltersBarProps> = ({
  t,
  options,
  onOptionsChange,
}) => {
  const [newStopWord, setNewStopWord] = useState('');
  const [showCustomEditor, setShowCustomEditor] = useState(
    () => (options.customStopWords?.length ?? 0) > 0
  );

  const customWords = options.customStopWords ?? [];

  const handleAddStopWord = () => {
    const tokens = newStopWord
      .split(/[,،\s]+/)
      .map((w) => w.trim())
      .filter(Boolean);
    if (tokens.length === 0) return;

    const normalize = options.normalizePersian !== false;
    const toKey = (word: string) =>
      (normalize ? normalizePersianText(word) : word).toLowerCase();

    const existing = new Set(customWords.map(toKey));
    const merged = [...customWords];
    for (const token of tokens) {
      const key = toKey(token);
      if (!existing.has(key) && merged.length < 100) {
        existing.add(key);
        merged.push(token);
      }
    }
    setNewStopWord('');
    onOptionsChange({ ...options, customStopWords: merged });
  };

  const handleRemoveStopWord = (word: string) => {
    onOptionsChange({
      ...options,
      customStopWords: customWords.filter((w) => w !== word),
    });
  };

  return (
    <div className="mt-3 space-y-2.5 border-t border-black/[0.06] pt-3 dark:border-white/[0.07]">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5">
        <div className="flex items-center gap-1.5 text-xs font-medium text-[#565A62] dark:text-[#B4BAC4]">
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t.filterHeading}</span>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#1A1A1A] dark:text-[#E8ECF2]">
          <input
            type="checkbox"
            checked={options.ignoreStopWords}
            onChange={(e) =>
              onOptionsChange({
                ...options,
                ignoreStopWords: e.target.checked,
              })
            }
            className="h-3.5 w-3.5 cursor-pointer accent-[#0067C0] dark:accent-[#4CC2FF]"
          />
          <span>{t.ignoreStopWords}</span>
        </label>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#1A1A1A] dark:text-[#E8ECF2]">
          <input
            type="checkbox"
            checked={options.normalizePersian !== false}
            onChange={(e) =>
              onOptionsChange({
                ...options,
                normalizePersian: e.target.checked,
              })
            }
            className="h-3.5 w-3.5 cursor-pointer accent-[#0067C0] dark:accent-[#4CC2FF]"
          />
          <span>{t.normalizePersian}</span>
        </label>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#1A1A1A] dark:text-[#E8ECF2]">
          <input
            type="checkbox"
            checked={Boolean(options.jsonIncludeKeys)}
            onChange={(e) =>
              onOptionsChange({
                ...options,
                jsonIncludeKeys: e.target.checked,
              })
            }
            className="h-3.5 w-3.5 cursor-pointer accent-[#0067C0] dark:accent-[#4CC2FF]"
          />
          <span>
            {t.jsonIncludeKeys}{' '}
            <bdi dir="ltr" className="font-mono">
              JSON
            </bdi>
          </span>
        </label>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#1A1A1A] dark:text-[#E8ECF2]">
          <input
            type="checkbox"
            checked={options.caseSensitive}
            onChange={(e) =>
              onOptionsChange({
                ...options,
                caseSensitive: e.target.checked,
              })
            }
            className="h-3.5 w-3.5 cursor-pointer accent-[#0067C0] dark:accent-[#4CC2FF]"
          />
          <span>{t.caseSensitive}</span>
        </label>

        <div className="flex items-center gap-2 text-xs text-[#565A62] dark:text-[#B4BAC4]">
          <span className="whitespace-nowrap">{t.minWordLength}</span>
          <div
            role="group"
            aria-label={t.minWordLength}
            className="inline-flex items-center gap-0.5 rounded-md border border-black/[0.08] bg-black/[0.035] p-0.5 dark:border-white/[0.08] dark:bg-white/[0.05]"
          >
            {MIN_LENGTH_OPTIONS.map((len) => {
              const active = options.minWordLength === len;
              return (
                <button
                  key={len}
                  type="button"
                  onClick={() =>
                    onOptionsChange({ ...options, minWordLength: len })
                  }
                  className={`cursor-pointer rounded border px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-[#0067C0] dark:focus-visible:outline-[#4CC2FF] ${
                    active
                      ? 'border-black/[0.08] bg-[#FFFFFF] text-[#0067C0] dark:border-white/[0.1] dark:bg-[#3A3D44] dark:text-[#4CC2FF]'
                      : 'border-transparent text-[#555961] hover:text-[#1A1A1A] dark:text-[#B4BAC4] dark:hover:text-[#FFFFFF]'
                  }`}
                >
                  {len}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowCustomEditor((prev) => !prev)}
          className="cursor-pointer text-xs font-medium text-[#0067C0] hover:underline dark:text-[#4CC2FF]"
        >
          {showCustomEditor
            ? t.closeCustomStopWords
            : customWords.length > 0
              ? t.customStopWordsCount(customWords.length)
              : t.addCustomStopWords}
        </button>
      </div>

      {showCustomEditor && (
        <div className="winui-enter flex flex-col gap-2 rounded-md border border-black/[0.06] bg-black/[0.02] p-2.5 dark:border-white/[0.06] dark:bg-white/[0.03]">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={newStopWord}
              onChange={(e) => setNewStopWord(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddStopWord();
                }
              }}
              placeholder={t.customStopWordsPlaceholder}
              className="min-w-[200px] flex-1 rounded-md border border-black/[0.1] bg-white/70 px-2.5 py-1.5 text-xs text-[#1A1A1A] placeholder-[#787F8C] focus:border-[#0067C0] focus:outline-none dark:border-white/[0.1] dark:bg-black/[0.25] dark:text-[#F2F2F2] dark:placeholder-[#8C94A4] dark:focus:border-[#4CC2FF]"
            />
            <button
              type="button"
              onClick={handleAddStopWord}
              className="winui-btn-subtle inline-flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.add}</span>
            </button>
          </div>

          {customWords.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5">
              {customWords.map((word) => (
                <button
                  key={word}
                  type="button"
                  onClick={() => handleRemoveStopWord(word)}
                  aria-label={t.removeWordAria(word)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded border border-black/[0.08] bg-white/70 px-2 py-0.5 text-[11px] text-[#1A1A1A] transition-colors hover:border-[#C42B1C]/40 hover:text-[#C42B1C] dark:border-white/[0.1] dark:bg-white/[0.06] dark:text-[#F0F2F5] dark:hover:border-[#FF99A4]/40 dark:hover:text-[#FF99A4]"
                >
                  <span>{word}</span>
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              ))}
              <button
                type="button"
                onClick={() =>
                  onOptionsChange({ ...options, customStopWords: [] })
                }
                className="cursor-pointer px-1 text-[11px] text-[#666C78] hover:text-[#C42B1C] dark:text-[#9CA4B2] dark:hover:text-[#FF99A4]"
              >
                {t.clearAll}
              </button>
            </div>
          ) : (
            <p className="text-[11px] text-[#666C78] dark:text-[#9CA4B2]">
              {t.customStopWordsHint}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
