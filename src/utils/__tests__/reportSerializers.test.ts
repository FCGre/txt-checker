import { describe, expect, it } from 'vitest';
import { DEFAULT_ANALYSIS_OPTIONS } from '../analyzerCore';
import {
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
  total_files: 1,
  total_lines: 4,
  total_words: 10,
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
      line_count: 4,
      word_count: 10,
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
  ],
};

describe('reportSerializers', () => {
  it('escapes CSV cells and prepends UTF-8 BOM', () => {
    const csv = serializeReportToCsv(sampleReport);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('"report,1.txt"');
  });

  it('serializes global words CSV with percentage share', () => {
    const csv = serializeGlobalWordsCsv(sampleReport);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('1,تحلیل,5,50.00');
    expect(csv).toContain('2,موازی,3,30.00');
  });

  it('serializes Markdown summary report', () => {
    const md = serializeReportToMarkdown(sampleReport);
    expect(md).toContain('# گزارش تحلیل موازی متن');
    expect(md).toContain('| `report,1.txt` |');
    expect(md).toContain('| 1 | تحلیل | 5 |');
  });

  it('serializes single file JSON and CSV', () => {
    const file = sampleReport.files[0];
    const json = JSON.parse(serializeSingleFileJson(file));
    expect(json.file_name).toBe('report,1.txt');
    expect(json.top_words).toHaveLength(2);

    const csv = serializeSingleFileCsv(file);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('1,تحلیل,5');
  });

  it('includes custom stop words and normalization flags in Python JSON', () => {
    const json = JSON.parse(serializeReportForPythonJson(sampleReport, false));
    expect(json.options.custom_stop_words).toEqual(['تست']);
    expect(json.options.normalize_persian).toBe(true);
    expect(json.options.json_include_keys).toBe(false);
  });
});
