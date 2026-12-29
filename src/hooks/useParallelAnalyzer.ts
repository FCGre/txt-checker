import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SAMPLE_FOLDER_NAME, SAMPLE_TEXT_FILES } from '../data/sampleFiles';
import {
  AnalysisOptions,
  AnalysisProgress,
  AnalysisReport,
  InputTextFile,
} from '../types/analyzer';
import {
  clearAllHistory,
  deleteHistoryEntry,
  HistoryEntry,
  listHistoryEntries,
  saveHistoryEntry,
} from '../utils/historyStore';
import {
  analyzeFilesParallel,
  calculateOptimalWorkers,
  computeGlobalTopWords,
  DEFAULT_ANALYSIS_OPTIONS,
  loadSavedAnalysisOptions,
  saveAnalysisOptions,
} from '../utils/parallelAnalyzer';

const IDLE_PROGRESS: AnalysisProgress = {
  phase: 'analyzing',
  done: 0,
  total: 0,
  etaMs: null,
};

export function useParallelAnalyzer() {
  const [sourceFiles, setSourceFiles] =
    useState<InputTextFile[]>(SAMPLE_TEXT_FILES);
  const [folderName, setFolderName] = useState<string>(SAMPLE_FOLDER_NAME);
  const [isSampleData, setIsSampleData] = useState<boolean>(true);
  const [options, setOptions] = useState<AnalysisOptions>(() =>
    loadSavedAnalysisOptions(DEFAULT_ANALYSIS_OPTIONS)
  );
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [progress, setProgress] = useState<AnalysisProgress>(IDLE_PROGRESS);
  const [report, setReport] = useState<AnalysisReport | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const workerAllocation = useMemo(
    () => calculateOptimalWorkers(sourceFiles),
    [sourceFiles]
  );

  // Persist analysis preferences in localStorage
  useEffect(() => {
    saveAnalysisOptions(options);
  }, [options]);

  // Load saved analysis history from IndexedDB
  useEffect(() => {
    let active = true;
    void listHistoryEntries().then((items) => {
      if (active) setHistory(items);
    });
    return () => {
      active = false;
    };
  }, []);

  const executeAnalysis = useCallback(
    async (
      filesToRun: InputTextFile[],
      targetFolder: string,
      workers: number,
      currentOptions: AnalysisOptions,
      persistToHistory: boolean
    ) => {
      // Cancel any in-flight analysis so stale results can never overwrite newer ones
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setErrorMessage(null);
      setIsRunning(true);
      setProgress({
        phase: 'analyzing',
        done: 0,
        total: filesToRun.length,
        etaMs: null,
      });

      try {
        const result = await analyzeFilesParallel(
          filesToRun,
          targetFolder,
          workers,
          currentOptions,
          (done, total, etaMs) => {
            if (!controller.signal.aborted) {
              setProgress({ phase: 'analyzing', done, total, etaMs });
            }
          },
          controller.signal
        );

        if (controller.signal.aborted) return;

        setReport(result);

        if (persistToHistory && result.files.length > 0) {
          const saved = await saveHistoryEntry(result);
          if (saved && !controller.signal.aborted) {
            const refreshed = await listHistoryEntries();
            if (!controller.signal.aborted) {
              setHistory(refreshed);
            }
          }
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        setErrorMessage(
          err instanceof Error
            ? `خطا در تحلیل فایل‌ها: ${err.message}`
            : 'خطای نامشخص در تحلیل فایل‌ها رخ داد.'
        );
      } finally {
        if (abortRef.current === controller) {
          setIsRunning(false);
        }
      }
    },
    []
  );

  // Initial live run on bundled sample files (don't pollute history with initial boot)
  useEffect(() => {
    const initialAllocation = calculateOptimalWorkers(SAMPLE_TEXT_FILES);
    const initialOptions = loadSavedAnalysisOptions(DEFAULT_ANALYSIS_OPTIONS);
    void executeAnalysis(
      SAMPLE_TEXT_FILES,
      SAMPLE_FOLDER_NAME,
      initialAllocation.workers,
      initialOptions,
      false
    );
    return () => {
      abortRef.current?.abort();
    };
  }, [executeAnalysis]);

  const reportReadingProgress = useCallback(
    (
      done: number,
      total: number,
      etaMs: number | null,
      loadedBytes?: number,
      totalBytes?: number
    ) => {
      if (abortRef.current) {
        abortRef.current.abort();
        abortRef.current = null;
      }
      setIsRunning(true);
      setProgress({
        phase: 'reading',
        done,
        total,
        loadedBytes,
        totalBytes,
        etaMs,
      });
    },
    []
  );

  const selectFiles = useCallback(
    (files: InputTextFile[], folderLabel: string, isSample: boolean) => {
      const allocation = calculateOptimalWorkers(files);
      setSourceFiles(files);
      setFolderName(folderLabel);
      setIsSampleData(isSample);
      void executeAnalysis(
        files,
        folderLabel,
        allocation.workers,
        options,
        !isSample
      );
    },
    [executeAnalysis, options]
  );

  const loadSamples = useCallback(() => {
    const allocation = calculateOptimalWorkers(SAMPLE_TEXT_FILES);
    setSourceFiles(SAMPLE_TEXT_FILES);
    setFolderName(SAMPLE_FOLDER_NAME);
    setIsSampleData(true);
    void executeAnalysis(
      SAMPLE_TEXT_FILES,
      SAMPLE_FOLDER_NAME,
      allocation.workers,
      options,
      false
    );
  }, [executeAnalysis, options]);

  const updateOptions = useCallback(
    (nextOptions: AnalysisOptions) => {
      setOptions(nextOptions);
      if (sourceFiles.length > 0) {
        void executeAnalysis(
          sourceFiles,
          folderName,
          workerAllocation.workers,
          nextOptions,
          false
        );
      }
    },
    [executeAnalysis, folderName, sourceFiles, workerAllocation.workers]
  );

  const rerun = useCallback(() => {
    if (sourceFiles.length > 0) {
      void executeAnalysis(
        sourceFiles,
        folderName,
        workerAllocation.workers,
        options,
        !isSampleData
      );
    }
  }, [
    executeAnalysis,
    folderName,
    isSampleData,
    options,
    sourceFiles,
    workerAllocation.workers,
  ]);

  const clear = useCallback(() => {
    abortRef.current?.abort();
    setIsRunning(false);
    setSourceFiles([]);
    setFolderName('');
    setIsSampleData(false);
    setReport(null);
    setErrorMessage(null);
    setProgress(IDLE_PROGRESS);
  }, []);

  const restoreHistory = useCallback((entry: HistoryEntry) => {
    abortRef.current?.abort();
    setIsRunning(false);
    setSourceFiles([]);
    setFolderName(entry.folderPath);
    setIsSampleData(false);
    // Backfill newly introduced fields for older IndexedDB entries
    const savedOptions = entry.report.options ?? DEFAULT_ANALYSIS_OPTIONS;
    const mergedOptions: AnalysisOptions = {
      ...DEFAULT_ANALYSIS_OPTIONS,
      ...savedOptions,
      customStopWords: savedOptions.customStopWords ?? [],
    };
    const mergedReport: AnalysisReport = {
      ...entry.report,
      options: mergedOptions,
      top_words_global:
        entry.report.top_words_global &&
        entry.report.top_words_global.length > 0
          ? entry.report.top_words_global
          : computeGlobalTopWords(entry.report.files, 30),
    };
    setOptions(mergedOptions);
    setReport(mergedReport);
    setProgress(IDLE_PROGRESS);
    setErrorMessage(null);
  }, []);

  const removeHistoryItem = useCallback(async (id: string) => {
    await deleteHistoryEntry(id);
    setHistory((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearHistory = useCallback(async () => {
    await clearAllHistory();
    setHistory([]);
  }, []);

  return {
    sourceFiles,
    folderName,
    isSampleData,
    options,
    workerAllocation,
    isRunning,
    progress,
    report,
    history,
    errorMessage,
    reportReadingProgress,
    selectFiles,
    loadSamples,
    updateOptions,
    rerun,
    clear,
    restoreHistory,
    removeHistoryItem,
    clearHistory,
  };
}
