import React, { useMemo } from 'react';
import { Layers } from 'lucide-react';
import { AnalysisReport, SupportedFileType } from '../types/analyzer';

interface AnalyticsInsightsRowProps {
  report: AnalysisReport;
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

export const AnalyticsInsightsRow: React.FC<AnalyticsInsightsRowProps> = ({
  report,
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

  return (
    <div className="winui-card flex flex-col gap-3.5 rounded-lg p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Layers
            className="h-4 w-4 shrink-0 text-[#0067C0] dark:text-[#4CC2FF]"
            aria-hidden="true"
          />
          <h2 className="font-display text-lg font-normal text-[#1A1A1A] dark:text-[#F5F5F5]">
            سهم فرمت‌ها
          </h2>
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
            <div
              key={item.type}
              className={`${FORMAT_BAR_CLASSES[item.type]} h-full transition-all duration-300`}
              style={{ width: `${item.wordPct}%` }}
              title={`${item.label}: ${item.wordPct}%`}
            />
          ) : null
        )}
      </div>

      {/* Per-format breakdown cards */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {formatBreakdown.map((item) => (
          <div
            key={item.type}
            className="flex items-center justify-between gap-3 rounded-md border border-black/[0.06] bg-black/[0.02] px-3 py-2 dark:border-white/[0.06] dark:bg-white/[0.03]"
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
                (<span className="font-mono tabular-nums">{item.count}</span> فایل)
              </span>
            </div>
            <div className="text-left">
              <span className="font-mono text-xs font-semibold tabular-nums text-[#1A1A1A] dark:text-[#F2F2F2]">
                {item.wordPct}%
              </span>
              <span className="mr-1.5 text-[11px] text-[#565A62] dark:text-[#A8B0BE]">
                <span className="font-mono tabular-nums">{item.words}</span> کلمه
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
