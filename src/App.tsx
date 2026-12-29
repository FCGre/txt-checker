import { useCallback, useEffect, useState } from 'react';
import { Languages, Moon, Sun } from 'lucide-react';
import { AnalyzerView } from './components/AnalyzerView';
import { OfflineIndicator, PWAInstallButton } from './components/PWAControls';
import { ToastHost, ToastMessage, ToastTone } from './components/ToastHost';
import { useParallelAnalyzer } from './hooks/useParallelAnalyzer';
import { AppLang, getMessages, loadSavedLang, saveLang } from './i18n';

export default function App() {
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    try {
      const saved = window.localStorage.getItem('winui-theme');
      return saved !== 'light';
    } catch {
      return true;
    }
  });

  const [lang, setLang] = useState<AppLang>(() => loadSavedLang());
  const t = getMessages(lang);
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
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (isDark) {
      root.classList.add('dark');
      try {
        window.localStorage.setItem('winui-theme', 'dark');
      } catch {
        // Ignore storage errors in restricted environments
      }
      themeMeta?.setAttribute('content', '#17191e');
    } else {
      root.classList.remove('dark');
      try {
        window.localStorage.setItem('winui-theme', 'light');
      } catch {
        // Ignore storage errors in restricted environments
      }
      themeMeta?.setAttribute('content', '#f3f5f9');
    }
    const setNativeTheme = window.pywebview?.api?.set_window_theme;
    if (setNativeTheme) {
      void setNativeTheme(isDark).catch(() => {});
    }
  }, [isDark]);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.dir = lang === 'en' ? 'ltr' : 'rtl';
    saveLang(lang);
    document.title = t.appTitle;
    const setNativeTitle = window.pywebview?.api?.set_window_title;
    if (setNativeTitle) {
      void setNativeTitle(t.appTitle).catch(() => {});
    }
  }, [lang, t.appTitle]);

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
      <header className="winui-header-blur sticky top-0 z-30 flex h-12 items-center justify-between gap-4 border-b border-black/[0.06] px-4 lg:px-6 dark:border-white/[0.07]">
        <div className="flex min-w-0 items-center gap-2.5">
          {/* Custom flat 2D app emblem matching taskbar icon */}
          <img
            src="/icon.svg"
            alt=""
            width={22}
            height={22}
            aria-hidden="true"
            className="h-[22px] w-[22px] shrink-0 rounded-[5px]"
          />

          <span className="font-display truncate text-lg leading-none font-normal whitespace-nowrap text-[#1A1A1A] dark:text-[#F5F5F5]">
            {t.appTitle}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <PWAInstallButton t={t} />

          <button
            type="button"
            onClick={() => setLang((prev) => (prev === 'fa' ? 'en' : 'fa'))}
            aria-label={t.switchLangLabel}
            className="winui-btn-subtle inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-md px-2.5 text-xs leading-none font-medium whitespace-nowrap"
          >
            <Languages className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="font-mono">{t.switchLangShort}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsDark((prev) => !prev)}
            aria-label={isDark ? t.switchToLight : t.switchToDark}
            className="winui-btn-subtle inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-md px-3 text-xs leading-none font-medium whitespace-nowrap"
          >
            {isDark ? (
              <>
                <Sun className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">{t.lightTheme}</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">{t.darkTheme}</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Main content area */}
      <main className="winui-pane min-w-0 flex-1 border-t border-black/[0.075] px-4 py-5 sm:px-6 lg:px-8 lg:py-7 dark:border-white/[0.08]">
        <div className="mx-auto max-w-[1280px]">
          <AnalyzerView
            lang={lang}
            t={t}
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
            onReadingProgress={analyzer.reportReadingProgress}
            onOptionsChange={analyzer.updateOptions}
            onSelectFiles={analyzer.selectFiles}
            onLoadSamples={analyzer.loadSamples}
            onRerun={analyzer.rerun}
            onClear={analyzer.clear}
            onRestoreHistory={analyzer.restoreHistory}
            onRemoveHistoryItem={(id) => void analyzer.removeHistoryItem(id)}
            onClearHistory={() => void analyzer.clearHistory()}
            onNotify={notify}
          />
        </div>
      </main>

      <ToastHost toast={toast} onDismiss={() => setToast(null)} t={t} />
      <OfflineIndicator t={t} />
    </div>
  );
}
