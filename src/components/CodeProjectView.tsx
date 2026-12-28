import React, { useState } from 'react';
import { Archive, Check, FileCode2, FileText, Package } from 'lucide-react';
import { PYTHON_PROJECT_FILES } from '../data/pythonProject';
import { AnalysisReport } from '../types/analyzer';
import { CodeBlock } from './CodeBlock';

interface CodeProjectViewProps {
  report: AnalysisReport | null;
  onOpenBuildTab: () => void;
}

export const CodeProjectView: React.FC<CodeProjectViewProps> = ({
  report,
  onOpenBuildTab,
}) => {
  const [selectedId, setSelectedId] = useState<string>(PYTHON_PROJECT_FILES[0].id);
  const [zipBusy, setZipBusy] = useState(false);
  const [zipDone, setZipDone] = useState(false);

  const activeFile =
    PYTHON_PROJECT_FILES.find((file) => file.id === selectedId) ??
    PYTHON_PROJECT_FILES[0];

  const handleDownloadZip = async () => {
    setZipBusy(true);
    try {
      const { downloadCompleteProjectZip } = await import(
        '../utils/zipExporter'
      );
      await downloadCompleteProjectZip(report);
      setZipDone(true);
      setTimeout(() => setZipDone(false), 2400);
    } finally {
      setZipBusy(false);
    }
  };

  return (
    <div className="winui-enter space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-normal leading-tight text-[#1A1A1A] dark:text-[#F5F5F5]">
            سورس‌کد پایتون ۳.۱۵ و <bdi dir="ltr">WinUI 3</bdi>
          </h1>
          <p className="mt-1 text-sm leading-7 text-[#565A62] dark:text-[#B8BDC7]">
            کدها کوتاه، تمیز و خوانا نوشته شده‌اند. همه فایل‌ها به‌صورت تکی یا یک‌جا (<bdi dir="ltr" className="font-mono">ZIP</bdi>) قابل دریافت‌اند.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenBuildTab}
            className="winui-btn-subtle inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-3.5 py-2 text-xs font-medium"
          >
            <Package className="h-3.5 w-3.5" aria-hidden="true" />
            <span>ساخت فایل exe</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadZip}
            disabled={zipBusy}
            className="winui-btn-accent inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-md px-4 py-2 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-60"
          >
            {zipDone ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>فایل ZIP دانلود شد</span>
              </>
            ) : (
              <>
                <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{zipBusy ? 'در حال بسته‌بندی...' : 'دانلود کل پروژه (.zip)'}</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
        {/* Project File List */}
        <div className="winui-card overflow-hidden rounded-lg lg:col-span-4 xl:col-span-3">
          <div className="border-b border-black/[0.06] px-4 py-2.5 text-xs font-medium text-[#565A62] dark:border-white/[0.07] dark:text-[#B4BAC4]">
            فایل‌های پروژه ({PYTHON_PROJECT_FILES.length} فایل)
          </div>
          <nav className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
            {PYTHON_PROJECT_FILES.map((file) => {
              const isActive = file.id === activeFile.id;
              const isCode = file.language === 'python' || file.language === 'xml';
              return (
                <button
                  key={file.id}
                  type="button"
                  onClick={() => setSelectedId(file.id)}
                  className={`relative flex w-full cursor-pointer items-start gap-2.5 px-4 py-3 text-right transition-colors ${
                    isActive
                      ? 'bg-black/[0.04] text-[#005FB8] dark:bg-white/[0.065] dark:text-[#4CC2FF]'
                      : 'text-[#1A1A1A] hover:bg-black/[0.025] dark:text-[#EFEFEF] dark:hover:bg-white/[0.04]'
                  }`}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="winui-indicator absolute right-0 top-1/2 h-5 w-[3px] rounded-full bg-[#0067C0] dark:bg-[#4CC2FF]"
                    />
                  )}
                  {isCode ? (
                    <FileCode2
                      className="mt-0.5 h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <FileText
                      className="mt-0.5 h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div
                      dir="ltr"
                      className="truncate text-right font-mono text-[13px] font-medium"
                    >
                      {file.fileName}
                    </div>
                    <div className="mt-0.5 truncate text-[11.5px] text-[#5C616B] dark:text-[#A9B0BC]">
                      {file.title}
                    </div>
                  </div>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Active File Explanation & Code */}
        <div className="space-y-4 lg:col-span-8 xl:col-span-9">
          <div className="winui-card rounded-lg p-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#565A62] dark:text-[#B4BAC4]">
              <span dir="ltr" className="font-mono font-medium text-[#1A1A1A] dark:text-[#F2F2F2]">
                {activeFile.fileName}
              </span>
              <span aria-hidden="true">·</span>
              <span>{activeFile.language.toUpperCase()}</span>
            </div>
            <h2 className="mt-1 font-display text-xl font-normal text-[#1A1A1A] dark:text-[#F5F5F5]">
              {activeFile.title}
            </h2>
            <p className="mt-1.5 text-sm leading-7 text-[#4A4E57] dark:text-[#CBCFD8]">
              {activeFile.summary}
            </p>
            <ul className="mt-3 list-disc space-y-1.5 ps-5 text-xs leading-6 text-[#4A4E57] dark:text-[#C4C9D2]">
              {activeFile.keyPoints.map((point, idx) => (
                <li key={idx}>{point}</li>
              ))}
            </ul>
          </div>

          <CodeBlock
            code={activeFile.code}
            language={activeFile.language}
            fileName={activeFile.fileName}
            maxHeightClass="max-h-[600px]"
          />
        </div>
      </div>
    </div>
  );
};
