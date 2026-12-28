import { InputTextFile } from '../types/analyzer';

export const SAMPLE_FOLDER_NAME = 'sample_files';

export const SAMPLE_TEXT_FILES: InputTextFile[] = [
  {
    name: 'python_intro.txt',
    relativePath: 'sample_files/python_intro.txt',
    content: `پایتون یک زبان برنامه‌نویسی ساده، خوانا و بسیار قدرتمند است.
در پایتون یادگیری مفاهیم پایه مانند لیست، دیکشنری، حلقه و تابع بسیار سریع انجام می‌شود.
پایتون برای تحلیل داده، هوش مصنوعی و اتوماسیون فایل‌ها کاربرد دارد.
سادگی پایتون باعث می‌شود کدها کوتاه، تمیز و قابل فهم باشند.
برنامه‌نویسان پایتون معمولاً به خوانایی کد اهمیت زیادی می‌دهند.`,
  },
  {
    name: 'concurrency_notes.txt',
    relativePath: 'sample_files/concurrency_notes.txt',
    content: `پردازش موازی یعنی اجرای چند کار به‌صورت همزمان برای صرفه‌جویی در زمان.
در پایتون ماژول concurrent.futures یکی از ساده‌ترین ابزارها برای پردازش موازی است.
کلاس ThreadPoolExecutor چند نخ ایجاد می‌کند و فایل‌ها را به‌صورت موازی تحلیل می‌کند.
پردازش موازی برای خواندن تعداد زیادی فایل متنی بسیار مفید و کارآمد است.
در مقایسه با پردازش ترتیبی، پردازش موازی سرعت تحلیل فایل‌ها را بهتر می‌کند.
زمان‌سنجی با دکوراتور به ما کمک می‌کند اثر پردازش موازی را دقیق ببینیم.`,
  },
  {
    name: 'winui3_guide.txt',
    relativePath: 'sample_files/winui3_guide.txt',
    content: `WinUI 3 جدیدترین فریمورک رابط کاربری مایکروسافت برای ویندوز است.
طراحی Fluent Design در WinUI 3 ظاهری مدرن، آرام و یکدست ایجاد می‌کند.
پشتیبانی از حالت روشن و تاریک و افکت Mica از ویژگی‌های مهم WinUI 3 است.
با XAML می‌توان چیدمان دکمه‌ها، جعبه‌های متن و لیست نتایج را منظم تعریف کرد.
در پایتون کتابخانه win32more امکان ساخت پنجره بومی WinUI 3 را فراهم می‌کند.`,
  },
  {
    name: 'articles_data.json',
    relativePath: 'sample_files/data/articles_data.json',
    content: `{
  "category": "پردازش متن",
  "language": "fa",
  "articles": [
    {
      "title": "تحلیل سریع داده‌های JSON",
      "body": "فایل JSON برای ذخیره ساختاریافته داده‌ها و نتایج تحلیل بسیار رایج است. استخراج رشته‌های داخل JSON باعث می‌شود شمارش کلمات واقعی و دقیق باشد."
    },
    {
      "title": "ترکیب JSON و dataclass",
      "body": "در پایتون با تابع asdict می‌توان مدل dataclass را مستقیم به JSON تبدیل کرد و خروجی خوانا با حروف فارسی ذخیره نمود."
    }
  ]
}`,
  },
  {
    name: 'meeting_transcript.trs',
    relativePath: 'sample_files/transcripts/meeting_transcript.trs',
    content: `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE Trans SYSTEM "trans-14.dtd">
<Trans scribe="studio" audio_filename="meeting" version="1">
  <Episode>
    <Section type="report" startTime="0" endTime="42.5">
      <Turn startTime="0" endTime="21.0" speaker="spk1">
        <Sync time="0"/>
        سلام امروز درباره تحلیل فایل‌های صوتی تبدیل‌شده به متن صحبت می‌کنیم.
        <Sync time="10.2"/>
        فایل TRS تگ‌های XML دارد و حذف این تگ‌ها شمارش کلمات واقعی را دقیق می‌کند.
      </Turn>
      <Turn startTime="21.0" endTime="42.5" speaker="spk2">
        <Sync time="21.0"/>
        پرتکرارترین کلمه در گفتگو بعد از حذف کلمات توقف خیلی واضح‌تر دیده می‌شود.
        <Sync time="32.4"/>
        خروجی نهایی تحلیل در JSON و CSV برای گزارش‌گیری آماده است.
      </Turn>
    </Section>
  </Episode>
</Trans>`,
  },
  {
    name: 'counter_examples.txt',
    relativePath: 'sample_files/docs/counter_examples.txt',
    content: `Python text analysis processes the files in parallel.
The Counter counts words inside every text file fast.
Data analysis with Python and Counter is clean and simple.
Simple code makes parallel text analysis reliable and readable.
Text files are filtered by stop words and minimum word length.`,
  },
  {
    name: 'empty_note.txt',
    relativePath: 'sample_files/empty_note.txt',
    content: ``,
  },
];
