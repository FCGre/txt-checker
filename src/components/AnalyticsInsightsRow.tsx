import { useMemo } from 'react';
import { Download, Hash, Layers } from 'lucide-react';
import { Messages } from '../i18n';
import { AnalysisReport, SupportedFileType } from '../types/analyzer';
import { computeGlobalTopWords } from '../utils/analyzerCore';

interface AnalyticsInsightsRowProps {
  t: Messages;
  report: AnalysisReport;
  activeFormat: SupportedFileType | null;
  activeWordFilter: string | null;
  onToggleFormat: (type: SupportedFileType) => void;
  onToggleWordFilter: (word: string) => void;
  onDownloadGlobalWordsCsv: () => void;
}

const FORMAT_META: Record<
  SupportedFileType,
  { label: string; barClass: string; activeClass: string }
> = {
  txt: {
    label: '.TXT',
    barClass: 'bg-[#0067C0] dark:bg-[#4CC2FF]',
    activeClass:
      'border-[#0067C0]/55 bg-[#EAF3FB]/85 dark:border-[#4CC2FF]/55 dark:bg-[#1E3345]/75',
  },
  json: {
    label: '.JSON',
    barClass: 'bg-[#0F7B0F] dark:bg-[#6CCB5F]',
    activeClass:
      'border-[#0F7B0F]/55 bg-[#EDF8ED]/85 dark:border-[#6CCB5F]/55 dark:bg-[#1E3522]/75',
  },
  trs: {
    label: '.TRS',
    barClass: 'bg-[#9D5D00] dark:bg-[#F7B955]',
    activeClass:
      'border-[#9D5D00]/55 bg-[#FDF5E7]/85 dark:border-[#F7B955]/55 dark:bg-[#3A2F1C]/75',
  },
  md: {
    label: '.MD',
    barClass: 'bg-[#6B4EFF] dark:bg-[#A692FF]',
    activeClass:
      'border-[#6B4EFF]/55 bg-[#F1EEFF]/85 dark:border-[#A692FF]/55 dark:bg-[#2C244A]/75',
  },
  srt: {
    label: '.SRT',
    barClass: 'bg-[#0E7490] dark:bg-[#38BDF8]',
    activeClass:
      'border-[#0E7490]/55 bg-[#ECFEFF]/85 dark:border-[#38BDF8]/55 dark:bg-[#163644]/75',
  },
  vtt: {
    label: '.VTT',
    barClass: 'bg-[#BE185D] dark:bg-[#F472B6]',
    activeClass:
      'border-[#BE185D]/55 bg-[#FDF2F8]/85 dark:border-[#F472B6]/55 dark:bg-[#401F32]/75',
  },
  log: {
    label: '.LOG',
    barClass: 'bg-[#475569] dark:bg-[#94A3B8]',
    activeClass:
      'border-[#475569]/55 bg-[#F1F5F9]/85 dark:border-[#94A3B8]/55 dark:bg-[#28313E]/75',
  },
  csv: {
    label: '.CSV',
    barClass: 'bg-[#15803D] dark:bg-[#4ADE80]',
    activeClass:
      'border-[#15803D]/55 bg-[#F0FDF4]/85 dark:border-[#4ADE80]/55 dark:bg-[#1C3826]/75',
  },
};

const ALL_FORMATS: SupportedFileType[] = [
  'txt',
  'json',
  'trs',
  'md',
  'srt',
  'vtt',
  'log',
  'csv',
];

export const AnalyticsInsightsRow: React.FC<AnalyticsInsightsRowProps> = ({
  t,
  report,
  activeFormat,
  activeWordFilter,
  onToggleFormat,
  onToggleWordFilter,
  onDownloadGlobalWordsCsv,
}) => {
  const formatBreakdown = useMemo(() => {
    const map = new Map<SupportedFileType, { count: number; words: number }>();
    for (const type of ALL_FORMATS) {
      map.set(type, { count: 0, words: 0 });
    }

    for (const file of report.files) {
      const entry = map.get(file.file_type);
      if (entry) {
        entry.count += 1;
        entry.words += file.word_count;
      }
    }

    const totalWords = Math.max(1, report.total_words);

    // Always show core 3 formats if present, plus any additional formats that actually exist in the loaded set
    return ALL_FORMATS.filter(
      (type) =>
        (map.get(type)?.count ?? 0) > 0 ||
        activeFormat === type ||
        type === 'txt' ||
        type === 'json' ||
        type === 'trs'
    ).map((type) => {
      const entry = map.get(type) ?? { count: 0, words: 0 };
      return {
        type,
        meta: FORMAT_META[type],
        count: entry.count,
        words: entry.words,
        wordPct: Math.round((entry.words / totalWords) * 100),
      };
    });
  }, [report, activeFormat]);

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
              {t.formatShareTitle}
            </h2>
            <span className="text-[11px] text-[#666C78] dark:text-[#98A0AE]">
              {t.formatShareHint}
            </span>
          </div>

          <div className="text-xs text-[#565A62] dark:text-[#A8B0BE]">
            <span className="font-mono tabular-nums">
              {t.filesCount(report.total_files)}
            </span>
            <span aria-hidden="true"> · </span>
            <span className="font-mono tabular-nums">
              {report.total_words}
            </span>{' '}
            {t.wordUnit}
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
                aria-label={t.filterFormatAria(item.meta.label)}
                className={`${item.meta.barClass} h-full cursor-pointer transition-all duration-300 ${
                  activeFormat && activeFormat !== item.type
                    ? 'opacity-35'
                    : 'opacity-100'
                }`}
                style={{ width: `${item.wordPct}%` }}
                title={`${item.meta.label}: ${item.wordPct}%`}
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
                className={`flex cursor-pointer items-center justify-between gap-3 rounded-md border px-3 py-2 text-start transition-colors focus-visible:outline-2 focus-visible:outline-[#0067C0] dark:focus-visible:outline-[#4CC2FF] ${
                  isActive
                    ? item.meta.activeClass
                    : 'border-black/[0.06] bg-black/[0.02] hover:bg-black/[0.04] dark:border-white/[0.06] dark:bg-white/[0.03] dark:hover:bg-white/[0.055]'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`${item.meta.barClass} h-2.5 w-2.5 shrink-0 rounded-full`}
                    aria-hidden="true"
                  />
                  <bdi
                    dir="ltr"
                    className="font-mono text-xs font-semibold text-[#1A1A1A] dark:text-[#F2F2F2]"
                  >
                    {item.meta.label}
                  </bdi>
                  <span className="text-[11px] text-[#565A62] dark:text-[#A8B0BE]">
                    (
                    <span className="font-mono tabular-nums">{item.count}</span>
                    )
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2 whitespace-nowrap">
                  <span className="text-[11px] text-[#565A62] dark:text-[#A8B0BE]">
                    <span className="font-mono tabular-nums">{item.words}</span>{' '}
                    {t.wordUnit}
                  </span>
                  <span
                    aria-hidden="true"
                    className="text-[11px] text-[#8E95A2] dark:text-[#6E7685]"
                  >
                    ·
                  </span>
                  <bdi
                    dir="ltr"
                    className="inline-block min-w-[2.4rem] text-end font-mono text-xs font-semibold text-[#1A1A1A] tabular-nums dark:text-[#F2F2F2]"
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
              {t.globalTopWordsTitle}
            </h2>
          </div>

          {globalTopWords.length > 0 && (
            <button
              type="button"
              onClick={onDownloadGlobalWordsCsv}
              className="winui-btn-subtle inline-flex h-7 cursor-pointer items-center justify-center gap-1 rounded px-2 text-[11px] leading-none font-medium whitespace-nowrap"
              title={t.wordsCsvTitle}
            >
              <Download className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>{t.wordsCsvBtn}</span>
            </button>
          )}
        </div>

        {globalTopWords.length === 0 ? (
          <p className="text-xs text-[#666C78] dark:text-[#9CA4B2]">
            {t.noWordsAfterFilter}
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
                  <span className="font-mono text-[11px] text-[#565A62] tabular-nums dark:text-[#A8B0BE]">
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
