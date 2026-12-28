export interface WordCount {
  word: string;
  count: number;
}

export interface TrsSpeakerStat {
  name: string;
  turns: number;
  duration_sec: number;
}

export type SupportedFileType = 'txt' | 'json' | 'trs';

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
  etaMs: number | null;
}

/** Mirrors Python @dataclass FileResult */
export interface FileResult {
  file_name: string;
  relative_path: string;
  file_type: SupportedFileType;
  line_count: number;
  word_count: number;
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

/** Mirrors Python @dataclass AnalysisReport */
export interface AnalysisReport {
  folder_path: string;
  total_files: number;
  total_lines: number;
  total_words: number;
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
