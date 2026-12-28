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

python -m pip install --upgrade pyinstaller

pyinstaller ^
    --noconfirm ^
    --clean ^
    --onefile ^
    --console ^
    --name "TextAnalyzerCLI" ^
    main_cli.py

echo.
if exist "dist\TextAnalyzerCLI.exe" (
    echo [Done] Output: dist\TextAnalyzerCLI.exe
) else (
    echo [Error] Build failed. Check the messages above.
)
pause
