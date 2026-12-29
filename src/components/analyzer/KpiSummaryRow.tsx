import React, { useEffect, useRef, useState } from 'react';
import { Messages } from '../../i18n';
import { AnalysisReport } from '../../types/analyzer';
import { formatBytes } from '../../utils/fileIo';

interface KpiSummaryRowProps {
  t: Messages;
  report: AnalysisReport;
}

function useAnimatedNumber(target: number, durationMs = 340): number {
  const [display, setDisplay] = useState<number>(target);
  const currentRef = useRef<number>(target);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || currentRef.current === target) {
      currentRef.current = target;
      setDisplay(target);
      return;
    }

    const from = currentRef.current;
    const diff = target - from;
    const start = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const nextValue = from + diff * eased;
      currentRef.current = nextValue;
      setDisplay(nextValue);
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        currentRef.current = target;
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, durationMs]);

  return display;
}

export const KpiSummaryRow: React.FC<KpiSummaryRowProps> = ({ t, report }) => {
  const totalFiles = useAnimatedNumber(report.total_files);
  const totalLines = useAnimatedNumber(report.total_lines);
  const totalWords = useAnimatedNumber(report.total_words);
  const uniqueWords = useAnimatedNumber(report.total_unique_words ?? 0);
  const execMs = useAnimatedNumber(report.execution_time_ms);

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      <div className="winui-card winui-card-hover winui-stagger-1 rounded-lg p-3.5">
        <div className="text-xs text-[#565A62] dark:text-[#B4BAC4]">
          {t.kpiFiles}
        </div>
        <div className="mt-1 flex items-baseline gap-1.5 font-mono text-2xl font-semibold text-[#1A1A1A] tabular-nums dark:text-[#F5F5F5]">
          <span>{Math.round(totalFiles)}</span>
          <bdi
            dir="ltr"
            className="text-[11px] font-medium text-[#666C78] dark:text-[#9CA4B2]"
          >
            {formatBytes(report.total_bytes ?? 0)}
          </bdi>
        </div>
      </div>

      <div className="winui-card winui-card-hover winui-stagger-2 rounded-lg p-3.5">
        <div className="text-xs text-[#565A62] dark:text-[#B4BAC4]">
          {t.kpiLines}
        </div>
        <div className="mt-1 font-mono text-2xl font-semibold text-[#1A1A1A] tabular-nums dark:text-[#F5F5F5]">
          {Math.round(totalLines)}
        </div>
      </div>

      <div className="winui-card winui-card-hover winui-stagger-3 rounded-lg p-3.5">
        <div className="text-xs text-[#565A62] dark:text-[#B4BAC4]">
          {t.kpiWords}
        </div>
        <div className="mt-1 font-mono text-2xl font-semibold text-[#1A1A1A] tabular-nums dark:text-[#F5F5F5]">
          {Math.round(totalWords)}
        </div>
      </div>

      <div className="winui-card winui-card-hover winui-stagger-4 rounded-lg p-3.5">
        <div className="text-xs text-[#565A62] dark:text-[#B4BAC4]">
          {t.kpiUniqueDiversity}
        </div>
        <div className="mt-1 flex items-baseline gap-1.5 font-mono text-2xl font-semibold text-[#1A1A1A] tabular-nums dark:text-[#F5F5F5]">
          <span>{Math.round(uniqueWords)}</span>
          <bdi
            dir="ltr"
            className="text-[11px] font-medium text-[#0067C0] dark:text-[#4CC2FF]"
          >
            {(report.lexical_diversity_pct ?? 0).toFixed(1)}%
          </bdi>
        </div>
      </div>

      <div className="winui-card winui-card-hover winui-stagger-4 rounded-lg p-3.5">
        <div className="text-xs text-[#565A62] dark:text-[#B4BAC4]">
          {t.kpiCharsAvg}
        </div>
        <div className="mt-1 flex items-baseline gap-1.5 font-mono text-xl font-semibold text-[#1A1A1A] tabular-nums dark:text-[#F5F5F5]">
          <span>{report.total_chars ?? 0}</span>
          <span className="text-[11px] font-medium text-[#666C78] dark:text-[#9CA4B2]">
            · {(report.avg_word_length ?? 0).toFixed(1)}
          </span>
        </div>
      </div>

      <div className="winui-card winui-card-hover winui-stagger-4 rounded-lg p-3.5">
        <div className="text-xs text-[#565A62] dark:text-[#B4BAC4]">
          {t.kpiExecTime}
        </div>
        <div className="mt-1 flex items-baseline gap-1.5 font-mono text-2xl font-semibold text-[#0067C0] tabular-nums dark:text-[#4CC2FF]">
          <bdi dir="ltr">{execMs.toFixed(2)}</bdi>
          <span className="text-xs font-medium text-[#565A62] dark:text-[#B4BAC4]">
            ms
          </span>
        </div>
      </div>
    </div>
  );
};
