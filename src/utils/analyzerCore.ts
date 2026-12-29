import {
  AnalysisOptions,
  FileResult,
  InputTextFile,
  SupportedFileType,
  TrsSpeakerStat,
  WordCount,
} from '../types/analyzer';

export const SUPPORTED_EXTENSIONS: ReadonlyArray<`.${SupportedFileType}`> = [
  '.txt',
  '.json',
  '.trs',
  '.md',
  '.srt',
  '.vtt',
  '.log',
  '.csv',
];

export const DEFAULT_ANALYSIS_OPTIONS: AnalysisOptions = {
  ignoreStopWords: true,
  minWordLength: 2,
  caseSensitive: false,
  normalizePersian: true,
  jsonIncludeKeys: false,
  customStopWords: [],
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
const MAX_FILE_TOP_WORDS = 50;

const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const utf8Encoder = new TextEncoder();

export function getUtf8ByteSize(text: string): number {
  return utf8Encoder.encode(text).byteLength;
}

/** Normalizes Arabic character variants, tatweel, and Persian/Arabic digits while preserving ZWNJ */
export function normalizePersianText(input: string): string {
  return input
    .replace(/[\u064A\u0649\u06CC]/g, 'ی')
    .replace(/[\u0643\u06AA\u06A9]/g, 'ک')
    .replace(/\u0629/g, 'ه')
    .replace(/\u0640/g, '')
    .replace(/[۰-۹]/g, (d) => String(PERSIAN_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)));
}

const NAMED_XML_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
};

/** Decodes standard named and numeric XML/HTML entities */
export function decodeXmlEntities(text: string): string {
  return text.replace(
    /&(#x[0-9a-fA-F]+|#[0-9]+|[a-zA-Z]+);/g,
    (match, entity: string) => {
      if (entity.startsWith('#x') || entity.startsWith('#X')) {
        const code = Number.parseInt(entity.slice(2), 16);
        return Number.isFinite(code) && code >= 0 && code <= 0x10ffff
          ? String.fromCodePoint(code)
          : match;
      }
      if (entity.startsWith('#')) {
        const code = Number.parseInt(entity.slice(1), 10);
        return Number.isFinite(code) && code >= 0 && code <= 0x10ffff
          ? String.fromCodePoint(code)
          : match;
      }
      return NAMED_XML_ENTITIES[entity.toLowerCase()] ?? match;
    }
  );
}

export function extractTrsStats(rawText: string): {
  speakers: TrsSpeakerStat[];
  totalDurationSec: number;
} {
  const speakerNames = new Map<string, string>();
  const speakerTagRegex = /<Speaker\b[^>]*>/gi;
  let speakerMatch: RegExpExecArray | null;
  while ((speakerMatch = speakerTagRegex.exec(rawText)) !== null) {
    const tag = speakerMatch[0];
    const id = /\bid\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1];
    const name = /\bname\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1];
    if (id) {
      speakerNames.set(id, name ? decodeXmlEntities(name) : id);
    }
  }

  const statsMap = new Map<string, { turns: number; durationSec: number }>();
  let totalDurationSec = 0;

  const turnTagRegex = /<Turn\b[^>]*>/gi;
  let turnMatch: RegExpExecArray | null;
  while ((turnMatch = turnTagRegex.exec(rawText)) !== null) {
    const tag = turnMatch[0];
    const speakerRaw = /\bspeaker\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1];
    const startRaw = /\bstartTime\s*=\s*["']([0-9.]+)["']/i.exec(tag)?.[1];
    const endRaw = /\bendTime\s*=\s*["']([0-9.]+)["']/i.exec(tag)?.[1];

    const start = startRaw ? Number.parseFloat(startRaw) : 0;
    const end = endRaw ? Number.parseFloat(endRaw) : 0;
    const duration =
      Number.isFinite(start) && Number.isFinite(end) && end > start
        ? end - start
        : 0;
    totalDurationSec += duration;

    const speakerIds = speakerRaw
      ? speakerRaw
          .split(/\s+/)
          .map((s) => s.trim())
          .filter(Boolean)
      : ['unknown'];
    const share = duration / speakerIds.length;

    for (const id of speakerIds) {
      const displayName =
        speakerNames.get(id) ?? (id === 'unknown' ? 'نامشخص' : id);
      const prev = statsMap.get(displayName) ?? { turns: 0, durationSec: 0 };
      prev.turns += 1;
      prev.durationSec += share;
      statsMap.set(displayName, prev);
    }
  }

  const speakers = Array.from(statsMap.entries())
    .map(([name, info]) => ({
      name,
      turns: info.turns,
      duration_sec: Number(info.durationSec.toFixed(1)),
    }))
    .sort((a, b) => b.duration_sec - a.duration_sec || b.turns - a.turns);

  return {
    speakers,
    totalDurationSec: Number(totalDurationSec.toFixed(1)),
  };
}

export function isSupportedFileName(name: string): boolean {
  const lower = name.toLowerCase();
  return SUPPORTED_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export function getFileType(name: string): SupportedFileType {
  const lower = name.toLowerCase();
  if (lower.endsWith('.json')) return 'json';
  if (lower.endsWith('.trs')) return 'trs';
  if (lower.endsWith('.md')) return 'md';
  if (lower.endsWith('.srt')) return 'srt';
  if (lower.endsWith('.vtt')) return 'vtt';
  if (lower.endsWith('.log')) return 'log';
  if (lower.endsWith('.csv')) return 'csv';
  return 'txt';
}

function collectJsonStrings(
  value: unknown,
  out: string[],
  includeKeys: boolean
): void {
  if (typeof value === 'string') {
    out.push(value);
  } else if (Array.isArray(value)) {
    for (const item of value) {
      collectJsonStrings(item, out, includeKeys);
    }
  } else if (value && typeof value === 'object') {
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (includeKeys) out.push(key);
      collectJsonStrings(val, out, includeKeys);
    }
  }
}

export function extractReadableText(
  rawText: string,
  fileType: SupportedFileType,
  jsonIncludeKeys = false
): string {
  if (fileType === 'json') {
    try {
      const parsed: unknown = JSON.parse(rawText);
      const collected: string[] = [];
      collectJsonStrings(parsed, collected, jsonIncludeKeys);
      if (collected.length > 0) {
        return collected.join('\n');
      }
      return rawText;
    } catch {
      return rawText;
    }
  }

  if (fileType === 'trs') {
    const stripped = rawText
      .replace(/<\?[\s\S]*?\?>/g, '')
      .replace(/<!DOCTYPE[\s\S]*?>/gi, '')
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<[^>]+>/g, '\n');

    return decodeXmlEntities(stripped)
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
      .join('\n');
  }

  if (fileType === 'srt' || fileType === 'vtt') {
    return rawText
      .replace(/^\uFEFF?WEBVTT[^\n]*\n/i, '')
      .replace(/^NOTE[\s\S]*?(?=\n\s*\n|$)/gm, '')
      .replace(/^\d+\s*$/gm, '')
      .replace(
        /^\d{1,2}:\d{2}(?::\d{2})?[.,]\d{3}\s*-->\s*\d{1,2}:\d{2}(?::\d{2})?[.,]\d{3}.*$/gm,
        ''
      )
      .replace(/<[^>]+>/g, '')
      .split(/\r\n|\r|\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
      .join('\n');
  }

  if (fileType === 'md') {
    return rawText
      .replace(/```[\s\S]*?```/g, (block) =>
        block.replace(/^```[^\n]*\n?/, '').replace(/```$/, '')
      )
      .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/^#{1,6}\s+/gm, '')
      .replace(/[`*_~>]/g, '');
  }

  if (fileType === 'csv') {
    return rawText
      .replace(/^\uFEFF/, '')
      .split(/\r\n|\r|\n/)
      .map((line) => line.replace(/,/g, ' ').replace(/"/g, '').trim())
      .filter(Boolean)
      .join('\n');
  }

  return rawText;
}

/** Aggregates global top words across all analyzed files */
export function computeGlobalTopWords(
  files: FileResult[],
  limit = 20
): WordCount[] {
  const totals = new Map<string, number>();
  for (const file of files) {
    for (const entry of file.top_words) {
      totals.set(entry.word, (totals.get(entry.word) ?? 0) + entry.count);
    }
  }
  return Array.from(totals.entries())
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count || a.word.localeCompare(b.word))
    .slice(0, limit);
}

/** Single source of truth for analyzing one text/json/trs/md/srt/vtt/log/csv file */
export function analyzeSingleText(
  file: InputTextFile,
  workerId: number,
  options: AnalysisOptions = DEFAULT_ANALYSIS_OPTIONS
): FileResult {
  const start = performance.now();

  const rawText = file.content ?? '';
  const fileType = getFileType(file.name);
  const sizeBytes = getUtf8ByteSize(rawText);
  const charCount = rawText.length;
  const lineCount =
    rawText.length === 0 ? 0 : rawText.split(/\r\n|\r|\n/).length;

  const normalize = options.normalizePersian !== false;
  const readableBase = extractReadableText(
    rawText,
    fileType,
    Boolean(options.jsonIncludeKeys)
  );
  const readableText = normalize
    ? normalizePersianText(readableBase)
    : readableBase;
  const textForTokens = options.caseSensitive
    ? readableText
    : readableText.toLowerCase();

  const customSet = new Set(
    (options.customStopWords ?? [])
      .map((w) => {
        const trimmed = w.trim();
        const normalized = normalize ? normalizePersianText(trimmed) : trimmed;
        return normalized.toLowerCase();
      })
      .filter(Boolean)
  );

  // Preserve internal ZWNJ (\u200c) so Persian compound words remain intact
  const rawMatches =
    textForTokens.match(/[\p{L}\p{N}_][\p{L}\p{N}_\u200c]*/gu) ?? [];
  const counts = new Map<string, number>();
  let totalKeptWords = 0;
  let totalTokenChars = 0;

  for (const rawToken of rawMatches) {
    const token = rawToken.replace(/\u200c+$/g, '');
    if (token.length < options.minWordLength) continue;
    const lowerToken = token.toLowerCase();
    if (customSet.has(lowerToken)) continue;
    if (options.ignoreStopWords && STOP_WORDS_SET.has(lowerToken)) continue;
    totalKeptWords++;
    totalTokenChars += token.length;
    counts.set(token, (counts.get(token) ?? 0) + 1);
  }

  const uniqueWordCount = counts.size;
  const avgWordLength =
    totalKeptWords > 0
      ? Number((totalTokenChars / totalKeptWords).toFixed(2))
      : 0;
  const lexicalDiversityPct =
    totalKeptWords > 0
      ? Number(((uniqueWordCount / totalKeptWords) * 100).toFixed(1))
      : 0;

  const sortedWords = Array.from(counts.entries())
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count || a.word.localeCompare(b.word));

  const top = sortedWords[0];
  const durationMs = Number((performance.now() - start).toFixed(2));

  const trsInfo = fileType === 'trs' ? extractTrsStats(rawText) : null;

  return {
    file_name: file.name,
    relative_path: file.relativePath,
    file_type: fileType,
    size_bytes: sizeBytes,
    line_count: lineCount,
    char_count: charCount,
    word_count: totalKeptWords,
    unique_word_count: uniqueWordCount,
    avg_word_length: avgWordLength,
    lexical_diversity_pct: lexicalDiversityPct,
    most_common_word: top ? top.word : '-',
    most_common_count: top ? top.count : 0,
    top_words: sortedWords.slice(0, MAX_FILE_TOP_WORDS),
    duration_ms: durationMs,
    worker_id: workerId,
    raw_preview: rawText.slice(0, MAX_PREVIEW_CHARS),
    readable_preview: readableBase.slice(0, MAX_PREVIEW_CHARS),
    ...(trsInfo && trsInfo.speakers.length > 0
      ? {
          trs_speakers: trsInfo.speakers,
          trs_duration_sec: trsInfo.totalDurationSec,
        }
      : {}),
  };
}
