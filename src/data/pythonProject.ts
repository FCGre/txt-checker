import analyzerPy from '../../python_app/analyzer.py?raw';
import appWinUi3Py from '../../python_app/app_winui3.py?raw';
import buildCliBat from '../../python_app/build_cli_exe.bat?raw';
import buildExeBat from '../../python_app/build_exe.bat?raw';
import buildPackagePs1 from '../../python_app/build_package.ps1?raw';
import mainCliPy from '../../python_app/main_cli.py?raw';
import mainPageXaml from '../../python_app/MainPage.xaml?raw';
import pyinstallerSpec from '../../python_app/ParallelTextAnalyzer.spec?raw';
import pyprojectToml from '../../python_app/pyproject.toml?raw';
import readmeMd from '../../python_app/README.md?raw';
import requirementsTxt from '../../python_app/requirements.txt?raw';
import { GuideStep, ProjectCodeFile } from '../types/analyzer';

export const PYTHON_PROJECT_FILES: ProjectCodeFile[] = [
  {
    id: 'analyzer',
    fileName: 'analyzer.py',
    title: 'هسته تحلیل موازی فایل‌ها',
    language: 'python',
    summary:
      'این فایل اصلی و ساده پروژه است که تمام منطق تحلیل را در خودش دارد: دکوراتور زمان‌سنج، کلاس‌های dataclass، انتخاب هوشمند ورکر، پردازش موازی با concurrent.futures و ذخیره خروجی در JSON و CSV.',
    keyPoints: [
      'استفاده از دکوراتور measure_time برای اندازه‌گیری زمان اجرای تابع',
      'نگهداری تمیز داده‌ها با FileResult و AnalysisReport (از ماژول dataclasses)',
      'انتخاب هوشمند و خودکار تعداد نخ‌ها بر اساس هسته‌های CPU و حجم فایل‌ها',
      'اجرای موازی با ThreadPoolExecutor و شمارش کلمات با collections.Counter',
    ],
    code: analyzerPy,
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
    code: mainCliPy,
  },
  {
    id: 'app_winui3',
    fileName: 'app_winui3.py',
    title: 'رابط کاربری دسکتاپ WinUI 3 با win32more',
    language: 'python',
    summary:
      'پنجره واقعی WinUI 3 را با افکت MicaBackdrop در ویندوز ۱۱ می‌سازد، فایل XAML را بارگذاری می‌کند و دکمه‌های تحلیل پوشه و ذخیره JSON را به analyzer.py متصل می‌کند.',
    keyPoints: [
      'استفاده از کتابخانه win32more برای دسترسی مستقیم به WinUI 3',
      'ظاهر بومی ویندوز ۱۱ با MicaBackdrop و چیدمان راست‌به‌چپ (RTL)',
      'کد کوتاه و تمیز: تمام محاسبات داخل analyzer.py انجام می‌شود',
    ],
    code: appWinUi3Py,
  },
  {
    id: 'main_page_xaml',
    fileName: 'MainPage.xaml',
    title: 'طراحی ظاهری صفحه WinUI 3 (XAML)',
    language: 'xml',
    summary:
      'ظاهر تمیز، ساده و راست‌به‌چپ (RightToLeft) برنامه را با کنترل‌های استاندارد WinUI 3 تعریف می‌کند.',
    keyPoints: [
      'چیدمان راست‌به‌چپ بومی با FlowDirection="RightToLeft"',
      'استفاده از استایل رسمی AccentButtonStyle برای دکمه اصلی',
      'ساختار تمیز و کم‌خط برای XAML',
    ],
    code: mainPageXaml,
  },
  {
    id: 'pyproject',
    fileName: 'pyproject.toml',
    title: 'پیکربندی مدرن پروژه (Ruff و Pytest)',
    language: 'text',
    summary:
      'تعریف استاندارد وابستگی‌ها و تنظیمات Ruff / Pytest مخصوص Python 3.15.',
    keyPoints: [
      'تعریف وابستگی‌های اصلی، بیلد و ابزارهای توسعه در یک فایل واحد',
      'پیکربندی آماده Ruff با هدف py315',
    ],
    code: pyprojectToml,
  },
  {
    id: 'requirements',
    fileName: 'requirements.txt',
    title: 'وابستگی‌های پروژه و نسخه پایتون',
    language: 'text',
    summary:
      'لیست وابستگی‌ها برای اجرای رابط کاربری WinUI 3 روی ویندوز. نسخه کنسولی (main_cli.py) هیچ وابستگی خارجی ندارد.',
    keyPoints: [
      'پایتون هدف: Python 3.15',
      'کتابخانه WinUI 3 برای پایتون: win32more',
      'نیاز به نصب Windows App Runtime روی ویندوز ۱۰ یا ۱۱',
    ],
    code: requirementsTxt,
  },
  {
    id: 'readme',
    fileName: 'README.md',
    title: 'راهنمای سریع اجرا',
    language: 'markdown',
    summary:
      'دستورهای نصب و اجرا برای هر دو حالت کنسولی و دسکتاپ WinUI 3 به زبان ساده.',
    keyPoints: [
      'اجرای سریع با python main_cli.py',
      'اجرای رابط دسکتاپ روی ویندوز با python app_winui3.py',
    ],
    code: readmeMd,
  },
];

export const BUILD_SCRIPT_FILES: ProjectCodeFile[] = [
  {
    id: 'build_exe_bat',
    fileName: 'build_exe.bat',
    title: 'ساخت فایل اجرایی دسکتاپ WinUI 3 (.exe)',
    language: 'batch',
    summary:
      'روی این فایل در ویندوز دوبار کلیک کنید تا محیط مجازی تمیز بسازد، win32more و PyInstaller را نصب کند و ParallelTextAnalyzer.exe را داخل پوشه dist تولید کند.',
    keyPoints: [
      'ساخت خودکار محیط مجازی .venv بدون شلوغ شدن پایتون سیستم',
      'همراه کردن خودکار فایل MainPage.xaml داخل خروجی با --add-data',
      'استفاده از --noconsole برای باز شدن مستقیم پنجره WinUI 3',
    ],
    code: buildExeBat,
  },
  {
    id: 'build_cli_exe_bat',
    fileName: 'build_cli_exe.bat',
    title: 'ساخت فایل اجرایی سبک کنسولی (.exe)',
    language: 'batch',
    summary:
      'برای ساخت فایل .exe کم‌حجم و مستقل از main_cli.py که روی هر ویندوزی بدون نیاز به Windows App Runtime اجرا می‌شود.',
    keyPoints: [
      'حجم بسیار کمتر نسبت به نسخه گرافیکی WinUI 3',
      'بدون نیاز به نصب Windows App Runtime روی سیستم مقصد',
      'خروجی نهایی: dist\\TextAnalyzerCLI.exe',
    ],
    code: buildCliBat,
  },
  {
    id: 'build_ps1',
    fileName: 'build_package.ps1',
    title: 'اسکریپت PowerShell برای بیلد و تست خودکار',
    language: 'powershell',
    summary:
      'نسخه مرتب بیلد برای PowerShell ویندوز جهت ساخت نسخه دسکتاپ WinUI 3 و نسخه کنسولی با یک دستور.',
    keyPoints: [
      'پشتیبانی از پارامتر -Target winui3 یا -Target cli یا -Target all',
      'چاپ نسخه پایتون و مسیر دقیق فایل‌های خروجی .exe',
    ],
    code: buildPackagePs1,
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
    code: pyinstallerSpec,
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
    title: 'پیدا کردن فایل‌های .txt .json و .trs',
    requirement: 'بند ۲',
    concept: 'Path.rglob("*")',
    explanation:
      'متد rglob تمام فایل‌های پشتیبانی‌شده را هم در پوشه اصلی و هم داخل زیرپوشه‌ها پیدا می‌کند و sorted() آن‌ها را مرتب می‌کند.',
    snippet: `SUPPORTED_EXTENSIONS = {".txt", ".json", ".trs"}
files = sorted(
    p for p in Path(folder_path).rglob("*")
    if p.is_file() and p.suffix.lower() in SUPPORTED_EXTENSIONS
)`,
    snippetLang: 'python',
    tip: 'اگر فقط فایل‌های همان پوشه (بدون زیرپوشه) را می‌خواهید، از glob("*") استفاده کنید.',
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
    file_type: str
    line_count: int
    word_count: int
    most_common_word: str
    most_common_count: int`,
    snippetLang: 'python',
    tip: 'مزیت بزرگ dataclass این است که با تابع asdict() در یک خط مستقیم به JSON تبدیل می‌شود.',
  },
  {
    number: '06',
    title: 'ذخیره خروجی نهایی در فایل JSON و CSV',
    requirement: 'بند ۶',
    concept: 'json.dumps + asdict + utf-8-sig',
    explanation:
      'با ensure_ascii=False حروف فارسی کاملاً خوانا داخل results.json ذخیره می‌شوند و save_report_csv خروجی اکسل‌محور می‌سازد.',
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
