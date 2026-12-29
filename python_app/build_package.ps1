param(
    [ValidateSet("winui3", "desktop", "cli", "all")]
    [string]$Target = "all"
)

$ErrorActionPreference = "Stop"

Write-Host "Python version:" (python --version) -ForegroundColor Cyan

if ($Target -eq "winui3" -or $Target -eq "desktop" -or $Target -eq "all") {
    if (Get-Command npm -ErrorAction SilentlyContinue) {
        Write-Host "Building fresh web UI bundle..." -ForegroundColor Cyan
        Push-Location ..
        if (Test-Path "package-lock.json") {
            npm ci
        } else {
            npm install --no-audit --no-fund
        }
        npm run build
        Pop-Location
    } elseif (-not (Test-Path "..\dist\index.html")) {
        throw "..\dist\index.html not found and npm is not installed."
    } else {
        Write-Host "npm not found; reusing existing ..\dist bundle." -ForegroundColor Yellow
    }
}

if (-not (Test-Path ".venv")) {
    python -m venv .venv
}

& .\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip | Out-Null
pip install -r requirements.txt

if ($Target -eq "winui3" -or $Target -eq "desktop" -or $Target -eq "all") {
    Write-Host "Building desktop executable..." -ForegroundColor Green
    pyinstaller --noconfirm --clean ParallelTextAnalyzer.spec
}

if ($Target -eq "cli" -or $Target -eq "all") {
    Write-Host "Building Console executable..." -ForegroundColor Green
    pyinstaller --noconfirm --clean --onefile --console --noupx `
        --name "TextAnalyzerCLI" `
        --icon app.ico `
        --hidden-import analyzer `
        --collect-all arabic_reshaper `
        --collect-all bidi `
        main_cli.py
}

Write-Host "Generated executables:" -ForegroundColor Cyan
Get-ChildItem -Path "dist" -Filter "*.exe" | Select-Object Name, Length, FullName
