"""رابط کاربری WinUI 3 در پایتون ۳.۱۵ با کتابخانه win32more"""

from datetime import datetime
import io
import os
from pathlib import Path
import sys
import traceback


def _ensure_stdio() -> None:
    """جلوگیری از خطای نوشتن در stdout/stderr وقتی برنامه با --noconsole اجرا می‌شود."""
    if sys.stdout is None:
        sys.stdout = io.StringIO()
    if sys.stderr is None:
        sys.stderr = io.StringIO()


def _get_log_path() -> Path:
    if getattr(sys, "frozen", False):
        exe_dir = Path(sys.executable).resolve().parent
        try:
            probe = exe_dir / ".write_test"
            probe.write_text("", encoding="utf-8")
            probe.unlink(missing_ok=True)
            return exe_dir / "ParallelTextAnalyzer_error.log"
        except OSError:
            pass
    local_app_data = os.environ.get("LOCALAPPDATA")
    if local_app_data:
        log_dir = Path(local_app_data) / "ParallelTextAnalyzer"
        try:
            log_dir.mkdir(parents=True, exist_ok=True)
            return log_dir / "error.log"
        except OSError:
            pass
    return Path.cwd() / "ParallelTextAnalyzer_error.log"


def _write_crash_log(context: str, exc: BaseException) -> Path | None:
    details = "".join(traceback.format_exception(type(exc), exc, exc.__traceback__))
    entry = (
        f"=== {datetime.now().isoformat(timespec='seconds')} | {context} ===\n"
        f"Python: {sys.version}\n"
        f"Frozen: {getattr(sys, 'frozen', False)}\n"
        f"{details}\n"
    )
    try:
        log_path = _get_log_path()
        with log_path.open("a", encoding="utf-8") as handle:
            handle.write(entry)
        return log_path
    except OSError:
        return None


def _is_runtime_missing_error(exc: BaseException) -> bool:
    text = f"{type(exc).__name__}: {exc}".lower()
    markers = (
        "windowsappruntime",
        "windows app runtime",
        "mddbootstrap",
        "bootstrap",
        "microsoft.ui.xaml",
        "0x80040010",
        "0x80070490",
        "0x80670016",
        "regdb_e_classnotreg",
        "class not registered",
        "dll load failed",
        "winerror 126",
        "winerror 127",
    )
    return any(marker in text for marker in markers)


def _show_fatal_error(context: str, exc: BaseException) -> None:
    log_path = _write_crash_log(context, exc)
    hint = ""
    if _is_runtime_missing_error(exc):
        hint = (
            "\n\nاحتمالاً پیش‌نیاز Microsoft Windows App Runtime روی سیستم نصب نیست "
            "یا با این نسخه سازگار نیست.\n"
            "برای نصب، در Terminal دستور زیر را اجرا کنید:\n"
            "winget install Microsoft.WindowsAppRuntime.1.8"
        )
    log_line = f"\n\nگزارش کامل در فایل زیر ذخیره شد:\n{log_path}" if log_path else ""
    message = (
        f"اجرای نسخه گرافیکی WinUI 3 با خطا مواجه شد ({context}).\n\n"
        f"{type(exc).__name__}: {exc}"
        f"{hint}"
        f"{log_line}"
    )

    if sys.platform == "win32":
        try:
            import ctypes

            # MB_OK (0x0) | MB_ICONERROR (0x10) | MB_RIGHT (0x80000) | MB_RTLREADING (0x100000)
            ctypes.windll.user32.MessageBoxW(
                None,
                message,
                "خطا در اجرای تحلیلگر موازی متن",
                0x10 | 0x80000 | 0x100000,
            )
            return
        except Exception:
            pass
    sys.stderr.write(message + "\n")


def resource_path(file_name: str) -> Path:
    # در فایل اجرایی ساخته‌شده با PyInstaller، فایل‌های همراه داخل _MEIPASS استخراج می‌شوند
    base = Path(getattr(sys, "_MEIPASS", Path(__file__).resolve().parent))
    return base / file_name


def _run_gui() -> None:
    from win32more.Microsoft.UI.Xaml import (
        FrameworkElement,
        TextWrapping,
        Window,
    )
    from win32more.Microsoft.UI.Xaml.Controls import (
        Button,
        ListView,
        TextBlock,
        TextBox,
        XamlControlsResources,
    )
    from win32more.Microsoft.UI.Xaml.Markup import XamlReader
    from win32more.Microsoft.UI.Xaml.Media import MicaBackdrop
    from win32more.winui3 import XamlApplication

    from analyzer import AnalysisReport, analyze_folder, save_report_json

    class TextAnalyzerApp(XamlApplication):
        def __init__(self) -> None:
            super().__init__()
            self.last_report: AnalysisReport | None = None

        def _ensure_control_resources(self) -> None:
            try:
                merged = self.Resources.MergedDictionaries
                if merged.Size == 0:
                    merged.Append(XamlControlsResources())
            except Exception:
                # در برخی نسخه‌های win32more، XamlApplication خودش منابع پایه را بارگذاری می‌کند
                pass

        def _require_control(self, root_fe, name: str, control_type):
            element = root_fe.FindName(name)
            if element is None:
                raise RuntimeError(f"کنترل '{name}' در فایل MainPage.xaml پیدا نشد.")
            return element.as_(control_type)

        def OnLaunched(self, args) -> None:
            try:
                self._ensure_control_resources()

                # ساخت پنجره اصلی WinUI 3 با پس‌زمینه Mica (با fallback امن)
                self.window = Window()
                self.window.Title = "تحلیلگر موازی فایل‌های متنی"
                try:
                    self.window.SystemBackdrop = MicaBackdrop()
                except Exception:
                    pass

                # بارگذاری رابط کاربری از فایل MainPage.xaml (سازگار با اجرای عادی و .exe)
                xaml_path = resource_path("MainPage.xaml")
                if not xaml_path.exists():
                    raise FileNotFoundError(f"فایل رابط کاربری پیدا نشد: {xaml_path}")
                xaml_text = xaml_path.read_text(encoding="utf-8")
                root_obj = XamlReader.Load(xaml_text)
                self.window.Content = root_obj

                # تبدیل صریح IInspectable به FrameworkElement پیش از FindName
                root_fe = root_obj.as_(FrameworkElement)

                # پیدا کردن کنترل‌های صفحه
                self.folder_box = self._require_control(root_fe, "FolderBox", TextBox)
                self.analyze_btn = self._require_control(root_fe, "AnalyzeButton", Button)
                self.save_btn = self._require_control(root_fe, "SaveJsonButton", Button)
                self.summary_text = self._require_control(root_fe, "SummaryText", TextBlock)
                self.results_list = self._require_control(root_fe, "ResultsList", ListView)

                # اتصال رویداد کلیک دکمه‌ها
                self.analyze_btn.add_Click(self.on_analyze_click)
                self.save_btn.add_Click(self.on_save_click)

                self.window.Activate()
            except Exception as exc:
                _show_fatal_error("OnLaunched", exc)
                raise

        def on_analyze_click(self, sender, args) -> None:
            folder = (self.folder_box.Text or "").strip().strip('"')
            if not folder:
                self.summary_text.Text = "لطفاً مسیر یک پوشه معتبر وارد کنید."
                return

            try:
                report = analyze_folder(folder)  # انتخاب هوشمند خودکار تعداد نخ‌ها
            except Exception as exc:
                self.summary_text.Text = f"خطا در تحلیل پوشه: {exc}"
                return

            self.last_report = report
            self.save_btn.IsEnabled = True
            self.summary_text.Text = (
                f"فایل‌ها: {report.total_files}  ·  "
                f"خطوط: {report.total_lines}  ·  "
                f"کلمات: {report.total_words}  ·  "
                f"زمان اجرا: {report.execution_time_ms} ms"
            )

            # افزودن TextBlock واقعی برای جلوگیری از خطای boxing رشته در ListView
            self.results_list.Items.Clear()
            for item in report.files:
                row_text = (
                    f"{item.file_name}  —  "
                    f"{item.line_count} خط  |  "
                    f"{item.word_count} کلمه  |  "
                    f"پرتکرار: {item.most_common_word} ({item.most_common_count})"
                )
                row_block = TextBlock()
                row_block.Text = row_text
                row_block.TextWrapping = TextWrapping.Wrap
                self.results_list.Items.Append(row_block)

        def on_save_click(self, sender, args) -> None:
            if not self.last_report:
                return
            try:
                folder_target = Path(self.last_report.folder_path)
                output_target = (
                    folder_target / "results.json"
                    if folder_target.is_dir()
                    else Path("results.json")
                )
                output_file = save_report_json(self.last_report, str(output_target))
                self.summary_text.Text = f"فایل JSON ذخیره شد: {output_file}"
            except Exception as exc:
                self.summary_text.Text = f"خطا در ذخیره JSON: {exc}"

    XamlApplication.Start(TextAnalyzerApp)


def main() -> int:
    _ensure_stdio()
    try:
        _run_gui()
        return 0
    except Exception as exc:
        _show_fatal_error("Startup", exc)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
