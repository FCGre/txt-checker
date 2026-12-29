import React, { useEffect, useRef } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { ArrowDown, ArrowUp, ArrowUpDown, Search, X } from 'lucide-react';
import { FileResult, SupportedFileType } from '../../types/analyzer';
import { formatBytes } from '../../utils/fileIo';
import { SelectOption, WinUISelect } from '../WinUISelect';

export type SortKey = 'words' | 'lines' | 'name' | 'time';
export type SortDir = 'asc' | 'desc';

const SORT_OPTIONS: SelectOption<SortKey>[] = [
  { value: 'words', label: 'بیشترین کلمه' },
  { value: 'lines', label: 'بیشترین خط' },
  { value: 'name', label: 'نام فایل' },
  { value: 'time', label: 'زمان پردازش' },
];

const FORMAT_DOT_CLASSES: Record<SupportedFileType, string> = {
  txt: 'bg-[#0067C0] dark:bg-[#4CC2FF]',
  json: 'bg-[#0F7B0F] dark:bg-[#6CCB5F]',
  trs: 'bg-[#9D5D00] dark:bg-[#F7B955]',
  md: 'bg-[#6B4EFF] dark:bg-[#A692FF]',
  srt: 'bg-[#0E7490] dark:bg-[#38BDF8]',
  vtt: 'bg-[#BE185D] dark:bg-[#F472B6]',
  log: 'bg-[#475569] dark:bg-[#94A3B8]',
  csv: 'bg-[#15803D] dark:bg-[#4ADE80]',
};

const FORMAT_TEXT_CLASSES: Record<SupportedFileType, string> = {
  txt: 'text-[#005BA9] dark:text-[#7AD4FF]',
  json: 'text-[#0D6E0D] dark:text-[#86DF7A]',
  trs: 'text-[#874F00] dark:text-[#F9CB78]',
  md: 'text-[#5438DC] dark:text-[#BFB0FF]',
  srt: 'text-[#0C5E75] dark:text-[#7DD3FC]',
  vtt: 'text-[#9D174D] dark:text-[#F9A8D4]',
  log: 'text-[#334155] dark:text-[#CBD5E1]',
  csv: 'text-[#166534] dark:text-[#86EFAC]',
};

const VIRTUALIZE_ROWS_THRESHOLD = 40;
const ROW_HEIGHT_PX = 58;

interface ResultsDataGridProps {
  totalFilesCount: number;
  filteredFiles: FileResult[];
  searchQuery: string;
  useRegexSearch: boolean;
  regexError: string | null;
  sortBy: SortKey;
  sortDir: SortDir;
  formatFilter: SupportedFileType | null;
  wordFilter: string | null;
  selectedRelativePath: string | null;
  checkedPaths: Set<string>;
  onSearchChange: (q: string) => void;
  onToggleRegex: () => void;
  onSortChange: (sort: SortKey) => void;
  onToggleHeaderSort: (sort: SortKey) => void;
  onClearFormatFilter: () => void;
  onClearWordFilter: () => void;
  onClearAllFilters: () => void;
  onSelectFile: (relativePath: string) => void;
  onToggleCheck: (relativePath: string) => void;
  onToggleCheckAll: () => void;
}

export const ResultsDataGrid: React.FC<ResultsDataGridProps> = ({
  totalFilesCount,
  filteredFiles,
  searchQuery,
  useRegexSearch,
  regexError,
  sortBy,
  sortDir,
  formatFilter,
  wordFilter,
  selectedRelativePath,
  checkedPaths,
  onSearchChange,
  onToggleRegex,
  onSortChange,
  onToggleHeaderSort,
  onClearFormatFilter,
  onClearWordFilter,
  onClearAllFilters,
  onSelectFile,
  onToggleCheck,
  onToggleCheckAll,
}) => {
  const searchInputRef = useRef<HTMLInputElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Ctrl+K shortcut to focus table search input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const shouldVirtualize = filteredFiles.length > VIRTUALIZE_ROWS_THRESHOLD;

  const rowVirtualizer = useVirtualizer({
    count: shouldVirtualize ? filteredFiles.length : 0,
    getScrollElement: () => scrollContainerRef.current,
    estimateSize: () => ROW_HEIGHT_PX,
    overscan: 10,
  });

  const handleRowKeyDown = (
    e: React.KeyboardEvent<HTMLTableRowElement>,
    idx: number
  ) => {
    if (e.key === 'ArrowDown' && idx < filteredFiles.length - 1) {
      e.preventDefault();
      const next = filteredFiles[idx + 1];
      onSelectFile(next.relative_path);
      if (shouldVirtualize) {
        rowVirtualizer.scrollToIndex(idx + 1, { align: 'auto' });
      } else {
        (e.currentTarget.nextElementSibling as HTMLElement | null)?.focus();
      }
    } else if (e.key === 'ArrowUp' && idx > 0) {
      e.preventDefault();
      const prev = filteredFiles[idx - 1];
      onSelectFile(prev.relative_path);
      if (shouldVirtualize) {
        rowVirtualizer.scrollToIndex(idx - 1, { align: 'auto' });
      } else {
        (e.currentTarget.previousElementSibling as HTMLElement | null)?.focus();
      }
    }
  };

  const renderSortIcon = (key: SortKey) => {
    if (sortBy !== key) {
      return <ArrowUpDown className="h-3 w-3 opacity-45" aria-hidden="true" />;
    }
    return sortDir === 'asc' ? (
      <ArrowUp
        className="h-3 w-3 text-[#0067C0] dark:text-[#4CC2FF]"
        aria-hidden="true"
      />
    ) : (
      <ArrowDown
        className="h-3 w-3 text-[#0067C0] dark:text-[#4CC2FF]"
        aria-hidden="true"
      />
    );
  };

  const allFilteredChecked =
    filteredFiles.length > 0 &&
    filteredFiles.every((f) => checkedPaths.has(f.relative_path));
  const hasAnyFilter = Boolean(
    formatFilter || wordFilter || searchQuery.trim()
  );

  const renderRow = (file: FileResult, idx: number) => {
    const isSelected = selectedRelativePath === file.relative_path;
    const isChecked = checkedPaths.has(file.relative_path);
    return (
      <tr
        key={file.relative_path}
        tabIndex={0}
        aria-selected={isSelected}
        onClick={() => onSelectFile(file.relative_path)}
        onKeyDown={(e) => handleRowKeyDown(e, idx)}
        className={`relative cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#0067C0] dark:focus-visible:outline-[#4CC2FF] ${
          isSelected
            ? 'bg-[#EAF3FB]/90 dark:bg-[#1F3447]/80'
            : 'hover:bg-black/[0.025] dark:hover:bg-white/[0.035]'
        }`}
      >
        <td
          className="w-9 px-3 py-2.5 text-center"
          onClick={(e) => e.stopPropagation()}
        >
          <input
            type="checkbox"
            checked={isChecked}
            onChange={() => onToggleCheck(file.relative_path)}
            aria-label={`انتخاب ${file.file_name} برای خروجی`}
            className="h-3.5 w-3.5 cursor-pointer accent-[#0067C0] dark:accent-[#4CC2FF]"
          />
        </td>
        <td className="relative px-3 py-2.5 text-right">
          {isSelected && (
            <span
              aria-hidden="true"
              className="winui-indicator absolute top-1/2 right-0 h-6 w-[3px] rounded-full bg-[#0067C0] dark:bg-[#4CC2FF]"
            />
          )}
          <div className="flex items-center gap-2">
            <bdi
              dir="ltr"
              className="inline-block font-mono text-[13px] font-medium text-[#1A1A1A] dark:text-[#F2F2F2]"
            >
              {file.file_name}
            </bdi>
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#666C78] dark:text-[#A0A8B6]">
            <span className="inline-flex items-center gap-1 font-mono font-semibold uppercase">
              <span
                className={`${FORMAT_DOT_CLASSES[file.file_type]} h-1.5 w-1.5 rounded-full`}
                aria-hidden="true"
              />
              <bdi dir="ltr" className={FORMAT_TEXT_CLASSES[file.file_type]}>
                .{file.file_type}
              </bdi>
            </span>
            <span aria-hidden="true">·</span>
            <bdi dir="ltr" className="font-mono">
              {formatBytes(file.size_bytes ?? 0)}
            </bdi>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-[11px] tabular-nums">
              نخ {file.worker_id}
            </span>
          </div>
        </td>
        <td className="px-3 py-2.5 text-center font-mono text-[13px] font-medium text-[#1A1A1A] tabular-nums dark:text-[#EFEFEF]">
          {file.line_count}
        </td>
        <td className="px-3 py-2.5 text-center font-mono text-[13px] font-medium text-[#1A1A1A] tabular-nums dark:text-[#EFEFEF]">
          {file.word_count}
        </td>
        <td className="px-3 py-2.5 text-right">
          <bdi className="font-medium text-[#1A1A1A] dark:text-[#F2F2F2]">
            {file.most_common_word}
          </bdi>
          {file.most_common_count > 0 && (
            <span className="mr-1.5 font-mono text-xs text-[#565A62] tabular-nums dark:text-[#B4BAC4]">
              ({file.most_common_count})
            </span>
          )}
        </td>
        <td className="px-3 py-2.5 text-center font-mono text-xs text-[#565A62] tabular-nums dark:text-[#B4BAC4]">
          <bdi dir="ltr">{file.duration_ms.toFixed(2)} ms</bdi>
        </td>
      </tr>
    );
  };

  const virtualItems = shouldVirtualize ? rowVirtualizer.getVirtualItems() : [];
  const paddingTop = virtualItems.length > 0 ? virtualItems[0].start : 0;
  const paddingBottom =
    virtualItems.length > 0
      ? rowVirtualizer.getTotalSize() -
        virtualItems[virtualItems.length - 1].end
      : 0;

  return (
    <div className="winui-card rounded-lg xl:col-span-8">
      <div className="relative z-20 flex flex-col gap-3 rounded-t-lg border-b border-black/[0.06] px-4 py-3 sm:flex-row sm:items-center sm:justify-between dark:border-white/[0.07]">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:max-w-xs">
            <Search
              className="pointer-events-none absolute top-1/2 right-2.5 h-4 w-4 -translate-y-1/2 text-[#7A818D] dark:text-[#98A0AE]"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={
                useRegexSearch
                  ? 'عبارت منظم Regex... (Ctrl+K)'
                  : 'جستجو در نام فایل یا کلمه... (Ctrl+K)'
              }
              className={`w-full rounded-md border bg-black/[0.02] py-1.5 pr-9 pl-10 text-xs text-[#1A1A1A] placeholder-[#787F8C] focus:outline-none dark:bg-black/[0.2] dark:text-[#F2F2F2] dark:placeholder-[#8C94A4] ${
                regexError
                  ? 'border-[#C42B1C] focus:border-[#C42B1C] dark:border-[#FF99A4]'
                  : 'border-black/[0.1] focus:border-[#0067C0] dark:border-white/[0.1] dark:focus:border-[#4CC2FF]'
              }`}
            />
            <button
              type="button"
              onClick={onToggleRegex}
              aria-pressed={useRegexSearch}
              title="فعال/غیرفعال کردن جستجو با Regex"
              className={`absolute top-1/2 left-1.5 -translate-y-1/2 cursor-pointer rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold transition-colors ${
                useRegexSearch
                  ? 'bg-[#0067C0]/15 text-[#0067C0] dark:bg-[#4CC2FF]/20 dark:text-[#4CC2FF]'
                  : 'text-[#666C78] hover:bg-black/[0.05] dark:text-[#98A0AE] dark:hover:bg-white/[0.08]'
              }`}
            >
              .*
            </button>
          </div>

          {formatFilter && (
            <button
              type="button"
              onClick={onClearFormatFilter}
              className="winui-btn-subtle inline-flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-[#0067C0] dark:text-[#4CC2FF]"
            >
              <span>فیلتر:</span>
              <bdi dir="ltr" className="font-mono uppercase">
                .{formatFilter}
              </bdi>
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          )}

          {wordFilter && (
            <button
              type="button"
              onClick={onClearWordFilter}
              className="winui-btn-subtle inline-flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-[#0067C0] dark:text-[#4CC2FF]"
            >
              <span>کلمه:</span>
              <bdi>{wordFilter}</bdi>
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          )}

          {hasAnyFilter && (
            <button
              type="button"
              onClick={onClearAllFilters}
              className="cursor-pointer px-1 text-xs text-[#666C78] hover:text-[#C42B1C] dark:text-[#9CA4B2] dark:hover:text-[#FF99A4]"
            >
              پاک کردن فیلترها
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 text-xs text-[#565A62] dark:text-[#B4BAC4]">
          <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
          <label htmlFor="sort-select" className="whitespace-nowrap">
            مرتب‌سازی:
          </label>
          <WinUISelect
            id="sort-select"
            value={sortBy}
            options={SORT_OPTIONS}
            onChange={onSortChange}
            ariaLabel="مرتب‌سازی نتایج"
          />
        </div>
      </div>

      {regexError && (
        <div className="border-b border-[#E5B8B8] bg-[#FDECEC] px-4 py-1.5 text-[11px] text-[#8A1C1C] dark:border-[#6B3232] dark:bg-[#3B2121] dark:text-[#F5B5B5]">
          الگوی Regex نامعتبر است:{' '}
          <bdi dir="ltr" className="font-mono">
            {regexError}
          </bdi>
        </div>
      )}

      <div
        ref={scrollContainerRef}
        className={`overflow-auto ${shouldVirtualize ? 'max-h-[560px]' : ''}`}
      >
        <table className="w-full border-collapse text-right text-sm">
          <thead className="sticky top-0 z-10 bg-[#F4F6F9]/95 backdrop-blur-md dark:bg-[#2A2D35]/95">
            <tr className="border-b border-black/[0.06] text-xs font-medium text-[#565A62] dark:border-white/[0.07] dark:text-[#B4BAC4]">
              <th className="w-9 px-3 py-2.5 text-center">
                <input
                  type="checkbox"
                  checked={allFilteredChecked}
                  onChange={onToggleCheckAll}
                  aria-label="انتخاب همه فایل‌های نمایش‌داده‌شده"
                  className="h-3.5 w-3.5 cursor-pointer accent-[#0067C0] dark:accent-[#4CC2FF]"
                />
              </th>
              <th className="px-3 py-2.5 text-right">
                <button
                  type="button"
                  onClick={() => onToggleHeaderSort('name')}
                  className="inline-flex cursor-pointer items-center gap-1 transition-colors hover:text-[#1A1A1A] dark:hover:text-[#FFFFFF]"
                >
                  <span>نام فایل</span>
                  {renderSortIcon('name')}
                </button>
              </th>
              <th className="px-3 py-2.5 text-center tabular-nums">
                <button
                  type="button"
                  onClick={() => onToggleHeaderSort('lines')}
                  className="inline-flex cursor-pointer items-center justify-center gap-1 transition-colors hover:text-[#1A1A1A] dark:hover:text-[#FFFFFF]"
                >
                  <span>خطوط</span>
                  {renderSortIcon('lines')}
                </button>
              </th>
              <th className="px-3 py-2.5 text-center tabular-nums">
                <button
                  type="button"
                  onClick={() => onToggleHeaderSort('words')}
                  className="inline-flex cursor-pointer items-center justify-center gap-1 transition-colors hover:text-[#1A1A1A] dark:hover:text-[#FFFFFF]"
                >
                  <span>کلمات</span>
                  {renderSortIcon('words')}
                </button>
              </th>
              <th className="px-3 py-2.5 text-right">پرتکرارترین کلمه</th>
              <th className="px-3 py-2.5 text-center tabular-nums">
                <button
                  type="button"
                  onClick={() => onToggleHeaderSort('time')}
                  className="inline-flex cursor-pointer items-center justify-center gap-1 transition-colors hover:text-[#1A1A1A] dark:hover:text-[#FFFFFF]"
                >
                  <span>زمان</span>
                  {renderSortIcon('time')}
                </button>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
            {filteredFiles.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-8 text-center text-sm text-[#565A62] dark:text-[#B4BAC4]"
                >
                  موردی مطابق فیلتر یا جستجوی شما یافت نشد.
                </td>
              </tr>
            ) : shouldVirtualize ? (
              <>
                {paddingTop > 0 && (
                  <tr>
                    <td colSpan={6} style={{ height: `${paddingTop}px` }} />
                  </tr>
                )}
                {virtualItems.map((vRow) =>
                  renderRow(filteredFiles[vRow.index], vRow.index)
                )}
                {paddingBottom > 0 && (
                  <tr>
                    <td colSpan={6} style={{ height: `${paddingBottom}px` }} />
                  </tr>
                )}
              </>
            ) : (
              filteredFiles.map((file, idx) => renderRow(file, idx))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-b-lg border-t border-black/[0.06] px-4 py-2.5 text-xs text-[#565A62] dark:border-white/[0.07] dark:text-[#B4BAC4]">
        <span className="tabular-nums">
          نمایش <span className="font-mono">{filteredFiles.length}</span> فایل
          {filteredFiles.length !== totalFilesCount && (
            <>
              {' '}
              از <span className="font-mono">{totalFilesCount}</span>
            </>
          )}
          {checkedPaths.size > 0 && (
            <span className="mr-2 font-medium text-[#0067C0] dark:text-[#4CC2FF]">
              (<span className="font-mono">{checkedPaths.size}</span> فایل برای
              خروجی انتخاب شده)
            </span>
          )}
          {shouldVirtualize && (
            <span className="mr-2 text-[11px] text-[#0067C0] dark:text-[#4CC2FF]">
              (اسکرول مجازی فعال)
            </span>
          )}
        </span>
      </div>
    </div>
  );
};
