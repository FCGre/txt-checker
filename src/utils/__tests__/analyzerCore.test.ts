import { describe, expect, it } from 'vitest';
import {
  analyzeSingleText,
  DEFAULT_ANALYSIS_OPTIONS,
  extractReadableText,
  getFileType,
  isSupportedFileName,
} from '../analyzerCore';
import {
  calculateOptimalWorkers,
  serializeReportForPythonJson,
  serializeReportToCsv,
} from '../parallelAnalyzer';
import { AnalysisReport, InputTextFile } from '../../types/analyzer';

describe('analyzerCore', () => {
  it('detects supported extensions case-insensitively', () => {
    expect(isSupportedFileName('notes.txt')).toBe(true);
    expect(isSupportedFileName('data.JSON')).toBe(true);
    expect(isSupportedFileName('dialog.Trs')).toBe(true);
    expect(isSupportedFileName('photo.png')).toBe(false);
    expect(getFileType('a.json')).toBe('json');
    expect(getFileType('b.trs')).toBe('trs');
    expect(getFileType('c.txt')).toBe('txt');
  });

  it('extracts nested string values from JSON', () => {
    const json = JSON.stringify({
      title: 'گزارش تحلیل',
      items: [{ text: 'پردازش موازی' }, { text: 'فایل متنی' }],
      count: 3,
    });
    const text = extractReadableText(json, 'json');
    expect(text).toContain('گزارش تحلیل');
    expect(text).toContain('پردازش موازی');
    expect(text).toContain('فایل متنی');
    expect(text).not.toContain('"title"');
  });

  it('strips XML tags from TRS transcripts', () => {
    const trs = `<?xml version="1.0"?>
      <Trans><Episode><Section><Turn speaker="spk1">
        <Sync time="0.0"/> سلام دنیا
      </Turn></Section></Episode></Trans>`;
    const text = extractReadableText(trs, 'trs');
    expect(text).toBe('سلام دنیا');
  });

  it('filters stop words, respects minWordLength and case sensitivity', () => {
    const sample: InputTextFile = {
      name: 'sample.txt',
      relativePath: 'sample.txt',
      content: 'در و به پایتون پایتون پایتون Python python a x',
    };

    const defaultRes = analyzeSingleText(sample, 1, DEFAULT_ANALYSIS_OPTIONS);
    expect(defaultRes.most_common_word).toBe('پایتون');
    expect(defaultRes.most_common_count).toBe(3);
    expect(defaultRes.word_count).toBe(5);

    const caseRes = analyzeSingleText(sample, 1, {
      ignoreStopWords: true,
      minWordLength: 2,
      caseSensitive: true,
    });
    expect(caseRes.top_words.find((w) => w.word === 'Python')?.count).toBe(1);
    expect(caseRes.top_words.find((w) => w.word === 'python')?.count).toBe(1);

    const rawRes = analyzeSingleText(sample, 1, {
      ignoreStopWords: false,
      minWordLength: 1,
      caseSensitive: false,
    });
    expect(rawRes.word_count).toBe(10);
  });

  it('handles empty files safely', () => {
    const res = analyzeSingleText(
      { name: 'empty.txt', relativePath: 'empty.txt', content: '' },
      1,
      DEFAULT_ANALYSIS_OPTIONS
    );
    expect(res.line_count).toBe(0);
    expect(res.word_count).toBe(0);
    expect(res.most_common_word).toBe('-');
    expect(res.most_common_count).toBe(0);
  });
});

describe('calculateOptimalWorkers', () => {
  const makeFiles = (count: number, sizeEach: number): InputTextFile[] =>
    Array.from({ length: count }, (_, i) => ({
      name: `f${i}.txt`,
      relativePath: `f${i}.txt`,
      content: 'a'.repeat(sizeEach),
    }));

  it('returns 1 worker for 0 or 1 file', () => {
    expect(calculateOptimalWorkers([], 8).workers).toBe(1);
    expect(calculateOptimalWorkers(makeFiles(1, 50_000), 8).workers).toBe(1);
  });

  it('scales cleanly from light to medium to heavy workloads', () => {
    expect(calculateOptimalWorkers(makeFiles(5, 200), 8).workers).toBe(2);
    expect(calculateOptimalWorkers(makeFiles(6, 5_000), 8).workers).toBe(4);
    expect(calculateOptimalWorkers(makeFiles(12, 10_000), 8).workers).toBe(8);
    expect(calculateOptimalWorkers(makeFiles(12, 10_000), 3).workers).toBe(3);
  });
});

describe('serializers', () => {
  const report: AnalysisReport = {
    folder_path: 'sample_files',
    total_files: 1,
    total_lines: 2,
    total_words: 3,
    max_workers: 1,
    execution_time_ms: 1.25,
    generated_at: '2026-12-28T00:00:00.000Z',
    options: DEFAULT_ANALYSIS_OPTIONS,
    files: [
      {
        file_name: 'a,b.txt',
        relative_path: 'sample_files/a,b.txt',
        file_type: 'txt',
        line_count: 2,
        word_count: 3,
        most_common_word: 'سلام',
        most_common_count: 2,
        top_words: [{ word: 'سلام', count: 2 }],
        duration_ms: 0.5,
        worker_id: 1,
        raw_preview: 'سلام سلام دنیا',
        readable_preview: 'سلام سلام دنیا',
      },
    ],
  };

  it('generates UTF-8 BOM Excel CSV with proper escaping', () => {
    const csv = serializeReportToCsv(report);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('"a,b.txt"');
    expect(csv).toContain('سلام');
  });

  it('generates Python-compatible JSON report', () => {
    const parsed = JSON.parse(serializeReportForPythonJson(report, true));
    expect(parsed.options.ignore_stop_words).toBe(true);
    expect(parsed.files[0].file_type).toBe('txt');
    expect(parsed.files[0].most_common_word).toBe('سلام');
  });
});
