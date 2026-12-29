import {
  AnalysisOptions,
  AnalysisReport,
  FileResult,
  InputTextFile,
  WorkerAllocation,
} from '../types/analyzer';
import { analyzeSingleText, computeGlobalTopWords } from './analyzerCore';

export {
  analyzeSingleText,
  computeGlobalTopWords,
  decodeXmlEntities,
  DEFAULT_ANALYSIS_OPTIONS,
  extractReadableText,
  extractTrsStats,
  getFileType,
  getUtf8ByteSize,
  isSupportedFileName,
  normalizePersianText,
  STOP_WORDS,
  SUPPORTED_EXTENSIONS,
} from './analyzerCore';

export {
  formatBytes,
  readFilesWithQueue,
  triggerBlobDownload,
  triggerTextDownload,
} from './fileIo';

export {
  buildSubsetReport,
  serializeGlobalWordsCsv,
  serializeReportForPythonJson,
  serializeReportInWorker,
  serializeReportToCsv,
  serializeReportToMarkdown,
  serializeSingleFileCsv,
  serializeSingleFileJson,
} from './reportSerializers';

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
      normalizePersian:
        typeof parsed.normalizePersian === 'boolean'
          ? parsed.normalizePersian
          : fallback.normalizePersian,
      jsonIncludeKeys:
        typeof parsed.jsonIncludeKeys === 'boolean'
          ? parsed.jsonIncludeKeys
          : fallback.jsonIncludeKeys,
      customStopWords: Array.isArray(parsed.customStopWords)
        ? parsed.customStopWords
            .filter((item): item is string => typeof item === 'string')
            .map((w) => w.trim())
            .filter(Boolean)
            .slice(0, 100)
        : fallback.customStopWords,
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
  onProgress?: (done: number, total: number, etaMs: number | null) => void,
  signal?: AbortSignal
): Promise<AnalysisReport> {
  const overallStart = performance.now();
  const safeWorkers = Math.max(1, Math.min(maxWorkers, files.length || 1));

  if (files.length === 0) {
    return {
      folder_path: folderPath,
      total_files: 0,
      total_bytes: 0,
      total_lines: 0,
      total_chars: 0,
      total_words: 0,
      total_unique_words: 0,
      avg_word_length: 0,
      lexical_diversity_pct: 0,
      max_workers: maxWorkers,
      execution_time_ms: 0,
      generated_at: new Date().toISOString(),
      options: { ...options },
      top_words_global: [],
      files: [],
    };
  }

  const results: FileResult[] = Array.from({ length: files.length });
  let completed = 0;
  let nextIndex = 0;
  const activeWorkers: Worker[] = [];

  const emitProgress = () => {
    const elapsed = performance.now() - overallStart;
    const etaMs =
      completed > 0 && completed < files.length
        ? Math.max(
            0,
            Math.round((elapsed / completed) * (files.length - completed))
          )
        : null;
    onProgress?.(completed, files.length, etaMs);
  };

  const canUseWorkers = typeof Worker !== 'undefined';

  if (canUseWorkers) {
    const abortResolvers: Array<() => void> = [];
    const handleAbort = () => {
      for (const worker of activeWorkers) {
        worker.terminate();
      }
      activeWorkers.length = 0;
      for (const resolveWaiter of abortResolvers) {
        resolveWaiter();
      }
      abortResolvers.length = 0;
    };
    signal?.addEventListener('abort', handleAbort, { once: true });

    try {
      const workerPromises: Promise<void>[] = [];

      for (let w = 0; w < safeWorkers; w++) {
        const workerId = w + 1;
        workerPromises.push(
          new Promise<void>((resolve) => {
            let settled = false;
            const finish = () => {
              if (!settled) {
                settled = true;
                resolve();
              }
            };

            if (signal?.aborted) {
              finish();
              return;
            }
            abortResolvers.push(finish);

            const finishRemainingOnMainThread = () => {
              while (nextIndex < files.length && !signal?.aborted) {
                const idx = nextIndex++;
                results[idx] = analyzeSingleText(files[idx], workerId, options);
                completed++;
                emitProgress();
              }
              finish();
            };

            let worker: Worker | null = null;
            try {
              worker = new Worker(
                new URL('./analyzer.worker.ts', import.meta.url),
                { type: 'module' }
              );
              activeWorkers.push(worker);
            } catch {
              finishRemainingOnMainThread();
              return;
            }

            const runNext = () => {
              if (signal?.aborted || nextIndex >= files.length) {
                worker?.terminate();
                finish();
                return;
              }
              const currentIdx = nextIndex++;
              worker!.onmessage = (evt: MessageEvent<FileResult>) => {
                if (signal?.aborted) {
                  worker?.terminate();
                  finish();
                  return;
                }
                results[currentIdx] = evt.data;
                completed++;
                emitProgress();
                runNext();
              };
              worker!.onerror = () => {
                worker?.terminate();
                if (signal?.aborted) {
                  finish();
                  return;
                }
                results[currentIdx] = analyzeSingleText(
                  files[currentIdx],
                  workerId,
                  options
                );
                completed++;
                emitProgress();
                finishRemainingOnMainThread();
              };
              worker!.postMessage({
                file: files[currentIdx],
                workerId,
                options,
              });
            };

            runNext();
          })
        );
      }

      await Promise.all(workerPromises);
    } finally {
      signal?.removeEventListener('abort', handleAbort);
      abortResolvers.length = 0;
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
        emitProgress();
      })
    );
    await Promise.all(batchPromises);
  }

  if (signal?.aborted) {
    throw new DOMException('Analysis aborted', 'AbortError');
  }

  const executionTimeMs = Number((performance.now() - overallStart).toFixed(2));
  const totalBytes = results.reduce((sum, item) => sum + item.size_bytes, 0);
  const totalLines = results.reduce((sum, item) => sum + item.line_count, 0);
  const totalChars = results.reduce((sum, item) => sum + item.char_count, 0);
  const totalWords = results.reduce((sum, item) => sum + item.word_count, 0);

  const uniqueWordSet = new Set<string>();
  let weightedLenSum = 0;
  for (const item of results) {
    weightedLenSum += item.avg_word_length * item.word_count;
    for (const w of item.top_words) {
      uniqueWordSet.add(w.word);
    }
  }
  const totalUniqueWords = Math.max(
    uniqueWordSet.size,
    ...results.map((r) => r.unique_word_count)
  );
  const avgWordLength =
    totalWords > 0 ? Number((weightedLenSum / totalWords).toFixed(2)) : 0;
  const lexicalDiversityPct =
    totalWords > 0
      ? Number((Math.min(1, totalUniqueWords / totalWords) * 100).toFixed(1))
      : 0;

  const topWordsGlobal = computeGlobalTopWords(results, 30);

  return {
    folder_path: folderPath,
    total_files: results.length,
    total_bytes: totalBytes,
    total_lines: totalLines,
    total_chars: totalChars,
    total_words: totalWords,
    total_unique_words: totalUniqueWords,
    avg_word_length: avgWordLength,
    lexical_diversity_pct: lexicalDiversityPct,
    max_workers: maxWorkers,
    execution_time_ms: executionTimeMs,
    generated_at: new Date().toISOString(),
    options: { ...options },
    top_words_global: topWordsGlobal,
    files: results,
  };
}
