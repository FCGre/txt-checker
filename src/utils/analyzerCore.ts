import {
  AnalysisOptions,
  FileResult,
  InputTextFile,
  SupportedFileType,
} from '../types/analyzer';

export const SUPPORTED_EXTENSIONS: ReadonlyArray<`.${SupportedFileType}`> = [
  '.txt',
  '.json',
  '.trs',
];

export const DEFAULT_ANALYSIS_OPTIONS: AnalysisOptions = {
  ignoreStopWords: true,
  minWordLength: 2,
  caseSensitive: false,
};

/** Common Persian and English stop words filtered when ignoreStopWords is enabled */
export const STOP_WORDS: string[] = [
  // Persian
  'و',
  'در',
  'به',
  'از',
  'که',
  'را',
  'این',
  'آن',
  'با',
  'برای',
  'است',
  'هست',
  'بود',
  'شد',
  'می',
  'ها',
  'های',
  'یک',
  'تا',
  'هم',
  'بر',
  'یا',
  'اما',
  'اگر',
  'چون',
  'پس',
  'نه',
  'هر',
  'چه',
  'کی',
  'کجا',
  'چرا',
  'باید',
  'شود',
  'کرد',
  'دارد',
  'نیز',
  'روی',
  'زیر',
  'بین',
  'پیش',
  'بعد',
  'همه',
  'خیلی',
  'فقط',
  'حتی',
  'بی',
  'شده',
  'بوده',
  'کنید',
  'ندارد',
  'خود',
  'او',
  'ما',
  'شما',
  'آنها',
  'من',
  'تو',
  'وی',
  'معمولاً',
  'بسیار',
  'مورد',
  'اینکه',
  'می‌شود',
  'می‌کند',
  'می‌توان',
  'می‌دهند',
  'می‌کنیم',
  'باعث',
  'نمود',
  // English
  'the',
  'is',
  'in',
  'at',
  'of',
  'on',
  'and',
  'a',
  'an',
  'to',
  'for',
  'with',
  'as',
  'by',
  'from',
  'that',
  'this',
  'it',
  'are',
  'was',
  'were',
  'be',
  'been',
  'has',
  'have',
  'had',
  'not',
  'or',
  'but',
  'if',
  'so',
  'we',
  'you',
  'they',
  'he',
  'she',
  'its',
  'can',
  'will',
  'into',
  'every',
  'inside',
  'after',
  'before',
];

const STOP_WORDS_SET = new Set(STOP_WORDS.map((word) => word.toLowerCase()));
const MAX_PREVIEW_CHARS = 8000;

export function isSupportedFileName(name: string): boolean {
  const lower = name.toLowerCase();
  return SUPPORTED_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export function getFileType(name: string): SupportedFileType {
  const lower = name.toLowerCase();
  if (lower.endsWith('.json')) return 'json';
  if (lower.endsWith('.trs')) return 'trs';
  return 'txt';
}

function collectJsonStrings(value: unknown, out: string[]): void {
  if (typeof value === 'string') {
    out.push(value);
  } else if (Array.isArray(value)) {
    for (const item of value) {
      collectJsonStrings(item, out);
    }
  } else if (value && typeof value === 'object') {
    for (const val of Object.values(value as Record<string, unknown>)) {
      collectJsonStrings(val, out);
    }
  }
}

export function extractReadableText(
  rawText: string,
  fileType: SupportedFileType
): string {
  if (fileType === 'json') {
    try {
      const parsed: unknown = JSON.parse(rawText);
      const collected: string[] = [];
      collectJsonStrings(parsed, collected);
      if (collected.length > 0) {
        return collected.join('\n');
      }
      return rawText;
    } catch {
      return rawText;
    }
  }

  if (fileType === 'trs') {
    return rawText
      .replace(/<\?[\s\S]*?\?>/g, '')
      .replace(/<!DOCTYPE[\s\S]*?>/gi, '')
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<[^>]+>/g, '\n')
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
      .join('\n');
  }

  return rawText;
}

/** Single source of truth for analyzing one text/json/trs file (used by both Worker and main thread) */
export function analyzeSingleText(
  file: InputTextFile,
  workerId: number,
  options: AnalysisOptions = DEFAULT_ANALYSIS_OPTIONS
): FileResult {
  const start = performance.now();

  const rawText = file.content ?? '';
  const fileType = getFileType(file.name);
  const lineCount =
    rawText.length === 0 ? 0 : rawText.split(/\r\n|\r|\n/).length;

  const readableText = extractReadableText(rawText, fileType);
  const textForTokens = options.caseSensitive
    ? readableText
    : readableText.toLowerCase();

  const rawMatches = textForTokens.match(/[\p{L}\p{N}_]+/gu) ?? [];
  const counts = new Map<string, number>();
  let totalKeptWords = 0;

  for (const token of rawMatches) {
    if (token.length < options.minWordLength) continue;
    if (options.ignoreStopWords && STOP_WORDS_SET.has(token.toLowerCase())) {
      continue;
    }
    totalKeptWords++;
    counts.set(token, (counts.get(token) ?? 0) + 1);
  }

  const sortedWords = Array.from(counts.entries())
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count || a.word.localeCompare(b.word));

  const top = sortedWords[0];
  const durationMs = Number((performance.now() - start).toFixed(2));

  return {
    file_name: file.name,
    relative_path: file.relativePath,
    file_type: fileType,
    line_count: lineCount,
    word_count: totalKeptWords,
    most_common_word: top ? top.word : '-',
    most_common_count: top ? top.count : 0,
    top_words: sortedWords.slice(0, 10),
    duration_ms: durationMs,
    worker_id: workerId,
    raw_preview: rawText.slice(0, MAX_PREVIEW_CHARS),
    readable_preview: readableText.slice(0, MAX_PREVIEW_CHARS),
  };
}
