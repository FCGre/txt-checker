import React, { useEffect, useRef, useState } from 'react';
import { AnalysisReport } from '../../types/analyzer';

interface KpiSummaryRowProps {
  report: AnalysisReport;
}

function useAnimatedNumber(target: number, durationMs = 340): number {
  const [display, setDisplay] = useState<number>(target);
  const prevRef = useRef<number>(target);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || prevRef.current === target) {
      prevRef.current = target;
      setDisplay(target);
      return;
    }

    const from = prevRef.current;
    const diff = target - from;
    const start = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(from + diff * eased);
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        prevRef.current = target;
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, durationMs]);

  return display;
}

export const KpiSummaryRow: React.FC<KpiSummaryRowProps> = ({ report }) => {
  const totalFiles = useAnimatedNumber(report.total_files);
  const totalLines = useAnimatedNumber(report.total_lines);
  const totalWords = useAnimatedNumber(report.total_words);
  const execMs = useAnimatedNumber(report.execution_time_ms);

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <div className="winui-card winui-card-hover winui-stagger-1 rounded-lg p-4">
        <div className="text-xs text-[#565A62] dark:text-[#B4BAC4]">
          تعداد فایل‌ها
        </div>
        <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#1A1A1A] dark:text-[#F5F5F5]">
          {Math.round(totalFiles)}
        </div>
      </div>

      <div className="winui-card winui-card-hover winui-stagger-2 rounded-lg p-4">
        <div className="text-xs text-[#565A62] dark:text-[#B4BAC4]">
          مجموع خطوط
        </div>
        <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#1A1A1A] dark:text-[#F5F5F5]">
          {Math.round(totalLines)}
        </div>
      </div>

      <div className="winui-card winui-card-hover winui-stagger-3 rounded-lg p-4">
        <div className="text-xs text-[#565A62] dark:text-[#B4BAC4]">
          مجموع کلمات
        </div>
        <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#1A1A1A] dark:text-[#F5F5F5]">
          {Math.round(totalWords)}
        </div>
      </div>

      <div className="winui-card winui-card-hover winui-stagger-4 rounded-lg p-4">
        <div className="text-xs text-[#565A62] dark:text-[#B4BAC4]">
          زمان اجرا (دکوراتور زمان‌سنج)
        </div>
        <div className="mt-1.5 flex items-baseline gap-1.5 font-mono text-2xl font-semibold tabular-nums text-[#0067C0] dark:text-[#4CC2FF]">
          <bdi dir="ltr">{execMs.toFixed(2)}</bdi>
          <span className="text-xs font-medium text-[#565A62] dark:text-[#B4BAC4]">
            ms
          </span>
        </div>
      </div>
    </div>
  );
};
