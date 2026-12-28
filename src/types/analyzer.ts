export interface WordCount {
  word: string;
  count: number;
}

export type SupportedFileType = 'txt' | 'json' | 'trs';

export interface AnalysisOptions {
  ignoreStopWords: boolean;
  minWordLength: number;
  caseSensitive: boolean;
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

export type CodeLanguage =
  | 'python'
  | 'xml'
  | 'text'
  | 'markdown'
  | 'batch'
  | 'powershell';

export interface ProjectCodeFile {
  id: string;
  fileName: string;
  title: string;
  language: CodeLanguage;
  summary: string;
  keyPoints: string[];
  code: string;
}

export interface GuideStep {
  number: string;
  title: string;
  requirement: string;
  concept: string;
  explanation: string;
  snippet: string;
  snippetLang: CodeLanguage;
  tip: string;
}

export type ActiveTab = 'analyzer' | 'code' | 'build' | 'guide' | 'json';
