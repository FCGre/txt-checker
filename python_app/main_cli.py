"""اجرای کنسولی در ترمینال — فقط کتابخانه استاندارد Python 3.15"""

from analyzer import analyze_folder, save_report_json


def main() -> None:
    folder = (
        input("مسیر پوشه یا فایل‌های .txt .json و .trs را وارد کنید: ")
        .strip()
        .strip('"')
    )
    if not folder:
        print("مسیری وارد نشد.")
        return

    try:
        report = analyze_folder(folder)  # انتخاب هوشمند خودکار تعداد نخ‌ها
    except FileNotFoundError as error:
        print(f"خطا: {error}")
        return

    print(f"\n✅ تعداد فایل‌ها: {report.total_files}")
    print(f"📏 مجموع خطوط: {report.total_lines}")
    print(f"📝 مجموع کلمات: {report.total_words}")
    print(f"⏱ زمان کل: {report.execution_time_ms} میلی‌ثانیه\n")

    for item in report.files:
        print(
            f"- {item.file_name} | "
            f"خطوط: {item.line_count} | "
            f"کلمات: {item.word_count} | "
            f"پرتکرار: '{item.most_common_word}' ({item.most_common_count} بار)"
        )

    saved_path = save_report_json(report, "results.json")
    print(f"\n💾 خروجی JSON ذخیره شد در: {saved_path}")


if __name__ == "__main__":
    main()
