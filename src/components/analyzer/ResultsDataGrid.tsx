import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Search,
} from 'lucide-react';
import { FileResult, SupportedFileType } from '../../types/analyzer';
import { SelectOption, WinUISelect } from '../WinUISelect';

export type SortKey = 'words' | 'lines' | 'name' | 'time';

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
};

const FORMAT_TEXT_CLASSES: Record<SupportedFileType, string> = {
  txt: 'text-[#005BA9] dark:text-[#7AD4FF]',
  json: 'text-[#0D6E0D] dark:text-[#86DF7A]',
  trs: 'text-[#874F00] dark:text-[#F9CB78]',
};

const PAGE_SIZE = 50;

interface ResultsDataGridProps {
  totalFilesCount: number;
  filteredFiles: FileResult[];
  searchQuery: string;
  sortBy: SortKey;
  selectedRelativePath: string | null;
  onSearchChange: (q: string) => void;
  onSortChange: (sort: SortKey) => void;
  onSelectFile: (relativePath: string) => void;
  onOpenJsonTab: () => void;
}

export const ResultsDataGrid: React.FC<ResultsDataGridProps> = ({
  totalFilesCount,
  filteredFiles,
  searchQuery,
  sortBy,
  selectedRelativePath,
  onSearchChange,
  onSortChange,
  onSelectFile,
  onOpenJsonTab,
}) => {
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [page, setPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(filteredFiles.length / PAGE_SIZE));

  // Reset to page 1 when search or sort changes
  useEffect(() => {
    setPage(1);
  }, [searchQuery, sortBy, totalFilesCount]);

  // Clamp page if filtered list shrinks
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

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

  const pagedFiles = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredFiles.slice(start, start + PAGE_SIZE);
  }, [filteredFiles, page]);

  const handleRowKeyDown = (
    e: React.KeyboardEvent<HTMLTableRowElement>,
    idxInPage: number
  ) => {
    if (e.key === 'ArrowDown' && idxInPage < pagedFiles.length - 1) {
      e.preventDefault();
      const next = pagedFiles[idxInPage + 1];
      onSelectFile(next.relative_path);
      const nextRow = e.currentTarget.nextElementSibling as HTMLElement | null;
      nextRow?.focus();
    } else if (e.key === 'ArrowUp' && idxInPage > 0) {
      e.preventDefault();
      const prev = pagedFiles[idxInPage - 1];
      onSelectFile(prev.relative_path);
      const prevRow = e.currentTarget
        .previousElementSibling as HTMLElement | null;
      prevRow?.focus();
    }
  };

  return (
    <div className="winui-card rounded-lg xl:col-span-8">
      <div className="relative z-20 flex flex-col gap-3 rounded-t-lg border-b border-black/[0.06] px-4 py-3 sm:flex-row sm:items-center sm:justify-between dark:border-white/[0.07]">
        <div className="relative flex-1 sm:max-w-xs">
          <Search
            className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A818D] dark:text-[#98A0AE]"
            aria-hidden="true"
          />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="جستجو در نام فایل یا کلمه... (Ctrl+K)"
            className="w-full rounded-md border border-black/[0.1] bg-black/[0.02] py-1.5 pr-9 pl-3 text-xs text-[#1A1A1A] placeholder-[#787F8C] focus:border-[#0067C0] focus:outline-none dark:border-white/[0.1] dark:bg-black/[0.2] dark:text-[#F2F2F2] dark:placeholder-[#8C94A4] dark:focus:border-[#4CC2FF]"
          />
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

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-right text-sm">
          <thead>
            <tr className="border-b border-black/[0.06] bg-black/[0.02] text-xs font-medium text-[#565A62] dark:border-white/[0.07] dark:bg-white/[0.025] dark:text-[#B4BAC4]">
              <th className="px-4 py-2.5 text-right">نام فایل</th>
              <th className="px-3 py-2.5 text-center tabular-nums">خطوط</th>
              <th className="px-3 py-2.5 text-center tabular-nums">کلمات</th>
              <th className="px-4 py-2.5 text-right">
                پرتکرارترین کلمه (<bdi dir="ltr" className="font-mono">Counter</bdi>)
              </th>
              <th className="px-3 py-2.5 text-center tabular-nums">زمان</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
            {pagedFiles.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-8 text-center text-sm text-[#565A62] dark:text-[#B4BAC4]"
                >
                  موردی مطابق جستجوی شما یافت نشد.
                </td>
              </tr>
            ) : (
              pagedFiles.map((file, idx) => {
                const isSelected = selectedRelativePath === file.relative_path;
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
                    <td className="relative px-4 py-2.5 text-right">
                      {isSelected && (
                        <span
                          aria-hidden="true"
                          className="winui-indicator absolute right-0 top-1/2 h-6 w-[3px] rounded-full bg-[#0067C0] dark:bg-[#4CC2FF]"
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
                          <bdi
                            dir="ltr"
                            className={FORMAT_TEXT_CLASSES[file.file_type]}
                          >
                            .{file.file_type}
                          </bdi>
                        </span>
                        <span aria-hidden="true">·</span>
                        <bdi dir="ltr" className="font-mono">
                          {file.relative_path}
                        </bdi>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-[11px] tabular-nums">
                          نخ {file.worker_id}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-center font-mono text-[13px] font-medium tabular-nums text-[#1A1A1A] dark:text-[#EFEFEF]">
                      {file.line_count}
                    </td>
                    <td className="px-3 py-2.5 text-center font-mono text-[13px] font-medium tabular-nums text-[#1A1A1A] dark:text-[#EFEFEF]">
                      {file.word_count}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <bdi className="font-medium text-[#1A1A1A] dark:text-[#F2F2F2]">
                        {file.most_common_word}
                      </bdi>
                      {file.most_common_count > 0 && (
                        <span className="mr-1.5 font-mono text-xs tabular-nums text-[#565A62] dark:text-[#B4BAC4]">
                          ({file.most_common_count})
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-center font-mono text-xs tabular-nums text-[#565A62] dark:text-[#B4BAC4]">
                      <bdi dir="ltr">{file.duration_ms.toFixed(2)} ms</bdi>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-b-lg border-t border-black/[0.06] px-4 py-2.5 text-xs text-[#565A62] dark:border-white/[0.07] dark:text-[#B4BAC4]">
        <div className="flex flex-wrap items-center gap-3">
          <span className="tabular-nums">
            نمایش{' '}
            <span className="font-mono">
              {pagedFiles.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1}–
              {(page - 1) * PAGE_SIZE + pagedFiles.length}
            </span>{' '}
            از <span className="font-mono">{filteredFiles.length}</span> فایل
            {filteredFiles.length !== totalFilesCount && (
              <>
                {' '}
                (کل: <span className="font-mono">{totalFilesCount}</span>)
              </>
            )}
          </span>

          {totalPages > 1 && (
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                aria-label="صفحه قبل"
                className="winui-btn-subtle inline-flex cursor-pointer items-center rounded p-1 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <span className="px-1.5 font-mono text-[11px] tabular-nums">
                {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                aria-label="صفحه بعد"
                className="winui-btn-subtle inline-flex cursor-pointer items-center rounded p-1 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenJsonTab}
          className="cursor-pointer font-medium text-[#0067C0] hover:underline dark:text-[#4CC2FF]"
        >
          مشاهده خروجی کامل JSON
        </button>
      </div>
    </div>
  );
};
