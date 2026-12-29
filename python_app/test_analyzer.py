"""تست‌های واحد pytest برای هسته تحلیل موازی پایتون (هم‌ارز با تست‌های TypeScript)"""

from pathlib import Path

from analyzer import (
    analyze_file,
    analyze_folder,
    choose_optimal_workers,
    normalize_persian_text,
)


def test_normalize_persian_text() -> None:
    assert normalize_persian_text("كتاب فارسى ۱۲۳ ٤٥٦") == "کتاب فارسی 123 456"
    assert "می‌شود" in normalize_persian_text("این کار می\u200cشود")


def test_analyze_file_with_custom_stop_words_and_zwnj(tmp_path: Path) -> None:
    target = tmp_path / "sample.txt"
    target.write_text("در و پایتون پایتون كتاب کتاب می‌شود", encoding="utf-8")

    result = analyze_file(
        target,
        tmp_path,
        ignore_stop_words=True,
        normalize_persian=True,
        custom_stop_words=["پایتون"],
    )
    assert result.most_common_word == "کتاب"
    assert result.most_common_count == 2
    assert any(wc.word == "می‌شود" for wc in result.top_words)


def test_persian_punctuation_not_glued_to_tokens(tmp_path: Path) -> None:
    target = tmp_path / "punct.txt"
    target.write_text("سلام، سلام؟ پایتون؛ عالی! می‌شود.", encoding="utf-8")

    result = analyze_file(target, tmp_path, ignore_stop_words=True)
    words = {wc.word: wc.count for wc in result.top_words}
    assert words["سلام"] == 2
    assert "پایتون" in words
    assert "عالی" in words
    assert "می‌شود" in words
    assert "سلام،" not in words
    assert "سلام؟" not in words


def test_analyze_trs_entities_and_speakers(tmp_path: Path) -> None:
    target = tmp_path / "dialog.trs"
    target.write_text(
        """<?xml version="1.0"?>
        <Trans><Speakers>
          <Speaker id="s1" name="علی"/>
        </Speakers><Episode><Section>
          <Turn speaker="s1" startTime="0.0" endTime="12.5">
            سلام &amp; خوش آمدید
          </Turn>
        </Section></Episode></Trans>""",
        encoding="utf-8",
    )

    result = analyze_file(target, tmp_path)
    assert result.trs_duration_sec == 12.5
    assert len(result.trs_speakers) == 1
    assert result.trs_speakers[0].name == "علی"
    assert result.trs_speakers[0].turns == 1


def test_analyze_json_include_keys(tmp_path: Path) -> None:
    target = tmp_path / "data.json"
    target.write_text('{"mytitle": "گزارش"}', encoding="utf-8")

    values_only = analyze_file(target, tmp_path, json_include_keys=False)
    with_keys = analyze_file(target, tmp_path, json_include_keys=True)
    assert values_only.word_count == 1
    assert with_keys.word_count == 2


def test_choose_optimal_workers_and_global_words(tmp_path: Path) -> None:
    f1 = tmp_path / "a.txt"
    f2 = tmp_path / "b.txt"
    f1.write_text("تحلیل موازی تحلیل", encoding="utf-8")
    f2.write_text("تحلیل فایل", encoding="utf-8")

    assert choose_optimal_workers([f1]) == 1
    assert choose_optimal_workers([f1, f2]) == 2

    report = analyze_folder(str(tmp_path))
    assert report.total_files == 2
    assert report.top_words_global[0].word == "تحلیل"
    assert report.top_words_global[0].count == 3
