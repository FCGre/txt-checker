@echo off
chcp 65001 >nul
echo ================================================
echo   Building ParallelTextAnalyzer.exe (WinUI 3)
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

echo [2/3] Installing dependencies...
python -m pip install --upgrade pip
pip install -r requirements.txt

echo [3/3] Packaging Windows executable with PyInstaller...
pyinstaller --noconfirm --clean ParallelTextAnalyzer.spec

echo.
if exist "dist\ParallelTextAnalyzer.exe" (
    echo [Done] Output: dist\ParallelTextAnalyzer.exe
    echo [Note] Make sure Microsoft Windows App Runtime is installed on the target PC:
    echo        winget install Microsoft.WindowsAppRuntime.1.8
) else (
    echo [Error] Build failed. Check the messages above.
)
pause
