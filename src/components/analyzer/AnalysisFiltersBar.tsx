import React from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { AnalysisOptions } from '../../types/analyzer';

const MIN_LENGTH_OPTIONS = [1, 2, 3, 4, 5];

interface AnalysisFiltersBarProps {
  options: AnalysisOptions;
  onOptionsChange: (options: AnalysisOptions) => void;
}

export const AnalysisFiltersBar: React.FC<AnalysisFiltersBarProps> = ({
  options,
  onOptionsChange,
}) => {
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2.5 border-t border-black/[0.06] pt-3 dark:border-white/[0.07]">
      <div className="flex items-center gap-1.5 text-xs font-medium text-[#565A62] dark:text-[#B4BAC4]">
        <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
        <span>تنظیمات شمارش:</span>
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
        <span>حذف کلمات توقف (فارسی و انگلیسی)</span>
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
        <span>حساس به حروف بزرگ/کوچک</span>
      </label>

      <div className="flex items-center gap-2 text-xs text-[#565A62] dark:text-[#B4BAC4]">
        <span className="whitespace-nowrap">حداقل طول کلمه:</span>
        <div
          role="group"
          aria-label="حداقل طول کلمه"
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
                className={`cursor-pointer rounded px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-[#0067C0] dark:focus-visible:outline-[#4CC2FF] ${
                  active
                    ? 'bg-[#FFFFFF] text-[#0067C0] shadow-xs dark:bg-[#3A3D44] dark:text-[#4CC2FF]'
                    : 'text-[#555961] hover:text-[#1A1A1A] dark:text-[#B4BAC4] dark:hover:text-[#FFFFFF]'
                }`}
              >
                {len}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
