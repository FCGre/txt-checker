import { useMemo, useRef, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { Check, Copy, Download, Search, WrapText, X } from 'lucide-react';
import { CodeLanguage } from '../types/analyzer';
import { triggerTextDownload } from '../utils/fileIo';
import { renderHighlightedLine } from '../utils/syntaxHighlighter';

interface CodeBlockProps {
  code: string;
  language: CodeLanguage | 'json';
  fileName?: string;
  showLineNumbers?: boolean;
  maxHeightClass?: string;
}

const VIRTUALIZE_THRESHOLD = 150;
const LINE_HEIGHT_PX = 24;

export const CodeBlock: React.FC<CodeBlockProps> = ({
  code,
  language,
  fileName,
  showLineNumbers = true,
  maxHeightClass = 'max-h-[540px]',
}) => {
  const [copied, setCopied] = useState(false);
  const [wrapLines, setWrapLines] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  const lines = useMemo(() => code.replace(/\n$/, '').split('\n'), [code]);

  // Cache highlighted React nodes so re-renders never re-run regex tokenizers
  const highlightedLines = useMemo(
    () =>
      lines.map((line) =>
        line.length === 0 ? ' ' : renderHighlightedLine(line, language)
      ),
    [lines, language]
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const matchingLineIndices = useMemo(() => {
    if (!normalizedQuery) return new Set<number>();
    const matches = new Set<number>();
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].toLowerCase().includes(normalizedQuery)) {
        matches.add(i);
      }
    }
    return matches;
  }, [lines, normalizedQuery]);

  const shouldVirtualize = !wrapLines && lines.length > VIRTUALIZE_THRESHOLD;

  const virtualizer = useVirtualizer({
    count: shouldVirtualize ? lines.length : 0,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => LINE_HEIGHT_PX,
    overscan: 20,
  });

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    if (!fileName) return;
    const mime =
      language === 'json'
        ? 'application/json;charset=utf-8'
        : 'text/plain;charset=utf-8';
    triggerTextDownload(code, fileName, mime);
  };

  const renderLineRow = (index: number, style?: React.CSSProperties) => {
    const isMatch = matchingLineIndices.has(index);
    return (
      <div
        key={index}
        style={style}
        className={`flex px-4 ${
          isMatch
            ? 'bg-[#FFE082]/40 dark:bg-[#4CC2FF]/20'
            : 'hover:bg-[#F5F7FA]/80 dark:hover:bg-[#242424]/80'
        }`}
      >
        {showLineNumbers && (
          <span className="mr-4 inline-block w-9 shrink-0 select-none text-right tabular-nums text-[#9A9A9A] dark:text-[#6E6E6E]">
            {index + 1}
          </span>
        )}
        <span
          className={`${
            wrapLines ? 'break-words whitespace-pre-wrap' : 'whitespace-pre'
          } text-[#1F1F1F] dark:text-[#E6E6E6]`}
        >
          {highlightedLines[index]}
        </span>
      </div>
    );
  };

  return (
    <div className="winui-card overflow-hidden rounded-lg">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/[0.06] bg-black/[0.025] px-4 py-2 dark:border-white/[0.07] dark:bg-white/[0.03]">
        <div className="flex min-w-0 items-center gap-2 text-xs text-[#555555] dark:text-[#BDBDBD]">
          <bdi
            dir="ltr"
            className="truncate font-mono font-medium text-[#1A1A1A] dark:text-[#F2F2F2]"
          >
            {fileName ?? language}
          </bdi>
          <span aria-hidden="true">·</span>
          <span className="whitespace-nowrap font-mono tabular-nums">
            {lines.length} خط
          </span>
          {shouldVirtualize && (
            <>
              <span aria-hidden="true">·</span>
              <span className="hidden text-[11px] text-[#0067C0] sm:inline dark:text-[#4CC2FF]">
                اسکرول مجازی
              </span>
            </>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setSearchOpen((prev) => !prev);
              if (searchOpen) setSearchQuery('');
            }}
            aria-label="جستجو در کد"
            title="جستجو در کد"
            className={`winui-btn-subtle inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs font-medium ${
              searchOpen
                ? 'border-[#0067C0]/40 text-[#0067C0] dark:border-[#4CC2FF]/45 dark:text-[#4CC2FF]'
                : ''
            }`}
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setWrapLines((prev) => !prev)}
            aria-label="شکستن خطوط بلند"
            title={wrapLines ? 'حالت اسکرول افقی' : 'شکستن خطوط بلند (Word Wrap)'}
            className={`winui-btn-subtle inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs font-medium ${
              wrapLines
                ? 'border-[#0067C0]/40 text-[#0067C0] dark:border-[#4CC2FF]/45 dark:text-[#4CC2FF]'
                : ''
            }`}
          >
            <WrapText className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          {fileName && (
            <button
              type="button"
              onClick={handleDownload}
              className="winui-btn-subtle inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium focus-visible:outline-2 focus-visible:outline-[#0067C0]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>دانلود</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="winui-btn-subtle inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium focus-visible:outline-2 focus-visible:outline-[#0067C0]"
          >
            {copied ? (
              <>
                <Check
                  className="h-3.5 w-3.5 text-[#0F7B0F] dark:text-[#6CCB5F]"
                  aria-hidden="true"
                />
                <span>کپی شد</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>کپی</span>
              </>
            )}
          </button>
        </div>
      </div>

      {searchOpen && (
        <div className="flex items-center gap-2 border-b border-black/[0.06] bg-black/[0.015] px-4 py-2 dark:border-white/[0.06] dark:bg-black/[0.18]">
          <Search
            className="h-3.5 w-3.5 shrink-0 text-[#7A818D] dark:text-[#98A0AE]"
            aria-hidden="true"
          />
          <input
            type="text"
            autoFocus
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="جستجو در خطوط کد..."
            className="flex-1 bg-transparent text-xs text-[#1A1A1A] placeholder-[#787F8C] focus:outline-none dark:text-[#F2F2F2] dark:placeholder-[#8C94A4]"
          />
          {normalizedQuery && (
            <span className="font-mono text-[11px] tabular-nums text-[#0067C0] dark:text-[#4CC2FF]">
              {matchingLineIndices.size} خط
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSearchOpen(false);
            }}
            aria-label="بستن جستجو"
            className="cursor-pointer rounded p-0.5 text-[#565A62] hover:bg-black/[0.06] dark:text-[#B4BAC4] dark:hover:bg-white/[0.08]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      <div
        ref={scrollRef}
        dir="ltr"
        className={`overflow-auto text-left font-mono text-[13px] leading-6 ${maxHeightClass}`}
      >
        <pre className="m-0 py-3">
          {shouldVirtualize ? (
            <code
              className="relative block w-full"
              style={{ height: `${virtualizer.getTotalSize()}px` }}
            >
              {virtualizer.getVirtualItems().map((vRow) =>
                renderLineRow(vRow.index, {
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  height: `${vRow.size}px`,
                  transform: `translateY(${vRow.start}px)`,
                })
              )}
            </code>
          ) : (
            <code>{lines.map((_, index) => renderLineRow(index))}</code>
          )}
        </pre>
      </div>
    </div>
  );
};
