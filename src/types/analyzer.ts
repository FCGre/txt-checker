export interface WordCount {
  word: string;
  count: number;
}

export interface TrsSpeakerStat {
  name: string;
  turns: number;
  duration_sec: number;
}

export type SupportedFileType =
  'txt' | 'json' | 'trs' | 'md' | 'srt' | 'vtt' | 'log' | 'csv';

export interface AnalysisOptions {
  ignoreStopWords: boolean;
  minWordLength: number;
  caseSensitive: boolean;
  normalizePersian: boolean;
  jsonIncludeKeys: boolean;
  customStopWords: string[];
}

export interface AnalysisProgress {
  phase: 'reading' | 'analyzing';
  done: number;
  total: number;
  loadedBytes?: number;
  totalBytes?: number;
  etaMs: number | null;
}

export interface FileResult {
  file_name: string;
  relative_path: string;
  file_type: SupportedFileType;
  size_bytes: number;
  line_count: number;
  char_count: number;
  word_count: number;
  unique_word_count: number;
  avg_word_length: number;
  lexical_diversity_pct: number;
  most_common_word: string;
  most_common_count: number;
  top_words: WordCount[];
  duration_ms: number;
  worker_id: number;
  raw_preview: string;
  readable_preview: string;
  trs_speakers?: TrsSpeakerStat[];
  trs_duration_sec?: number;
}

export interface AnalysisReport {
  folder_path: string;
  total_files: number;
  total_bytes: number;
  total_lines: number;
  total_chars: number;
  total_words: number;
  total_unique_words: number;
  avg_word_length: number;
  lexical_diversity_pct: number;
  max_workers: number;
  execution_time_ms: number;
  generated_at: string;
  options: AnalysisOptions;
  top_words_global: WordCount[];
  files: FileResult[];
}

export interface WorkerAllocation {
  workers: number;
  cpuCores: number;
  fileCount: number;
  totalBytes: number;
  reason: string;
}

export interface InputTextFile {
  name: string;
  relativePath: string;
  content: string;
}
