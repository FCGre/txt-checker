import React, { useState } from 'react';
import {
  Archive,
  Check,
  Download,
  FileCode2,
  Info,
  PackageCheck,
  Terminal,
  AppWindow,
} from 'lucide-react';
import { BUILD_SCRIPT_FILES } from '../data/pythonProject';
import { AnalysisReport } from '../types/analyzer';
import {
  serializeReportForPythonJson,
  triggerTextDownload,
} from '../utils/parallelAnalyzer';
import { CodeBlock } from './CodeBlock';

interface ExeBuildViewProps {
  report: AnalysisReport | null;
}

export const ExeBuildView: React.FC<ExeBuildViewProps> = ({ report }) => {
  const [selectedScriptId, setSelectedScriptId] = useState<string>(
    BUILD_SCRIPT_FILES[0].id
  );
  const [zipBusy, setZipBusy] = useState(false);
  const [zipDone, setZipDone] = useState(false);
  const [zipError, setZipError] = useState<string | null>(null);

  const activeScript =
    BUILD_SCRIPT_FILES.find((item) => item.id === selectedScriptId) ??
    BUILD_SCRIPT_FILES[0];

  const handleDownloadZip = async () => {
    setZipError(null);
    setZipBusy(true);
    try {
      const { downloadCompleteProjectZip } = await import(
        '../utils/zipExporter'
      );
      await downloadCompleteProjectZip(report);
      setZipDone(true);
      setTimeout(() => setZipDone(false), 2600);
    } catch (err) {
      setZipError(
        err instanceof Error ? err.message : 'خطا در ساخت فایل ZIP پروژه.'
      );
    } finally {
      setZipBusy(false);
    }
  };

  const handleDownloadReport = () => {
    if (!report) return;
    triggerTextDownload(
      serializeReportForPythonJson(report, true),
      'results.json',
      'application/json;charset=utf-8'
    );
  };

  return (
    <div className="winui-enter space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-normal leading-tight text-[#1A1A1A] dark:text-[#F5F5F5]">
            خروجی و ساخت فایل اجرایی <bdi dir="ltr">exe</bdi>
          </h1>
          <p className="mt-1 text-sm leading-7 text-[#565A62] dark:text-[#B8BDC7]">
            تمام سورس‌کدها، فایل‌های نمونه و اسکریپت‌های آماده{' '}
            <bdi dir="ltr" className="font-mono">
              PyInstaller
            </bdi>{' '}
            را در یک فایل فشرده دریافت کنید و روی ویندوز خروجی{' '}
            <bdi dir="ltr" className="font-mono">
              .exe
            </bdi>{' '}
            بگیرید.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {report && (
            <button
              type="button"
              onClick={handleDownloadReport}
              className="winui-btn-subtle inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-3.5 py-2 text-xs font-medium"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>دانلود results.json</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleDownloadZip}
            disabled={zipBusy}
            className="winui-btn-accent inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-md px-4 py-2 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-60"
          >
            {zipDone ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>پکیج دانلود شد</span>
              </>
            ) : (
              <>
                <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {zipBusy ? 'در حال آماده‌سازی...' : 'دانلود پکیج کامل پروژه (.zip)'}
                </span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Honest WinUI 3 InfoBar */}
      <div className="winui-card flex items-start gap-3 rounded-lg px-4 py-3.5">
        <Info
          className="mt-0.5 h-4 w-4 shrink-0 text-[#0067C0] dark:text-[#4CC2FF]"
          aria-hidden="true"
        />
        <div className="space-y-1 text-xs leading-6 text-[#3F434A] dark:text-[#CDD2DC]">
          <p className="font-medium text-[#1A1A1A] dark:text-[#F5F5F5]">
            توضیح مهم درباره فایل اجرایی ویندوز (.exe)
          </p>
          <p>
            به دلیل اینکه ساخت باینری واقعی ویندوز (مخصوصاً با{' '}
            <bdi dir="ltr" className="font-mono">
              win32more
            </bdi>{' '}
            و <bdi dir="ltr" className="font-mono">Windows App Runtime</bdi>) فقط داخل سیستم‌عامل ویندوز انجام می‌شود، این مرورگر نمی‌تواند فایل{' '}
            <bdi dir="ltr" className="font-mono">
              .exe
            </bdi>{' '}
            را مستقیم کامپایل کند. در عوض، تمام اسکریپت‌های بیلد آماده در پکیج{' '}
            <bdi dir="ltr" className="font-mono">
              .zip
            </bdi>{' '}
            قرار گرفته‌اند تا با یک دوبار کلیک روی ویندوز فایل اجرایی واقعی را بسازید.
          </p>
        </div>
      </div>

      {zipError && (
        <div className="rounded-lg border border-[#E5B8B8] bg-[#FDECEC] px-4 py-2.5 text-xs text-[#8A1C1C] dark:border-[#6B3232] dark:bg-[#3B2121] dark:text-[#F5B5B5]">
          {zipError}
        </div>
      )}

      {/* Two Executable Editions Comparison */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="winui-card winui-card-hover flex flex-col justify-between gap-4 rounded-lg p-5">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#EBF4FC] text-[#0067C0] dark:bg-[#1E3446] dark:text-[#4CC2FF]">
                <AppWindow className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display text-lg font-normal text-[#1A1A1A] dark:text-[#F5F5F5]">
                  نسخه گرافیکی <bdi dir="ltr">WinUI 3</bdi>
                </h2>
                <div dir="ltr" className="text-right font-mono text-[11.5px] text-[#565A62] dark:text-[#A9B0BC]">
                  dist\ParallelTextAnalyzer.exe
                </div>
              </div>
            </div>
            <p className="text-sm leading-6 text-[#4A4E57] dark:text-[#CBCFD8]">
              دارای پنجره بومی ویندوز ۱۱ با افکت MicaBackdrop و چیدمان راست‌به‌چپ XAML. مناسب ارائه پروژه با رابط گرافیکی مدرن.
            </p>
            <div className="space-y-1 text-xs leading-5 text-[#565A62] dark:text-[#B4BAC4]">
              <div>اسکریپت ساخت: <span dir="ltr" className="font-mono text-[#1A1A1A] dark:text-[#EFEFEF]">build_exe.bat</span></div>
              <div>پیش‌نیاز سیستم: Python 3.15 + Windows App Runtime</div>
              <div>سوییچ‌های کلیدی: <span dir="ltr" className="font-mono">--onefile --noconsole --add-data MainPage.xaml;.</span></div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setSelectedScriptId('build_exe_bat');
              triggerTextDownload(
                BUILD_SCRIPT_FILES[0].code,
                BUILD_SCRIPT_FILES[0].fileName,
                'text/plain;charset=utf-8'
              );
            }}
            className="winui-btn-accent inline-flex cursor-pointer items-center justify-center gap-2 rounded-md px-4 py-2 text-xs font-medium"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>دانلود build_exe.bat</span>
          </button>
        </div>

        <div className="winui-card winui-card-hover flex flex-col justify-between gap-4 rounded-lg p-5">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#EEF1F5] text-[#2F3640] dark:bg-[#353942] dark:text-[#E2E6EC]">
                <Terminal className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display text-lg font-normal text-[#1A1A1A] dark:text-[#F5F5F5]">
                  نسخه سبک کنسولی
                </h2>
                <div dir="ltr" className="text-right font-mono text-[11.5px] text-[#565A62] dark:text-[#A9B0BC]">
                  dist\TextAnalyzerCLI.exe
                </div>
              </div>
            </div>
            <p className="text-sm leading-6 text-[#4A4E57] dark:text-[#CBCFD8]">
              بسیار کم‌حجم و سریع، فقط با کتابخانه استاندارد پایتون ساخته می‌شود و روی همه نسخه‌های ویندوز بدون هیچ پیش‌نیاز اضافه‌ای اجرا می‌شود.
            </p>
            <div className="space-y-1 text-xs leading-5 text-[#565A62] dark:text-[#B4BAC4]">
              <div>اسکریپت ساخت: <span dir="ltr" className="font-mono text-[#1A1A1A] dark:text-[#EFEFEF]">build_cli_exe.bat</span></div>
              <div>پیش‌نیاز سیستم: فقط Python 3.15 برای بیلد (اجرا مستقل است)</div>
              <div>سوییچ‌های کلیدی: <span dir="ltr" className="font-mono">--onefile --console</span></div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setSelectedScriptId('build_cli_exe_bat');
              triggerTextDownload(
                BUILD_SCRIPT_FILES[1].code,
                BUILD_SCRIPT_FILES[1].fileName,
                'text/plain;charset=utf-8'
              );
            }}
            className="winui-btn-subtle inline-flex cursor-pointer items-center justify-center gap-2 rounded-md px-4 py-2 text-xs font-medium"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>دانلود build_cli_exe.bat</span>
          </button>
        </div>
      </div>

      {/* 3-Step Build Checklist */}
      <div className="winui-card rounded-lg p-5">
        <div className="mb-3 flex items-center gap-2">
          <PackageCheck
            className="h-4 w-4 text-[#0067C0] dark:text-[#4CC2FF]"
            aria-hidden="true"
          />
          <h2 className="font-display text-lg font-normal text-[#1A1A1A] dark:text-[#F5F5F5]">
            مراحل ساخت فایل <bdi dir="ltr">.exe</bdi> در ویندوز (۳ مرحله کوتاه)
          </h2>
        </div>

        <ol className="grid grid-cols-1 gap-4 text-sm leading-6 text-[#4A4E57] md:grid-cols-3 dark:text-[#CBCFD8]">
          <li className="space-y-1">
            <div className="text-xs font-semibold text-[#0067C0] dark:text-[#4CC2FF]">
              <span className="font-mono">01.</span> استخراج فایل فشرده
            </div>
            <p className="text-xs leading-5">
              دکمه «دانلود پکیج کامل پروژه (.zip)» را بزنید و فایل را داخل یک پوشه روی دسکتاپ استخراج (Extract) کنید.
            </p>
          </li>
          <li className="space-y-1">
            <div className="text-xs font-semibold text-[#0067C0] dark:text-[#4CC2FF]">
              <span className="font-mono">02.</span> اجرای اسکریپت بیلد
            </div>
            <p className="text-xs leading-5">
              روی <bdi dir="ltr" className="font-mono">build_exe.bat</bdi> (برای WinUI 3) یا <bdi dir="ltr" className="font-mono">build_cli_exe.bat</bdi> (برای کنسول) دوبار کلیک کنید.
            </p>
          </li>
          <li className="space-y-1">
            <div className="text-xs font-semibold text-[#0067C0] dark:text-[#4CC2FF]">
              <span className="font-mono">03.</span> دریافت فایل اجرایی
            </div>
            <p className="text-xs leading-5">
              پس از پایان کار، فایل <span dir="ltr" className="font-mono">.exe</span> داخل پوشه <span dir="ltr" className="font-mono">dist</span> ساخته شده و آماده ارسال یا ارائه است.
            </p>
          </li>
        </ol>
      </div>

      {/* Script Inspector */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
        <div className="winui-card overflow-hidden rounded-lg lg:col-span-4 xl:col-span-3">
          <div className="border-b border-black/[0.06] px-4 py-2.5 text-xs font-medium text-[#565A62] dark:border-white/[0.07] dark:text-[#B4BAC4]">
            فایل‌های ساخت خروجی ({BUILD_SCRIPT_FILES.length} فایل)
          </div>
          <nav className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
            {BUILD_SCRIPT_FILES.map((script) => {
              const isActive = script.id === activeScript.id;
              return (
                <button
                  key={script.id}
                  type="button"
                  onClick={() => setSelectedScriptId(script.id)}
                  className={`relative flex w-full cursor-pointer items-start gap-2.5 px-4 py-3 text-right transition-colors ${
                    isActive
                      ? 'bg-black/[0.04] text-[#005FB8] dark:bg-white/[0.065] dark:text-[#4CC2FF]'
                      : 'text-[#1A1A1A] hover:bg-black/[0.025] dark:text-[#EFEFEF] dark:hover:bg-white/[0.04]'
                  }`}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="winui-indicator absolute right-0 top-1/2 h-5 w-[3px] rounded-full bg-[#0067C0] dark:bg-[#4CC2FF]"
                    />
                  )}
                  <FileCode2
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <div
                      dir="ltr"
                      className="truncate text-right font-mono text-[13px] font-medium"
                    >
                      {script.fileName}
                    </div>
                    <div className="mt-0.5 truncate text-[11.5px] text-[#5C616B] dark:text-[#A9B0BC]">
                      {script.title}
                    </div>
                  </div>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-4 lg:col-span-8 xl:col-span-9">
          <div className="winui-card rounded-lg p-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#565A62] dark:text-[#B4BAC4]">
              <span
                dir="ltr"
                className="font-mono font-medium text-[#1A1A1A] dark:text-[#F2F2F2]"
              >
                {activeScript.fileName}
              </span>
              <span aria-hidden="true">·</span>
              <span>{activeScript.language.toUpperCase()}</span>
            </div>
            <h2 className="mt-1 font-display text-xl font-normal text-[#1A1A1A] dark:text-[#F5F5F5]">
              {activeScript.title}
            </h2>
            <p className="mt-1.5 text-sm leading-7 text-[#4A4E57] dark:text-[#CBCFD8]">
              {activeScript.summary}
            </p>
            <ul className="mt-3 list-disc space-y-1.5 ps-5 text-xs leading-6 text-[#4A4E57] dark:text-[#C4C9D2]">
              {activeScript.keyPoints.map((point, idx) => (
                <li key={idx}>{point}</li>
              ))}
            </ul>
          </div>

          <CodeBlock
            code={activeScript.code}
            language={activeScript.language}
            fileName={activeScript.fileName}
            maxHeightClass="max-h-[540px]"
          />
        </div>
      </div>
    </div>
  );
};
