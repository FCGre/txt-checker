"""هسته تحلیل موازی فایل‌های متنی (.txt, .json, .trs, .md, .srt, .vtt, .log, .csv) — Python 3.15"""

import csv
import html
import json
import os
import re
import sys
import time
from collections import Counter
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from dataclasses import asdict, dataclass, field
from functools import wraps
from pathlib import Path


# ۱) دکوراتور زمان‌سنج: زمان اجرای هر تابعی را حساب و چاپ می‌کند
def measure_time[T](func: Callable[..., T]) -> Callable[..., tuple[T, float]]:
    @wraps(func)
    def wrapper(*args, **kwargs) -> tuple[T, float]:
        start = time.perf_counter()
        result = func(*args, **kwargs)
        elapsed_ms = round((time.perf_counter() - start) * 1000, 2)
        if sys.stdout is not None:
            print(f"زمان اجرای {func.__name__}: {elapsed_ms} میلی‌ثانیه")
        return result, elapsed_ms

    return wrapper


# ۲) مدل داده برای نتیجه هر فایل با dataclass
@dataclass
class TrsSpeakerStat:
    name: str
    turns: int
    duration_sec: float


@dataclass
class WordCount:
    word: str
    count: int


@dataclass
class FileResult:
    file_name: str
    relative_path: str
    file_type: str
    line_count: int
    word_count: int
    most_common_word: str
    most_common_count: int
    top_words: list[WordCount] = field(default_factory=list)
    trs_speakers: list[TrsSpeakerStat] = field(default_factory=list)
    trs_duration_sec: float = 0.0
    size_bytes: int = 0
    char_count: int = 0
    unique_word_count: int = 0
    avg_word_length: float = 0.0
    lexical_diversity_pct: float = 0.0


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
    top_words_global: list[WordCount] = field(default_factory=list)
    total_bytes: int = 0
    total_chars: int = 0
    total_unique_words: int = 0
    avg_word_length: float = 0.0
    lexical_diversity_pct: float = 0.0


SUPPORTED_EXTENSIONS = {".txt", ".json", ".trs", ".md", ".srt", ".vtt", ".log", ".csv"}

_PERSIAN_DIGIT_MAP = str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩", "01234567890123456789")
_ARABIC_CHAR_MAP = str.maketrans({
    "\u064A": "ی",
    "\u0649": "ی",
    "\u06CC": "ی",
    "\u0643": "ک",
    "\u06AA": "ک",
    "\u06A9": "ک",
    "\u0629": "ه",
    "\u0640": "",
})


def normalize_persian_text(text: str) -> str:
    """یکسان‌سازی حروف عربی/فارسی، حذف کشیده و تبدیل اعداد با حفظ نیم‌فاصله"""
    return text.translate(_ARABIC_CHAR_MAP).translate(_PERSIAN_DIGIT_MAP)


# ۴) پیدا کردن تمام فایل‌های پشتیبانی‌شده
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


def _collect_json_strings(
    data: object, output: list[str], include_keys: bool = False
) -> None:
    if isinstance(data, str):
        output.append(data)
    elif isinstance(data, list):
        for item in data:
            _collect_json_strings(item, output, include_keys)
    elif isinstance(data, dict):
        for key, val in data.items():
            if include_keys:
                output.append(str(key))
            _collect_json_strings(val, output, include_keys)


def _extract_trs_stats(raw_text: str) -> tuple[list[TrsSpeakerStat], float]:
    speaker_names: dict[str, str] = {}
    for tag in re.findall(r"<Speaker\b[^>]*>", raw_text, flags=re.IGNORECASE):
        spk_id = re.search(r'\bid\s*=\s*["\']([^"\']+)["\']', tag, flags=re.IGNORECASE)
        spk_name = re.search(
            r'\bname\s*=\s*["\']([^"\']+)["\']', tag, flags=re.IGNORECASE
        )
        if spk_id:
            speaker_names[spk_id.group(1)] = (
                html.unescape(spk_name.group(1)) if spk_name else spk_id.group(1)
            )

    stats: dict[str, list[float | int]] = {}
    total_duration = 0.0
    for tag in re.findall(r"<Turn\b[^>]*>", raw_text, flags=re.IGNORECASE):
        spk_raw = re.search(
            r'\bspeaker\s*=\s*["\']([^"\']+)["\']', tag, flags=re.IGNORECASE
        )
        start_raw = re.search(
            r'\bstartTime\s*=\s*["\']([0-9.]+)["\']', tag, flags=re.IGNORECASE
        )
        end_raw = re.search(
            r'\bendTime\s*=\s*["\']([0-9.]+)["\']', tag, flags=re.IGNORECASE
        )
        try:
            start = float(start_raw.group(1)) if start_raw else 0.0
            end = float(end_raw.group(1)) if end_raw else 0.0
        except ValueError:
            start, end = 0.0, 0.0
        duration = end - start if end > start else 0.0
        total_duration += duration

        speaker_ids = (
            [s for s in spk_raw.group(1).split() if s] if spk_raw else ["unknown"]
        )
        share = duration / len(speaker_ids)
        for spk_id in speaker_ids:
            display = speaker_names.get(
                spk_id, "نامشخص" if spk_id == "unknown" else spk_id
            )
            entry = stats.setdefault(display, [0, 0.0])
            entry[0] = int(entry[0]) + 1
            entry[1] = float(entry[1]) + share

    result = [
        TrsSpeakerStat(name=name, turns=int(vals[0]), duration_sec=round(float(vals[1]), 1))
        for name, vals in stats.items()
    ]
    result.sort(key=lambda item: (-item.duration_sec, -item.turns))
    return result, round(total_duration, 1)


def _extract_readable_text(
    raw_text: str, ext: str, json_include_keys: bool = False
) -> str:
    if ext == ".json":
        try:
            strings: list[str] = []
            _collect_json_strings(json.loads(raw_text), strings, json_include_keys)
            return "\n".join(strings) if strings else raw_text
        except json.JSONDecodeError:
            return raw_text
    if ext == ".trs":
        cleaned = re.sub(r"<\?[\s\S]*?\?>", "", raw_text)
        cleaned = re.sub(r"<!DOCTYPE[\s\S]*?>", "", cleaned, flags=re.IGNORECASE)
        cleaned = re.sub(r"<!--[\s\S]*?-->", "", cleaned)
        cleaned = re.sub(r"<[^>]+>", "\n", cleaned)
        return "\n".join(
            line.strip()
            for line in html.unescape(cleaned).splitlines()
            if line.strip()
        )
    if ext in {".srt", ".vtt"}:
        cleaned = re.sub(r"^\uFEFF?WEBVTT[^\n]*\n", "", raw_text, flags=re.IGNORECASE)
        cleaned = re.sub(r"^NOTE[\s\S]*?(?=\n\s*\n|$)", "", cleaned, flags=re.MULTILINE)
        cleaned = re.sub(r"^\d+\s*$", "", cleaned, flags=re.MULTILINE)
        cleaned = re.sub(
            r"^\d{1,2}:\d{2}(?::\d{2})?[.,]\d{3}\s*-->\s*\d{1,2}:\d{2}(?::\d{2})?[.,]\d{3}.*$",
            "",
            cleaned,
            flags=re.MULTILINE,
        )
        cleaned = re.sub(r"<[^>]+>", "", cleaned)
        return "\n".join(line.strip() for line in cleaned.splitlines() if line.strip())
    if ext == ".md":
        cleaned = re.sub(
            r"```[\s\S]*?```",
            lambda m: re.sub(r"```$", "", re.sub(r"^```[^\n]*\n?", "", m.group(0))),
            raw_text,
        )
        cleaned = re.sub(r"!\[([^\]]*)\]\([^)]+\)", r"\1", cleaned)
        cleaned = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", cleaned)
        cleaned = re.sub(r"^#{1,6}\s+", "", cleaned, flags=re.MULTILINE)
        return re.sub(r"[`*_~>]", "", cleaned)
    if ext == ".csv":
        cleaned = raw_text.lstrip("\uFEFF")
        return "\n".join(
            line.replace(",", " ").replace('"', "").strip()
            for line in cleaned.splitlines()
            if line.strip()
        )
    return raw_text


# ۵) کلمات توقف رایج فارسی و انگلیسی (در صورت فعال بودن حذف می‌شوند)
STOP_WORDS = {
    "و", "در", "به", "از", "که", "را", "این", "آن", "با", "برای", "است", "بود", "شد",
    "یک", "تا", "هم", "بر", "یا", "اما", "اگر", "چون", "پس", "نه", "هر", "چه", "نیز",
    "the", "is", "in", "at", "of", "on", "and", "a", "an", "to", "for", "with", "as",
}


# ۶) تحلیل یک فایل: تعداد خطوط، کلمات، تنوع واژگانی و پرتکرارترین کلمه
def analyze_file(
    file_path: Path,
    base_folder: Path,
    ignore_stop_words: bool = True,
    min_word_length: int = 2,
    case_sensitive: bool = False,
    normalize_persian: bool = True,
    json_include_keys: bool = False,
    custom_stop_words: list[str] | None = None,
) -> FileResult:
    raw_text = file_path.read_text(encoding="utf-8", errors="ignore")
    size_bytes = len(raw_text.encode("utf-8"))
    char_count = len(raw_text)
    ext = file_path.suffix.lower()
    readable_base = _extract_readable_text(raw_text, ext, json_include_keys)
    readable_text = (
        normalize_persian_text(readable_base) if normalize_persian else readable_base
    )
    text_for_tokens = readable_text if case_sensitive else readable_text.lower()

    custom_set = {
        (normalize_persian_text(w.strip()) if normalize_persian else w.strip()).lower()
        for w in (custom_stop_words or [])
        if w.strip()
    }

    lines = raw_text.splitlines()
    raw_words = re.findall(r"\w[\w\u200c]*", text_for_tokens)
    words = []
    total_token_chars = 0
    for raw_token in raw_words:
        token = raw_token.rstrip("\u200c")
        if len(token) < min_word_length:
            continue
        lower_token = token.lower()
        if lower_token in custom_set:
            continue
        if ignore_stop_words and lower_token in STOP_WORDS:
            continue
        words.append(token)
        total_token_chars += len(token)

    counter = Counter(words)
    unique_count = len(counter)
    avg_len = round(total_token_chars / len(words), 2) if words else 0.0
    ttr_pct = round((unique_count / len(words)) * 100, 1) if words else 0.0

    if counter:
        top_word, top_count = counter.most_common(1)[0]
    else:
        top_word, top_count = "-", 0

    trs_speakers, trs_duration = (
        _extract_trs_stats(raw_text) if ext == ".trs" else ([], 0.0)
    )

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
        top_words=[WordCount(word=w, count=c) for w, c in counter.most_common(50)],
        trs_speakers=trs_speakers,
        trs_duration_sec=trs_duration,
        size_bytes=size_bytes,
        char_count=char_count,
        unique_word_count=unique_count,
        avg_word_length=avg_len,
        lexical_diversity_pct=ttr_pct,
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
    normalize_persian: bool,
    json_include_keys: bool,
    custom_stop_words: list[str] | None,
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
                normalize_persian,
                json_include_keys,
                custom_stop_words,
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
    normalize_persian: bool = True,
    json_include_keys: bool = False,
    custom_stop_words: list[str] | None = None,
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
        normalize_persian,
        json_include_keys,
        custom_stop_words,
    )

    global_counter: Counter[str] = Counter()
    weighted_len_sum = 0.0
    for item in results:
        weighted_len_sum += item.avg_word_length * item.word_count
        for wc in item.top_words:
            global_counter[wc.word] += wc.count

    total_words = sum(item.word_count for item in results)
    total_unique = max(
        len(global_counter),
        max((item.unique_word_count for item in results), default=0),
    )
    avg_len = round(weighted_len_sum / total_words, 2) if total_words else 0.0
    ttr_pct = (
        round(min(1.0, total_unique / total_words) * 100, 1) if total_words else 0.0
    )

    return AnalysisReport(
        folder_path=str(base_folder.resolve()),
        total_files=len(results),
        total_lines=sum(item.line_count for item in results),
        total_words=total_words,
        max_workers=selected_workers,
        execution_time_ms=elapsed_ms,
        files=results,
        top_words_global=[
            WordCount(word=w, count=c) for w, c in global_counter.most_common(30)
        ],
        total_bytes=sum(item.size_bytes for item in results),
        total_chars=sum(item.char_count for item in results),
        total_unique_words=total_unique,
        avg_word_length=avg_len,
        lexical_diversity_pct=ttr_pct,
    )


# ۸) ذخیره خروجی نهایی در فایل JSON
def save_report_json(
    report: AnalysisReport, output_path: str = "results.json"
) -> Path:
    target = Path(output_path)
    target.parent.mkdir(parents=True, exist_ok=True)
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
    target.parent.mkdir(parents=True, exist_ok=True)
    with target.open("w", encoding="utf-8-sig", newline="") as handle:
        writer = csv.writer(handle)
        writer.writerow(
            [
                "file_name",
                "relative_path",
                "file_type",
                "size_bytes",
                "line_count",
                "char_count",
                "word_count",
                "unique_word_count",
                "avg_word_length",
                "lexical_diversity_pct",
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
                    item.size_bytes,
                    item.line_count,
                    item.char_count,
                    item.word_count,
                    item.unique_word_count,
                    item.avg_word_length,
                    item.lexical_diversity_pct,
                    item.most_common_word,
                    item.most_common_count,
                ]
            )
    return target.resolve()
