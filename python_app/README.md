# تحلیلگر موازی فایل‌های متنی (Python 3.15 + WinUI 3)

## ساختار فایل‌ها
- `analyzer.py`: منطق اصلی (دکوراتور، dataclass، Counter، پردازش موازی، انتخاب هوشمند ورکر، JSON/CSV)
- `main_cli.py`: نسخه ترمینالی با پشتیبانی UTF-8 و شکل‌دهی/راست‌به‌چپ فارسی (`arabic-reshaper` و `python-bidi`)
- `app_winui3.py`: رابط کاربری بومی WinUI 3 روی ویندوز (همراه با ثبت خطا و نمایش پیام خطای ویندوزی)
- `MainPage.xaml`: طراحی صفحه WinUI 3 راست‌به‌چپ
- `ParallelTextAnalyzer.spec`: تنظیمات مشترک PyInstaller برای ساخت نسخه WinUI 3
- `requirements.txt` و `pyproject.toml`: وابستگی‌ها و تنظیمات Ruff / Pytest

## ۱) اجرای نسخه کنسولی (CLI)
```bash
pip install -r requirements.txt
python main_cli.py
```
- اگر در ترمینالی با پشتیبانی بومی راست‌به‌چپ اجرا می‌کنید، از پرچم `--raw` استفاده کنید.
- برای انتخاب مستقیم پوشه: `python main_cli.py "C:\path\to\folder"`.

## ۲) اجرای نسخه WinUI 3 (فقط روی ویندوز ۱۰/۱۱)
1. مطمئن شوید **Microsoft Windows App Runtime** روی سیستم نصب است:
```powershell
winget install Microsoft.WindowsAppRuntime.1.8
```
2. وابستگی‌ها را نصب کنید:
```bash
pip install -r requirements.txt
```
3. برنامه را اجرا کنید:
```bash
python app_winui3.py
```
- در صورت بروز خطا در زمان راه‌اندازی، گزارش کامل در `ParallelTextAnalyzer_error.log` (کنار فایل `.exe` یا در `%LOCALAPPDATA%\ParallelTextAnalyzer\error.log`) ذخیره و در یک کادر خطا نمایش داده می‌شود.

## ۳) ساخت فایل اجرایی Windows (.exe)
- نسخه دسکتاپ WinUI 3: روی **`build_exe.bat`** دوبار کلیک کنید (`dist\ParallelTextAnalyzer.exe`).
- نسخه کنسولی: روی **`build_cli_exe.bat`** دوبار کلیک کنید (`dist\TextAnalyzerCLI.exe`).
- یا با PowerShell فایل **`build_package.ps1`** را اجرا کنید.
