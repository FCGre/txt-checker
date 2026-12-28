import React, { useDeferredValue, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Cpu,
  Download,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  History,
  Play,
  RotateCcw,
  Upload,
} from 'lucide-react';
import {
  AnalysisOptions,
  AnalysisReport,
  FileResult,
  InputTextFile,
  SupportedFileType,
  WorkerAllocation,
} from '../types/analyzer';
import { HistoryEntry } from '../utils/historyStore';
import {
  isSupportedFileName,
  readFilesWithQueue,
  serializeReportForPythonJson,
  serializeReportInWorker,
  triggerBlobDownload,
} from '../utils/parallelAnalyzer';
import { AnalyticsInsightsRow } from './AnalyticsInsightsRow';
import { FileDetailPanel } from './FileDetailPanel';
import { ToastTone } from './ToastHost';
import { AnalysisFiltersBar } from './analyzer/AnalysisFiltersBar';
import { HistoryDrawer } from './analyzer/HistoryDrawer';
import { KpiSummaryRow } from './analyzer/KpiSummaryRow';
import { ResultsDataGrid, SortKey } from './analyzer/ResultsDataGrid';

interface AnalyzerViewProps {
  sourceFiles: InputTextFile[];
  folderName: string;
  isSampleData: boolean;
  workerAllocation: WorkerAllocation;
  options: AnalysisOptions;
  isRunning: boolean;
  progress: { done: number; total: number };
  report: AnalysisReport | null;
  history: HistoryEntry[];
  errorMessage: string | null;
  onOptionsChange: (options: AnalysisOptions) => void;
  onSelectFiles: (
    files: InputTextFile[],
    folderLabel: string,
    isSample: boolean
  ) => void;
  onLoadSamples: () => void;
  onRerun: () => void;
  onClear: () => void;
  onRestoreHistory: (entry: HistoryEntry) => void;
  onRemoveHistoryItem: (id: string) => void;
  onClearHistory: () => void;
  onOpenJsonTab: () => void;
  onNotify: (tone: ToastTone, text: string) => void;
}

export const AnalyzerView: React.FC<AnalyzerViewProps> = ({
  sourceFiles,
  folderName,
  isSampleData,
  workerAllocation,
  options,
  isRunning,
  progress,
  report,
  history,
  errorMessage,
  onOptionsChange,
  onSelectFiles,
  onLoadSamples,
  onRerun,
  onClear,
  onRestoreHistory,
  onRemoveHistoryItem,
  onClearHistory,
  onOpenJsonTab,
  onNotify,
}) => {
  const folderInputRef = useRef<HTMLInputElement>(null);
  const singleFileInputRef = useRef<HTMLInputElement>(null);
  const filesInputRef = useRef<HTMLInputElement>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearch = useDeferredValue(searchQuery);
  const [sortBy, setSortBy] = useState<SortKey>('words');
  const [formatFilter, setFormatFilter] = useState<SupportedFileType | null>(null);
  const [selectedFilePath, setSelectedFilePath] = useState<string | null>(null);
  const [copiedJson, setCopiedJson] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const readFileList = async (fileList: FileList | File[]) => {
    setLocalError(null);
    const allFiles = Array.from(fileList);
    const supportedFiles = allFiles.filter((file) =>
      isSupportedFileName(file.name)
    );

    if (supportedFiles.length === 0) {
      const msg =
        'هیچ فایل پشتیبانی‌شده‌ای (.txt .json یا .trs) در انتخاب شما پیدا نشد.';
      setLocalError(msg);
      onNotify('error', msg);
      return;
    }

    const loaded = await readFilesWithQueue(supportedFiles, 6);

    const firstRel = loaded[0]?.relativePath ?? '';
    const detectedFolder = firstRel.includes('/')
      ? firstRel.split('/')[0]
      : loaded.length === 1
      ? loaded[0].name
      : `انتخاب دستی (${loaded.length} فایل)`;

    setSelectedFilePath(null);
    onSelectFiles(loaded, detectedFolder, false);
    onNotify('info', `${loaded.length} فایل برای تحلیل موازی بارگذاری شد.`);
  };

  const handleFolderInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      await readFileList(e.target.files);
    }
    e.target.value = '';
  };

  const handleFilesInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      await readFileList(e.target.files);
    }
    e.target.value = '';
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await readFileList(e.dataTransfer.files);
    }
  };

  const filteredAndSortedFiles = useMemo(() => {
    if (!report) return [];
    const query = deferredSearch.trim().toLowerCase();
    const filtered = report.files.filter((file) => {
      if (formatFilter && file.file_type !== formatFilter) return false;
      if (!query) return true;
      return (
        file.file_name.toLowerCase().includes(query) ||
        file.relative_path.toLowerCase().includes(query) ||
        file.most_common_word.toLowerCase().includes(query)
      );
    });

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'lines':
          return b.line_count - a.line_count;
        case 'name':
          return a.file_name.localeCompare(b.file_name);
        case 'time':
          return b.duration_ms - a.duration_ms;
        case 'words':
        default:
          return b.word_count - a.word_count;
      }
    });
  }, [report, deferredSearch, formatFilter, sortBy]);

  const activeDetail: FileResult | null = useMemo(() => {
    if (!report || report.files.length === 0) return null;
    if (selectedFilePath) {
      return (
        report.files.find((f) => f.relative_path === selectedFilePath) ??
        filteredAndSortedFiles[0] ??
        null
      );
    }
    return filteredAndSortedFiles[0] ?? null;
  }, [report, selectedFilePath, filteredAndSortedFiles]);

  const handleDownloadJson = async () => {
    if (!report) return;
    const blob = await serializeReportInWorker(report, 'json', true);
    triggerBlobDownload(blob, 'results.json');
    onNotify('success', 'فایل results.json دانلود شد.');
  };

  const handleDownloadCsv = async () => {
    if (!report) return;
    const blob = await serializeReportInWorker(report, 'csv', true);
    triggerBlobDownload(blob, 'results.csv');
    onNotify('success', 'فایل اکسل results.csv (UTF-8 BOM) دانلود شد.');
  };

  const handleCopyJson = async () => {
    if (!report) return;
    try {
      await navigator.clipboard.writeText(
        serializeReportForPythonJson(report, true)
      );
      setCopiedJson(true);
      onNotify('success', 'خروجی JSON در کلیپ‌بورد کپی شد.');
      setTimeout(() => setCopiedJson(false), 1800);
    } catch {
      onNotify('error', 'امکان کپی خودکار در کلیپ‌بورد وجود ندارد.');
    }
  };

  const combinedError = localError || errorMessage;

  return (
    <div className="winui-enter space-y-5">
      {/* Hidden native pickers */}
      <input
        ref={folderInputRef}
        type="file"
        multiple
        webkitdirectory=""
        className="hidden"
        onChange={handleFolderInput}
      />
      <input
        ref={singleFileInputRef}
        type="file"
        accept=".txt,.json,.trs,text/plain,application/json,text/xml,application/xml"
        className="hidden"
        onChange={handleFilesInput}
      />
      <input
        ref={filesInputRef}
        type="file"
        multiple
        accept=".txt,.json,.trs,text/plain,application/json,text/xml,application/xml"
        className="hidden"
        onChange={handleFilesInput}
      />

      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-normal leading-tight text-[#1A1A1A] dark:text-[#F5F5F5]">
            تحلیلگر موازی فایل‌های متنی
          </h1>
          <p className="mt-1 text-sm leading-7 text-[#565A62] dark:text-[#B8BDC7]">
            پوشه یا فایل‌های <bdi dir="ltr" className="font-mono">.txt</bdi>{' '}
            <bdi dir="ltr" className="font-mono">.json</bdi> و{' '}
            <bdi dir="ltr" className="font-mono">.trs</bdi> را انتخاب کنید تا تعداد خطوط، کلمات و پرتکرارترین کلمه محاسبه شود.
          </p>
        </div>

        {/* Clean responsive action row */}
        <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0 sm:flex-wrap sm:items-center">
          <button
            type="button"
            onClick={onRerun}
            disabled={sourceFiles.length === 0 || isRunning}
            className="winui-btn-subtle inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 py-2 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            <span>تحلیل مجدد</span>
          </button>

          <button
            type="button"
            onClick={handleCopyJson}
            disabled={!report}
            className="winui-btn-subtle inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 py-2 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-50"
          >
            {copiedJson ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#0F7B0F] dark:text-[#6CCB5F]" aria-hidden="true" />
                <span>کپی شد</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>کپی JSON</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadCsv}
            disabled={!report}
            className="winui-btn-subtle inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 py-2 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
            <span>دانلود CSV</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadJson}
            disabled={!report}
            className="winui-btn-accent inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-4 py-2 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>results.json</span>
          </button>
        </div>
      </div>

      {/* Command Card, Dropzone & Smart Auto Worker Readout */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`rounded-lg p-4 transition-colors ${
          isDragging
            ? 'border border-[#0067C0] bg-[#EBF4FC]/90 dark:border-[#4CC2FF] dark:bg-[#1E2F3E]/90'
            : 'winui-card'
        }`}
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="grid min-w-0 flex-1 grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:items-center">
            <button
              type="button"
              onClick={() => folderInputRef.current?.click()}
              className="winui-btn-accent inline-flex w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0067C0] sm:w-auto"
            >
              <FolderOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>انتخاب پوشه</span>
            </button>

            <button
              type="button"
              onClick={() => singleFileInputRef.current?.click()}
              className="winui-btn-subtle inline-flex w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md px-3.5 py-2 text-sm font-medium sm:w-auto"
            >
              <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>انتخاب فایل تکی</span>
            </button>

            <button
              type="button"
              onClick={() => filesInputRef.current?.click()}
              className="winui-btn-subtle inline-flex w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md px-3.5 py-2 text-sm font-medium sm:w-auto"
            >
              <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>انتخاب چند فایل</span>
            </button>

            <button
              type="button"
              onClick={onLoadSamples}
              className="winui-btn-subtle inline-flex w-full cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium sm:w-auto sm:border-transparent sm:bg-transparent sm:shadow-none sm:backdrop-blur-none sm:hover:bg-black/[0.045] sm:dark:border-transparent sm:dark:bg-transparent sm:dark:hover:bg-white/[0.065]"
            >
              <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>فایل‌های نمونه</span>
            </button>

            {history.length > 0 && (
              <button
                type="button"
                onClick={() => setShowHistory((prev) => !prev)}
                className={`inline-flex w-full cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md border px-2.5 py-2 text-xs font-medium transition-colors sm:w-auto ${
                  showHistory
                    ? 'border-[#0067C0]/30 bg-[#0067C0]/10 text-[#005BA9] dark:border-[#4CC2FF]/35 dark:bg-[#4CC2FF]/15 dark:text-[#4CC2FF]'
                    : 'border-black/[0.08] text-[#5C616B] hover:bg-black/[0.045] sm:border-transparent dark:border-white/[0.08] dark:text-[#AEB5C2] dark:hover:bg-white/[0.06] sm:dark:border-transparent'
                }`}
              >
                <History className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>تاریخچه ({history.length})</span>
              </button>
            )}

            {sourceFiles.length > 0 && (
              <button
                type="button"
                onClick={onClear}
                className={`inline-flex w-full cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-md border border-black/[0.08] px-2.5 py-2 text-xs font-medium text-[#5C616B] transition-colors hover:bg-black/[0.045] hover:text-[#1A1A1A] sm:w-auto sm:border-transparent dark:border-white/[0.08] dark:text-[#AEB5C2] dark:hover:bg-white/[0.06] dark:hover:text-[#FFFFFF] sm:dark:border-transparent ${
                  history.length === 0 ? 'col-span-2 sm:col-span-1' : ''
                }`}
              >
                <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>پاک کردن</span>
              </button>
            )}
          </div>

          <div
            title={`${workerAllocation.reason} (${workerAllocation.cpuCores} هسته منطقی شناسایی شد)`}
            className="flex items-center gap-2.5 rounded-md border border-black/[0.08] bg-black/[0.03] px-3 py-1.5 text-xs dark:border-white/[0.09] dark:bg-white/[0.04]"
          >
            <Cpu
              className="h-3.5 w-3.5 shrink-0 text-[#0067C0] dark:text-[#4CC2FF]"
              aria-hidden="true"
            />
            <div className="leading-snug">
              <div className="flex items-center gap-1.5 text-[#1A1A1A] dark:text-[#F0F2F5]">
                <span>ورکر خودکار:</span>
                <span className="font-mono font-semibold tabular-nums text-[#0067C0] dark:text-[#4CC2FF]">
                  {workerAllocation.workers}
                </span>
                <span className="text-[11px] text-[#565A62] dark:text-[#A8B0BE]">
                  از <span className="font-mono tabular-nums">{workerAllocation.cpuCores}</span> هسته
                </span>
              </div>
              <div className="text-[11px] text-[#565A62] dark:text-[#A8B0BE]">
                {workerAllocation.reason}
              </div>
            </div>
          </div>
        </div>

        <AnalysisFiltersBar
          options={options}
          onOptionsChange={onOptionsChange}
        />

        <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-black/[0.06] pt-2.5 text-xs text-[#565A62] dark:border-white/[0.07] dark:text-[#B4BAC4]">
          <span>پوشه فعلی:</span>
          <bdi
            dir="ltr"
            className="font-mono font-medium text-[#1A1A1A] dark:text-[#F0F0F0]"
          >
            {folderName || 'انتخاب نشده'}
          </bdi>
          {sourceFiles.length > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{sourceFiles.length}</span> فایل
            </>
          )}
          {isSampleData && sourceFiles.length > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span>فایل‌های نمونه</span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span>
            پشتیبانی از <bdi dir="ltr" className="font-mono">.txt</bdi>{' '}
            <bdi dir="ltr" className="font-mono">.json</bdi> و{' '}
            <bdi dir="ltr" className="font-mono">.trs</bdi> (و کشیدن و رها کردن)
          </span>
        </div>

        {combinedError && (
          <div className="mt-3 rounded-md border border-[#E5B8B8] bg-[#FDECEC] px-3 py-2 text-xs text-[#8A1C1C] dark:border-[#6B3232] dark:bg-[#3B2121] dark:text-[#F5B5B5]">
            {combinedError}
          </div>
        )}

        {isRunning && (
          <div className="mt-3 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-[#565A62] dark:text-[#B4BAC4]">
              <span>در حال پردازش موازی فایل‌ها...</span>
              <span className="font-mono tabular-nums">
                {progress.done} / {progress.total}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/[0.08] dark:bg-white/[0.12]">
              <div
                className="h-full bg-[#0067C0] transition-transform duration-150 dark:bg-[#4CC2FF]"
                style={{
                  transformOrigin: 'right',
                  transform: `scaleX(${
                    progress.total > 0 ? progress.done / progress.total : 0
                  })`,
                }}
              />
            </div>
          </div>
        )}
      </div>

      {showHistory && (
        <HistoryDrawer
          items={history}
          onRestore={(entry) => {
            onRestoreHistory(entry);
            setShowHistory(false);
            setSelectedFilePath(null);
            onNotify('info', `گزارش «${entry.folderPath}» بازیابی شد.`);
          }}
          onRemove={onRemoveHistoryItem}
          onClearAll={() => {
            onClearHistory();
            setShowHistory(false);
            onNotify('info', 'تاریخچه تحلیل‌ها پاک شد.');
          }}
        />
      )}

      {report && <KpiSummaryRow report={report} />}

      {report && report.files.length > 0 && (
        <AnalyticsInsightsRow
          report={report}
          activeFormat={formatFilter}
          onToggleFormat={(type) =>
            setFormatFilter((prev) => (prev === type ? null : type))
          }
        />
      )}

      {!report || report.files.length === 0 ? (
        <div className="winui-card rounded-lg px-6 py-14 text-center">
          <FileText
            className="mx-auto h-9 w-9 text-[#8E95A2] dark:text-[#78808E]"
            aria-hidden="true"
          />
          <h2 className="font-display mt-3 text-xl font-normal text-[#1A1A1A] dark:text-[#F5F5F5]">
            هنوز فایلی تحلیل نشده است
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-[#565A62] dark:text-[#B8BDC7]">
            یک پوشه یا فایل <bdi dir="ltr" className="font-mono">.txt</bdi>{' '}
            <bdi dir="ltr" className="font-mono">.json</bdi> یا{' '}
            <bdi dir="ltr" className="font-mono">.trs</bdi> را انتخاب کنید یا روی ۷ فایل نمونه تست بگیرید.
          </p>
          <div className="mt-5 flex justify-center gap-2.5">
            <button
              type="button"
              onClick={onLoadSamples}
              className="winui-btn-accent cursor-pointer rounded-md px-4 py-2 text-sm font-medium"
            >
              بارگذاری فایل‌های نمونه
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12 xl:items-start">
          <ResultsDataGrid
            totalFilesCount={report.files.length}
            filteredFiles={filteredAndSortedFiles}
            searchQuery={searchQuery}
            sortBy={sortBy}
            formatFilter={formatFilter}
            selectedRelativePath={activeDetail?.relative_path ?? null}
            onSearchChange={setSearchQuery}
            onSortChange={setSortBy}
            onClearFormatFilter={() => setFormatFilter(null)}
            onSelectFile={setSelectedFilePath}
            onOpenJsonTab={onOpenJsonTab}
          />

          {activeDetail && <FileDetailPanel file={activeDetail} />}
        </div>
      )}
    </div>
  );
};
