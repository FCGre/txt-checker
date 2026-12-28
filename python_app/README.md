# تحلیلگر موازی فایل‌های متنی (Python 3.15 + WinUI 3)

## ساختار فایل‌ها
- `analyzer.py`: منطق اصلی (دکوراتور، dataclass، Counter، پردازش موازی، انتخاب هوشمند ورکر، JSON/CSV)
- `main_cli.py`: نسخه ساده ترمینالی (بدون نیاز به نصب کتابخانه)
- `app_winui3.py`: رابط کاربری بومی WinUI 3 روی ویندوز
- `MainPage.xaml`: طراحی صفحه WinUI 3 راست‌به‌چپ
- `requirements.txt` و `pyproject.toml`: وابستگی‌ها و تنظیمات Ruff / Pytest

## ۱) اجرای ساده کنسولی
```bash
python main_cli.py
```

## ۲) اجرای نسخه WinUI 3 (فقط روی ویندوز ۱۰/۱۱)
1. مطمئن شوید **Windows App Runtime** روی سیستم نصب است.
2. وابستگی را نصب کنید:
```bash
pip install -r requirements.txt
```
3. برنامه را اجرا کنید:
```bash
python app_winui3.py
```

## ۳) ساخت فایل اجرایی Windows (.exe)
- نسخه دسکتاپ WinUI 3: روی **`build_exe.bat`** دوبار کلیک کنید (`dist\ParallelTextAnalyzer.exe`).
- نسخه سبک کنسولی: روی **`build_cli_exe.bat`** دوبار کلیک کنید (`dist\TextAnalyzerCLI.exe`).
- یا با PowerShell فایل **`build_package.ps1`** را اجرا کنید.
