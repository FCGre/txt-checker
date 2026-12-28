import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  Braces,
  Code2,
  FolderSearch,
  Menu,
  Moon,
  Package,
  PanelRightClose,
  PanelRightOpen,
  Sun,
  X,
} from 'lucide-react';
import { AnalyzerView } from './components/AnalyzerView';
import { OfflineIndicator, PWAInstallButton } from './components/PWAControls';
import { ToastHost, ToastMessage, ToastTone } from './components/ToastHost';
import { useParallelAnalyzer } from './hooks/useParallelAnalyzer';
import { ActiveTab } from './types/analyzer';

// Lazy-load secondary views so the initial bundle stays fast and light
const CodeProjectView = lazy(() =>
  import('./components/CodeProjectView').then((m) => ({
    default: m.CodeProjectView,
  }))
);
const ExeBuildView = lazy(() =>
  import('./components/ExeBuildView').then((m) => ({
    default: m.ExeBuildView,
  }))
);
const GuideView = lazy(() =>
  import('./components/GuideView').then((m) => ({ default: m.GuideView }))
);
const JsonView = lazy(() =>
  import('./components/JsonView').then((m) => ({ default: m.JsonView }))
);

const NAV_ITEMS: {
  id: ActiveTab;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}[] = [
  {
    id: 'analyzer',
    label: 'تحلیلگر فایل‌ها',
    description: 'تحلیل پوشه و فایل txt، json و trs',
    icon: FolderSearch,
  },
  {
    id: 'code',
    label: 'کد پایتون و WinUI 3',
    description: 'فایل‌های آماده، کوتاه و خوانا',
    icon: Code2,
  },
  {
    id: 'build',
    label: 'خروجی و فایل exe',
    description: 'پکیج ZIP و ساخت فایل اجرایی ویندوز',
    icon: Package,
  },
  {
    id: 'guide',
    label: 'راهنمای گام‌به‌گام',
    description: 'توضیح ساده ۸ بخش سیستم',
    icon: BookOpen,
  },
  {
    id: 'json',
    label: 'خروجی JSON',
    description: 'پیش‌نمایش و ذخیره results.json',
    icon: Braces,
  },
];

const TabLoadingFallback: React.FC = () => (
  <div className="winui-card flex min-h-[240px] items-center justify-center rounded-lg p-6 text-sm text-[#565A62] dark:text-[#B4BAC4]">
    در حال بارگذاری بخش...
  </div>
);

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('analyzer');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCompact, setSidebarCompact] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem('winui-sidebar-compact') === 'true';
  });

  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const saved = window.localStorage.getItem('winui-theme');
    return saved !== 'light';
  });

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const analyzer = useParallelAnalyzer();

  const notify = useCallback((tone: ToastTone, text: string) => {
    setToast({ id: Date.now(), tone, text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      window.localStorage.setItem('winui-theme', 'dark');
    } else {
      root.classList.remove('dark');
      window.localStorage.setItem('winui-theme', 'light');
    }
  }, [isDark]);

  useEffect(() => {
    window.localStorage.setItem(
      'winui-sidebar-compact',
      sidebarCompact ? 'true' : 'false'
    );
  }, [sidebarCompact]);

  const navigateTo = (tab: ActiveTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <div className="relative flex min-h-screen flex-col text-[#1A1A1A] dark:text-[#F5F5F5]">
      {/* Fixed drifting Mica ambient backdrop layers (full blur preserved) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div className="mica-orb-a absolute -top-24 right-[8%] h-[420px] w-[420px] rounded-full bg-[#0078D4]/18 blur-[110px] dark:bg-[#4CC2FF]/16" />
        <div className="mica-orb-b absolute bottom-[4%] left-[6%] h-[460px] w-[460px] rounded-full bg-[#5B9BD5]/18 blur-[120px] dark:bg-[#2F6CB8]/20" />
      </div>

      {/* Authentic WinUI 3 Blurred TitleBar */}
      <header className="winui-header-blur sticky top-0 z-30 flex h-12 items-center justify-between gap-4 border-b border-black/[0.06] px-4 dark:border-white/[0.07] lg:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="باز و بسته کردن منو"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[#3A3A3A] transition-colors hover:bg-black/[0.06] dark:text-[#E0E0E0] dark:hover:bg-white/[0.08] lg:hidden"
          >
            {mobileMenuOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setSidebarCompact((prev) => !prev)}
            aria-label={sidebarCompact ? 'باز کردن منوی کناری' : 'جمع کردن منوی کناری'}
            title={sidebarCompact ? 'باز کردن منوی کناری' : 'جمع کردن منوی کناری'}
            className="hidden h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[#3A3A3A] transition-colors hover:bg-black/[0.06] dark:text-[#E0E0E0] dark:hover:bg-white/[0.08] lg:inline-flex"
          >
            {sidebarCompact ? (
              <PanelRightOpen className="h-4 w-4" aria-hidden="true" />
            ) : (
              <PanelRightClose className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          {/* Minimal Fluent window icon */}
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="shrink-0 text-[#0067C0] dark:text-[#4CC2FF]"
          >
            <rect x="3" y="3" width="8" height="8" rx="2" fill="currentColor" />
            <rect
              x="13"
              y="3"
              width="8"
              height="8"
              rx="2"
              fill="currentColor"
              opacity="0.65"
            />
            <rect
              x="3"
              y="13"
              width="8"
              height="8"
              rx="2"
              fill="currentColor"
              opacity="0.65"
            />
            <rect
              x="13"
              y="13"
              width="8"
              height="8"
              rx="2"
              fill="currentColor"
              opacity="0.35"
            />
          </svg>

          <span className="font-display truncate whitespace-nowrap text-lg font-normal leading-none text-[#1A1A1A] dark:text-[#F5F5F5]">
            تحلیلگر موازی متن
          </span>
        </div>

        <div className="flex items-center gap-2">
          <PWAInstallButton />

          <button
            type="button"
            onClick={() => setIsDark((prev) => !prev)}
            aria-label={isDark ? 'تغییر به حالت روشن' : 'تغییر به حالت تاریک'}
            className="winui-btn-subtle inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium"
          >
            {isDark ? (
              <>
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">حالت روشن</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">حالت تاریک</span>
              </>
            )}
          </button>
        </div>
      </header>

      <div className="flex flex-1 flex-col lg:flex-row">
        {/* WinUI 3 Collapsible NavigationView Pane (Right side for RTL) */}
        <aside
          className={`${
            mobileMenuOpen ? 'block' : 'hidden'
          } w-full shrink-0 px-3 pb-3 transition-[width] duration-200 lg:sticky lg:top-12 lg:block lg:h-[calc(100vh-3rem)] lg:pt-1 ${
            sidebarCompact ? 'lg:w-[68px] lg:px-2' : 'lg:w-64 lg:px-3'
          }`}
        >
          <nav aria-label="ناوبری اصلی" className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={sidebarCompact ? item.label : undefined}
                  aria-label={item.label}
                  onClick={() => navigateTo(item.id)}
                  className={`relative flex w-full cursor-pointer items-center rounded-md text-right transition-colors ${
                    sidebarCompact
                      ? 'lg:justify-center lg:px-0 lg:py-2.5 px-3 py-2.5 gap-3'
                      : 'gap-3 px-3 py-2.5'
                  } ${
                    isActive
                      ? 'bg-black/[0.055] text-[#1A1A1A] dark:bg-white/[0.085] dark:text-[#FFFFFF]'
                      : 'text-[#42464E] hover:bg-black/[0.035] hover:text-[#1A1A1A] dark:text-[#C4C9D2] dark:hover:bg-white/[0.05] dark:hover:text-[#FFFFFF]'
                  }`}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="winui-indicator absolute right-0 top-1/2 h-4 w-[3px] rounded-full bg-[#0067C0] dark:bg-[#4CC2FF]"
                    />
                  )}
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive
                        ? 'text-[#0067C0] dark:text-[#4CC2FF]'
                        : 'text-[#626874] dark:text-[#9DA5B4]'
                    }`}
                    aria-hidden={true}
                  />
                  <div
                    className={`min-w-0 flex-1 ${
                      sidebarCompact ? 'lg:hidden' : ''
                    }`}
                  >
                    <div
                      className={`truncate text-[13px] leading-5 ${
                        isActive ? 'font-semibold' : 'font-medium'
                      }`}
                    >
                      {item.label}
                    </div>
                    <div className="truncate text-[11px] font-normal text-[#636872] dark:text-[#9DA5B4]">
                      {item.description}
                    </div>
                  </div>
                </button>
              );
            })}
          </nav>

          {/* Quiet project & typography summary (hidden when compact on desktop) */}
          <div
            className={`mt-6 border-t border-black/[0.06] px-3 pt-4 text-[11.5px] leading-5 text-[#5A5F69] dark:border-white/[0.08] dark:text-[#A0A8B6] ${
              sidebarCompact ? 'lg:hidden' : ''
            }`}
          >
            <div className="font-semibold text-[#1A1A1A] dark:text-[#E6E9EF]">
              مشخصات پروژه
            </div>
            <div className="mt-1">
              <bdi dir="ltr" className="font-mono text-[11px]">Python 3.15</bdi>
              <span aria-hidden="true"> · </span>
              <bdi dir="ltr" className="font-mono text-[11px]">WinUI 3</bdi>
              <span aria-hidden="true"> · </span>
              <bdi dir="ltr" className="font-mono text-[11px]">PyInstaller</bdi>
            </div>
            <div className="mt-2.5 space-y-0.5 text-[11px] text-[#666C78] dark:text-[#929AA8]">
              <div>
                تیترها: <bdi dir="ltr" className="font-medium text-[#1A1A1A] dark:text-[#E0E4EC]">Lalezar 400</bdi>
              </div>
              <div>
                متن‌ها: <bdi dir="ltr" className="font-medium text-[#1A1A1A] dark:text-[#E0E4EC]">Vazirmatn 400–700</bdi>
              </div>
              <div>
                اعداد و کد: <bdi dir="ltr" className="font-mono text-[#1A1A1A] dark:text-[#E0E4EC]">JetBrains Mono 400–600</bdi>
              </div>
            </div>
          </div>
        </aside>

        {/* Elevated WinUI 3 NavigationView ContentFrame */}
        <main className="winui-pane min-w-0 flex-1 border-t border-black/[0.075] px-4 py-5 shadow-[0_-1px_12px_rgba(0,0,0,0.03)] dark:border-white/[0.08] sm:px-6 lg:rounded-tr-2xl lg:border-r lg:px-8 lg:py-7">
          <div className="mx-auto max-w-[1200px]">
            {activeTab === 'analyzer' && (
              <AnalyzerView
                sourceFiles={analyzer.sourceFiles}
                folderName={analyzer.folderName}
                isSampleData={analyzer.isSampleData}
                workerAllocation={analyzer.workerAllocation}
                options={analyzer.options}
                isRunning={analyzer.isRunning}
                progress={analyzer.progress}
                report={analyzer.report}
                history={analyzer.history}
                errorMessage={analyzer.errorMessage}
                onOptionsChange={analyzer.updateOptions}
                onSelectFiles={analyzer.selectFiles}
                onLoadSamples={analyzer.loadSamples}
                onRerun={analyzer.rerun}
                onClear={analyzer.clear}
                onRestoreHistory={analyzer.restoreHistory}
                onRemoveHistoryItem={(id) => void analyzer.removeHistoryItem(id)}
                onClearHistory={() => void analyzer.clearHistory()}
                onOpenJsonTab={() => navigateTo('json')}
                onNotify={notify}
              />
            )}

            {activeTab !== 'analyzer' && (
              <Suspense fallback={<TabLoadingFallback />}>
                {activeTab === 'code' && (
                  <CodeProjectView
                    report={analyzer.report}
                    onOpenBuildTab={() => navigateTo('build')}
                  />
                )}

                {activeTab === 'build' && (
                  <ExeBuildView report={analyzer.report} />
                )}

                {activeTab === 'guide' && (
                  <GuideView onOpenCodeTab={() => navigateTo('code')} />
                )}

                {activeTab === 'json' && (
                  <JsonView
                    report={analyzer.report}
                    onLoadSamples={() => {
                      analyzer.loadSamples();
                      navigateTo('analyzer');
                    }}
                  />
                )}
              </Suspense>
            )}
          </div>
        </main>
      </div>

      <ToastHost toast={toast} onDismiss={() => setToast(null)} />
      <OfflineIndicator />
    </div>
  );
}
