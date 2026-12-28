import { useMemo } from 'react';
import { Download, Hash, Layers } from 'lucide-react';
import { AnalysisReport, SupportedFileType } from '../types/analyzer';
import { computeGlobalTopWords } from '../utils/analyzerCore';

interface AnalyticsInsightsRowProps {
  report: AnalysisReport;
  activeFormat: SupportedFileType | null;
  activeWordFilter: string | null;
  onToggleFormat: (type: SupportedFileType) => void;
  onToggleWordFilter: (word: string) => void;
  onDownloadGlobalWordsCsv: () => void;
}

const FORMAT_LABELS: Record<SupportedFileType, string> = {
  txt: '.TXT',
  json: '.JSON',
  trs: '.TRS',
};

const FORMAT_BAR_CLASSES: Record<SupportedFileType, string> = {
  txt: 'bg-[#0067C0] dark:bg-[#4CC2FF]',
  json: 'bg-[#0F7B0F] dark:bg-[#6CCB5F]',
  trs: 'bg-[#9D5D00] dark:bg-[#F7B955]',
};

const FORMAT_ACTIVE_BORDER: Record<SupportedFileType, string> = {
  txt: 'border-[#0067C0]/55 bg-[#EAF3FB]/85 dark:border-[#4CC2FF]/55 dark:bg-[#1E3345]/75',
  json: 'border-[#0F7B0F]/55 bg-[#EDF8ED]/85 dark:border-[#6CCB5F]/55 dark:bg-[#1E3522]/75',
  trs: 'border-[#9D5D00]/55 bg-[#FDF5E7]/85 dark:border-[#F7B955]/55 dark:bg-[#3A2F1C]/75',
};

export const AnalyticsInsightsRow: React.FC<AnalyticsInsightsRowProps> = ({
  report,
  activeFormat,
  activeWordFilter,
  onToggleFormat,
  onToggleWordFilter,
  onDownloadGlobalWordsCsv,
}) => {
  const formatBreakdown = useMemo(() => {
    const map: Record<SupportedFileType, { count: number; words: number }> = {
      txt: { count: 0, words: 0 },
      json: { count: 0, words: 0 },
      trs: { count: 0, words: 0 },
    };

    for (const file of report.files) {
      map[file.file_type].count += 1;
      map[file.file_type].words += file.word_count;
    }

    const totalFiles = Math.max(1, report.total_files);
    const totalWords = Math.max(1, report.total_words);

    return (['txt', 'json', 'trs'] as SupportedFileType[]).map((type) => ({
      type,
      label: FORMAT_LABELS[type],
      count: map[type].count,
      words: map[type].words,
      filePct: Math.round((map[type].count / totalFiles) * 100),
      wordPct: Math.round((map[type].words / totalWords) * 100),
    }));
  }, [report]);

  const globalTopWords = useMemo(() => {
    const source =
      report.top_words_global && report.top_words_global.length > 0
        ? report.top_words_global
        : computeGlobalTopWords(report.files, 20);
    return source.slice(0, 12);
  }, [report]);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Format share card (preserves RTL BiDi alignment fix) */}
      <div className="winui-card flex flex-col gap-3.5 rounded-lg p-4 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers
              className="h-4 w-4 shrink-0 text-[#0067C0] dark:text-[#4CC2FF]"
              aria-hidden="true"
            />
            <h2 className="font-display text-lg font-normal text-[#1A1A1A] dark:text-[#F5F5F5]">
              سهم فرمت‌ها
            </h2>
            <span className="text-[11px] text-[#666C78] dark:text-[#98A0AE]">
              (برای فیلتر جدول کلیک کنید)
            </span>
          </div>

          <div className="text-xs text-[#565A62] dark:text-[#A8B0BE]">
            <span className="font-mono tabular-nums">{report.total_files}</span> فایل
            <span aria-hidden="true"> · </span>
            <span className="font-mono tabular-nums">{report.total_words}</span> کلمه
          </div>
        </div>

        {/* Combined stacked proportion bar */}
        <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-black/[0.07] dark:bg-white/[0.09]">
          {formatBreakdown.map((item) =>
            item.wordPct > 0 ? (
              <button
                key={item.type}
                type="button"
                onClick={() => onToggleFormat(item.type)}
                aria-label={`فیلتر ${item.label}`}
                className={`${FORMAT_BAR_CLASSES[item.type]} h-full cursor-pointer transition-all duration-300 ${
                  activeFormat && activeFormat !== item.type
                    ? 'opacity-35'
                    : 'opacity-100'
                }`}
                style={{ width: `${item.wordPct}%` }}
                title={`${item.label}: ${item.wordPct}%`}
              />
            ) : null
          )}
        </div>

        {/* Interactive per-format filter cards */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
          {formatBreakdown.map((item) => {
            const isActive = activeFormat === item.type;
            return (
              <button
                key={item.type}
                type="button"
                aria-pressed={isActive}
                onClick={() => onToggleFormat(item.type)}
                className={`flex cursor-pointer items-center justify-between gap-3 rounded-md border px-3 py-2 text-right transition-colors focus-visible:outline-2 focus-visible:outline-[#0067C0] dark:focus-visible:outline-[#4CC2FF] ${
                  isActive
                    ? FORMAT_ACTIVE_BORDER[item.type]
                    : 'border-black/[0.06] bg-black/[0.02] hover:bg-black/[0.04] dark:border-white/[0.06] dark:bg-white/[0.03] dark:hover:bg-white/[0.055]'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`${FORMAT_BAR_CLASSES[item.type]} h-2.5 w-2.5 shrink-0 rounded-full`}
                    aria-hidden="true"
                  />
                  <bdi
                    dir="ltr"
                    className="font-mono text-xs font-semibold text-[#1A1A1A] dark:text-[#F2F2F2]"
                  >
                    {item.label}
                  </bdi>
                  <span className="text-[11px] text-[#565A62] dark:text-[#A8B0BE]">
                    (<span className="font-mono tabular-nums">{item.count}</span>)
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2 whitespace-nowrap">
                  <span className="text-[11px] text-[#565A62] dark:text-[#A8B0BE]">
                    <span className="font-mono tabular-nums">{item.words}</span> کلمه
                  </span>
                  <span
                    aria-hidden="true"
                    className="text-[11px] text-[#8E95A2] dark:text-[#6E7685]"
                  >
                    ·
                  </span>
                  <bdi
                    dir="ltr"
                    className="inline-block min-w-[2.4rem] text-left font-mono text-xs font-semibold tabular-nums text-[#1A1A1A] dark:text-[#F2F2F2]"
                  >
                    {item.wordPct}%
                  </bdi>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Global corpus top words card */}
      <div className="winui-card flex flex-col gap-3 rounded-lg p-4 lg:col-span-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Hash
              className="h-4 w-4 shrink-0 text-[#0067C0] dark:text-[#4CC2FF]"
              aria-hidden="true"
            />
            <h2 className="font-display text-lg font-normal text-[#1A1A1A] dark:text-[#F5F5F5]">
              پرتکرارترین کلمات کل
            </h2>
          </div>

          {globalTopWords.length > 0 && (
            <button
              type="button"
              onClick={onDownloadGlobalWordsCsv}
              className="winui-btn-subtle inline-flex cursor-pointer items-center gap-1 rounded px-2 py-1 text-[11px] font-medium"
              title="دانلود فراوانی کلمات کل مجموعه (CSV)"
            >
              <Download className="h-3 w-3" aria-hidden="true" />
              <span>CSV کلمات</span>
            </button>
          )}
        </div>

        {globalTopWords.length === 0 ? (
          <p className="text-xs text-[#666C78] dark:text-[#9CA4B2]">
            کلمه‌ای پس از اعمال فیلترهای فعلی یافت نشد.
          </p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {globalTopWords.map((item) => {
              const active = activeWordFilter === item.word;
              return (
                <button
                  key={item.word}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onToggleWordFilter(item.word)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded border px-2 py-1 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-[#0067C0] dark:focus-visible:outline-[#4CC2FF] ${
                    active
                      ? 'border-[#0067C0]/55 bg-[#EAF3FB]/90 text-[#005BA9] dark:border-[#4CC2FF]/55 dark:bg-[#1E3345]/80 dark:text-[#7AD4FF]'
                      : 'border-black/[0.06] bg-black/[0.02] text-[#1A1A1A] hover:bg-black/[0.05] dark:border-white/[0.07] dark:bg-white/[0.035] dark:text-[#EEF0F4] dark:hover:bg-white/[0.07]'
                  }`}
                >
                  <bdi className="font-medium">{item.word}</bdi>
                  <span className="font-mono text-[11px] tabular-nums text-[#565A62] dark:text-[#A8B0BE]">
                    {item.count}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
