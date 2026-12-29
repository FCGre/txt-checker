import { AnalysisReport, FileResult, WordCount } from '../types/analyzer';
import { computeGlobalTopWords } from './analyzerCore';

export type ExportFormat = 'json' | 'csv' | 'words-csv' | 'markdown';

/** Build a scoped AnalysisReport containing only the selected relative paths */
export function buildSubsetReport(
  report: AnalysisReport,
  selectedPaths: Set<string>
): AnalysisReport {
  if (selectedPaths.size === 0) return report;
  const subset = report.files.filter((f) => selectedPaths.has(f.relative_path));
  if (subset.length === 0) return report;

  const totalBytes = subset.reduce((sum, f) => sum + (f.size_bytes ?? 0), 0);
  const totalLines = subset.reduce((sum, f) => sum + f.line_count, 0);
  const totalChars = subset.reduce((sum, f) => sum + (f.char_count ?? 0), 0);
  const totalWords = subset.reduce((sum, f) => sum + f.word_count, 0);

  const uniqueWordSet = new Set<string>();
  let weightedLenSum = 0;
  for (const f of subset) {
    weightedLenSum += (f.avg_word_length ?? 0) * f.word_count;
    for (const w of f.top_words) {
      uniqueWordSet.add(w.word);
    }
  }
  const totalUniqueWords = Math.max(
    uniqueWordSet.size,
    ...subset.map((f) => f.unique_word_count ?? 0)
  );
  const avgWordLength =
    totalWords > 0 ? Number((weightedLenSum / totalWords).toFixed(2)) : 0;
  const lexicalDiversityPct =
    totalWords > 0
      ? Number((Math.min(1, totalUniqueWords / totalWords) * 100).toFixed(1))
      : 0;

  return {
    ...report,
    total_files: subset.length,
    total_bytes: totalBytes,
    total_lines: totalLines,
    total_chars: totalChars,
    total_words: totalWords,
    total_unique_words: totalUniqueWords,
    avg_word_length: avgWordLength,
    lexical_diversity_pct: lexicalDiversityPct,
    top_words_global: computeGlobalTopWords(subset, 30),
    files: subset,
  };
}

/** Build the structured JSON export report */
export function serializeReportForPythonJson(
  report: AnalysisReport,
  pretty: boolean
): string {
  const globalWords =
    report.top_words_global && report.top_words_global.length > 0
      ? report.top_words_global
      : computeGlobalTopWords(report.files, 20);

  const payload = {
    folder_path: report.folder_path,
    total_files: report.total_files,
    total_bytes: report.total_bytes ?? 0,
    total_lines: report.total_lines,
    total_chars: report.total_chars ?? 0,
    total_words: report.total_words,
    total_unique_words: report.total_unique_words ?? 0,
    avg_word_length: report.avg_word_length ?? 0,
    lexical_diversity_pct: report.lexical_diversity_pct ?? 0,
    max_workers: report.max_workers,
    execution_time_ms: report.execution_time_ms,
    options: {
      ignore_stop_words: report.options.ignoreStopWords,
      min_word_length: report.options.minWordLength,
      case_sensitive: report.options.caseSensitive,
      normalize_persian: report.options.normalizePersian !== false,
      json_include_keys: Boolean(report.options.jsonIncludeKeys),
      custom_stop_words: report.options.customStopWords ?? [],
    },
    top_words_global: globalWords,
    files: report.files.map((item) => ({
      file_name: item.file_name,
      relative_path: item.relative_path,
      file_type: item.file_type,
      size_bytes: item.size_bytes ?? 0,
      line_count: item.line_count,
      char_count: item.char_count ?? 0,
      word_count: item.word_count,
      unique_word_count: item.unique_word_count ?? 0,
      avg_word_length: item.avg_word_length ?? 0,
      lexical_diversity_pct: item.lexical_diversity_pct ?? 0,
      most_common_word: item.most_common_word,
      most_common_count: item.most_common_count,
      ...(item.trs_speakers && item.trs_speakers.length > 0
        ? {
            trs_duration_sec: item.trs_duration_sec ?? 0,
            trs_speakers: item.trs_speakers,
          }
        : {}),
    })),
  };

  return JSON.stringify(payload, null, pretty ? 2 : 0);
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (
    str.includes(',') ||
    str.includes('"') ||
    str.includes('\n') ||
    str.includes('\r')
  ) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function escapeMarkdownCell(value: string | number): string {
  return String(value).replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
}

/** Generates Excel-compatible UTF-8 CSV (with BOM so Persian renders properly) */
export function serializeReportToCsv(report: AnalysisReport): string {
  const header = [
    'file_name',
    'relative_path',
    'file_type',
    'size_bytes',
    'line_count',
    'char_count',
    'word_count',
    'unique_word_count',
    'avg_word_length',
    'lexical_diversity_pct',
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
      item.size_bytes ?? 0,
      item.line_count,
      item.char_count ?? 0,
      item.word_count,
      item.unique_word_count ?? 0,
      (item.avg_word_length ?? 0).toFixed(2),
      (item.lexical_diversity_pct ?? 0).toFixed(1),
      escapeCsvCell(item.most_common_word),
      item.most_common_count,
      item.duration_ms.toFixed(2),
      item.worker_id,
    ].join(',')
  );

  return `\uFEFF${header}\n${rows.join('\n')}`;
}

/** Generates Excel-compatible UTF-8 CSV for global word frequencies across all files */
export function serializeGlobalWordsCsv(report: AnalysisReport): string {
  const words: WordCount[] =
    report.top_words_global && report.top_words_global.length > 0
      ? report.top_words_global
      : computeGlobalTopWords(report.files, 50);
  const header = ['rank', 'word', 'count', 'share_percent'].join(',');
  const totalWords = Math.max(1, report.total_words);
  const rows = words.map((entry, idx) =>
    [
      idx + 1,
      escapeCsvCell(entry.word),
      entry.count,
      ((entry.count / totalWords) * 100).toFixed(2),
    ].join(',')
  );
  return `\uFEFF${header}\n${rows.join('\n')}`;
}

/** Generates a clean Markdown summary report suitable for READMEs or notes */
export function serializeReportToMarkdown(report: AnalysisReport): string {
  const globalWords =
    report.top_words_global && report.top_words_global.length > 0
      ? report.top_words_global
      : computeGlobalTopWords(report.files, 15);

  const lines: string[] = [
    `# گزارش تحلیل موازی متن`,
    ``,
    `- **پوشه:** \`${report.folder_path}\``,
    `- **تعداد فایل‌ها:** ${report.total_files}`,
    `- **تعداد کل خطوط:** ${report.total_lines}`,
    `- **تعداد کل کلمات:** ${report.total_words}`,
    `- **کلمات یکتا:** ${report.total_unique_words ?? 0}`,
    `- **تنوع واژگانی:** ${(report.lexical_diversity_pct ?? 0).toFixed(1)}%`,
    `- **میانگین طول کلمه:** ${(report.avg_word_length ?? 0).toFixed(2)}`,
    `- **تعداد کاراکترها:** ${report.total_chars ?? 0}`,
    `- **ورکر خودکار:** ${report.max_workers}`,
    `- **زمان پردازش:** ${report.execution_time_ms} ms`,
    ``,
    `## نتایج فایل‌ها`,
    ``,
    `| فایل | فرمت | خطوط | کلمات | یکتا | پرتکرارترین کلمه | تکرار | زمان (ms) |`,
    `| --- | --- | ---: | ---: | ---: | --- | ---: | ---: |`,
    ...report.files.map(
      (f) =>
        `| \`${escapeMarkdownCell(f.file_name)}\` | \`.${f.file_type}\` | ${f.line_count} | ${f.word_count} | ${f.unique_word_count ?? 0} | ${escapeMarkdownCell(f.most_common_word)} | ${f.most_common_count} | ${f.duration_ms.toFixed(2)} |`
    ),
  ];

  if (globalWords.length > 0) {
    lines.push(
      ``,
      `## پرتکرارترین کلمات کل مجموعه`,
      ``,
      `| رتبه | کلمه | تکرار |`,
      `| ---: | --- | ---: |`,
      ...globalWords
        .slice(0, 15)
        .map(
          (w, i) => `| ${i + 1} | ${escapeMarkdownCell(w.word)} | ${w.count} |`
        )
    );
  }

  return lines.join('\n');
}

/** Export a single FileResult as JSON */
export function serializeSingleFileJson(file: FileResult): string {
  return JSON.stringify(
    {
      file_name: file.file_name,
      relative_path: file.relative_path,
      file_type: file.file_type,
      size_bytes: file.size_bytes ?? 0,
      line_count: file.line_count,
      char_count: file.char_count ?? 0,
      word_count: file.word_count,
      unique_word_count: file.unique_word_count ?? 0,
      avg_word_length: file.avg_word_length ?? 0,
      lexical_diversity_pct: file.lexical_diversity_pct ?? 0,
      most_common_word: file.most_common_word,
      most_common_count: file.most_common_count,
      duration_ms: file.duration_ms,
      worker_id: file.worker_id,
      top_words: file.top_words,
      ...(file.trs_speakers && file.trs_speakers.length > 0
        ? {
            trs_duration_sec: file.trs_duration_sec ?? 0,
            trs_speakers: file.trs_speakers,
          }
        : {}),
    },
    null,
    2
  );
}

/** Export a single FileResult word frequency table as Excel UTF-8 BOM CSV */
export function serializeSingleFileCsv(file: FileResult): string {
  const header = ['rank', 'word', 'count'].join(',');
  const rows = file.top_words.map((entry, idx) =>
    [idx + 1, escapeCsvCell(entry.word), entry.count].join(',')
  );
  return `\uFEFF${header}\n${rows.join('\n')}`;
}

function serializeByFormat(
  report: AnalysisReport,
  format: ExportFormat,
  pretty: boolean
): { content: string; mime: string } {
  switch (format) {
    case 'json':
      return {
        content: serializeReportForPythonJson(report, pretty),
        mime: 'application/json;charset=utf-8',
      };
    case 'words-csv':
      return {
        content: serializeGlobalWordsCsv(report),
        mime: 'text/csv;charset=utf-8',
      };
    case 'markdown':
      return {
        content: serializeReportToMarkdown(report),
        mime: 'text/markdown;charset=utf-8',
      };
    case 'csv':
    default:
      return {
        content: serializeReportToCsv(report),
        mime: 'text/csv;charset=utf-8',
      };
  }
}

/** Non-blocking export serializer offloading large reports to a dedicated Web Worker */
export async function serializeReportInWorker(
  report: AnalysisReport,
  format: ExportFormat,
  pretty = true
): Promise<Blob> {
  if (report.files.length < 150 || typeof Worker === 'undefined') {
    const out = serializeByFormat(report, format, pretty);
    return new Blob([out.content], { type: out.mime });
  }

  return new Promise<Blob>((resolve) => {
    let worker: Worker | null = null;
    try {
      worker = new Worker(new URL('./export.worker.ts', import.meta.url), {
        type: 'module',
      });
    } catch {
      const out = serializeByFormat(report, format, pretty);
      resolve(new Blob([out.content], { type: out.mime }));
      return;
    }

    worker.onmessage = (
      evt: MessageEvent<{ content: string; mime: string }>
    ) => {
      worker?.terminate();
      resolve(new Blob([evt.data.content], { type: evt.data.mime }));
    };
    worker.onerror = () => {
      worker?.terminate();
      const out = serializeByFormat(report, format, pretty);
      resolve(new Blob([out.content], { type: out.mime }));
    };
    worker.postMessage({ report, format, pretty });
  });
}
