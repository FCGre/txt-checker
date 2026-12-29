# تحلیلگر موازی فایل‌های متنی (Python 3.15 + Desktop WebView2)

## ساختار فایل‌ها
- `analyzer.py`: منطق اصلی پایتون برای تحلیل موازی هر ۸ فرمت (`.txt`, `.json`, `.trs`, `.md`, `.srt`, `.vtt`, `.log`, `.csv`)
- `main_cli.py`: نسخه ترمینالی با پشتیبانی UTF-8 و شکل‌دهی/راست‌به‌چپ فارسی (`arabic-reshaper` و `python-bidi`)
- `app_winui3.py`: نسخه دسکتاپ ویندوز با **Microsoft Edge WebView2** که دقیقاً همان رابط پیش‌نمایش (تم Mica تاریک/روشن، فونت‌های آفلاین، کارت‌های آمار، فیلترها، جدول و پنل جزئیات) را با دیالوگ‌های بومی ویندوز اجرا می‌کند
- `ParallelTextAnalyzer.spec`: تنظیمات مشترک PyInstaller برای بسته‌بندی رابط `../dist` و برنامه دسکتاپ
- `requirements.txt` و `pyproject.toml`: وابستگی‌ها و تنظیمات Ruff / Pytest

## ۱) اجرای نسخه کنسولی (CLI)
```bash
pip install -r requirements.txt
python main_cli.py
```
- اگر در ترمینالی با پشتیبانی بومی راست‌به‌چپ اجرا می‌کنید، از پرچم `--raw` استفاده کنید.
- برای انتخاب مستقیم پوشه: `python main_cli.py "C:\path\to\folder"`.

## ۲) اجرای نسخه دسکتاپ (دقیقاً مطابق پیش‌نمایش)
1. ابتدا در پوشه اصلی پروژه، رابط وب را بسازید:
```bash
npm install
npm run build
```
2. در پوشه `python_app` وابستگی‌های پایتون را نصب و برنامه را اجرا کنید:
```bash
pip install -r requirements.txt
python app_winui3.py
```
- روی ویندوز ۱۱ و نسخه‌های به‌روز ویندوز ۱۰، پیش‌نیاز **Microsoft Edge WebView2 Runtime** به‌صورت پیش‌فرض نصب است.
- در صورت بروز خطا در زمان راه‌اندازی، گزارش کامل در `ParallelTextAnalyzer_error.log` (کنار فایل `.exe` یا در `%LOCALAPPDATA%\ParallelTextAnalyzer\error.log`) ذخیره و در یک کادر خطا نمایش داده می‌شود.

## ۳) ساخت فایل اجرایی Windows (.exe)
- نسخه دسکتاپ: روی **`build_exe.bat`** دوبار کلیک کنید (`dist\ParallelTextAnalyzer.exe`).
- نسخه کنسولی: روی **`build_cli_exe.bat`** دوبار کلیک کنید (`dist\TextAnalyzerCLI.exe`).
- یا با PowerShell فایل **`build_package.ps1`** را اجرا کنید.
