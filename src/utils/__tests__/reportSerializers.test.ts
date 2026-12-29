import { describe, expect, it } from 'vitest';
import { DEFAULT_ANALYSIS_OPTIONS } from '../analyzerCore';
import {
  buildSubsetReport,
  serializeGlobalWordsCsv,
  serializeReportForPythonJson,
  serializeReportToCsv,
  serializeReportToMarkdown,
  serializeSingleFileCsv,
  serializeSingleFileJson,
} from '../reportSerializers';
import { AnalysisReport } from '../../types/analyzer';

const sampleReport: AnalysisReport = {
  folder_path: 'corpus',
  total_files: 2,
  total_bytes: 120,
  total_lines: 8,
  total_chars: 60,
  total_words: 15,
  total_unique_words: 4,
  avg_word_length: 4.5,
  lexical_diversity_pct: 26.7,
  max_workers: 2,
  execution_time_ms: 3.5,
  generated_at: '2026-12-28T00:00:00.000Z',
  options: {
    ...DEFAULT_ANALYSIS_OPTIONS,
    customStopWords: ['تست'],
  },
  top_words_global: [
    { word: 'تحلیل', count: 5 },
    { word: 'موازی', count: 3 },
  ],
  files: [
    {
      file_name: 'report,1.txt',
      relative_path: 'corpus/report,1.txt',
      file_type: 'txt',
      size_bytes: 70,
      line_count: 4,
      char_count: 35,
      word_count: 10,
      unique_word_count: 3,
      avg_word_length: 4.8,
      lexical_diversity_pct: 30,
      most_common_word: 'تحلیل',
      most_common_count: 5,
      top_words: [
        { word: 'تحلیل', count: 5 },
        { word: 'موازی', count: 3 },
      ],
      duration_ms: 1.2,
      worker_id: 1,
      raw_preview: 'تحلیل موازی',
      readable_preview: 'تحلیل موازی',
    },
    {
      file_name: 'notes.md',
      relative_path: 'corpus/notes.md',
      file_type: 'md',
      size_bytes: 50,
      line_count: 4,
      char_count: 25,
      word_count: 5,
      unique_word_count: 2,
      avg_word_length: 3.9,
      lexical_diversity_pct: 40,
      most_common_word: 'فایل',
      most_common_count: 2,
      top_words: [{ word: 'فایل', count: 2 }],
      duration_ms: 0.8,
      worker_id: 2,
      raw_preview: '# فایل',
      readable_preview: 'فایل',
    },
  ],
};

describe('reportSerializers', () => {
  it('escapes CSV cells and prepends UTF-8 BOM', () => {
    const csv = serializeReportToCsv(sampleReport);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('"report,1.txt"');
  });

  it('builds a scoped subset report for selected rows', () => {
    const subset = buildSubsetReport(
      sampleReport,
      new Set(['corpus/notes.md'])
    );
    expect(subset.total_files).toBe(1);
    expect(subset.total_words).toBe(5);
    expect(subset.files[0].file_name).toBe('notes.md');
  });

  it('serializes global words CSV with percentage share', () => {
    const csv = serializeGlobalWordsCsv(sampleReport);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('1,تحلیل,5,33.33');
    expect(csv).toContain('2,موازی,3,20.00');
  });

  it('serializes Markdown summary report with lexical metrics', () => {
    const md = serializeReportToMarkdown(sampleReport);
    expect(md).toContain('# گزارش تحلیل موازی متن');
    expect(md).toContain('کلمات یکتا');
    expect(md).toContain('| `report,1.txt` |');
    expect(md).toContain('| 1 | تحلیل | 5 |');
  });

  it('serializes single file JSON and CSV', () => {
    const file = sampleReport.files[0];
    const json = JSON.parse(serializeSingleFileJson(file));
    expect(json.file_name).toBe('report,1.txt');
    expect(json.unique_word_count).toBe(3);
    expect(json.top_words).toHaveLength(2);

    const csv = serializeSingleFileCsv(file);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('1,تحلیل,5');
  });

  it('includes custom stop words and normalization flags in JSON export', () => {
    const json = JSON.parse(serializeReportForPythonJson(sampleReport, false));
    expect(json.options.custom_stop_words).toEqual(['تست']);
    expect(json.options.normalize_persian).toBe(true);
    expect(json.options.json_include_keys).toBe(false);
  });

  it('escapes CR characters in CSV and pipe characters in Markdown tables', () => {
    const edgeReport: AnalysisReport = {
      ...sampleReport,
      top_words_global: [{ word: 'a|b', count: 2 }],
      files: [
        {
          ...sampleReport.files[0],
          file_name: 'odd|name\r.txt',
          most_common_word: 'a|b',
        },
      ],
    };
    const csv = serializeReportToCsv(edgeReport);
    expect(csv).toContain('"odd|name\r.txt"');

    const md = serializeReportToMarkdown(edgeReport);
    expect(md).toContain('odd\\|name');
    expect(md).toContain('| 1 | a\\|b | 2 |');
  });
});
