"""اجرای کنسولی در ترمینال با پشتیبانی کامل از شکل‌دهی و راست‌به‌چپ فارسی"""

import argparse
import io
import sys
from collections.abc import Callable
from contextlib import redirect_stdout

from analyzer import analyze_folder, save_report_json

try:
    import arabic_reshaper  # type: ignore[import-untyped]
except ImportError:
    arabic_reshaper = None

try:
    from bidi import get_display as _bidi_get_display  # type: ignore[import-untyped]
except ImportError:
    try:
        from bidi.algorithm import get_display as _bidi_get_display  # type: ignore[import-untyped]
    except ImportError:
        _bidi_get_display = None


_PERSIAN_RESHAPER = (
    arabic_reshaper.ArabicReshaper(
        configuration={
            "delete_harakat": False,
            "support_ligatures": True,
            "delete_tatweel": False,
        }
    )
    if arabic_reshaper is not None
    else None
)


def _configure_windows_console_utf8() -> None:
    """فعال‌سازی کدپیج UTF-8 در کنسول ویندوز برای نمایش درست حروف فارسی."""
    if sys.platform == "win32":
        try:
            import ctypes

            kernel32 = ctypes.windll.kernel32
            kernel32.SetConsoleOutputCP(65001)
            kernel32.SetConsoleCP(65001)
        except Exception:
            pass

    for stream in (sys.stdout, sys.stderr, sys.stdin):
        reconfigure = getattr(stream, "reconfigure", None)
        if callable(reconfigure):
            try:
                reconfigure(encoding="utf-8", errors="replace")
            except Exception:
                pass


def _contains_rtl(text: str) -> bool:
    return any("\u0600" <= ch <= "\u06ff" or "\u0750" <= ch <= "\u077f" for ch in text)


def format_cli_text(text: str, use_bidi: bool = True) -> str:
    """اتصال و مرتب‌سازی دیداری حروف فارسی برای ترمینال‌های بدون پشتیبانی RTL."""
    if not use_bidi or not _contains_rtl(text):
        return text
    if _PERSIAN_RESHAPER is None or _bidi_get_display is None:
        return text

    get_display: Callable[..., str] = _bidi_get_display
    lines: list[str] = []
    for line in text.splitlines():
        if not line or not _contains_rtl(line):
            lines.append(line)
            continue
        reshaped = _PERSIAN_RESHAPER.reshape(line)
        try:
            lines.append(get_display(reshaped, base_dir="R"))
        except TypeError:
            lines.append(get_display(reshaped))

    if text.endswith("\n"):
        return "\n".join(lines) + "\n"
    return "\n".join(lines)


def _should_use_bidi(raw_flag: bool, force_bidi: bool) -> bool:
    if force_bidi:
        return True
    if raw_flag:
        return False
    # در ویندوز (cmd و Windows Terminal)، شکل‌دهی و BiDi بومی کامل نیست.
    if sys.platform == "win32":
        return sys.stdout is not None and sys.stdout.isatty()
    return False


def _print_fa(text: str, use_bidi: bool, end: str = "\n", flush: bool = False) -> None:
    print(format_cli_text(text, use_bidi), end=end, flush=flush)


def _pause_if_interactive(use_bidi: bool) -> None:
    if sys.platform == "win32" and sys.stdin is not None and sys.stdin.isatty():
        try:
            _print_fa("\nبرای بستن پنجره کلید Enter را بزنید...", use_bidi, end="", flush=True)
            input()
        except (EOFError, KeyboardInterrupt):
            pass


def main(argv: list[str] | None = None) -> int:
    _configure_windows_console_utf8()

    parser = argparse.ArgumentParser(
        description="تحلیلگر موازی فایل‌های متنی (.txt, .json, .trs, .md, .srt, .vtt, .log, .csv)"
    )
    parser.add_argument("folder", nargs="?", help="مسیر پوشه یا فایل")
    parser.add_argument(
        "--output", "-o", default="results.json", help="نام/مسیر فایل خروجی JSON"
    )
    parser.add_argument(
        "--raw",
        action="store_true",
        help="غیرفعال کردن شکل‌دهی/BiDi (مناسب ترمینال‌های دارای پشتیبانی بومی RTL)",
    )
    parser.add_argument(
        "--force-bidi",
        action="store_true",
        help="اعمال اجباری شکل‌دهی و مرتب‌سازی فارسی در خروجی",
    )
    args = parser.parse_args(argv)

    use_bidi = _should_use_bidi(args.raw, args.force_bidi)
    interactive = args.folder is None

    if interactive and use_bidi and (_PERSIAN_RESHAPER is None or _bidi_get_display is None):
        _print_fa(
            "[!] کتابخانه‌های arabic-reshaper / python-bidi نصب نیستند؛ "
            "برای نمایش صحیح فارسی آن‌ها را نصب کنید.",
            use_bidi=False,
        )

    if args.folder:
        folder = args.folder.strip().strip('"')
    else:
        _print_fa(
            "مسیر پوشه یا فایل (.txt .json .trs .md .srt .vtt .log .csv) را وارد کنید: ",
            use_bidi,
            end="",
            flush=True,
        )
        try:
            folder = input().strip().strip('"')
        except (EOFError, KeyboardInterrupt):
            print()
            return 1

    if not folder:
        _print_fa("[!] مسیری وارد نشد.", use_bidi)
        if interactive:
            _pause_if_interactive(use_bidi)
        return 1

    try:
        # جلوگیری از چاپ مستقیم متن فارسی بدون شکل‌دهی توسط دکوراتور measure_time
        with redirect_stdout(io.StringIO()):
            report = analyze_folder(folder)
    except FileNotFoundError as error:
        _print_fa(f"[!] خطا: {error}", use_bidi)
        if interactive:
            _pause_if_interactive(use_bidi)
        return 1
    except Exception as error:
        _print_fa(f"[!] خطای غیرمنتظره در تحلیل: {error}", use_bidi)
        if interactive:
            _pause_if_interactive(use_bidi)
        return 1

    print()
    _print_fa(f"[OK] تعداد فایل‌ها: {report.total_files}", use_bidi)
    _print_fa(f"[*] مجموع خطوط: {report.total_lines}", use_bidi)
    _print_fa(f"[*] مجموع کلمات: {report.total_words}", use_bidi)
    _print_fa(
        f"[*] کلمات یکتا: {report.total_unique_words} ({report.lexical_diversity_pct}% تنوع)",
        use_bidi,
    )
    _print_fa(f"[*] تعداد نخ‌ها: {report.max_workers}", use_bidi)
    _print_fa(f"[*] زمان کل: {report.execution_time_ms} میلی‌ثانیه", use_bidi)
    print()

    for item in report.files:
        _print_fa(
            f"- {item.file_name} | "
            f"خطوط: {item.line_count} | "
            f"کلمات: {item.word_count} | "
            f"پرتکرار: '{item.most_common_word}' ({item.most_common_count} بار)",
            use_bidi,
        )

    exit_code = 0
    try:
        saved_path = save_report_json(report, args.output)
        _print_fa(f"\n[OK] خروجی JSON ذخیره شد در: {saved_path}", use_bidi)
    except Exception as error:
        _print_fa(f"\n[!] خطا در ذخیره خروجی JSON: {error}", use_bidi)
        exit_code = 1

    if interactive:
        _pause_if_interactive(use_bidi)
    return exit_code


if __name__ == "__main__":
    raise SystemExit(main())
