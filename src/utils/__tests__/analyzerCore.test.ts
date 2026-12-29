import { describe, expect, it } from 'vitest';
import {
  analyzeSingleText,
  computeGlobalTopWords,
  decodeXmlEntities,
  DEFAULT_ANALYSIS_OPTIONS,
  extractReadableText,
  extractTrsStats,
  getFileType,
  isSupportedFileName,
  normalizePersianText,
} from '../analyzerCore';
import {
  calculateOptimalWorkers,
  serializeReportForPythonJson,
  serializeReportToCsv,
} from '../parallelAnalyzer';
import { AnalysisReport, InputTextFile } from '../../types/analyzer';

describe('analyzerCore', () => {
  it('detects all supported extensions case-insensitively', () => {
    expect(isSupportedFileName('notes.txt')).toBe(true);
    expect(isSupportedFileName('data.JSON')).toBe(true);
    expect(isSupportedFileName('dialog.Trs')).toBe(true);
    expect(isSupportedFileName('README.MD')).toBe(true);
    expect(isSupportedFileName('movie.srt')).toBe(true);
    expect(isSupportedFileName('lecture.vtt')).toBe(true);
    expect(isSupportedFileName('server.log')).toBe(true);
    expect(isSupportedFileName('sheet.csv')).toBe(true);
    expect(isSupportedFileName('photo.png')).toBe(false);
    expect(getFileType('a.json')).toBe('json');
    expect(getFileType('b.trs')).toBe('trs');
    expect(getFileType('c.md')).toBe('md');
    expect(getFileType('d.srt')).toBe('srt');
    expect(getFileType('e.vtt')).toBe('vtt');
    expect(getFileType('f.log')).toBe('log');
    expect(getFileType('g.csv')).toBe('csv');
  });

  it('normalizes Persian/Arabic characters and digits while preserving ZWNJ', () => {
    expect(normalizePersianText('كتاب فارسى ۱۲۳ ٤٥٦')).toBe(
      'کتاب فارسی 123 456'
    );
    expect(normalizePersianText('این کار می\u200cشود')).toBe('این کار می‌شود');
  });

  it('extracts nested string values from JSON with optional keys', () => {
    const json = JSON.stringify({
      title: 'گزارش تحلیل',
      items: [{ text: 'پردازش موازی' }, { text: 'فایل متنی' }],
      count: 3,
    });
    const valuesOnly = extractReadableText(json, 'json', false);
    expect(valuesOnly).toContain('گزارش تحلیل');
    expect(valuesOnly).toContain('پردازش موازی');
    expect(valuesOnly).not.toContain('title');

    const withKeys = extractReadableText(json, 'json', true);
    expect(withKeys).toContain('title');
    expect(withKeys).toContain('گزارش تحلیل');
  });

  it('strips timestamps and tags from SRT, VTT, and Markdown files', () => {
    const srt = `1\n00:00:01,000 --> 00:00:03,500\n<i>سلام</i> دنیا\n\n2\n00:00:04,000 --> 00:00:06,000\nتحلیل موازی`;
    const srtText = extractReadableText(srt, 'srt');
    expect(srtText).toBe('سلام دنیا\nتحلیل موازی');

    const vtt = `WEBVTT\n\n00:01.000 --> 00:03.000\n<c>پایتون</c> سریع`;
    expect(extractReadableText(vtt, 'vtt')).toBe('پایتون سریع');

    const md = `# تیتر اصلی\nمتن با [لینک](https://example.com) و **تأکید**`;
    const mdText = extractReadableText(md, 'md');
    expect(mdText).toContain('تیتر اصلی');
    expect(mdText).toContain('لینک');
    expect(mdText).not.toContain('https://example.com');
  });

  it('strips XML tags, decodes XML entities, and extracts TRS speaker stats', () => {
    const trs = `<?xml version="1.0"?>
      <Trans><Speakers>
        <Speaker id="spk1" name="علی &amp; همکاران"/>
      </Speakers><Episode><Section>
        <Turn speaker="spk1" startTime="0.0" endTime="12.5">
          <Sync time="0.0"/> سلام &amp; خوش آمدید
        </Turn>
      </Section></Episode></Trans>`;
    const text = extractReadableText(trs, 'trs');
    expect(text).toContain('سلام & خوش آمدید');
    expect(decodeXmlEntities('a &lt; b &quot;c&quot; &#65;')).toBe(
      'a < b "c" A'
    );

    const stats = extractTrsStats(trs);
    expect(stats.totalDurationSec).toBe(12.5);
    expect(stats.speakers[0].name).toBe('علی & همکاران');
    expect(stats.speakers[0].turns).toBe(1);
  });

  it('filters stop words, computes lexical stats, and handles custom stop words', () => {
    const sample: InputTextFile = {
      name: 'sample.txt',
      relativePath: 'sample.txt',
      content: 'در و به پایتون پایتون كتاب کتاب کتاب Python python a x',
    };

    const defaultRes = analyzeSingleText(sample, 1, DEFAULT_ANALYSIS_OPTIONS);
    expect(defaultRes.most_common_word).toBe('کتاب');
    expect(defaultRes.most_common_count).toBe(3);
    expect(defaultRes.word_count).toBe(7);
    expect(defaultRes.unique_word_count).toBe(3);
    expect(defaultRes.size_bytes).toBeGreaterThan(defaultRes.char_count);
    expect(defaultRes.lexical_diversity_pct).toBeCloseTo(42.9, 1);
    expect(defaultRes.avg_word_length).toBeGreaterThan(0);

    const customRes = analyzeSingleText(sample, 1, {
      ...DEFAULT_ANALYSIS_OPTIONS,
      customStopWords: ['پایتون'],
    });
    expect(
      customRes.top_words.find((w) => w.word === 'پایتون')
    ).toBeUndefined();
    expect(customRes.most_common_word).toBe('کتاب');

    const caseRes = analyzeSingleText(sample, 1, {
      ...DEFAULT_ANALYSIS_OPTIONS,
      caseSensitive: true,
    });
    expect(caseRes.top_words.find((w) => w.word === 'Python')?.count).toBe(1);
    expect(caseRes.top_words.find((w) => w.word === 'python')?.count).toBe(1);

    const rawRes = analyzeSingleText(sample, 1, {
      ...DEFAULT_ANALYSIS_OPTIONS,
      ignoreStopWords: false,
      minWordLength: 1,
    });
    expect(rawRes.word_count).toBe(12);
  });

  it('handles empty files safely and computes global top words', () => {
    const res = analyzeSingleText(
      { name: 'empty.txt', relativePath: 'empty.txt', content: '' },
      1,
      DEFAULT_ANALYSIS_OPTIONS
    );
    expect(res.line_count).toBe(0);
    expect(res.word_count).toBe(0);
    expect(res.unique_word_count).toBe(0);
    expect(res.most_common_word).toBe('-');
    expect(res.most_common_count).toBe(0);

    const a = analyzeSingleText(
      { name: 'a.txt', relativePath: 'a.txt', content: 'تحلیل موازی تحلیل' },
      1,
      DEFAULT_ANALYSIS_OPTIONS
    );
    const b = analyzeSingleText(
      { name: 'b.txt', relativePath: 'b.txt', content: 'تحلیل فایل' },
      2,
      DEFAULT_ANALYSIS_OPTIONS
    );
    const global = computeGlobalTopWords([a, b], 5);
    expect(global[0]).toEqual({ word: 'تحلیل', count: 3 });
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
    total_bytes: 28,
    total_lines: 2,
    total_chars: 14,
    total_words: 3,
    total_unique_words: 2,
    avg_word_length: 4.0,
    lexical_diversity_pct: 66.7,
    max_workers: 1,
    execution_time_ms: 1.25,
    generated_at: '2026-12-28T00:00:00.000Z',
    options: DEFAULT_ANALYSIS_OPTIONS,
    top_words_global: [{ word: 'سلام', count: 2 }],
    files: [
      {
        file_name: 'a,b.txt',
        relative_path: 'sample_files/a,b.txt',
        file_type: 'txt',
        size_bytes: 28,
        line_count: 2,
        char_count: 14,
        word_count: 3,
        unique_word_count: 2,
        avg_word_length: 4.0,
        lexical_diversity_pct: 66.7,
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
    expect(csv).toContain('unique_word_count');
  });

  it('generates structured JSON report with lexical stats', () => {
    const parsed = JSON.parse(serializeReportForPythonJson(report, true));
    expect(parsed.total_unique_words).toBe(2);
    expect(parsed.lexical_diversity_pct).toBe(66.7);
    expect(parsed.options.ignore_stop_words).toBe(true);
    expect(parsed.top_words_global[0].word).toBe('سلام');
  });
});
