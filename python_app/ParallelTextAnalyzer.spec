# -*- mode: python ; coding: utf-8 -*-
from PyInstaller.utils.hooks import collect_all

datas = [("MainPage.xaml", ".")]
binaries = []
hiddenimports = []

w_datas, w_binaries, w_hidden = collect_all("win32more")
datas += w_datas
binaries += w_binaries
hiddenimports += w_hidden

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
    upx=True,
    console=False,
    # icon="app.ico",  # در صورت داشتن آیکون دلخواه این خط را فعال کنید
)
