# -*- mode: python ; coding: utf-8 -*-
from PyInstaller.utils.hooks import collect_all, copy_metadata

datas = [("MainPage.xaml", ".")]
binaries = []
hiddenimports = [
    "analyzer",
    "win32more",
    "win32more.winui3",
    "win32more.Microsoft.UI.Xaml",
    "win32more.Microsoft.UI.Xaml.Controls",
    "win32more.Microsoft.UI.Xaml.Markup",
    "win32more.Microsoft.UI.Xaml.Media",
]

w_datas, w_binaries, w_hidden = collect_all("win32more")
datas += w_datas
binaries += w_binaries
hiddenimports += w_hidden

try:
    datas += copy_metadata("win32more")
except Exception:
    pass

a = Analysis(
    ["app_winui3.py"],
    pathex=[],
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
