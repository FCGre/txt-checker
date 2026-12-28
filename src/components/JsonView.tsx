import React, { useMemo, useState } from 'react';
import { Braces, Download, FileSpreadsheet } from 'lucide-react';
import { AnalysisReport } from '../types/analyzer';
import {
  serializeReportForPythonJson,
  serializeReportInWorker,
  triggerBlobDownload,
} from '../utils/parallelAnalyzer';
import { CodeBlock } from './CodeBlock';

interface JsonViewProps {
  report: AnalysisReport | null;
  onLoadSamples: () => void;
}

export const JsonView: React.FC<JsonViewProps> = ({ report, onLoadSamples }) => {
  const [pretty, setPretty] = useState(true);

  const jsonOutput = useMemo(() => {
    if (!report) return '';
    return serializeReportForPythonJson(report, pretty);
  }, [report, pretty]);

  const handleDownloadJson = async () => {
    if (!report) return;
    const blob = await serializeReportInWorker(report, 'json', pretty);
    triggerBlobDownload(blob, 'results.json');
  };

  const handleDownloadCsv = async () => {
    if (!report) return;
    const blob = await serializeReportInWorker(report, 'csv', true);
    triggerBlobDownload(blob, 'results.csv');
  };

  return (
    <div className="winui-enter space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-normal leading-tight text-[#1A1A1A] dark:text-[#F5F5F5]">
            خروجی <bdi dir="ltr">JSON</bdi> (مطابق{' '}
            <bdi dir="ltr" className="font-mono text-2xl">
              dataclass
            </bdi>
            )
          </h1>
          <p className="mt-1 text-sm leading-7 text-[#565A62] dark:text-[#B8BDC7]">
            این ساختار دقیقاً همان خروجی است که تابع{' '}
            <bdi dir="ltr" className="font-mono">
              save_report_json()
            </bdi>{' '}
            در پایتون تولید و ذخیره می‌کند.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="قالب نمایش JSON"
            className="inline-flex items-center gap-1 rounded-md border border-black/[0.08] bg-black/[0.035] p-1 dark:border-white/[0.08] dark:bg-white/[0.05]"
          >
            <button
              type="button"
              onClick={() => setPretty(true)}
              className={`cursor-pointer rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                pretty
                  ? 'bg-[#FFFFFF] text-[#0067C0] shadow-xs dark:bg-[#3A3D44] dark:text-[#4CC2FF]'
                  : 'text-[#555961] hover:text-[#1A1A1A] dark:text-[#B4BAC4] dark:hover:text-[#FFFFFF]'
              }`}
            >
              مرتب (indent=2)
            </button>
            <button
              type="button"
              onClick={() => setPretty(false)}
              className={`cursor-pointer rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                !pretty
                  ? 'bg-[#FFFFFF] text-[#0067C0] shadow-xs dark:bg-[#3A3D44] dark:text-[#4CC2FF]'
                  : 'text-[#555961] hover:text-[#1A1A1A] dark:text-[#B4BAC4] dark:hover:text-[#FFFFFF]'
              }`}
            >
              فشرده
            </button>
          </div>

          <button
            type="button"
            onClick={handleDownloadCsv}
            disabled={!report}
            className="winui-btn-subtle inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-3.5 py-2 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
            <span>دانلود CSV (اکسل)</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadJson}
            disabled={!report}
            className="winui-btn-accent inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-4 py-2 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>دانلود results.json</span>
          </button>
        </div>
      </div>

      {!report ? (
        <div className="winui-card rounded-lg px-6 py-14 text-center">
          <Braces
            className="mx-auto h-9 w-9 text-[#8E95A2] dark:text-[#78808E]"
            aria-hidden="true"
          />
          <h2 className="mt-3 font-display text-xl font-normal text-[#1A1A1A] dark:text-[#F5F5F5]">
            هنوز خروجی <bdi dir="ltr">JSON</bdi> تولید نشده است
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-[#565A62] dark:text-[#B8BDC7]">
            ابتدا یک پوشه را تحلیل کنید یا فایل‌های نمونه را بارگذاری کنید تا خروجی{' '}
            <bdi dir="ltr" className="font-mono">
              JSON
            </bdi>{' '}
            ساخته شود.
          </p>
          <button
            type="button"
            onClick={onLoadSamples}
            className="winui-btn-accent mt-5 cursor-pointer rounded-md px-4 py-2 text-sm font-medium"
          >
            تحلیل فایل‌های نمونه
          </button>
        </div>
      ) : (
        <CodeBlock
          code={jsonOutput}
          language="json"
          fileName="results.json"
          maxHeightClass="max-h-[680px]"
        />
      )}
    </div>
  );
};
