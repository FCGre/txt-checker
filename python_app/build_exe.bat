@echo off
chcp 65001 >nul
echo ================================================
echo   Building ParallelTextAnalyzer.exe (Desktop UI)
echo ================================================

where python >nul 2>&1
if errorlevel 1 (
    echo [Error] Python 3.15+ is not installed or not in PATH.
    pause
    exit /b 1
)

where npm >nul 2>&1
if not errorlevel 1 (
    echo [1/4] Building fresh web UI bundle...
    pushd ..
    if exist "package-lock.json" (
        call npm ci
    ) else (
        call npm install --no-audit --no-fund
    )
    call npm run build
    popd
) else if not exist "..\dist\index.html" (
    echo [Error] ..\dist\index.html not found and npm is not installed.
    pause
    exit /b 1
) else (
    echo [1/4] npm not found; reusing existing ..\dist bundle.
)

if not exist ".venv" (
    echo [2/4] Creating virtual environment...
    python -m venv .venv
)

call .venv\Scripts\activate.bat

echo [3/4] Installing Python dependencies...
python -m pip install --upgrade pip
pip install -r requirements.txt

echo [4/4] Packaging Windows executable with PyInstaller...
pyinstaller --noconfirm --clean ParallelTextAnalyzer.spec

echo.
if exist "dist\ParallelTextAnalyzer.exe" (
    echo [Done] Output: dist\ParallelTextAnalyzer.exe
) else (
    echo [Error] Build failed. Check the messages above.
)
pause
