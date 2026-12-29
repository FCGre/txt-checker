"""نسخه دسکتاپ تحلیلگر موازی متن (Microsoft Edge WebView2 و پایتون ۳.۱۵)"""

import io
import mimetypes
import os
import sys
import threading
import traceback
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any

from analyzer import SUPPORTED_EXTENSIONS, find_supported_files

# ثبت MIME typeهای وب مدرن تا رجیستری ویندوز باعث خطای بارگذاری ES Module یا فونت‌ها نشود
mimetypes.add_type("application/javascript", ".js")
mimetypes.add_type("application/javascript", ".mjs")
mimetypes.add_type("text/css", ".css")
mimetypes.add_type("font/woff2", ".woff2")
mimetypes.add_type("font/woff", ".woff")
mimetypes.add_type("image/svg+xml", ".svg")
mimetypes.add_type("application/manifest+json", ".webmanifest")


def _ensure_stdio() -> None:
    """جلوگیری از خطای نوشتن در stdout/stderr وقتی برنامه با --noconsole اجرا می‌شود."""
    if sys.stdout is None:
        sys.stdout = io.StringIO()
    if sys.stderr is None:
        sys.stderr = io.StringIO()


def _get_log_path() -> Path:
    if getattr(sys, "frozen", False):
        exe_dir = Path(sys.executable).resolve().parent
        try:
            probe = exe_dir / ".write_test"
            probe.write_text("", encoding="utf-8")
            probe.unlink(missing_ok=True)
            return exe_dir / "ParallelTextAnalyzer_error.log"
        except OSError:
            pass
    local_app_data = os.environ.get("LOCALAPPDATA")
    if local_app_data:
        log_dir = Path(local_app_data) / "ParallelTextAnalyzer"
        try:
            log_dir.mkdir(parents=True, exist_ok=True)
            return log_dir / "error.log"
        except OSError:
            pass
    return Path.cwd() / "ParallelTextAnalyzer_error.log"


def _write_crash_log(context: str, exc: BaseException) -> Path | None:
    details = "".join(traceback.format_exception(type(exc), exc, exc.__traceback__))
    entry = (
        f"=== {datetime.now().isoformat(timespec='seconds')} | {context} ===\n"
        f"Python: {sys.version}\n"
        f"Frozen: {getattr(sys, 'frozen', False)}\n"
        f"{details}\n"
    )
    try:
        log_path = _get_log_path()
        with log_path.open("a", encoding="utf-8") as handle:
            handle.write(entry)
        return log_path
    except OSError:
        return None


def _show_fatal_error(context: str, exc: BaseException) -> None:
    log_path = _write_crash_log(context, exc)
    text_lower = f"{type(exc).__name__}: {exc}".lower()
    hint = ""
    if any(k in text_lower for k in ("webview2", "edgechromium", "clr", "pythonnet")):
        hint = (
            "\n\nممکن است پیش‌نیاز Microsoft Edge WebView2 Runtime نصب نباشد.\n"
            "برای نصب، در Terminal دستور زیر را اجرا کنید:\n"
            "winget install Microsoft.EdgeWebView2Runtime"
        )
    log_line = f"\n\nگزارش کامل در فایل زیر ذخیره شد:\n{log_path}" if log_path else ""
    message = (
        f"اجرای نسخه دسکتاپ با خطا مواجه شد ({context}).\n\n"
        f"{type(exc).__name__}: {exc}"
        f"{hint}"
        f"{log_line}"
    )

    if sys.platform == "win32":
        try:
            import ctypes

            ctypes.windll.user32.MessageBoxW(
                None,
                message,
                "خطا در اجرای تحلیلگر موازی متن",
                0x10 | 0x80000 | 0x100000,
            )
            return
        except Exception:
            pass
    sys.stderr.write(message + "\n")


def resolve_dist_dir() -> Path:
    """یافتن پوشه بیلد شده رابط وب (dist/) در حالت توسعه و داخل فایل .exe."""
    candidates: list[Path] = []
    if hasattr(sys, "_MEIPASS"):
        candidates.append(Path(sys._MEIPASS) / "dist")
    here = Path(__file__).resolve().parent
    candidates.append(here / "dist")
    candidates.append(here.parent / "dist")

    for candidate in candidates:
        if (candidate / "index.html").is_file():
            return candidate
    raise FileNotFoundError(
        "پوشه رابط کاربری (dist/index.html) پیدا نشد. "
        "ابتدا در پوشه اصلی پروژه دستور npm run build را اجرا کنید."
    )


class _QuietSpaHandler(SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args: Any) -> None:
        return

    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


def _start_local_server(dist_dir: Path) -> tuple[ThreadingHTTPServer, str]:
    handler = partial(_QuietSpaHandler, directory=str(dist_dir))
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server, f"http://127.0.0.1:{port}/index.html"


def _apply_windows_titlebar_theme(window: Any, is_dark: bool) -> None:
    """هم‌رنگ‌سازی نوار عنوان بومی ویندوز ۱۱ با تم تاریک/روشن داخل برنامه."""
    if sys.platform != "win32":
        return
    try:
        import ctypes

        hwnd = None
        native = getattr(window, "native", None)
        if native is not None and hasattr(native, "Handle"):
            hwnd = int(native.Handle.ToInt64())
        if not hwnd:
            return

        dwmapi = ctypes.windll.dwmapi
        dark_value = ctypes.c_int(1 if is_dark else 0)
        # DWMWA_USE_IMMERSIVE_DARK_MODE = 20
        dwmapi.DwmSetWindowAttribute(
            hwnd, 20, ctypes.byref(dark_value), ctypes.sizeof(dark_value)
        )
        # COLORREF به‌صورت 0x00BBGGRR: #17191e (تاریک) / #ebf0f6 (روشن)
        caption_color = ctypes.c_uint(0x001E1917 if is_dark else 0x00F6F0EB)
        # DWMWA_CAPTION_COLOR = 35 (Windows 11)
        dwmapi.DwmSetWindowAttribute(
            hwnd, 35, ctypes.byref(caption_color), ctypes.sizeof(caption_color)
        )
        text_color = ctypes.c_uint(0x00F5F5F5 if is_dark else 0x001A1A1A)
        # DWMWA_TEXT_COLOR = 36 (Windows 11)
        dwmapi.DwmSetWindowAttribute(
            hwnd, 36, ctypes.byref(text_color), ctypes.sizeof(text_color)
        )
    except Exception:
        pass


def _resolve_icon_path() -> Path | None:
    """یافتن فایل آیکون app.ico در حالت توسعه و داخل فایل .exe."""
    candidates: list[Path] = []
    if hasattr(sys, "_MEIPASS"):
        candidates.append(Path(sys._MEIPASS) / "app.ico")
    candidates.append(Path(__file__).resolve().parent / "app.ico")
    for candidate in candidates:
        if candidate.is_file():
            return candidate
    return None


def _apply_windows_icon(window: Any) -> None:
    """تنظیم آیکون بومی پنجره و نوار وظیفه ویندوز در حالت توسعه و .exe."""
    if sys.platform != "win32":
        return
    icon_path = _resolve_icon_path()
    if icon_path is None:
        return
    try:
        import ctypes

        native = getattr(window, "native", None)
        if native is None or not hasattr(native, "Handle"):
            return
        hwnd = int(native.Handle.ToInt64())
        if not hwnd:
            return

        user32 = ctypes.windll.user32
        image_icon = 1
        lr_loadfromfile = 0x0010
        wm_seticon = 0x0080
        icon_small = 0
        icon_big = 1

        big_hicon = user32.LoadImageW(
            None, str(icon_path), image_icon, 256, 256, lr_loadfromfile
        )
        small_hicon = user32.LoadImageW(
            None, str(icon_path), image_icon, 32, 32, lr_loadfromfile
        )
        if big_hicon:
            user32.SendMessageW(hwnd, wm_seticon, icon_big, big_hicon)
        if small_hicon:
            user32.SendMessageW(hwnd, wm_seticon, icon_small, small_hicon)
    except Exception:
        pass


def _read_file_payload(path: Path, base_dir: Path | None) -> dict[str, str] | None:
    try:
        content = path.read_text(encoding="utf-8", errors="ignore")
    except OSError:
        return None
    rel = str(path.relative_to(base_dir)).replace("\\", "/") if base_dir else path.name
    return {
        "name": path.name,
        "relativePath": rel,
        "content": content,
    }


def _read_paths_parallel(
    paths: list[Path], base_dir: Path | None
) -> list[dict[str, str]]:
    if not paths:
        return []
    workers = max(1, min(6, len(paths), (os.cpu_count() or 4)))
    with ThreadPoolExecutor(max_workers=workers) as executor:
        items = list(executor.map(lambda p: _read_file_payload(p, base_dir), paths))
    return [item for item in items if item is not None]


class DesktopApi:
    """پل ارتباطی امن بین رابط وب دقیق و قابلیت‌های بومی ویندوز در پایتون ۳.۱۵."""

    def __init__(self) -> None:
        self._window: Any = None

    def attach_window(self, window: Any) -> None:
        self._window = window

    def set_window_theme(self, is_dark: bool) -> bool:
        if self._window is None:
            return False
        _apply_windows_titlebar_theme(self._window, bool(is_dark))
        return True

    def set_window_title(self, title: str) -> bool:
        if self._window is None or not title:
            return False
        try:
            self._window.set_title(str(title))
            return True
        except Exception:
            return False

    def pick_folder_files(self) -> dict[str, Any] | None:
        import webview

        if self._window is None:
            return None
        dialog_type = (
            webview.FileDialog.FOLDER
            if hasattr(webview, "FileDialog")
            else webview.FOLDER_DIALOG
        )
        selected = self._window.create_file_dialog(dialog_type)
        if not selected:
            return None
        folder_path = Path(selected[0] if isinstance(selected, (list, tuple)) else selected)
        if not folder_path.is_dir():
            return None

        target_files = find_supported_files(str(folder_path))
        payloads = _read_paths_parallel(target_files, folder_path)
        return {
            "folderName": folder_path.name or str(folder_path),
            "files": payloads,
            "supportedCount": len(payloads),
        }

    def pick_files(self, multiple: bool = True) -> dict[str, Any] | None:
        import webview

        if self._window is None:
            return None
        dialog_type = (
            webview.FileDialog.OPEN
            if hasattr(webview, "FileDialog")
            else webview.OPEN_DIALOG
        )
        patterns = ";".join(f"*{ext}" for ext in sorted(SUPPORTED_EXTENSIONS))
        selected = self._window.create_file_dialog(
            dialog_type,
            allow_multiple=bool(multiple),
            file_types=(
                f"Text & Data Files ({patterns})",
                "All files (*.*)",
            ),
        )
        if not selected:
            return None
        raw_list = list(selected) if isinstance(selected, (list, tuple)) else [selected]
        paths = [
            Path(p)
            for p in raw_list
            if Path(p).is_file() and Path(p).suffix.lower() in SUPPORTED_EXTENSIONS
        ]
        if not paths:
            return {"folderName": "", "files": [], "supportedCount": 0}

        payloads = _read_paths_parallel(paths, None)
        label = paths[0].name if len(paths) == 1 else f"انتخاب دستی ({len(paths)} فایل)"
        return {
            "folderName": label,
            "files": payloads,
            "supportedCount": len(payloads),
        }

    def save_text_file(self, default_name: str, content: str) -> dict[str, Any]:
        import webview

        if self._window is None:
            return {"saved": False, "cancelled": True}
        dialog_type = (
            webview.FileDialog.SAVE
            if hasattr(webview, "FileDialog")
            else webview.SAVE_DIALOG
        )
        ext = Path(default_name).suffix.lower().lstrip(".")
        file_types = (
            (f"{ext.upper()} Files (*.{ext})", "All files (*.*)")
            if ext
            else ("All files (*.*)",)
        )
        target = self._window.create_file_dialog(
            dialog_type,
            save_filename=default_name,
            file_types=file_types,
        )
        if not target:
            return {"saved": False, "cancelled": True}
        target_path = Path(target[0] if isinstance(target, (list, tuple)) else target)
        try:
            target_path.parent.mkdir(parents=True, exist_ok=True)
            encoding = (
                "utf-8-sig"
                if target_path.suffix.lower() == ".csv" and not content.startswith("\ufeff")
                else "utf-8"
            )
            target_path.write_text(content, encoding=encoding)
            return {"saved": True, "cancelled": False, "path": str(target_path)}
        except Exception as exc:
            return {"saved": False, "cancelled": False, "error": str(exc)}


def _run_desktop() -> None:
    import webview

    dist_dir = resolve_dist_dir()
    server, url = _start_local_server(dist_dir)
    api = DesktopApi()

    try:
        window = webview.create_window(
            "تحلیلگر موازی متن",
            url=url,
            js_api=api,
            width=1360,
            height=860,
            min_size=(840, 600),
            background_color="#17191e",
            text_select=True,
        )
        api.attach_window(window)

        def _on_shown() -> None:
            _apply_windows_titlebar_theme(window, is_dark=True)
            _apply_windows_icon(window)

        window.events.shown += _on_shown

        gui_backend = "edgechromium" if sys.platform == "win32" else None
        webview.start(gui=gui_backend, debug=False)
    finally:
        server.shutdown()
        server.server_close()


def main() -> int:
    _ensure_stdio()
    try:
        _run_desktop()
        return 0
    except Exception as exc:
        _show_fatal_error("Startup", exc)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
