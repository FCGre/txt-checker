@echo off
chcp 65001 >nul
echo ================================================
echo   Building TextAnalyzerCLI.exe (Console Edition)
echo ================================================

where python >nul 2>&1
if errorlevel 1 (
    echo [Error] Python 3.15+ is not installed or not in PATH.
    pause
    exit /b 1
)

if not exist ".venv" (
    echo [1/3] Creating virtual environment...
    python -m venv .venv
)

call .venv\Scripts\activate.bat

echo [2/3] Installing CLI dependencies...
python -m pip install --upgrade pip
pip install "arabic-reshaper>=3.0.0" "python-bidi>=0.6.0" "pyinstaller>=6.10"

echo [3/3] Packaging CLI executable with PyInstaller...
pyinstaller ^
    --noconfirm ^
    --clean ^
    --onefile ^
    --console ^
    --noupx ^
    --name "TextAnalyzerCLI" ^
    --icon app.ico ^
    --hidden-import analyzer ^
    --collect-all arabic_reshaper ^
    --collect-all bidi ^
    main_cli.py

echo.
if exist "dist\TextAnalyzerCLI.exe" (
    echo [Done] Output: dist\TextAnalyzerCLI.exe
) else (
    echo [Error] Build failed. Check the messages above.
)
pause
