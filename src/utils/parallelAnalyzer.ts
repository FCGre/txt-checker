import {
  AnalysisOptions,
  AnalysisReport,
  FileResult,
  InputTextFile,
  WorkerAllocation,
} from '../types/analyzer';
import { analyzeSingleText } from './analyzerCore';

export {
  analyzeSingleText,
  DEFAULT_ANALYSIS_OPTIONS,
  extractReadableText,
  getFileType,
  isSupportedFileName,
  STOP_WORDS,
  SUPPORTED_EXTENSIONS,
} from './analyzerCore';

export const OPTIONS_STORAGE_KEY = 'winui-analysis-options';

export function loadSavedAnalysisOptions(
  fallback: AnalysisOptions
): AnalysisOptions {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(OPTIONS_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<AnalysisOptions>;
    return {
      ignoreStopWords:
        typeof parsed.ignoreStopWords === 'boolean'
          ? parsed.ignoreStopWords
          : fallback.ignoreStopWords,
      caseSensitive:
        typeof parsed.caseSensitive === 'boolean'
          ? parsed.caseSensitive
          : fallback.caseSensitive,
      minWordLength:
        typeof parsed.minWordLength === 'number' &&
        parsed.minWordLength >= 1 &&
        parsed.minWordLength <= 5
          ? Math.floor(parsed.minWordLength)
          : fallback.minWordLength,
    };
  } catch {
    return fallback;
  }
}

export function saveAnalysisOptions(options: AnalysisOptions): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(OPTIONS_STORAGE_KEY, JSON.stringify(options));
  } catch {
    // Ignore storage errors
  }
}

/** Reads browser File objects using bounded concurrency to avoid RAM spikes on large folders */
export async function readFilesWithQueue(
  files: File[],
  concurrency = 6
): Promise<InputTextFile[]> {
  const results: InputTextFile[] = new Array(files.length);
  let nextIndex = 0;

  const workerCount = Math.max(1, Math.min(concurrency, files.length));
  const runners = Array.from({ length: workerCount }, async () => {
    while (nextIndex < files.length) {
      const idx = nextIndex++;
      const file = files[idx];
      const content = await file.text();
      const relativePath =
        (file as File & { webkitRelativePath?: string }).webkitRelativePath ||
        file.name;
      results[idx] = {
        name: file.name,
        relativePath,
        content,
      };
    }
  });

  await Promise.all(runners);
  return results;
}

/** Detects logical CPU cores and computes optimal worker count based on file count and total size */
export function calculateOptimalWorkers(
  files: InputTextFile[],
  availableCores?: number
): WorkerAllocation {
  const detectedCores =
    availableCores ??
    (typeof navigator !== 'undefined' && navigator.hardwareConcurrency
      ? navigator.hardwareConcurrency
      : 4);
  const cpuCores = Math.max(1, Math.min(detectedCores, 16));
  const cpuCap = Math.min(cpuCores, 8);
  const fileCount = files.length;
  const totalBytes = files.reduce(
    (sum, file) => sum + (file.content ? file.content.length : 0),
    0
  );

  if (fileCount === 0) {
    return {
      workers: 1,
      cpuCores,
      fileCount: 0,
      totalBytes: 0,
      reason: 'در انتظار انتخاب فایل',
    };
  }

  if (fileCount === 1) {
    return {
      workers: 1,
      cpuCores,
      fileCount,
      totalBytes,
      reason: 'تک‌فایل — بدون سربار اضافی',
    };
  }

  if (fileCount <= 2 || totalBytes < 8_000) {
    const workers = Math.max(1, Math.min(2, fileCount, cpuCap));
    return {
      workers,
      cpuCores,
      fileCount,
      totalBytes,
      reason: 'حجم سبک — بهینه با کمترین سربار',
    };
  }

  if (totalBytes < 80_000) {
    const workers = Math.max(1, Math.min(4, fileCount, cpuCap));
    return {
      workers,
      cpuCores,
      fileCount,
      totalBytes,
      reason: 'حجم متوسط — توزیع متعادل بین هسته‌ها',
    };
  }

  const workers = Math.max(1, Math.min(cpuCap, fileCount));
  return {
    workers,
    cpuCores,
    fileCount,
    totalBytes,
    reason: 'حجم زیاد — حداکثر توان موازی سیستم',
  };
}

export async function analyzeFilesParallel(
  files: InputTextFile[],
  folderPath: string,
  maxWorkers: number,
  options: AnalysisOptions,
  onProgress?: (done: number, total: number) => void,
  signal?: AbortSignal
): Promise<AnalysisReport> {
  const overallStart = performance.now();
  const safeWorkers = Math.max(1, Math.min(maxWorkers, files.length || 1));

  if (files.length === 0) {
    return {
      folder_path: folderPath,
      total_files: 0,
      total_lines: 0,
      total_words: 0,
      max_workers: maxWorkers,
      execution_time_ms: 0,
      generated_at: new Date().toISOString(),
      options: { ...options },
      files: [],
    };
  }

  const results: FileResult[] = new Array(files.length);
  let completed = 0;
  let nextIndex = 0;
  const activeWorkers: Worker[] = [];

  const canUseWorkers = typeof Worker !== 'undefined';

  if (canUseWorkers) {
    const handleAbort = () => {
      for (const worker of activeWorkers) {
        worker.terminate();
      }
      activeWorkers.length = 0;
    };
    signal?.addEventListener('abort', handleAbort, { once: true });

    try {
      const workerPromises: Promise<void>[] = [];

      for (let w = 0; w < safeWorkers; w++) {
        const workerId = w + 1;
        workerPromises.push(
          new Promise<void>((resolve) => {
            if (signal?.aborted) {
              resolve();
              return;
            }

            let worker: Worker | null = null;
            try {
              worker = new Worker(
                new URL('./analyzer.worker.ts', import.meta.url),
                { type: 'module' }
              );
              activeWorkers.push(worker);
            } catch {
              while (nextIndex < files.length && !signal?.aborted) {
                const idx = nextIndex++;
                results[idx] = analyzeSingleText(files[idx], workerId, options);
                completed++;
                onProgress?.(completed, files.length);
              }
              resolve();
              return;
            }

            const runNext = () => {
              if (signal?.aborted || nextIndex >= files.length) {
                worker?.terminate();
                resolve();
                return;
              }
              const currentIdx = nextIndex++;
              worker!.onmessage = (evt: MessageEvent<FileResult>) => {
                if (signal?.aborted) {
                  worker?.terminate();
                  resolve();
                  return;
                }
                results[currentIdx] = evt.data;
                completed++;
                onProgress?.(completed, files.length);
                runNext();
              };
              worker!.onerror = () => {
                if (signal?.aborted) {
                  worker?.terminate();
                  resolve();
                  return;
                }
                results[currentIdx] = analyzeSingleText(
                  files[currentIdx],
                  workerId,
                  options
                );
                completed++;
                onProgress?.(completed, files.length);
                runNext();
              };
              worker!.postMessage({ file: files[currentIdx], workerId, options });
            };

            runNext();
          })
        );
      }

      await Promise.all(workerPromises);
    } finally {
      signal?.removeEventListener('abort', handleAbort);
      for (const worker of activeWorkers) {
        worker.terminate();
      }
      activeWorkers.length = 0;
    }
  } else {
    const batchPromises = files.map((file, index) =>
      Promise.resolve().then(() => {
        if (signal?.aborted) return;
        const workerId = (index % safeWorkers) + 1;
        results[index] = analyzeSingleText(file, workerId, options);
        completed++;
        onProgress?.(completed, files.length);
      })
    );
    await Promise.all(batchPromises);
  }

  if (signal?.aborted) {
    throw new DOMException('Analysis aborted', 'AbortError');
  }

  const executionTimeMs = Number((performance.now() - overallStart).toFixed(2));
  const totalLines = results.reduce((sum, item) => sum + item.line_count, 0);
  const totalWords = results.reduce((sum, item) => sum + item.word_count, 0);

  return {
    folder_path: folderPath,
    total_files: results.length,
    total_lines: totalLines,
    total_words: totalWords,
    max_workers: maxWorkers,
    execution_time_ms: executionTimeMs,
    generated_at: new Date().toISOString(),
    options: { ...options },
    files: results,
  };
}

/** Build the exact JSON shape saved by Python's save_report_json() */
export function serializeReportForPythonJson(
  report: AnalysisReport,
  pretty: boolean
): string {
  const pythonShaped = {
    folder_path: report.folder_path,
    total_files: report.total_files,
    total_lines: report.total_lines,
    total_words: report.total_words,
    max_workers: report.max_workers,
    execution_time_ms: report.execution_time_ms,
    options: {
      ignore_stop_words: report.options.ignoreStopWords,
      min_word_length: report.options.minWordLength,
      case_sensitive: report.options.caseSensitive,
    },
    files: report.files.map((item) => ({
      file_name: item.file_name,
      relative_path: item.relative_path,
      file_type: item.file_type,
      line_count: item.line_count,
      word_count: item.word_count,
      most_common_word: item.most_common_word,
      most_common_count: item.most_common_count,
    })),
  };

  return JSON.stringify(pythonShaped, null, pretty ? 2 : 0);
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/** Generates Excel-compatible UTF-8 CSV (with BOM so Persian renders properly) */
export function serializeReportToCsv(report: AnalysisReport): string {
  const header = [
    'file_name',
    'relative_path',
    'file_type',
    'line_count',
    'word_count',
    'most_common_word',
    'most_common_count',
    'duration_ms',
    'worker_id',
  ].join(',');

  const rows = report.files.map((item) =>
    [
      escapeCsvCell(item.file_name),
      escapeCsvCell(item.relative_path),
      escapeCsvCell(item.file_type),
      item.line_count,
      item.word_count,
      escapeCsvCell(item.most_common_word),
      item.most_common_count,
      item.duration_ms.toFixed(2),
      item.worker_id,
    ].join(',')
  );

  return `\uFEFF${header}\n${rows.join('\n')}`;
}

export function triggerTextDownload(
  content: string,
  fileName: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
