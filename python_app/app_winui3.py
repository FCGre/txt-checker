"""رابط کاربری WinUI 3 در پایتون ۳.۱۵ با کتابخانه win32more"""

from pathlib import Path
import sys
from win32more.Microsoft.UI.Xaml import Window
from win32more.Microsoft.UI.Xaml.Controls import (
    Button,
    ListView,
    TextBlock,
    TextBox,
)
from win32more.Microsoft.UI.Xaml.Markup import XamlReader
from win32more.Microsoft.UI.Xaml.Media import MicaBackdrop
from win32more.winui3 import XamlApplication

from analyzer import AnalysisReport, analyze_folder, save_report_json


def resource_path(file_name: str) -> Path:
    # در فایل اجرایی ساخته‌شده با PyInstaller، فایل‌های همراه داخل _MEIPASS استخراج می‌شوند
    base = Path(getattr(sys, "_MEIPASS", Path(__file__).resolve().parent))
    return base / file_name


class TextAnalyzerApp(XamlApplication):
    def __init__(self) -> None:
        super().__init__()
        self.last_report: AnalysisReport | None = None

    def OnLaunched(self, args) -> None:
        # ساخت پنجره اصلی WinUI 3 با پس‌زمینه Mica ویندوز ۱۱
        self.window = Window()
        self.window.Title = "تحلیلگر موازی فایل‌های متنی"
        self.window.SystemBackdrop = MicaBackdrop()

        # بارگذاری رابط کاربری از فایل MainPage.xaml (سازگار با اجرای عادی و .exe)
        xaml_text = resource_path("MainPage.xaml").read_text(encoding="utf-8")
        root = XamlReader.Load(xaml_text)
        self.window.Content = root

        # پیدا کردن کنترل‌های صفحه
        self.folder_box = root.FindName("FolderBox").as_(TextBox)
        self.analyze_btn = root.FindName("AnalyzeButton").as_(Button)
        self.save_btn = root.FindName("SaveJsonButton").as_(Button)
        self.summary_text = root.FindName("SummaryText").as_(TextBlock)
        self.results_list = root.FindName("ResultsList").as_(ListView)

        # اتصال رویداد کلیک دکمه‌ها
        self.analyze_btn.add_Click(self.on_analyze_click)
        self.save_btn.add_Click(self.on_save_click)

        self.window.Activate()

    def on_analyze_click(self, sender, args) -> None:
        folder = self.folder_box.Text.strip().strip('"')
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

        # نمایش نتایج هر فایل در لیست WinUI 3
        self.results_list.Items.Clear()
        for item in report.files:
            row = (
                f"{item.file_name}  —  "
                f"{item.line_count} خط  |  "
                f"{item.word_count} کلمه  |  "
                f"پرتکرار: {item.most_common_word} ({item.most_common_count})"
            )
            self.results_list.Items.Append(row)

    def on_save_click(self, sender, args) -> None:
        if not self.last_report:
            return
        output_file = save_report_json(self.last_report, "results.json")
        self.summary_text.Text = f"فایل JSON ذخیره شد: {output_file}"


if __name__ == "__main__":
    XamlApplication.Start(TextAnalyzerApp)
