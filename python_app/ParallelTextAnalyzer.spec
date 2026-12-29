# -*- mode: python ; coding: utf-8 -*-
from pathlib import Path
from PyInstaller.utils.hooks import collect_all

spec_dir = Path(SPECPATH).resolve()
dist_candidates = [spec_dir / "dist_web", spec_dir.parent / "dist"]
web_dist = next((p for p in dist_candidates if (p / "index.html").is_file()), None)
if web_dist is None:
    raise FileNotFoundError(
        "Built web UI (../dist/index.html) not found. Run 'npm run build' in repo root first."
    )

datas = [(str(web_dist), "dist")]
binaries = []
hiddenimports = [
    "analyzer",
    "clr",
    "webview.platforms.edgechromium",
    "webview.platforms.winforms",
]

for pkg in ("webview", "pythonnet", "clr_loader"):
    try:
        p_datas, p_binaries, p_hidden = collect_all(pkg)
        datas += p_datas
        binaries += p_binaries
        hiddenimports += p_hidden
    except Exception:
        pass

a = Analysis(
    ["app_winui3.py"],
    pathex=[str(spec_dir)],
    binaries=binaries,
    datas=datas,
    hiddenimports=hiddenimports,
    hookspath=[],
    runtime_hooks=[],
    excludes=[],
    noarchive=False,
)

pyz = PYZ(a.pure)

exe = EXE(
    pyz,
    a.scripts,
    a.binaries,
    a.datas,
    [],
    name="ParallelTextAnalyzer",
    debug=False,
    strip=False,
    upx=False,
    console=False,
    # icon="app.ico",  # در صورت داشتن آیکون دلخواه این خط را فعال کنید
)
