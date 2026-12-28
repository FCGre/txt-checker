import { GuideStep, ProjectCodeFile } from '../types/analyzer';

export const PYTHON_PROJECT_FILES: ProjectCodeFile[] = [
  {
    id: 'analyzer',
    fileName: 'analyzer.py',
    title: 'هسته تحلیل موازی فایل‌ها',
    language: 'python',
    summary:
      'این فایل اصلی و ساده پروژه است که تمام منطق تحلیل را در خودش دارد: دکوراتور زمان‌سنج، کلاس‌های dataclass، پیدا کردن فایل‌های متنی، تحلیل موازی با concurrent.futures و ذخیره خروجی در JSON.',
    keyPoints: [
      'استفاده از دکوراتور measure_time برای اندازه‌گیری زمان اجرای تابع',
      'نگهداری تمیز داده‌ها با FileResult و AnalysisReport (از ماژول dataclasses)',
      'شمارش کلمات و پیدا کردن پرتکرارترین کلمه با collections.Counter',
      'اجرای موازی روی چند نخ با ThreadPoolExecutor از concurrent.futures',
    ],
    code: `"""هسته تحلیل موازی فایل‌های متنی (.txt) — Python 3.15"""

from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from dataclasses import asdict, dataclass
from functools import wraps
from pathlib import Path
import json
import os
import re
import time
from typing import Callable, TypeVar

T = TypeVar("T")


# ۱) دکوراتور زمان‌سنج: زمان اجرای هر تابعی را حساب و چاپ می‌کند
def measure_time(func: Callable[..., T]) -> Callable[..., tuple[T, float]]:
    @wraps(func)
    def wrapper(*args, **kwargs) -> tuple[T, float]:
        start = time.perf_counter()
        result = func(*args, **kwargs)
        elapsed_ms = round((time.perf_counter() - start) * 1000, 2)
        print(f"⏱ زمان اجرای {func.__name__}: {elapsed_ms} میلی‌ثانیه")
        return result, elapsed_ms

    return wrapper


# ۲) مدل داده برای نتیجه هر فایل با dataclass
@dataclass
class FileResult:
    file_name: str
    relative_path: str
    file_type: str
    line_count: int
    word_count: int
    most_common_word: str
    most_common_count: int


# ۳) مدل داده برای گزارش نهایی کل پوشه
@dataclass
class AnalysisReport:
    folder_path: str
    total_files: int
    total_lines: int
    total_words: int
    max_workers: int
    execution_time_ms: float
    files: list[FileResult]


SUPPORTED_EXTENSIONS = {".txt", ".json", ".trs"}


# ۴) پیدا کردن تمام فایل‌های پشتیبانی‌شده (.txt، .json، .trs)
def find_supported_files(folder_path: str) -> list[Path]:
    folder = Path(folder_path)
    if folder.is_file():
        return [folder] if folder.suffix.lower() in SUPPORTED_EXTENSIONS else []
    if not folder.exists() or not folder.is_dir():
        raise FileNotFoundError(f"مسیر پیدا نشد: {folder_path}")
    return sorted(
        path for path in folder.rglob("*")
        if path.is_file() and path.suffix.lower() in SUPPORTED_EXTENSIONS
    )


def _collect_json_strings(data: object, output: list[str]) -> None:
    if isinstance(data, str):
        output.append(data)
    elif isinstance(data, list):
        for item in data:
            _collect_json_strings(item, output)
    elif isinstance(data, dict):
        for val in data.values():
            _collect_json_strings(val, output)


def _extract_readable_text(raw_text: str, ext: str) -> str:
    if ext == ".json":
        try:
            strings: list[str] = []
            _collect_json_strings(json.loads(raw_text), strings)
            return "\\n".join(strings) if strings else raw_text
        except json.JSONDecodeError:
            return raw_text
    if ext == ".trs":
        # حذف تگ‌های XML مثل <Turn> و <Sync time="..."/>
        return re.sub(r"<[^>]+>", " ", raw_text)
    return raw_text


# ۵) کلمات توقف رایج فارسی و انگلیسی (در صورت فعال بودن حذف می‌شوند)
STOP_WORDS = {
    "و", "در", "به", "از", "که", "را", "این", "آن", "با", "برای", "است", "بود", "شد",
    "یک", "تا", "هم", "بر", "یا", "اما", "اگر", "چون", "پس", "نه", "هر", "چه", "نیز",
    "the", "is", "in", "at", "of", "on", "and", "a", "an", "to", "for", "with", "as",
}


# ۶) تحلیل یک فایل: تعداد خطوط، کلمات و پرتکرارترین کلمه
def analyze_file(
    file_path: Path,
    base_folder: Path,
    ignore_stop_words: bool = True,
    min_word_length: int = 2,
    case_sensitive: bool = False,
) -> FileResult:
    raw_text = file_path.read_text(encoding="utf-8", errors="ignore")
    ext = file_path.suffix.lower()
    readable_text = _extract_readable_text(raw_text, ext)
    text_for_tokens = readable_text if case_sensitive else readable_text.lower()

    lines = raw_text.splitlines()
    raw_words = re.findall(r"[\\w\\u0600-\\u06FF]+", text_for_tokens)
    words = [
        w for w in raw_words
        if len(w) >= min_word_length
        and not (ignore_stop_words and w.lower() in STOP_WORDS)
    ]

    counter = Counter(words)
    if counter:
        top_word, top_count = counter.most_common(1)[0]
    else:
        top_word, top_count = "-", 0

    rel_path = (
        str(file_path.relative_to(base_folder))
        if base_folder.is_dir()
        else file_path.name
    )

    return FileResult(
        file_name=file_path.name,
        relative_path=rel_path,
        file_type=ext.lstrip("."),
        line_count=len(lines),
        word_count=len(words),
        most_common_word=top_word,
        most_common_count=top_count,
    )


# ۷) پردازش موازی همه فایل‌ها با concurrent.futures
@measure_time
def _run_parallel(
    files: list[Path],
    base_folder: Path,
    max_workers: int,
    ignore_stop_words: bool,
    min_word_length: int,
    case_sensitive: bool,
) -> list[FileResult]:
    with ThreadPoolExecutor(max_workers=max_workers) as executor:
        futures = [
            executor.submit(
                analyze_file,
                path,
                base_folder,
                ignore_stop_words,
                min_word_length,
                case_sensitive,
            )
            for path in files
        ]
        return [future.result() for future in futures]


def choose_optimal_workers(files: list[Path]) -> int:
    """انتخاب هوشمند و خودکار تعداد نخ‌ها بر اساس تعداد هسته‌های CPU و حجم فایل‌ها"""
    cpu_cap = min(os.cpu_count() or 4, 8)
    count = len(files)
    if count <= 1:
        return 1

    total_bytes = sum(path.stat().st_size for path in files if path.exists())
    if count <= 2 or total_bytes < 8_000:
        return max(1, min(2, count, cpu_cap))
    if total_bytes < 80_000:
        return max(1, min(4, count, cpu_cap))
    return max(1, min(cpu_cap, count))


def analyze_folder(
    folder_path: str,
    max_workers: int | None = None,
    ignore_stop_words: bool = True,
    min_word_length: int = 2,
    case_sensitive: bool = False,
) -> AnalysisReport:
    base_folder = Path(folder_path)
    target_files = find_supported_files(folder_path)
    selected_workers = (
        max_workers if max_workers and max_workers > 0 else choose_optimal_workers(target_files)
    )

    results, elapsed_ms = _run_parallel(
        target_files,
        base_folder,
        selected_workers,
        ignore_stop_words,
        min_word_length,
        case_sensitive,
    )

    return AnalysisReport(
        folder_path=str(base_folder.resolve()),
        total_files=len(results),
        total_lines=sum(item.line_count for item in results),
        total_words=sum(item.word_count for item in results),
        max_workers=selected_workers,
        execution_time_ms=elapsed_ms,
        files=results,
    )


# ۸) ذخیره خروجی نهایی در فایل JSON
def save_report_json(report: AnalysisReport, output_path: str = "results.json") -> Path:
    target = Path(output_path)
    target.write_text(
        json.dumps(asdict(report), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    return target.resolve()


# ۹) ذخیره خروجی CSV سازگار با اکسل (UTF-8 BOM)
def save_report_csv(report: AnalysisReport, output_path: str = "results.csv") -> Path:
    import csv

    target = Path(output_path)
    with target.open("w", encoding="utf-8-sig", newline="") as handle:
        writer = csv.writer(handle)
        writer.writerow([
            "file_name",
            "relative_path",
            "file_type",
            "line_count",
            "word_count",
            "most_common_word",
            "most_common_count",
        ])
        for item in report.files:
            writer.writerow([
                item.file_name,
                item.relative_path,
                item.file_type,
                item.line_count,
                item.word_count,
                item.most_common_word,
                item.most_common_count,
            ])
    return target.resolve()
`,
  },
  {
    id: 'main_cli',
    fileName: 'main_cli.py',
    title: 'نسخه ساده کنسولی (بدون نیاز به نصب کتابخانه)',
    language: 'python',
    summary:
      'برای اجرای سریع در ترمینال بدون نصب هیچ پکیج اضافه‌ای؛ این فایل فقط با کتابخانه استاندارد پایتون ۳.۱۵ کار می‌کند.',
    keyPoints: [
      'دریافت مسیر پوشه از کاربر با input()',
      'نمایش خلاصه نتایج هر فایل به‌صورت خوانا در ترمینال',
      'ذخیره خودکار خروجی در فایل results.json',
    ],
    code: `"""اجرای کنسولی در ترمینال — فقط کتابخانه استاندارد Python 3.15"""

from analyzer import analyze_folder, save_report_json


def main() -> None:
    folder = input("مسیر پوشه حاوی فایل‌های .txt را وارد کنید: ").strip().strip('"')
    if not folder:
        print("مسیری وارد نشد.")
        return

    try:
        report = analyze_folder(folder)  # انتخاب هوشمند خودکار تعداد نخ‌ها
    except FileNotFoundError as error:
        print(f"خطا: {error}")
        return

    print(f"\\n✅ تعداد فایل‌ها: {report.total_files}")
    print(f"📏 مجموع خطوط: {report.total_lines}")
    print(f"📝 مجموع کلمات: {report.total_words}")
    print(f"⏱ زمان کل: {report.execution_time_ms} میلی‌ثانیه\\n")

    for item in report.files:
        print(
            f"- {item.file_name} | "
            f"خطوط: {item.line_count} | "
            f"کلمات: {item.word_count} | "
            f"پرتکرار: '{item.most_common_word}' ({item.most_common_count} بار)"
        )

    saved_path = save_report_json(report, "results.json")
    print(f"\\n💾 خروجی JSON ذخیره شد در: {saved_path}")


if __name__ == "__main__":
    main()
`,
  },
  {
    id: 'app_winui3',
    fileName: 'app_winui3.py',
    title: 'رابط کاربری دسکتاپ WinUI 3 با win32more',
    language: 'python',
    summary:
      'این فایل پنجره واقعی WinUI 3 را با افکت MicaBackdrop در ویندوز ۱۱ می‌سازد، فایل XAML را بارگذاری می‌کند و دکمه‌های تحلیل پوشه و ذخیره JSON را به تابع‌های analyzer.py متصل می‌کند.',
    keyPoints: [
      'استفاده از کتابخانه به‌روز win32more برای دسترسی مستقیم به WinUI 3',
      'ظاهر بومی ویندوز ۱۱ با MicaBackdrop و چیدمان راست‌به‌چپ (RTL)',
      'کد کوتاه و تمیز: تمام محاسبات داخل analyzer.py انجام می‌شود',
    ],
    code: `"""رابط کاربری WinUI 3 در پایتون ۳.۱۵ با کتابخانه win32more"""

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
`,
  },
  {
    id: 'main_page_xaml',
    fileName: 'MainPage.xaml',
    title: 'طراحی ظاهری صفحه WinUI 3 (XAML)',
    language: 'xml',
    summary:
      'این فایل ظاهر تمیز، ساده و راست‌به‌چپ (RightToLeft) برنامه را با کنترل‌های استاندارد WinUI 3 تعریف می‌کند.',
    keyPoints: [
      'چیدمان راست‌به‌چپ بومی با FlowDirection="RightToLeft"',
      'استفاده از استایل رسمی AccentButtonStyle برای دکمه اصلی',
      'ساختار تمیز و کم‌خط برای یادگیری سریع XAML',
    ],
    code: `<Page
    xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
    xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
    FlowDirection="RightToLeft"
    FontFamily="Vazirmatn, Segoe UI Variable Text"
    Padding="28">

    <Grid RowSpacing="20">
        <Grid.RowDefinitions>
            <RowDefinition Height="Auto" />
            <RowDefinition Height="Auto" />
            <RowDefinition Height="Auto" />
            <RowDefinition Height="*" />
        </Grid.RowDefinitions>

        <!-- عنوان برنامه با فونت نمایشی Lalezar -->
        <StackPanel Grid.Row="0" Spacing="4">
            <TextBlock
                Text="تحلیلگر موازی فایل‌های متنی"
                FontFamily="Lalezar, Vazirmatn, Segoe UI Variable Display"
                FontSize="28"
                FontWeight="Normal" />
            <TextBlock
                Text="مسیر پوشه حاوی فایل‌های .txt را وارد کنید تا خطوط، کلمات و پرتکرارترین کلمه تحلیل شوند."
                Opacity="0.72" />
        </StackPanel>

        <!-- نوار دریافت مسیر پوشه و دکمه‌ها -->
        <Grid Grid.Row="1" ColumnSpacing="10">
            <Grid.ColumnDefinitions>
                <ColumnDefinition Width="*" />
                <ColumnDefinition Width="Auto" />
                <ColumnDefinition Width="Auto" />
            </Grid.ColumnDefinitions>

            <TextBox
                x:Name="FolderBox"
                Grid.Column="0"
                PlaceholderText="مثال: C:\\Users\\Name\\Documents\\Texts" />

            <Button
                x:Name="AnalyzeButton"
                Grid.Column="1"
                Content="شروع تحلیل"
                Style="{StaticResource AccentButtonStyle}" />

            <Button
                x:Name="SaveJsonButton"
                Grid.Column="2"
                Content="ذخیره JSON"
                IsEnabled="False" />
        </Grid>

        <!-- خلاصه آمار -->
        <Border
            Grid.Row="2"
            Padding="14"
            CornerRadius="6"
            BorderThickness="1"
            BorderBrush="{ThemeResource CardStrokeColorDefaultBrush}"
            Background="{ThemeResource CardBackgroundFillColorDefaultBrush}">
            <TextBlock
                x:Name="SummaryText"
                Text="هنوز پوشه‌ای تحلیل نشده است."
                FontWeight="Medium" />
        </Border>

        <!-- لیست نتایج فایل‌ها -->
        <ListView
            x:Name="ResultsList"
            Grid.Row="3"
            SelectionMode="None" />
    </Grid>
</Page>
`,
  },
  {
    id: 'requirements',
    fileName: 'requirements.txt',
    title: 'وابستگی‌های پروژه و نسخه پایتون',
    language: 'text',
    summary:
      'لیست وابستگی‌ها برای اجرای رابط کاربری WinUI 3 روی ویندوز. اگر فقط نسخه کنسولی (main_cli.py) را اجرا کنید، به نصب هیچ کتابخانه‌ای نیاز ندارید.',
    keyPoints: [
      'نسخه پیشنهادی پایتون: Python 3.15 (یا 3.12+)',
      'کتابخانه WinUI 3 برای پایتون: win32more',
      'نیاز به نصب Windows App Runtime روی ویندوز ۱۰ یا ۱۱',
    ],
    code: `# پیشنهادی: Python 3.15 (جدیدترین نسخه پایدار)
# توجه: نسخه کنسولی (main_cli.py) هیچ وابستگی خارجی ندارد.

# وابستگی رابط کاربری بومی WinUI 3 روی ویندوز:
win32more>=0.8

# فقط برای ساخت فایل اجرایی .exe (با اسکریپت‌های build_exe.bat):
pyinstaller>=6.10
`,
  },
  {
    id: 'readme',
    fileName: 'README.md',
    title: 'راهنمای سریع اجرا',
    language: 'markdown',
    summary:
      'دستورهای نصب و اجرا برای هر دو حالت کنسولی و دسکتاپ WinUI 3 به زبان ساده.',
    keyPoints: [
      'اجرای سریع در ۵ ثانیه با python main_cli.py',
      'اجرای رابط دسکتاپ روی ویندوز با python app_winui3.py',
    ],
    code: `# تحلیلگر موازی فایل‌های متنی (Python 3.15 + WinUI 3)

## ساختار فایل‌ها
- \`analyzer.py\`: منطق اصلی (دکوراتور، dataclass، Counter، پردازش موازی، JSON)
- \`main_cli.py\`: نسخه ساده ترمینالی (بدون نیاز به نصب کتابخانه)
- \`app_winui3.py\`: رابط کاربری بومی WinUI 3 روی ویندوز
- \`MainPage.xaml\`: طراحی صفحه WinUI 3 راست‌به‌چپ
- \`requirements.txt\`: وابستگی رابط کاربری

## ۱) اجرای ساده کنسولی
\`\`\`bash
python main_cli.py
\`\`\`

## ۲) اجرای نسخه WinUI 3 (فقط روی ویندوز ۱۰/۱۱)
1. مطمئن شوید **Windows App Runtime** روی سیستم نصب است.
2. وابستگی را نصب کنید:
\`\`\`bash
pip install -r requirements.txt
\`\`\`
3. برنامه را اجرا کنید:
\`\`\`bash
python app_winui3.py
\`\`\`

## ۳) ساخت فایل اجرایی Windows (.exe)
- برای ساخت نسخه دسکتاپ WinUI 3، روی **\`build_exe.bat\`** دوبار کلیک کنید.
  خروجی: \`dist\\ParallelTextAnalyzer.exe\`
- برای ساخت نسخه سبک کنسولی، روی **\`build_cli_exe.bat\`** دوبار کلیک کنید.
  خروجی: \`dist\\TextAnalyzerCLI.exe\`
- همچنین می‌توانید با PowerShell فایل **\`build_package.ps1\`** را اجرا کنید.

خروجی نهایی تحلیل همیشه در فایل \`results.json\` ذخیره می‌شود.
`,
  },
];

export const BUILD_SCRIPT_FILES: ProjectCodeFile[] = [
  {
    id: 'build_exe_bat',
    fileName: 'build_exe.bat',
    title: 'ساخت فایل اجرایی دسکتاپ WinUI 3 (.exe)',
    language: 'batch',
    summary:
      'روی این فایل در ویندوز دوبار کلیک کنید تا یک محیط مجازی تمیز بسازد، win32more و PyInstaller را نصب کند و فایل اجرایی ParallelTextAnalyzer.exe را همراه با MainPage.xaml داخل پوشه dist تولید کند.',
    keyPoints: [
      'ساخت خودکار محیط مجازی .venv بدون شلوغ شدن پایتون سیستم',
      'همراه کردن خودکار فایل MainPage.xaml داخل خروجی با --add-data',
      'استفاده از --noconsole برای باز شدن مستقیم پنجره WinUI 3',
    ],
    code: `@echo off
chcp 65001 >nul
echo ================================================
echo   Building ParallelTextAnalyzer.exe (WinUI 3)
echo ================================================

where python >nul 2>&1
if errorlevel 1 (
    echo [Error] Python 3.15+ is not installed or not in PATH.
    pause
    exit /b 1
)

if not exist ".venv" (
    echo [1/3] Creating virtual environment...
    python -m venv .venv
)

call .venv\\Scripts\\activate.bat

echo [2/3] Installing dependencies...
python -m pip install --upgrade pip
pip install -r requirements.txt

echo [3/3] Packaging Windows executable with PyInstaller...
pyinstaller ^
    --noconfirm ^
    --clean ^
    --onefile ^
    --noconsole ^
    --name "ParallelTextAnalyzer" ^
    --add-data "MainPage.xaml;." ^
    --collect-all win32more ^
    app_winui3.py

echo.
if exist "dist\\ParallelTextAnalyzer.exe" (
    echo [Done] Output: dist\\ParallelTextAnalyzer.exe
) else (
    echo [Error] Build failed. Check the messages above.
)
pause
`,
  },
  {
    id: 'build_cli_exe_bat',
    fileName: 'build_cli_exe.bat',
    title: 'ساخت فایل اجرایی سبک کنسولی (.exe)',
    language: 'batch',
    summary:
      'اگر می‌خواهید فایل .exe کم‌حجم و مستقلی داشته باشید که روی هر ویندوزی بدون نیاز به Windows App Runtime اجرا شود، از این اسکریپت برای بسته‌بندی main_cli.py استفاده کنید.',
    keyPoints: [
      'حجم بسیار کمتر نسبت به نسخه گرافیکی WinUI 3',
      'بدون نیاز به نصب Windows App Runtime روی سیستم مقصد',
      'خروجی نهایی: dist\\TextAnalyzerCLI.exe',
    ],
    code: `@echo off
chcp 65001 >nul
echo ================================================
echo   Building TextAnalyzerCLI.exe (Console Edition)
echo ================================================

where python >nul 2>&1
if errorlevel 1 (
    echo [Error] Python 3.15+ is not installed or not in PATH.
    pause
    exit /b 1
)

python -m pip install --upgrade pyinstaller

pyinstaller ^
    --noconfirm ^
    --clean ^
    --onefile ^
    --console ^
    --name "TextAnalyzerCLI" ^
    main_cli.py

echo.
if exist "dist\\TextAnalyzerCLI.exe" (
    echo [Done] Output: dist\\TextAnalyzerCLI.exe
) else (
    echo [Error] Build failed. Check the messages above.
)
pause
`,
  },
  {
    id: 'build_ps1',
    fileName: 'build_package.ps1',
    title: 'اسکریپت PowerShell برای بیلد و تست خودکار',
    language: 'powershell',
    summary:
      'نسخه مرتب و حرفه‌ای بیلد برای PowerShell ویندوز که می‌توانید با آن هم نسخه دسکتاپ WinUI 3 و هم نسخه کنسولی را در یک دستور بسازید.',
    keyPoints: [
      'پشتیبانی از پارامتر -Target winui3 یا -Target cli یا -Target all',
      'چاپ نسخه پایتون و مسیر دقیق فایل‌های خروجی .exe',
    ],
    code: `param(
    [ValidateSet("winui3", "cli", "all")]
    [string]$Target = "winui3"
)

$ErrorActionPreference = "Stop"

Write-Host "Python version:" (python --version) -ForegroundColor Cyan

if (-not (Test-Path ".venv")) {
    python -m venv .venv
}

& .\\.venv\\Scripts\\Activate.ps1
python -m pip install --upgrade pip | Out-Null
pip install -r requirements.txt

if ($Target -eq "winui3" -or $Target -eq "all") {
    Write-Host "Building WinUI 3 executable..." -ForegroundColor Green
    pyinstaller --noconfirm --clean --onefile --noconsole \`
        --name "ParallelTextAnalyzer" \`
        --add-data "MainPage.xaml;." \`
        --collect-all win32more \`
        app_winui3.py
}

if ($Target -eq "cli" -or $Target -eq "all") {
    Write-Host "Building Console executable..." -ForegroundColor Green
    pyinstaller --noconfirm --clean --onefile --console \`
        --name "TextAnalyzerCLI" \`
        main_cli.py
}

Write-Host "Generated executables:" -ForegroundColor Cyan
Get-ChildItem -Path "dist" -Filter "*.exe" | Select-Object Name, Length, FullName
`,
  },
  {
    id: 'pyinstaller_spec',
    fileName: 'ParallelTextAnalyzer.spec',
    title: 'فایل پیکربندی PyInstaller (.spec)',
    language: 'python',
    summary:
      'اگر بخواهید فایل اجرایی را با دستور pyinstaller ParallelTextAnalyzer.spec بسازید یا آیکون دلخواه (.ico) به آن اضافه کنید، این فایل تنظیمات آماده است.',
    keyPoints: [
      'قابلیت افزودن آیکون دلخواه با گزینه icon="app.ico"',
      'شامل کردن خودکار MainPage.xaml در بسته اجرایی',
    ],
    code: `# -*- mode: python ; coding: utf-8 -*-
from PyInstaller.utils.hooks import collect_all

datas = [("MainPage.xaml", ".")]
binaries = []
hiddenimports = []

w_datas, w_binaries, w_hidden = collect_all("win32more")
datas += w_datas
binaries += w_binaries
hiddenimports += w_hidden

a = Analysis(
    ["app_winui3.py"],
    pathex=[],
    binaries=binaries,
    datas=datas,
    hiddenimports=hiddenimports,
    hookspath=[],
    runtime_hooks=[],
    excludes=[],
    noarchive=False,
)

pyz = PYZ(a.pure)

exe = EXE(
    pyz,
    a.scripts,
    a.binaries,
    a.datas,
    [],
    name="ParallelTextAnalyzer",
    debug=False,
    strip=False,
    upx=True,
    console=False,
    # icon="app.ico",  # در صورت داشتن آیکون دلخواه این خط را فعال کنید
)
`,
  },
];

export const GUIDE_STEPS: GuideStep[] = [
  {
    number: '01',
    title: 'دریافت مسیر پوشه از کاربر',
    requirement: 'بند ۱',
    concept: 'input() و pathlib.Path',
    explanation:
      'در نسخه کنسولی مسیر را با input() می‌گیریم و در نسخه WinUI 3 از یک TextBox. تابع Path کمک می‌کند مسیر در ویندوز و سایر سیستم‌ها بدون خطا بررسی شود.',
    snippet: `folder = input("مسیر پوشه: ").strip().strip('"')
base_folder = Path(folder)`,
    snippetLang: 'python',
    tip: 'حذف علامت کوتیشن با strip(\'"\') باعث می‌شود اگر کاربر پوشه را در ترمینال drag & drop کرد هم خطا ندهد.',
  },
  {
    number: '02',
    title: 'پیدا کردن همه فایل‌های .txt',
    requirement: 'بند ۲',
    concept: 'Path.rglob("*.txt")',
    explanation:
      'متد rglob تمام فایل‌های متنی را هم در پوشه اصلی و هم داخل زیرپوشه‌ها پیدا می‌کند و sorted() آن‌ها را مرتب می‌کند.',
    snippet: `def find_txt_files(folder_path: str) -> list[Path]:
    folder = Path(folder_path)
    return sorted(folder.rglob("*.txt"))`,
    snippetLang: 'python',
    tip: 'اگر فقط فایل‌های همان پوشه (بدون زیرپوشه) را می‌خواهید، کافی است از glob("*.txt") استفاده کنید.',
  },
  {
    number: '03',
    title: 'پردازش موازی با concurrent.futures',
    requirement: 'بند ۳',
    concept: 'ThreadPoolExecutor + انتخاب هوشمند ورکر',
    explanation:
      'به‌جای ثابت گذاشتن تعداد نخ‌ها، تابع choose_optimal_workers بر اساس تعداد هسته‌های CPU و حجم کل فایل‌ها، بهترین تعداد نخ را به‌صورت خودکار انتخاب می‌کند و ThreadPoolExecutor کار را بین آن‌ها پخش می‌کند.',
    snippet: `workers = choose_optimal_workers(files)
with ThreadPoolExecutor(max_workers=workers) as executor:
    futures = [executor.submit(analyze_file, path, base_folder) for path in files]
    return [future.result() for future in futures]`,
    snippetLang: 'python',
    tip: 'برای تک‌فایل یا فایل‌های خیلی کوچک از ۱ یا ۲ نخ استفاده می‌شود تا سربار ساخت نخ اضافه نشود.',
  },
  {
    number: '04',
    title: 'شمارش خطوط، کلمات و پرتکرارترین کلمه',
    requirement: 'بند ۴',
    concept: 'collections.Counter',
    explanation:
      'خطوط با splitlines() شمرده می‌شوند، کلمات فارسی و انگلیسی با یک عبارت منظم ساده جدا می‌شوند و Counter پرتکرارترین کلمه را با most_common(1) پیدا می‌کند.',
    snippet: `lines = text.splitlines()
words = re.findall(r"[\\w\\u0600-\\u06FF]+", text.lower())
top_word, top_count = Counter(words).most_common(1)[0]`,
    snippetLang: 'python',
    tip: 'حتماً بررسی کنید اگر فایل خالی بود (if counter:) خطا ندهد و مقدار "-" و 0 برگرداند.',
  },
  {
    number: '05',
    title: 'نگهداری نتایج با dataclass',
    requirement: 'بند ۵',
    concept: '@dataclass',
    explanation:
      'به‌جای دیکشنری‌های شلوغ، برای هر فایل یک کلاس FileResult و برای کل گزارش یک کلاس AnalysisReport می‌سازیم. dataclass خودکار سازنده (__init__) و نمایش تمیز را تولید می‌کند.',
    snippet: `@dataclass
class FileResult:
    file_name: str
    relative_path: str
    line_count: int
    word_count: int
    most_common_word: str
    most_common_count: int`,
    snippetLang: 'python',
    tip: 'مزیت بزرگ dataclass این است که با تابع asdict() در یک خط مستقیم به JSON تبدیل می‌شود.',
  },
  {
    number: '06',
    title: 'ذخیره خروجی نهایی در فایل JSON',
    requirement: 'بند ۶',
    concept: 'json.dumps + asdict',
    explanation:
      'با ensure_ascii=False حروف فارسی به‌جای کدهای عجیب یونیکد، کاملاً خوانا داخل فایل results.json ذخیره می‌شوند.',
    snippet: `target.write_text(
    json.dumps(asdict(report), ensure_ascii=False, indent=2),
    encoding="utf-8",
)`,
    snippetLang: 'python',
    tip: 'آرگومان indent=2 خروجی JSON را مرتب و مناسب خواندن توسط انسان می‌کند.',
  },
  {
    number: '07',
    title: 'ساخت دکوراتور زمان‌سنج',
    requirement: 'بند ۷',
    concept: '@measure_time',
    explanation:
      'دکوراتور یک تابع است که تابع دیگری را می‌گیرد، قبل و بعد از اجرای آن زمان را با perf_counter اندازه می‌گیرد و زمان اجرا را برمی‌گرداند.',
    snippet: `def measure_time(func):
    @wraps(func)
    def wrapper(*args, **kwargs):
        start = time.perf_counter()
        result = func(*args, **kwargs)
        elapsed_ms = round((time.perf_counter() - start) * 1000, 2)
        return result, elapsed_ms
    return wrapper`,
    snippetLang: 'python',
    tip: 'استفاده از @wraps(func) باعث می‌شود نام و مستندات اصلی تابع حفظ شود.',
  },
  {
    number: '08',
    title: 'ساخت رابط کاربری WinUI 3 با پایتون',
    requirement: 'بند ۸ + UI',
    concept: 'win32more + XAML',
    explanation:
      'کتابخانه win32more به پایتون اجازه می‌دهد مستقیماً پنجره WinUI 3، افکت MicaBackdrop و فایل‌های XAML را در ویندوز ۱۱ بارگذاری کند.',
    snippet: `self.window = Window()
self.window.SystemBackdrop = MicaBackdrop()
self.window.Content = XamlReader.Load(xaml_text)
self.window.Activate()`,
    snippetLang: 'python',
    tip: 'به یاد داشته باشید که اجرای برنامه WinUI 3 نیاز به ویندوز ۱۰ یا ۱۱ و نصب Windows App Runtime دارد.',
  },
];
