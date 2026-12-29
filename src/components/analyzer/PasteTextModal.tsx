import React, { useEffect, useState } from 'react';
import { ClipboardPaste, X } from 'lucide-react';
import { Messages } from '../../i18n';
import { SupportedFileType } from '../../types/analyzer';

const FORMAT_OPTIONS: SupportedFileType[] = [
  'txt',
  'md',
  'json',
  'trs',
  'srt',
  'vtt',
  'log',
  'csv',
];

interface PasteTextModalProps {
  t: Messages;
  open: boolean;
  onClose: () => void;
  onAnalyze: (name: string, content: string) => void;
}

export const PasteTextModal: React.FC<PasteTextModalProps> = ({
  t,
  open,
  onClose,
  onAnalyze,
}) => {
  const [title, setTitle] = useState('direct_input');
  const [ext, setExt] = useState<SupportedFileType>('txt');
  const [content, setContent] = useState('');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    const cleanBase =
      title
        .trim()
        .replace(/\.[^.]+$/, '')
        .replace(/[\\/:*?"<>|]/g, '_') || 'direct_input';
    onAnalyze(`${cleanBase}.${ext}`, content);
    setContent('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.pasteModalTitle}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="winui-acrylic winui-popover flex max-h-[90vh] w-full max-w-2xl flex-col gap-4 rounded-xl p-5"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ClipboardPaste
              className="h-4 w-4 text-[#0067C0] dark:text-[#4CC2FF]"
              aria-hidden="true"
            />
            <h2 className="font-display text-xl font-normal text-[#1A1A1A] dark:text-[#F5F5F5]">
              {t.pasteModalTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeModalAria}
            className="winui-btn-subtle inline-flex cursor-pointer items-center rounded-md p-1.5"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t.pasteNamePlaceholder}
            aria-label={t.pasteNameAria}
            className="min-w-0 flex-1 rounded-md border border-black/[0.1] bg-white/75 px-3 py-2 text-xs text-[#1A1A1A] placeholder-[#787F8C] focus:border-[#0067C0] focus:outline-none dark:border-white/[0.1] dark:bg-black/[0.25] dark:text-[#F2F2F2] dark:placeholder-[#8C94A4] dark:focus:border-[#4CC2FF]"
          />

          <div
            role="group"
            aria-label={t.selectFormatAria}
            className="flex flex-wrap items-center gap-1 rounded-md border border-black/[0.08] bg-black/[0.03] p-1 dark:border-white/[0.08] dark:bg-white/[0.04]"
          >
            {FORMAT_OPTIONS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setExt(item)}
                className={`cursor-pointer rounded border px-2 py-1 font-mono text-[11px] font-medium uppercase transition-colors ${
                  ext === item
                    ? 'border-black/[0.08] bg-[#FFFFFF] text-[#0067C0] dark:border-white/[0.1] dark:bg-[#3A3D44] dark:text-[#4CC2FF]'
                    : 'border-transparent text-[#555961] hover:text-[#1A1A1A] dark:text-[#B4BAC4] dark:hover:text-[#FFFFFF]'
                }`}
              >
                .{item}
              </button>
            ))}
          </div>
        </div>

        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={10}
          dir="auto"
          autoFocus
          placeholder={t.pasteContentPlaceholder}
          className="min-h-[200px] w-full resize-y rounded-md border border-black/[0.1] bg-white/80 p-3 text-sm leading-6 text-[#1A1A1A] placeholder-[#787F8C] focus:border-[#0067C0] focus:outline-none dark:border-white/[0.1] dark:bg-black/[0.28] dark:text-[#F2F2F2] dark:placeholder-[#8C94A4] dark:focus:border-[#4CC2FF]"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs text-[#565A62] tabular-nums dark:text-[#A8B0BE]">
            {t.charsCount(content.length)}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="winui-btn-subtle cursor-pointer rounded-md px-3.5 py-2 text-xs font-medium"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={!content.trim()}
              className="winui-btn-accent cursor-pointer rounded-md px-4 py-2 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-50"
            >
              {t.analyzeText}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
