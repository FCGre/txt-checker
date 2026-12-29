import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface SelectOption<T extends string> {
  value: T;
  label: string;
}

interface WinUISelectProps<T extends string> {
  id?: string;
  value: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  ariaLabel?: string;
}

/**
 * Custom RTL WinUI 3 ComboBox replacing the cramped native <select> arrow
 * with a crisp chevron, Acrylic blur popover, keyboard Escape handling,
 * and smooth Fluent 2 motion.
 */
export function WinUISelect<T extends string>({
  id,
  value,
  options,
  onChange,
  ariaLabel,
}: WinUISelectProps<T>) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption =
    options.find((opt) => opt.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative inline-block min-w-[148px]">
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((prev) => !prev)}
        className={`winui-btn-subtle flex w-full cursor-pointer items-center justify-between gap-3 rounded-md px-3.5 py-2 text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0067C0] dark:focus-visible:outline-[#4CC2FF] ${
          open ? 'ring-1 ring-[#0067C0]/40 dark:ring-[#4CC2FF]/45' : ''
        }`}
      >
        <span className="truncate whitespace-nowrap text-[#1A1A1A] dark:text-[#F3F3F3]">
          {selectedOption.label}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={`h-3.5 w-3.5 shrink-0 text-[#5C616B] transition-transform duration-200 ease-out dark:text-[#B4BAC4] ${
            open ? 'rotate-180 text-[#0067C0] dark:text-[#4CC2FF]' : ''
          }`}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-labelledby={id}
          className="winui-acrylic winui-popover absolute top-[calc(100%+6px)] right-0 left-0 z-40 overflow-hidden rounded-lg p-1"
        >
          {options.map((option) => {
            const isSelected = option.value === value;
            return (
              <li key={option.value} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(option.value);
                    setOpen(false);
                  }}
                  className={`relative flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-3 py-2 text-right text-xs transition-colors duration-150 ${
                    isSelected
                      ? 'bg-[#0067C0]/10 font-semibold text-[#005FB8] dark:bg-[#4CC2FF]/15 dark:text-[#4CC2FF]'
                      : 'text-[#1F2329] hover:bg-black/[0.045] dark:text-[#E8ECF2] dark:hover:bg-white/[0.075]'
                  }`}
                >
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      className="absolute top-1/2 right-0 h-3.5 w-[3px] -translate-y-1/2 rounded-full bg-[#0067C0] dark:bg-[#4CC2FF]"
                    />
                  )}
                  <span className="truncate whitespace-nowrap">
                    {option.label}
                  </span>
                  {isSelected && (
                    <Check
                      className="h-3.5 w-3.5 shrink-0 text-[#0067C0] dark:text-[#4CC2FF]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
