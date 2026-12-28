import { AnalysisReport } from '../types/analyzer';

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

/** Non-blocking export serializer offloading large reports to a dedicated Web Worker */
export async function serializeReportInWorker(
  report: AnalysisReport,
  format: 'json' | 'csv',
  pretty = true
): Promise<Blob> {
  const mime =
    format === 'json'
      ? 'application/json;charset=utf-8'
      : 'text/csv;charset=utf-8';

  if (report.files.length < 150 || typeof Worker === 'undefined') {
    const content =
      format === 'json'
        ? serializeReportForPythonJson(report, pretty)
        : serializeReportToCsv(report);
    return new Blob([content], { type: mime });
  }

  return new Promise<Blob>((resolve, reject) => {
    let worker: Worker | null = null;
    try {
      worker = new Worker(new URL('./export.worker.ts', import.meta.url), {
        type: 'module',
      });
    } catch {
      const content =
        format === 'json'
          ? serializeReportForPythonJson(report, pretty)
          : serializeReportToCsv(report);
      resolve(new Blob([content], { type: mime }));
      return;
    }

    worker.onmessage = (evt: MessageEvent<{ content: string; mime: string }>) => {
      worker?.terminate();
      resolve(new Blob([evt.data.content], { type: evt.data.mime }));
    };
    worker.onerror = (err) => {
      worker?.terminate();
      reject(err);
    };
    worker.postMessage({ report, format, pretty });
  });
}
