import React, {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Check,
  ClipboardPaste,
  Copy,
  Cpu,
  Download,
  FileCode2,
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
  AnalysisProgress,
  AnalysisReport,
  FileResult,
  InputTextFile,
  SupportedFileType,
  WorkerAllocation,
} from '../types/analyzer';
import { HistoryEntry } from '../utils/historyStore';
import {
  buildSubsetReport,
  formatBytes,
  isSupportedFileName,
  readFilesWithQueue,
  serializeReportForPythonJson,
  serializeReportInWorker,
  serializeReportToMarkdown,
  triggerBlobDownload,
} from '../utils/parallelAnalyzer';
import { AnalyticsInsightsRow } from './AnalyticsInsightsRow';
import { FileDetailPanel } from './FileDetailPanel';
import { ToastTone } from './ToastHost';
import { AnalysisFiltersBar } from './analyzer/AnalysisFiltersBar';
import { HistoryDrawer } from './analyzer/HistoryDrawer';
import { KpiSummaryRow } from './analyzer/KpiSummaryRow';
import { PasteTextModal } from './analyzer/PasteTextModal';
import { ResultsDataGrid, SortDir, SortKey } from './analyzer/ResultsDataGrid';

const ACCEPT_EXTENSIONS =
  '.txt,.json,.trs,.md,.srt,.vtt,.log,.csv,text/plain,application/json,text/xml,application/xml,text/markdown,text/csv';

interface AnalyzerViewProps {
  sourceFiles: InputTextFile[];
  folderName: string;
  isSampleData: boolean;
  workerAllocation: WorkerAllocation;
  options: AnalysisOptions;
  isRunning: boolean;
  progress: AnalysisProgress;
  report: AnalysisReport | null;
  history: HistoryEntry[];
  errorMessage: string | null;
  onReadingProgress: (
    done: number,
    total: number,
    etaMs: number | null,
    loadedBytes?: number,
    totalBytes?: number
  ) => void;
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
  onNotify: (tone: ToastTone, text: string) => void;
}

function formatEta(etaMs: number | null): string | null {
  if (etaMs === null || etaMs < 100) return null;
  if (etaMs < 1000) return `~${Math.round(etaMs)} ms`;
  return `~${(etaMs / 1000).toFixed(1)} ثانیه`;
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
  onReadingProgress,
  onOptionsChange,
  onSelectFiles,
  onLoadSamples,
  onRerun,
  onClear,
  onRestoreHistory,
  onRemoveHistoryItem,
  onClearHistory,
  onNotify,
}) => {
  const folderInputRef = useRef<HTMLInputElement>(null);
  const singleFileInputRef = useRef<HTMLInputElement>(null);
  const filesInputRef = useRef<HTMLInputElement>(null);
  const dragDepthRef = useRef(0);
  const shortcutHandledRef = useRef(false);
  const copyJsonTimerRef = useRef<number | null>(null);
  const copyMdTimerRef = useRef<number | null>(null);

  const [isWindowDragging, setIsWindowDragging] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearch = useDeferredValue(searchQuery);
  const [useRegexSearch, setUseRegexSearch] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>('words');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [formatFilter, setFormatFilter] = useState<SupportedFileType | null>(
    null
  );
  const [wordFilter, setWordFilter] = useState<string | null>(null);
  const [checkedPaths, setCheckedPaths] = useState<Set<string>>(new Set());
  const [selectedFilePath, setSelectedFilePath] = useState<string | null>(null);
  const [copiedJson, setCopiedJson] = useState(false);
  const [copiedMd, setCopiedMd] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showPasteModal, setShowPasteModal] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  // Support PWA manifest quick-action shortcuts (?action=paste / ?action=samples) once on mount
  useEffect(() => {
    if (shortcutHandledRef.current) return;
    shortcutHandledRef.current = true;
    const params = new URLSearchParams(window.location.search);
    const action = params.get('action');
    if (action === 'paste') {
      setShowPasteModal(true);
    } else if (action === 'samples') {
      onLoadSamples();
    }
  }, [onLoadSamples]);

  useEffect(() => {
    return () => {
      if (copyJsonTimerRef.current !== null) {
        window.clearTimeout(copyJsonTimerRef.current);
      }
      if (copyMdTimerRef.current !== null) {
        window.clearTimeout(copyMdTimerRef.current);
      }
    };
  }, []);

  const readFileList = useCallback(
    async (fileList: FileList | File[]) => {
      setLocalError(null);
      const allFiles = Array.from(fileList);
      const supportedFiles = allFiles.filter((file) =>
        isSupportedFileName(file.name)
      );

      if (supportedFiles.length === 0) {
        const msg =
          'هیچ فایل پشتیبانی‌شده‌ای (.txt .json .trs .md .srt .vtt .log یا .csv) پیدا نشد.';
        setLocalError(msg);
        onNotify('error', msg);
        return;
      }

      const totalBytes = supportedFiles.reduce((sum, f) => sum + f.size, 0);
      const readStart = performance.now();
      onReadingProgress(0, supportedFiles.length, null, 0, totalBytes);
      let loaded: InputTextFile[];
      try {
        loaded = await readFilesWithQueue(
          supportedFiles,
          6,
          (done, total, loadedBytes, sumBytes) => {
            const elapsed = performance.now() - readStart;
            const etaMs =
              done > 0 && done < total
                ? Math.max(0, Math.round((elapsed / done) * (total - done)))
                : null;
            onReadingProgress(done, total, etaMs, loadedBytes, sumBytes);
          }
        );
      } catch (err) {
        const msg =
          err instanceof Error
            ? `خطا در خواندن فایل‌ها: ${err.message}`
            : 'خطا در خواندن فایل‌های انتخاب‌شده رخ داد.';
        setLocalError(msg);
        onNotify('error', msg);
        onClear();
        return;
      }

      const firstRel = loaded[0]?.relativePath ?? '';
      const detectedFolder = firstRel.includes('/')
        ? firstRel.split('/')[0]
        : loaded.length === 1
          ? loaded[0].name
          : `انتخاب دستی (${loaded.length} فایل)`;

      setSelectedFilePath(null);
      setFormatFilter(null);
      setWordFilter(null);
      setCheckedPaths(new Set());
      onSelectFiles(loaded, detectedFolder, false);
      onNotify('info', `${loaded.length} فایل برای تحلیل موازی بارگذاری شد.`);
    },
    [onClear, onNotify, onReadingProgress, onSelectFiles]
  );

  // Full-viewport drag-and-drop listener with depth counter to eliminate flicker
  useEffect(() => {
    const hasFiles = (e: DragEvent) =>
      Array.from(e.dataTransfer?.types ?? []).includes('Files');

    const handleDragEnter = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      dragDepthRef.current += 1;
      setIsWindowDragging(true);
    };
    const handleDragOver = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
    };
    const handleDragLeave = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      if (dragDepthRef.current === 0) {
        setIsWindowDragging(false);
      }
    };
    const handleDrop = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      dragDepthRef.current = 0;
      setIsWindowDragging(false);
      if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
        void readFileList(e.dataTransfer.files);
      }
    };

    window.addEventListener('dragenter', handleDragEnter);
    window.addEventListener('dragover', handleDragOver);
    window.addEventListener('dragleave', handleDragLeave);
    window.addEventListener('drop', handleDrop);
    return () => {
      window.removeEventListener('dragenter', handleDragEnter);
      window.removeEventListener('dragover', handleDragOver);
      window.removeEventListener('dragleave', handleDragLeave);
      window.removeEventListener('drop', handleDrop);
    };
  }, [readFileList]);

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

  const applyNativePick = (
    picked: {
      folderName: string;
      files: InputTextFile[];
      supportedCount: number;
    } | null
  ) => {
    if (!picked) return;
    if (picked.files.length === 0) {
      const msg =
        'هیچ فایل پشتیبانی‌شده‌ای (.txt .json .trs .md .srt .vtt .log یا .csv) پیدا نشد.';
      setLocalError(msg);
      onNotify('error', msg);
      return;
    }
    setLocalError(null);
    setSelectedFilePath(null);
    setFormatFilter(null);
    setWordFilter(null);
    setCheckedPaths(new Set());
    onSelectFiles(picked.files, picked.folderName, false);
    onNotify(
      'info',
      `${picked.files.length} فایل برای تحلیل موازی بارگذاری شد.`
    );
  };

  const handleOpenFolder = () => {
    const pickFolder = window.pywebview?.api?.pick_folder_files;
    if (pickFolder) {
      void pickFolder()
        .then(applyNativePick)
        .catch(() => folderInputRef.current?.click());
      return;
    }
    folderInputRef.current?.click();
  };

  const handleOpenFiles = (multiple: boolean) => {
    const pickFiles = window.pywebview?.api?.pick_files;
    if (pickFiles) {
      void pickFiles(multiple)
        .then(applyNativePick)
        .catch(() =>
          (multiple ? filesInputRef : singleFileInputRef).current?.click()
        );
      return;
    }
    (multiple ? filesInputRef : singleFileInputRef).current?.click();
  };

  const handlePasteAnalyze = (name: string, content: string) => {
    setLocalError(null);
    setSelectedFilePath(null);
    setFormatFilter(null);
    setWordFilter(null);
    setCheckedPaths(new Set());
    onSelectFiles([{ name, relativePath: name, content }], name, false);
    onNotify('success', `متن مستقیم «${name}» تحلیل شد.`);
  };

  const handleSortDropdownChange = (nextKey: SortKey) => {
    setSortBy(nextKey);
    setSortDir(nextKey === 'name' ? 'asc' : 'desc');
  };

  const handleToggleHeaderSort = (key: SortKey) => {
    if (sortBy === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(key);
      setSortDir(key === 'name' ? 'asc' : 'desc');
    }
  };

  const { compiledRegex, regexError } = useMemo(() => {
    const trimmed = deferredSearch.trim();
    if (!useRegexSearch || !trimmed) {
      return {
        compiledRegex: null as RegExp | null,
        regexError: null as string | null,
      };
    }
    try {
      return {
        compiledRegex: new RegExp(trimmed, 'i'),
        regexError: null,
      };
    } catch (err) {
      return {
        compiledRegex: null,
        regexError: err instanceof Error ? err.message : 'الگوی نامعتبر',
      };
    }
  }, [deferredSearch, useRegexSearch]);

  const filteredAndSortedFiles = useMemo(() => {
    if (!report) return [];
    const query = deferredSearch.trim().toLowerCase();
    const filtered = report.files.filter((file) => {
      if (formatFilter && file.file_type !== formatFilter) return false;
      if (
        wordFilter &&
        !file.top_words.some((w) => w.word === wordFilter) &&
        file.most_common_word !== wordFilter
      ) {
        return false;
      }
      if (!query) return true;
      if (useRegexSearch) {
        if (regexError) return true;
        if (!compiledRegex) return true;
        return (
          compiledRegex.test(file.file_name) ||
          compiledRegex.test(file.relative_path) ||
          compiledRegex.test(file.most_common_word)
        );
      }
      return (
        file.file_name.toLowerCase().includes(query) ||
        file.relative_path.toLowerCase().includes(query) ||
        file.most_common_word.toLowerCase().includes(query)
      );
    });

    const direction = sortDir === 'asc' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'lines':
          return (a.line_count - b.line_count) * direction;
        case 'name':
          return a.file_name.localeCompare(b.file_name) * direction;
        case 'time':
          return (a.duration_ms - b.duration_ms) * direction;
        case 'words':
        default:
          return (a.word_count - b.word_count) * direction;
      }
    });
  }, [
    report,
    deferredSearch,
    useRegexSearch,
    regexError,
    compiledRegex,
    formatFilter,
    wordFilter,
    sortBy,
    sortDir,
  ]);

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

  const exportTargetReport = useMemo(() => {
    if (!report) return null;
    return buildSubsetReport(report, checkedPaths);
  }, [report, checkedPaths]);

  const exportSuffix = checkedPaths.size > 0 ? ` (${checkedPaths.size})` : '';

  const handleToggleCheck = (relativePath: string) => {
    setCheckedPaths((prev) => {
      const next = new Set(prev);
      if (next.has(relativePath)) next.delete(relativePath);
      else next.add(relativePath);
      return next;
    });
  };

  const handleToggleCheckAll = () => {
    const allChecked =
      filteredAndSortedFiles.length > 0 &&
      filteredAndSortedFiles.every((f) => checkedPaths.has(f.relative_path));
    setCheckedPaths((prev) => {
      const next = new Set(prev);
      if (allChecked) {
        for (const f of filteredAndSortedFiles) next.delete(f.relative_path);
      } else {
        for (const f of filteredAndSortedFiles) next.add(f.relative_path);
      }
      return next;
    });
  };

  const handleClearAllFilters = () => {
    setSearchQuery('');
    setFormatFilter(null);
    setWordFilter(null);
  };

  const handleDownloadJson = async () => {
    if (!exportTargetReport) return;
    try {
      const blob = await serializeReportInWorker(
        exportTargetReport,
        'json',
        true
      );
      triggerBlobDownload(blob, 'results.json');
      onNotify('success', `فایل results.json${exportSuffix} دانلود شد.`);
    } catch {
      onNotify('error', 'خطا در ساخت فایل خروجی JSON رخ داد.');
    }
  };

  const handleDownloadCsv = async () => {
    if (!exportTargetReport) return;
    try {
      const blob = await serializeReportInWorker(
        exportTargetReport,
        'csv',
        true
      );
      triggerBlobDownload(blob, 'results.csv');
      onNotify('success', `فایل اکسل results.csv${exportSuffix} دانلود شد.`);
    } catch {
      onNotify('error', 'خطا در ساخت فایل خروجی CSV رخ داد.');
    }
  };

  const handleDownloadMarkdown = async () => {
    if (!exportTargetReport) return;
    try {
      const blob = await serializeReportInWorker(
        exportTargetReport,
        'markdown',
        true
      );
      triggerBlobDownload(blob, 'report.md');
      onNotify('success', `خلاصه گزارش report.md${exportSuffix} دانلود شد.`);
    } catch {
      onNotify('error', 'خطا در ساخت فایل خروجی Markdown رخ داد.');
    }
  };

  const handleCopyMarkdown = async () => {
    if (!exportTargetReport) return;
    try {
      await navigator.clipboard.writeText(
        serializeReportToMarkdown(exportTargetReport)
      );
      setCopiedMd(true);
      onNotify('success', `خلاصه Markdown${exportSuffix} کپی شد.`);
      if (copyMdTimerRef.current !== null) {
        window.clearTimeout(copyMdTimerRef.current);
      }
      copyMdTimerRef.current = window.setTimeout(() => {
        setCopiedMd(false);
        copyMdTimerRef.current = null;
      }, 1800);
    } catch {
      onNotify('error', 'امکان کپی خودکار در کلیپ‌بورد وجود ندارد.');
    }
  };

  const handleDownloadGlobalWordsCsv = async () => {
    if (!exportTargetReport) return;
    try {
      const blob = await serializeReportInWorker(
        exportTargetReport,
        'words-csv',
        true
      );
      triggerBlobDownload(blob, 'top_words.csv');
      onNotify('success', `فایل فراوانی کلمات کل${exportSuffix} دانلود شد.`);
    } catch {
      onNotify('error', 'خطا در ساخت فایل فراوانی کلمات رخ داد.');
    }
  };

  const handleCopyJson = async () => {
    if (!exportTargetReport) return;
    try {
      await navigator.clipboard.writeText(
        serializeReportForPythonJson(exportTargetReport, true)
      );
      setCopiedJson(true);
      onNotify('success', `خروجی JSON${exportSuffix} در کلیپ‌بورد کپی شد.`);
      if (copyJsonTimerRef.current !== null) {
        window.clearTimeout(copyJsonTimerRef.current);
      }
      copyJsonTimerRef.current = window.setTimeout(() => {
        setCopiedJson(false);
        copyJsonTimerRef.current = null;
      }, 1800);
    } catch {
      onNotify('error', 'امکان کپی خودکار در کلیپ‌بورد وجود ندارد.');
    }
  };

  const combinedError = localError || errorMessage;
  const progressPct =
    progress.phase === 'reading' &&
    progress.totalBytes &&
    progress.totalBytes > 0
      ? Math.min(
          100,
          Math.round(((progress.loadedBytes ?? 0) / progress.totalBytes) * 100)
        )
      : progress.total > 0
        ? Math.min(100, Math.round((progress.done / progress.total) * 100))
        : 0;
  const etaLabel = formatEta(progress.etaMs);

  return (
    <div className="winui-enter space-y-5">
      <PasteTextModal
        open={showPasteModal}
        onClose={() => setShowPasteModal(false)}
        onAnalyze={handlePasteAnalyze}
      />

      {/* Full-viewport Acrylic Drag & Drop Overlay */}
      {isWindowDragging && (
        <div
          aria-live="polite"
          className="winui-acrylic pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-[#0067C0]/15 p-6 dark:bg-[#0D1A26]/60"
        >
          <div className="flex max-w-md flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-[#0067C0] bg-white/80 px-10 py-8 text-center shadow-2xl dark:border-[#4CC2FF] dark:bg-[#1E2530]/85">
            <Upload
              className="h-10 w-10 text-[#0067C0] dark:text-[#4CC2FF]"
              aria-hidden="true"
            />
            <div className="font-display text-2xl font-normal text-[#1A1A1A] dark:text-[#F5F5F5]">
              فایل‌ها را اینجا رها کنید
            </div>
            <p className="text-xs text-[#565A62] dark:text-[#B4BAC4]">
              پشتیبانی از{' '}
              <bdi dir="ltr" className="font-mono">
                .txt .json .trs .md .srt .vtt .log .csv
              </bdi>
            </p>
          </div>
        </div>
      )}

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
        accept={ACCEPT_EXTENSIONS}
        className="hidden"
        onChange={handleFilesInput}
      />
      <input
        ref={filesInputRef}
        type="file"
        multiple
        accept={ACCEPT_EXTENSIONS}
        className="hidden"
        onChange={handleFilesInput}
      />

      {/* Page Header */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="font-display text-3xl leading-tight font-normal text-[#1A1A1A] dark:text-[#F5F5F5]">
            تحلیلگر موازی فایل‌های متنی
          </h1>
          <p className="mt-1 text-sm leading-7 text-[#565A62] dark:text-[#B8BDC7]">
            پوشه، فایل‌های{' '}
            <bdi dir="ltr" className="font-mono">
              .txt .json .trs .md .srt .vtt .log .csv
            </bdi>{' '}
            یا متن مستقیم را وارد کنید تا آمار خطوط، کلمات و تنوع واژگانی محاسبه
            شود.
          </p>
        </div>

        {/* Clean responsive action row */}
        <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0 sm:flex-wrap sm:items-center">
          <button
            type="button"
            onClick={onRerun}
            disabled={sourceFiles.length === 0 || isRunning}
            className="winui-btn-subtle inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            <span>تحلیل مجدد</span>
          </button>

          <button
            type="button"
            onClick={handleCopyJson}
            disabled={!exportTargetReport}
            className="winui-btn-subtle inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50"
          >
            {copiedJson ? (
              <>
                <Check
                  className="h-3.5 w-3.5 text-[#0F7B0F] dark:text-[#6CCB5F]"
                  aria-hidden="true"
                />
                <span>کپی شد</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>کپی JSON{exportSuffix}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleCopyMarkdown}
            disabled={!exportTargetReport}
            className="winui-btn-subtle inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50"
          >
            {copiedMd ? (
              <>
                <Check
                  className="h-3.5 w-3.5 text-[#0F7B0F] dark:text-[#6CCB5F]"
                  aria-hidden="true"
                />
                <span>کپی شد</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>کپی MD{exportSuffix}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadMarkdown}
            disabled={!exportTargetReport}
            className="winui-btn-subtle inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>report.md</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadCsv}
            disabled={!exportTargetReport}
            className="winui-btn-subtle inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
            <span>CSV{exportSuffix}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadJson}
            disabled={!exportTargetReport}
            className="winui-btn-accent inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md px-4 py-2 text-xs font-medium whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>results.json{exportSuffix}</span>
          </button>
        </div>
      </div>

      {/* Command Card & Smart Auto Worker Readout */}
      <div className="winui-card rounded-lg p-4 transition-colors">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="grid min-w-0 flex-1 grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:items-center">
            <button
              type="button"
              onClick={handleOpenFolder}
              className="winui-btn-accent inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0067C0] sm:w-auto"
            >
              <FolderOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>انتخاب پوشه</span>
            </button>

            <button
              type="button"
              onClick={() => handleOpenFiles(false)}
              className="winui-btn-subtle inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-md px-3.5 py-2 text-sm font-medium whitespace-nowrap sm:w-auto"
            >
              <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>انتخاب فایل تکی</span>
            </button>

            <button
              type="button"
              onClick={() => handleOpenFiles(true)}
              className="winui-btn-subtle inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-md px-3.5 py-2 text-sm font-medium whitespace-nowrap sm:w-auto"
            >
              <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>انتخاب چند فایل</span>
            </button>

            <button
              type="button"
              onClick={() => setShowPasteModal(true)}
              className="winui-btn-subtle inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-md px-3.5 py-2 text-sm font-medium whitespace-nowrap sm:w-auto"
            >
              <ClipboardPaste className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>متن مستقیم</span>
            </button>

            <button
              type="button"
              onClick={onLoadSamples}
              className="winui-btn-subtle inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium whitespace-nowrap sm:w-auto sm:border-transparent sm:bg-transparent sm:shadow-none sm:backdrop-blur-none sm:hover:bg-black/[0.045] sm:dark:border-transparent sm:dark:bg-transparent sm:dark:hover:bg-white/[0.065]"
            >
              <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>فایل‌های نمونه</span>
            </button>

            {history.length > 0 && (
              <button
                type="button"
                onClick={() => setShowHistory((prev) => !prev)}
                className={`inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-md border px-2.5 py-2 text-xs font-medium whitespace-nowrap transition-colors sm:w-auto ${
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
                onClick={() => {
                  setFormatFilter(null);
                  setWordFilter(null);
                  setCheckedPaths(new Set());
                  onClear();
                }}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-1 rounded-md border border-black/[0.08] px-2.5 py-2 text-xs font-medium whitespace-nowrap text-[#5C616B] transition-colors hover:bg-black/[0.045] hover:text-[#1A1A1A] sm:w-auto sm:border-transparent dark:border-white/[0.08] dark:text-[#AEB5C2] dark:hover:bg-white/[0.06] dark:hover:text-[#FFFFFF] sm:dark:border-transparent"
              >
                <RotateCcw
                  className="h-3.5 w-3.5 shrink-0"
                  aria-hidden="true"
                />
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
                <span className="font-mono font-semibold text-[#0067C0] tabular-nums dark:text-[#4CC2FF]">
                  {workerAllocation.workers}
                </span>
                <span className="text-[11px] text-[#565A62] dark:text-[#A8B0BE]">
                  از{' '}
                  <span className="font-mono tabular-nums">
                    {workerAllocation.cpuCores}
                  </span>{' '}
                  هسته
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
          <span>منبع فعلی:</span>
          <bdi
            dir="ltr"
            className="font-mono font-medium text-[#1A1A1A] dark:text-[#F0F0F0]"
          >
            {folderName || 'انتخاب نشده'}
          </bdi>
          {sourceFiles.length > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {sourceFiles.length}
              </span>{' '}
              فایل
            </>
          )}
          {isSampleData && sourceFiles.length > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span>فایل‌های نمونه</span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span>رها کردن فایل در هر جای صفحه پشتیبانی می‌شود</span>
        </div>

        {combinedError && (
          <div className="mt-3 rounded-md border border-[#E5B8B8] bg-[#FDECEC] px-3 py-2 text-xs text-[#8A1C1C] dark:border-[#6B3232] dark:bg-[#3B2121] dark:text-[#F5B5B5]">
            {combinedError}
          </div>
        )}

        {isRunning && (
          <div className="mt-3 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#565A62] dark:text-[#B4BAC4]">
              <span>
                {progress.phase === 'reading'
                  ? 'در حال خواندن فایل‌ها...'
                  : 'در حال پردازش موازی فایل‌ها...'}
              </span>
              <div className="flex items-center gap-2 font-mono text-[11px] tabular-nums">
                {progress.phase === 'reading' &&
                  progress.totalBytes &&
                  progress.totalBytes > 0 && (
                    <bdi dir="ltr">
                      {formatBytes(progress.loadedBytes ?? 0)} /{' '}
                      {formatBytes(progress.totalBytes)}
                    </bdi>
                  )}
                {etaLabel && <span>{etaLabel} باقی‌مانده</span>}
                <span>
                  {progress.done} / {progress.total}
                </span>
                <bdi
                  dir="ltr"
                  className="font-semibold text-[#0067C0] dark:text-[#4CC2FF]"
                >
                  {progressPct}%
                </bdi>
              </div>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/[0.08] dark:bg-white/[0.12]">
              <div
                className="h-full origin-right bg-[#0067C0] transition-transform duration-150 dark:bg-[#4CC2FF]"
                style={{
                  transform: `scaleX(${progressPct / 100})`,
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
            setFormatFilter(null);
            setWordFilter(null);
            setCheckedPaths(new Set());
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
          activeWordFilter={wordFilter}
          onToggleFormat={(type) =>
            setFormatFilter((prev) => (prev === type ? null : type))
          }
          onToggleWordFilter={(word) =>
            setWordFilter((prev) => (prev === word ? null : word))
          }
          onDownloadGlobalWordsCsv={() => void handleDownloadGlobalWordsCsv()}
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
            یک پوشه یا فایل متنی انتخاب کنید، متن را مستقیم بچسبانید یا روی
            فایل‌های نمونه تست بگیرید.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowPasteModal(true)}
              className="winui-btn-subtle cursor-pointer rounded-md px-4 py-2 text-sm font-medium"
            >
              ورود متن مستقیم
            </button>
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
            useRegexSearch={useRegexSearch}
            regexError={regexError}
            sortBy={sortBy}
            sortDir={sortDir}
            formatFilter={formatFilter}
            wordFilter={wordFilter}
            selectedRelativePath={activeDetail?.relative_path ?? null}
            checkedPaths={checkedPaths}
            onSearchChange={setSearchQuery}
            onToggleRegex={() => setUseRegexSearch((prev) => !prev)}
            onSortChange={handleSortDropdownChange}
            onToggleHeaderSort={handleToggleHeaderSort}
            onClearFormatFilter={() => setFormatFilter(null)}
            onClearWordFilter={() => setWordFilter(null)}
            onClearAllFilters={handleClearAllFilters}
            onSelectFile={setSelectedFilePath}
            onToggleCheck={handleToggleCheck}
            onToggleCheckAll={handleToggleCheckAll}
          />

          {activeDetail && (
            <FileDetailPanel file={activeDetail} onNotify={onNotify} />
          )}
        </div>
      )}
    </div>
  );
};
