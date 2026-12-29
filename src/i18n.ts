export type AppLang = 'fa' | 'en';

export const LANG_STORAGE_KEY = 'winui-lang';

export function loadSavedLang(): AppLang {
  if (typeof window === 'undefined') return 'fa';
  try {
    return window.localStorage.getItem(LANG_STORAGE_KEY) === 'en' ? 'en' : 'fa';
  } catch {
    return 'fa';
  }
}

export function saveLang(lang: AppLang): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export interface Messages {
  appTitle: string;
  switchToLight: string;
  switchToDark: string;
  lightTheme: string;
  darkTheme: string;
  switchLangLabel: string;
  switchLangShort: string;
  installApp: string;
  installShort: string;
  iosGuideTitle: string;
  iosGuideAria: string;
  close: string;
  iosStep1: string;
  iosStep2: string;
  iosStep3: string;
  offlineBanner: string;

  pageHeading: string;
  pageSubtitleBefore: string;
  pageSubtitleAfter: string;

  dropTitle: string;
  dropSubtitle: string;

  rerun: string;
  copied: string;
  copyJson: string;
  copyMd: string;
  exportCsv: string;
  exportJson: string;
  exportMd: string;

  selectFolder: string;
  selectSingleFile: string;
  selectMultipleFiles: string;
  pasteDirect: string;
  sampleFiles: string;
  historyBtn: (count: number) => string;
  clear: string;

  autoWorkers: string;
  ofCores: (cores: number) => string;
  coresTooltip: (reason: string, cores: number) => string;
  workerReasons: {
    waiting: string;
    single: string;
    light: string;
    medium: string;
    heavy: string;
  };

  currentSource: string;
  notSelected: string;
  filesCount: (count: number) => string;
  sampleBadge: string;
  dragDropHint: string;

  readingFiles: string;
  processingFiles: string;
  etaRemaining: (eta: string) => string;
  etaSeconds: (sec: string) => string;

  emptyTitle: string;
  emptySubtitle: string;
  enterDirectText: string;
  loadSamples: string;

  noSupportedFiles: string;
  readErrorPrefix: string;
  readErrorFallback: string;
  analysisErrorPrefix: string;
  analysisErrorUnknown: string;
  filesLoadedToast: (count: number) => string;
  pasteSuccessToast: (name: string) => string;
  downloadJsonToast: (suffix: string) => string;
  downloadCsvToast: (suffix: string) => string;
  downloadMdToast: (suffix: string) => string;
  downloadWordsCsvToast: (suffix: string) => string;
  copyMdToast: (suffix: string) => string;
  copyJsonToast: (suffix: string) => string;
  clipboardError: string;
  exportJsonError: string;
  exportCsvError: string;
  exportMdError: string;
  exportWordsError: string;
  historyRestoredToast: (folder: string) => string;
  historyClearedToast: string;

  filterHeading: string;
  ignoreStopWords: string;
  normalizePersian: string;
  jsonIncludeKeys: string;
  caseSensitive: string;
  minWordLength: string;
  closeCustomStopWords: string;
  customStopWordsCount: (count: number) => string;
  addCustomStopWords: string;
  customStopWordsPlaceholder: string;
  add: string;
  removeWordAria: (word: string) => string;
  clearAll: string;
  customStopWordsHint: string;

  kpiFiles: string;
  kpiLines: string;
  kpiWords: string;
  kpiUniqueDiversity: string;
  kpiCharsAvg: string;
  kpiExecTime: string;

  formatShareTitle: string;
  formatShareHint: string;
  wordUnit: string;
  filterFormatAria: (label: string) => string;
  globalTopWordsTitle: string;
  wordsCsvBtn: string;
  wordsCsvTitle: string;
  noWordsAfterFilter: string;

  searchPlaceholder: string;
  regexPlaceholder: string;
  toggleRegexTitle: string;
  filterChipPrefix: string;
  wordChipPrefix: string;
  clearFilters: string;
  sortLabel: string;
  sortAria: string;
  sortOptions: {
    words: string;
    lines: string;
    name: string;
    time: string;
  };
  invalidRegexPrefix: string;
  selectAllAria: string;
  selectFileAria: (name: string) => string;
  colFileName: string;
  colLines: string;
  colWords: string;
  colTopWord: string;
  colTime: string;
  threadLabel: (id: number) => string;
  noResultsMatch: string;
  showingFiles: (shown: number, total: number) => string;
  selectedForExport: (count: number) => string;
  virtualScrollActive: string;

  detailHeading: string;
  linesUnit: string;
  uniqueWordsLabel: string;
  lexicalDiversityLabel: string;
  avgLengthLabel: string;
  fileJsonBtn: string;
  fileCsvBtn: string;
  trsSpeakersTitle: string;
  trsTurns: (count: number) => string;
  detailTabsAria: string;
  tabWords: string;
  tabPreview: string;
  tabDetails: string;
  topWordsHeading: string;
  noWordsInFile: string;
  previewCleaned: string;
  previewRaw: string;
  previewMatches: (count: number) => string;
  expandPreviewAria: string;
  expandPreviewTitle: string;
  previewSearchPlaceholder: string;
  previewRegexPlaceholder: string;
  previewRegexInvalid: string;
  emptyFileText: string;
  jsonSummaryHeading: string;
  expandedPreviewTitle: string;
  expandedPreviewAria: (name: string) => string;
  closePreviewAria: string;
  singleJsonToast: (name: string) => string;
  singleCsvToast: (name: string) => string;

  pasteModalTitle: string;
  closeModalAria: string;
  pasteNamePlaceholder: string;
  pasteNameAria: string;
  selectFormatAria: string;
  pasteContentPlaceholder: string;
  charsCount: (count: number) => string;
  cancel: string;
  analyzeText: string;

  historyTitle: string;
  historyCompareHint: string;
  historyClearAll: string;
  historyCompareSelectAria: string;
  historyRemoveAria: string;
  historyCompareHeading: string;
  historyCloseCompareAria: string;
  historyFilesDelta: string;
  historyLinesDelta: string;
  historyWordsDelta: string;
  historyAddedWords: string;
  historyRemovedWords: string;

  dismissToastAria: string;
  errorBoundaryTitle: string;
  errorBoundaryFallback: string;
  tryAgain: string;
  reloadPage: string;
  manualSelection: (count: number) => string;
}

const FA_MESSAGES: Messages = {
  appTitle: 'تحلیلگر موازی متن',
  switchToLight: 'تغییر به حالت روشن',
  switchToDark: 'تغییر به حالت تاریک',
  lightTheme: 'حالت روشن',
  darkTheme: 'حالت تاریک',
  switchLangLabel: 'تغییر زبان به انگلیسی',
  switchLangShort: 'EN',
  installApp: 'نصب برنامه',
  installShort: 'نصب',
  iosGuideTitle: 'نصب روی آیفون و آیپد',
  iosGuideAria: 'راهنمای نصب روی آیفون و آیپد',
  close: 'بستن',
  iosStep1: 'دکمه اشتراک‌گذاری (Share) را در نوار Safari بزنید.',
  iosStep2: 'گزینه Add to Home Screen را انتخاب کنید.',
  iosStep3: 'روی Add بزنید تا برنامه به‌صورت آفلاین در دسترس باشد.',
  offlineBanner: 'حالت آفلاین — تمام پردازش‌ها بدون اینترنت فعال هستند.',

  pageHeading: 'تحلیلگر موازی فایل‌های متنی',
  pageSubtitleBefore: 'پوشه، فایل‌های',
  pageSubtitleAfter:
    'یا متن مستقیم را وارد کنید تا آمار خطوط، کلمات و تنوع واژگانی محاسبه شود.',

  dropTitle: 'فایل‌ها را اینجا رها کنید',
  dropSubtitle: 'پشتیبانی از',

  rerun: 'تحلیل مجدد',
  copied: 'کپی شد',
  copyJson: 'کپی JSON',
  copyMd: 'کپی MD',
  exportCsv: 'CSV',
  exportJson: 'results.json',
  exportMd: 'report.md',

  selectFolder: 'انتخاب پوشه',
  selectSingleFile: 'انتخاب فایل تکی',
  selectMultipleFiles: 'انتخاب چند فایل',
  pasteDirect: 'متن مستقیم',
  sampleFiles: 'فایل‌های نمونه',
  historyBtn: (count) => `تاریخچه (${count})`,
  clear: 'پاک کردن',

  autoWorkers: 'ورکر خودکار:',
  ofCores: (cores) => `از ${cores} هسته`,
  coresTooltip: (reason, cores) => `${reason} (${cores} هسته منطقی شناسایی شد)`,
  workerReasons: {
    waiting: 'در انتظار انتخاب فایل',
    single: 'تک‌فایل — بدون سربار اضافی',
    light: 'حجم سبک — بهینه با کمترین سربار',
    medium: 'حجم متوسط — توزیع متعادل بین هسته‌ها',
    heavy: 'حجم زیاد — حداکثر توان موازی سیستم',
  },

  currentSource: 'منبع فعلی:',
  notSelected: 'انتخاب نشده',
  filesCount: (count) => `${count} فایل`,
  sampleBadge: 'فایل‌های نمونه',
  dragDropHint: 'رها کردن فایل در هر جای صفحه پشتیبانی می‌شود',

  readingFiles: 'در حال خواندن فایل‌ها...',
  processingFiles: 'در حال پردازش موازی فایل‌ها...',
  etaRemaining: (eta) => `${eta} باقی‌مانده`,
  etaSeconds: (sec) => `~${sec} ثانیه`,

  emptyTitle: 'هنوز فایلی تحلیل نشده است',
  emptySubtitle:
    'یک پوشه یا فایل متنی انتخاب کنید، متن را مستقیم بچسبانید یا روی فایل‌های نمونه تست بگیرید.',
  enterDirectText: 'ورود متن مستقیم',
  loadSamples: 'بارگذاری فایل‌های نمونه',

  noSupportedFiles:
    'هیچ فایل پشتیبانی‌شده‌ای (.txt .json .trs .md .srt .vtt .log یا .csv) پیدا نشد.',
  readErrorPrefix: 'خطا در خواندن فایل‌ها:',
  readErrorFallback: 'خطا در خواندن فایل‌های انتخاب‌شده رخ داد.',
  analysisErrorPrefix: 'خطا در تحلیل فایل‌ها:',
  analysisErrorUnknown: 'خطای نامشخص در تحلیل فایل‌ها رخ داد.',
  filesLoadedToast: (count) => `${count} فایل برای تحلیل موازی بارگذاری شد.`,
  pasteSuccessToast: (name) => `متن مستقیم «${name}» تحلیل شد.`,
  downloadJsonToast: (suffix) => `فایل results.json${suffix} دانلود شد.`,
  downloadCsvToast: (suffix) => `فایل اکسل results.csv${suffix} دانلود شد.`,
  downloadMdToast: (suffix) => `خلاصه گزارش report.md${suffix} دانلود شد.`,
  downloadWordsCsvToast: (suffix) =>
    `فایل فراوانی کلمات کل${suffix} دانلود شد.`,
  copyMdToast: (suffix) => `خلاصه Markdown${suffix} کپی شد.`,
  copyJsonToast: (suffix) => `خروجی JSON${suffix} در کلیپ‌بورد کپی شد.`,
  clipboardError: 'امکان کپی خودکار در کلیپ‌بورد وجود ندارد.',
  exportJsonError: 'خطا در ساخت فایل خروجی JSON رخ داد.',
  exportCsvError: 'خطا در ساخت فایل خروجی CSV رخ داد.',
  exportMdError: 'خطا در ساخت فایل خروجی Markdown رخ داد.',
  exportWordsError: 'خطا در ساخت فایل فراوانی کلمات رخ داد.',
  historyRestoredToast: (folder) => `گزارش «${folder}» بازیابی شد.`,
  historyClearedToast: 'تاریخچه تحلیل‌ها پاک شد.',

  filterHeading: 'تنظیمات شمارش:',
  ignoreStopWords: 'حذف کلمات توقف (فارسی و انگلیسی)',
  normalizePersian: 'نرمال‌سازی فارسی (ی/ک/اعداد/نیم‌فاصله)',
  jsonIncludeKeys: 'شامل کلیدهای',
  caseSensitive: 'حساس به حروف بزرگ/کوچک',
  minWordLength: 'حداقل طول کلمه:',
  closeCustomStopWords: 'بستن کلمات توقف سفارشی',
  customStopWordsCount: (count) => `کلمات توقف سفارشی (${count})`,
  addCustomStopWords: '+ کلمات توقف سفارشی',
  customStopWordsPlaceholder: 'کلمه یا کلمات (با فاصله یا ویرگول جدا کنید)...',
  add: 'افزودن',
  removeWordAria: (word) => `حذف ${word}`,
  clearAll: 'حذف همه',
  customStopWordsHint:
    'کلمات اضافه‌شده اینجا همیشه از شمارش حذف می‌شوند و در مرورگر ذخیره می‌گردند.',

  kpiFiles: 'تعداد فایل‌ها',
  kpiLines: 'مجموع خطوط',
  kpiWords: 'مجموع کلمات',
  kpiUniqueDiversity: 'کلمات یکتا (تنوع)',
  kpiCharsAvg: 'کاراکتر / میانگین کلمه',
  kpiExecTime: 'زمان پردازش',

  formatShareTitle: 'سهم فرمت‌ها',
  formatShareHint: '(برای فیلتر جدول کلیک کنید)',
  wordUnit: 'کلمه',
  filterFormatAria: (label) => `فیلتر ${label}`,
  globalTopWordsTitle: 'پرتکرارترین کلمات کل',
  wordsCsvBtn: 'CSV کلمات',
  wordsCsvTitle: 'دانلود فراوانی کلمات کل مجموعه (CSV)',
  noWordsAfterFilter: 'کلمه‌ای پس از اعمال فیلترهای فعلی یافت نشد.',

  searchPlaceholder: 'جستجو در نام فایل یا کلمه... (Ctrl+K)',
  regexPlaceholder: 'عبارت منظم Regex... (Ctrl+K)',
  toggleRegexTitle: 'فعال/غیرفعال کردن جستجو با Regex',
  filterChipPrefix: 'فیلتر:',
  wordChipPrefix: 'کلمه:',
  clearFilters: 'پاک کردن فیلترها',
  sortLabel: 'مرتب‌سازی:',
  sortAria: 'مرتب‌سازی نتایج',
  sortOptions: {
    words: 'بیشترین کلمه',
    lines: 'بیشترین خط',
    name: 'نام فایل',
    time: 'زمان پردازش',
  },
  invalidRegexPrefix: 'الگوی Regex نامعتبر است:',
  selectAllAria: 'انتخاب همه فایل‌های نمایش‌داده‌شده',
  selectFileAria: (name) => `انتخاب ${name} برای خروجی`,
  colFileName: 'نام فایل',
  colLines: 'خطوط',
  colWords: 'کلمات',
  colTopWord: 'پرتکرارترین کلمه',
  colTime: 'زمان',
  threadLabel: (id) => `نخ ${id}`,
  noResultsMatch: 'موردی مطابق فیلتر یا جستجوی شما یافت نشد.',
  showingFiles: (shown, total) =>
    shown === total ? `نمایش ${shown} فایل` : `نمایش ${shown} فایل از ${total}`,
  selectedForExport: (count) => `(${count} فایل برای خروجی انتخاب شده)`,
  virtualScrollActive: '(اسکرول مجازی فعال)',

  detailHeading: 'جزئیات فایل انتخاب‌شده',
  linesUnit: 'خط',
  uniqueWordsLabel: 'کلمات یکتا',
  lexicalDiversityLabel: 'تنوع واژگانی',
  avgLengthLabel: 'میانگین طول',
  fileJsonBtn: 'JSON فایل',
  fileCsvBtn: 'CSV کلمات',
  trsSpeakersTitle: 'گوینده‌های فایل TRS',
  trsTurns: (count) => `${count} نوبت`,
  detailTabsAria: 'بخش‌های جزئیات فایل',
  tabWords: 'کلمات',
  tabPreview: 'پیش‌نمایش',
  tabDetails: 'جزئیات فنی',
  topWordsHeading: 'پرتکرارترین کلمات',
  noWordsInFile: 'کلمه‌ای پس از اعمال فیلترهای فعلی در این فایل یافت نشد.',
  previewCleaned: 'متن تمیزشده',
  previewRaw: 'متن خام',
  previewMatches: (count) => `${count} مورد`,
  expandPreviewAria: 'باز کردن نمایش بزرگ',
  expandPreviewTitle: 'نمایش بزرگ‌تر',
  previewSearchPlaceholder: 'جستجو داخل متن این فایل...',
  previewRegexPlaceholder: 'جستجوی Regex داخل این فایل...',
  previewRegexInvalid: 'الگوی Regex نامعتبر است.',
  emptyFileText: 'این فایل خالی است.',
  jsonSummaryHeading: 'خلاصه ساختاریافته JSON',
  expandedPreviewTitle: 'پیش‌نمایش گسترده فایل',
  expandedPreviewAria: (name) => `پیش‌نمایش کامل ${name}`,
  closePreviewAria: 'بستن پیش‌نمایش',
  singleJsonToast: (name) => `گزارش JSON فایل «${name}» دانلود شد.`,
  singleCsvToast: (name) => `فایل CSV کلمات «${name}» دانلود شد.`,

  pasteModalTitle: 'تحلیل متن مستقیم',
  closeModalAria: 'بستن پنجره',
  pasteNamePlaceholder: 'نام دلخواه (مثلاً notes)',
  pasteNameAria: 'نام فایل فرضی',
  selectFormatAria: 'انتخاب فرمت',
  pasteContentPlaceholder:
    'متن خام، JSON، زیرنویس SRT/VTT یا TRS را اینجا بچسبانید...',
  charsCount: (count) => `${count} کاراکتر`,
  cancel: 'انصراف',
  analyzeText: 'تحلیل متن',

  historyTitle: 'تاریخچه تحلیل‌های ذخیره‌شده (آفلاین)',
  historyCompareHint: '— برای مقایسه ۲ مورد را انتخاب کنید',
  historyClearAll: 'پاک‌سازی همه',
  historyCompareSelectAria: 'انتخاب برای مقایسه',
  historyRemoveAria: 'حذف از تاریخچه',
  historyCompareHeading: 'مقایسه',
  historyCloseCompareAria: 'بستن مقایسه',
  historyFilesDelta: 'تغییر فایل‌ها',
  historyLinesDelta: 'تغییر خطوط',
  historyWordsDelta: 'تغییر کلمات',
  historyAddedWords: 'کلمات جدید:',
  historyRemovedWords: 'کلمات حذف‌شده:',

  dismissToastAria: 'بستن پیام',
  errorBoundaryTitle: 'مشکلی در نمایش این بخش پیش آمد',
  errorBoundaryFallback: 'خطای پیش‌بینی‌نشده در رابط کاربری رخ داد.',
  tryAgain: 'تلاش مجدد',
  reloadPage: 'بارگذاری مجدد',
  manualSelection: (count) => `انتخاب دستی (${count} فایل)`,
};

const EN_MESSAGES: Messages = {
  appTitle: 'Parallel Text Analyzer',
  switchToLight: 'Switch to light mode',
  switchToDark: 'Switch to dark mode',
  lightTheme: 'Light mode',
  darkTheme: 'Dark mode',
  switchLangLabel: 'Switch language to Persian',
  switchLangShort: 'FA',
  installApp: 'Install App',
  installShort: 'Install',
  iosGuideTitle: 'Install on iPhone & iPad',
  iosGuideAria: 'Install guide for iPhone and iPad',
  close: 'Close',
  iosStep1: 'Tap the Share button in Safari.',
  iosStep2: 'Select "Add to Home Screen".',
  iosStep3: 'Tap Add to use the app offline.',
  offlineBanner: 'Offline mode — all processing works without internet.',

  pageHeading: 'Parallel Text File Analyzer',
  pageSubtitleBefore: 'Drop a folder, select',
  pageSubtitleAfter:
    'files, or paste text directly to inspect line, word, and lexical diversity stats.',

  dropTitle: 'Drop files here',
  dropSubtitle: 'Supports',

  rerun: 'Re-analyze',
  copied: 'Copied',
  copyJson: 'Copy JSON',
  copyMd: 'Copy MD',
  exportCsv: 'CSV',
  exportJson: 'results.json',
  exportMd: 'report.md',

  selectFolder: 'Select Folder',
  selectSingleFile: 'Single File',
  selectMultipleFiles: 'Multiple Files',
  pasteDirect: 'Paste Text',
  sampleFiles: 'Sample Files',
  historyBtn: (count) => `History (${count})`,
  clear: 'Clear',

  autoWorkers: 'Auto workers:',
  ofCores: (cores) => `of ${cores} cores`,
  coresTooltip: (reason, cores) =>
    `${reason} (${cores} logical cores detected)`,
  workerReasons: {
    waiting: 'Waiting for files',
    single: 'Single file — zero extra overhead',
    light: 'Light workload — minimal overhead',
    medium: 'Medium workload — balanced across cores',
    heavy: 'Heavy workload — full parallel throughput',
  },

  currentSource: 'Source:',
  notSelected: 'None selected',
  filesCount: (count) => `${count} ${count === 1 ? 'file' : 'files'}`,
  sampleBadge: 'Sample files',
  dragDropHint: 'Drag and drop files anywhere on the page',

  readingFiles: 'Reading files...',
  processingFiles: 'Analyzing files in parallel...',
  etaRemaining: (eta) => `${eta} left`,
  etaSeconds: (sec) => `~${sec}s`,

  emptyTitle: 'No files analyzed yet',
  emptySubtitle:
    'Pick a folder or text files, paste raw content directly, or load the bundled sample files.',
  enterDirectText: 'Paste Text',
  loadSamples: 'Load Sample Files',

  noSupportedFiles:
    'No supported files (.txt, .json, .trs, .md, .srt, .vtt, .log, or .csv) were found.',
  readErrorPrefix: 'Failed to read files:',
  readErrorFallback: 'Could not read the selected files.',
  analysisErrorPrefix: 'Analysis failed:',
  analysisErrorUnknown: 'An unknown error occurred during analysis.',
  filesLoadedToast: (count) =>
    `Loaded ${count} ${count === 1 ? 'file' : 'files'} for parallel analysis.`,
  pasteSuccessToast: (name) => `Analyzed pasted text "${name}".`,
  downloadJsonToast: (suffix) => `Downloaded results.json${suffix}.`,
  downloadCsvToast: (suffix) => `Downloaded Excel CSV results.csv${suffix}.`,
  downloadMdToast: (suffix) => `Downloaded summary report.md${suffix}.`,
  downloadWordsCsvToast: (suffix) =>
    `Downloaded global word frequencies${suffix}.`,
  copyMdToast: (suffix) => `Copied Markdown summary${suffix} to clipboard.`,
  copyJsonToast: (suffix) => `Copied JSON output${suffix} to clipboard.`,
  clipboardError: 'Clipboard copy is not available in this browser.',
  exportJsonError: 'Failed to build JSON export.',
  exportCsvError: 'Failed to build CSV export.',
  exportMdError: 'Failed to build Markdown export.',
  exportWordsError: 'Failed to build word frequency CSV.',
  historyRestoredToast: (folder) => `Restored report "${folder}".`,
  historyClearedToast: 'Cleared analysis history.',

  filterHeading: 'Counting Options:',
  ignoreStopWords: 'Filter stop words (FA & EN)',
  normalizePersian: 'Normalize Persian (ی/ک/digits/ZWNJ)',
  jsonIncludeKeys: 'Include keys from',
  caseSensitive: 'Case sensitive',
  minWordLength: 'Min word length:',
  closeCustomStopWords: 'Hide custom stop words',
  customStopWordsCount: (count) => `Custom stop words (${count})`,
  addCustomStopWords: '+ Custom stop words',
  customStopWordsPlaceholder: 'Words separated by space or comma...',
  add: 'Add',
  removeWordAria: (word) => `Remove ${word}`,
  clearAll: 'Clear all',
  customStopWordsHint:
    'Words added here are always excluded and saved locally in your browser.',

  kpiFiles: 'Files',
  kpiLines: 'Total Lines',
  kpiWords: 'Total Words',
  kpiUniqueDiversity: 'Unique (Diversity)',
  kpiCharsAvg: 'Chars / Avg Word',
  kpiExecTime: 'Processing Time',

  formatShareTitle: 'Format Share',
  formatShareHint: '(Click to filter table)',
  wordUnit: 'words',
  filterFormatAria: (label) => `Filter ${label}`,
  globalTopWordsTitle: 'Top Global Words',
  wordsCsvBtn: 'Words CSV',
  wordsCsvTitle: 'Download global word frequencies (CSV)',
  noWordsAfterFilter: 'No words matched under the current filters.',

  searchPlaceholder: 'Search file name or word... (Ctrl+K)',
  regexPlaceholder: 'Regex pattern... (Ctrl+K)',
  toggleRegexTitle: 'Toggle Regex search',
  filterChipPrefix: 'Filter:',
  wordChipPrefix: 'Word:',
  clearFilters: 'Clear filters',
  sortLabel: 'Sort:',
  sortAria: 'Sort results',
  sortOptions: {
    words: 'Most words',
    lines: 'Most lines',
    name: 'File name',
    time: 'Processing time',
  },
  invalidRegexPrefix: 'Invalid Regex:',
  selectAllAria: 'Select all visible files',
  selectFileAria: (name) => `Select ${name} for export`,
  colFileName: 'File Name',
  colLines: 'Lines',
  colWords: 'Words',
  colTopWord: 'Top Word',
  colTime: 'Time',
  threadLabel: (id) => `Worker ${id}`,
  noResultsMatch: 'No files match the current search or filters.',
  showingFiles: (shown, total) =>
    shown === total
      ? `Showing ${shown} ${shown === 1 ? 'file' : 'files'}`
      : `Showing ${shown} of ${total} files`,
  selectedForExport: (count) =>
    `(${count} ${count === 1 ? 'file' : 'files'} selected for export)`,
  virtualScrollActive: '(Virtual scroll active)',

  detailHeading: 'Selected File Details',
  linesUnit: 'lines',
  uniqueWordsLabel: 'Unique Words',
  lexicalDiversityLabel: 'Lexical Diversity',
  avgLengthLabel: 'Avg Length',
  fileJsonBtn: 'File JSON',
  fileCsvBtn: 'Words CSV',
  trsSpeakersTitle: 'TRS Speakers',
  trsTurns: (count) => `${count} turns`,
  detailTabsAria: 'File detail sections',
  tabWords: 'Words',
  tabPreview: 'Preview',
  tabDetails: 'Technical JSON',
  topWordsHeading: 'Most Frequent Words',
  noWordsInFile: 'No words found in this file under the current filters.',
  previewCleaned: 'Cleaned Text',
  previewRaw: 'Raw Source',
  previewMatches: (count) => `${count} matches`,
  expandPreviewAria: 'Open expanded preview',
  expandPreviewTitle: 'Expand preview',
  previewSearchPlaceholder: 'Search inside this file...',
  previewRegexPlaceholder: 'Regex search inside this file...',
  previewRegexInvalid: 'Invalid Regex pattern.',
  emptyFileText: 'This file is empty.',
  jsonSummaryHeading: 'Structured JSON Summary',
  expandedPreviewTitle: 'Expanded File Preview',
  expandedPreviewAria: (name) => `Expanded preview of ${name}`,
  closePreviewAria: 'Close preview',
  singleJsonToast: (name) => `Downloaded JSON report for "${name}".`,
  singleCsvToast: (name) => `Downloaded word CSV for "${name}".`,

  pasteModalTitle: 'Analyze Direct Text',
  closeModalAria: 'Close dialog',
  pasteNamePlaceholder: 'Optional name (e.g., notes)',
  pasteNameAria: 'Virtual file name',
  selectFormatAria: 'Select format',
  pasteContentPlaceholder:
    'Paste raw text, JSON, SRT/VTT subtitles, or TRS transcript here...',
  charsCount: (count) => `${count} chars`,
  cancel: 'Cancel',
  analyzeText: 'Analyze Text',

  historyTitle: 'Saved Analysis History (Offline)',
  historyCompareHint: '— pick 2 items to compare',
  historyClearAll: 'Clear all',
  historyCompareSelectAria: 'Select to compare',
  historyRemoveAria: 'Remove from history',
  historyCompareHeading: 'Compare',
  historyCloseCompareAria: 'Close comparison',
  historyFilesDelta: 'Files Δ',
  historyLinesDelta: 'Lines Δ',
  historyWordsDelta: 'Words Δ',
  historyAddedWords: 'Added words:',
  historyRemovedWords: 'Removed words:',

  dismissToastAria: 'Dismiss notification',
  errorBoundaryTitle: 'Something went wrong rendering this view',
  errorBoundaryFallback: 'An unexpected UI error occurred.',
  tryAgain: 'Try again',
  reloadPage: 'Reload page',
  manualSelection: (count) => `Selected (${count} files)`,
};

export function getMessages(lang: AppLang): Messages {
  return lang === 'en' ? EN_MESSAGES : FA_MESSAGES;
}

/** Maps Persian worker allocation reason strings from core utils to English when lang='en' */
export function localizeWorkerReason(reason: string, lang: AppLang): string {
  if (lang === 'fa') return reason;
  const { workerReasons } = EN_MESSAGES;
  switch (reason) {
    case FA_MESSAGES.workerReasons.waiting:
      return workerReasons.waiting;
    case FA_MESSAGES.workerReasons.single:
      return workerReasons.single;
    case FA_MESSAGES.workerReasons.light:
      return workerReasons.light;
    case FA_MESSAGES.workerReasons.medium:
      return workerReasons.medium;
    case FA_MESSAGES.workerReasons.heavy:
      return workerReasons.heavy;
    default:
      return reason;
  }
}
