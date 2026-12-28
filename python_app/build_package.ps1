param(
    [ValidateSet("winui3", "cli", "all")]
    [string]$Target = "winui3"
)

$ErrorActionPreference = "Stop"

Write-Host "Python version:" (python --version) -ForegroundColor Cyan

if (-not (Test-Path ".venv")) {
    python -m venv .venv
}

& .\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip | Out-Null
pip install -r requirements.txt

if ($Target -eq "winui3" -or $Target -eq "all") {
    Write-Host "Building WinUI 3 executable..." -ForegroundColor Green
    pyinstaller --noconfirm --clean --onefile --noconsole `
        --name "ParallelTextAnalyzer" `
        --add-data "MainPage.xaml;." `
        --collect-all win32more `
        app_winui3.py
}

if ($Target -eq "cli" -or $Target -eq "all") {
    Write-Host "Building Console executable..." -ForegroundColor Green
    pyinstaller --noconfirm --clean --onefile --console `
        --name "TextAnalyzerCLI" `
        main_cli.py
}

Write-Host "Generated executables:" -ForegroundColor Cyan
Get-ChildItem -Path "dist" -Filter "*.exe" | Select-Object Name, Length, FullName
