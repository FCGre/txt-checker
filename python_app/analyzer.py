"""هسته تحلیل موازی فایل‌های متنی (.txt, .json, .trs) — Python 3.15"""

from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from dataclasses import asdict, dataclass
from functools import wraps
from pathlib import Path
import csv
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
        path
        for path in folder.rglob("*")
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
            return "\n".join(strings) if strings else raw_text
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
    raw_words = re.findall(r"[\w\u0600-\u06FF]+", text_for_tokens)
    words = [
        w
        for w in raw_words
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
        max_workers
        if max_workers and max_workers > 0
        else choose_optimal_workers(target_files)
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
def save_report_json(
    report: AnalysisReport, output_path: str = "results.json"
) -> Path:
    target = Path(output_path)
    target.write_text(
        json.dumps(asdict(report), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    return target.resolve()


# ۹) ذخیره خروجی CSV سازگار با اکسل (UTF-8 BOM)
def save_report_csv(
    report: AnalysisReport, output_path: str = "results.csv"
) -> Path:
    target = Path(output_path)
    with target.open("w", encoding="utf-8-sig", newline="") as handle:
        writer = csv.writer(handle)
        writer.writerow(
            [
                "file_name",
                "relative_path",
                "file_type",
                "line_count",
                "word_count",
                "most_common_word",
                "most_common_count",
            ]
        )
        for item in report.files:
            writer.writerow(
                [
                    item.file_name,
                    item.relative_path,
                    item.file_type,
                    item.line_count,
                    item.word_count,
                    item.most_common_word,
                    item.most_common_count,
                ]
            )
    return target.resolve()
