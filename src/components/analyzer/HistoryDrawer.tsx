import React from 'react';
import { History, Trash2 } from 'lucide-react';
import { HistoryEntry } from '../../utils/historyStore';

interface HistoryDrawerProps {
  items: HistoryEntry[];
  onRestore: (entry: HistoryEntry) => void;
  onRemove: (id: string) => void;
  onClearAll: () => void;
}

function formatSavedTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export const HistoryDrawer: React.FC<HistoryDrawerProps> = ({
  items,
  onRestore,
  onRemove,
  onClearAll,
}) => {
  if (items.length === 0) return null;

  return (
    <div className="winui-card winui-enter rounded-lg p-4">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#1A1A1A] dark:text-[#F0F2F5]">
          <History
            className="h-3.5 w-3.5 text-[#0067C0] dark:text-[#4CC2FF]"
            aria-hidden="true"
          />
          <span>تاریخچه تحلیل‌های ذخیره‌شده (آفلاین)</span>
        </div>
        <button
          type="button"
          onClick={onClearAll}
          className="cursor-pointer text-[11px] text-[#5C616B] transition-colors hover:text-[#C42B1C] dark:text-[#AEB5C2] dark:hover:text-[#FF99A4]"
        >
          پاک‌سازی همه
        </button>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((entry) => (
          <div
            key={entry.id}
            className="group flex items-center justify-between gap-2 rounded-md border border-black/[0.06] bg-black/[0.02] px-3 py-2 transition-colors hover:border-[#0067C0]/30 dark:border-white/[0.06] dark:bg-white/[0.03] dark:hover:border-[#4CC2FF]/35"
          >
            <button
              type="button"
              onClick={() => onRestore(entry)}
              className="min-w-0 flex-1 cursor-pointer text-right"
            >
              <div className="truncate text-xs font-medium text-[#1A1A1A] dark:text-[#F2F2F2]">
                <bdi dir="ltr" className="font-mono">
                  {entry.folderPath}
                </bdi>
              </div>
              <div className="mt-0.5 text-[11px] text-[#565A62] dark:text-[#A8B0BE]">
                <span className="font-mono tabular-nums">{entry.totalFiles}</span> فایل
                <span aria-hidden="true"> · </span>
                <span className="font-mono tabular-nums">{entry.totalWords}</span> کلمه
                <span aria-hidden="true"> · </span>
                <span>{formatSavedTime(entry.savedAt)}</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onRemove(entry.id)}
              aria-label="حذف از تاریخچه"
              className="cursor-pointer rounded p-1 text-[#6C727E] opacity-70 transition-all hover:bg-black/[0.06] hover:text-[#C42B1C] hover:opacity-100 dark:text-[#9AA2B0] dark:hover:bg-white/[0.08] dark:hover:text-[#FF99A4]"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
