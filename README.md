# Parallel Text Analyzer

A bilingual (**Persian RTL / English LTR**) parallel text analysis platform built with a **WinUI 3 / Fluent 2** interface, **React 19 + Web Workers**, and a matching **Python 3.15** engine (both CLI and Windows Desktop WebView2 applications).

Designed for fast, completely offline analysis of local text corpora across **8 file formats**, with full parity between the TypeScript browser engine and the Python reference implementation.

---

## Key Features

- **Parallel Processing Architecture**
  - **Python 3.15 (`python_app/analyzer.py`)**: Uses `concurrent.futures.ThreadPoolExecutor` with adaptive worker selection, typed `dataclasses`, `collections.Counter`, and a generic PEP 695 timing decorator (`measure_time[T]`).
  - **Web & Desktop UI (`src/`)**: Dispatches file analysis and export serialization to dedicated ES-module Web Workers (`analyzer.worker.ts`, `export.worker.ts`) with smart worker scaling based on workload size and CPU core count.
- **8 Supported File Formats**: `.txt`, `.json`, `.trs`, `.md`, `.srt`, `.vtt`, `.log`, and `.csv`.
- **Rich Text & NLP Metrics**:
  - Line, word, character, unique word, UTF-8 byte size, reading/processing time, and top word frequencies.
  - Lexical diversity metrics (**Type-Token Ratio** and corpus-wide frequency distribution).
  - Persian text normalization (Arabic/Persian character unification `ي/ى → ی`, `ك → ک`, Eastern digits → Western digits, ZWNJ preservation, and Persian punctuation stripping).
  - Configurable stop-word filtering (built-in Persian/English stop words + custom user stop-word list), minimum word length, and optional JSON key indexing.
  - **Transcriber (`.trs`) XML parsing**: Extracts speaker names, turn counts, and total duration with XML entity decoding.
- **Bilingual WinUI 3 / Fluent 2 Interface**:
  - Instant **FA (RTL) ↔ EN (LTR)** language switching persisted in `localStorage`, with language-appropriate typography (`Vazirmatn`/`Lalezar` for Persian, `Segoe UI Variable`/system sans for English, `JetBrains Mono` for code/metrics).
  - Dark & light **Mica / Acrylic** blurred surfaces, flat 2D controls, virtualized results grid (`@tanstack/react-virtual`), interactive format/word filters, **Regex search** (`Ctrl+K` / `Cmd+K`), direct text paste modal, and per-file detail inspector.
- **Export & Persistence**:
  - Export full reports, filtered subsets, or individual files as **JSON**, **CSV** (with UTF-8 BOM for Excel), **Global Words CSV**, and **Markdown**.
  - Copy JSON or Markdown reports directly to the clipboard.
  - Local analysis history stored in **IndexedDB** (`historyStore.ts`).
- **Offline-First PWA & Windows Packaging**:
  - Installable Progressive Web App (`vite-plugin-pwa` + Workbox) with bundled offline fonts and custom icon assets.
  - Native Windows desktop executable (`ParallelTextAnalyzer.exe`) powered by **Microsoft Edge WebView2** (`pywebview`) and native file/folder dialogs.
  - Standalone console executable (`TextAnalyzerCLI.exe`) with UTF-8, `arabic-reshaper`, and `python-bidi` RTL terminal shaping.

---

## Supported File Formats

| Extension | Handling |
| :--- | :--- |
| `.txt`, `.md`, `.log` | Plain text / Markdown / log line & word analysis |
| `.json` | Recursive string extraction from values (optionally includes object keys) |
| `.trs` | Transcriber XML parsing with speaker turns, durations, and entity decoding |
| `.srt`, `.vtt` | Subtitle cue extraction excluding timestamps and sequence numbers |
| `.csv` | Cell text extraction for corpus statistics |

---

## Project Structure

```text
.
├── src/
│   ├── App.tsx                       # App shell, title bar, theme & FA/EN switcher
│   ├── i18n.ts                       # Bilingual dictionary (FA/RTL & EN/LTR)
│   ├── index.css                     # Tailwind v4 theme, Mica/Acrylic surfaces & flat 2D buttons
│   ├── main.tsx                      # Entry point, offline fonts & PWA registration
│   ├── components/
│   │   ├── AnalyzerView.tsx          # Main analyzer workspace, command bar & exports
│   │   ├── AnalyticsInsightsRow.tsx  # Format distribution & global top words insights
│   │   ├── FileDetailPanel.tsx       # Raw/readable preview, TRS speaker stats & exports
│   │   ├── ErrorBoundary.tsx         # Runtime error boundary
│   │   ├── PWAControls.tsx           # Install prompt & offline status banner
│   │   ├── ToastHost.tsx             # Toast notification host
│   │   ├── WinUISelect.tsx           # Fluent 2 acrylic dropdown selector
│   │   └── analyzer/
│   │       ├── AnalysisFiltersBar.tsx
│   │       ├── HistoryDrawer.tsx
│   │       ├── KpiSummaryRow.tsx
│   │       ├── PasteTextModal.tsx
│   │       └── ResultsDataGrid.tsx   # Virtualized sortable table with Regex search
│   ├── data/sampleFiles.ts           # Built-in sample corpus (7 files across formats)
│   ├── hooks/useParallelAnalyzer.ts  # State orchestration, history & worker lifecycle
│   ├── types/                        # Shared TypeScript interfaces & WebView2 bridge types
│   └── utils/
│       ├── analyzerCore.ts           # Pure text extraction, normalization & NLP metrics
│       ├── analyzer.worker.ts        # Background parallel analysis Web Worker
│       ├── export.worker.ts          # Background report serialization Web Worker
│       ├── parallelAnalyzer.ts       # Worker pool scheduler & saved options
│       ├── reportSerializers.ts      # JSON, CSV, Words CSV & Markdown serializers
│       ├── historyStore.ts           # IndexedDB persistence
│       ├── fileIo.ts                 # File size formatting & download helpers
│       └── __tests__/                # Vitest unit tests (core, i18n, serializers)
├── python_app/
│   ├── analyzer.py                   # Python 3.15 parallel analysis core
│   ├── main_cli.py                   # Console CLI with Persian RTL/BiDi shaping
│   ├── app_winui3.py                 # WebView2 desktop wrapper with native dialogs
│   ├── test_analyzer.py              # pytest parity suite
│   ├── ParallelTextAnalyzer.spec     # PyInstaller desktop build spec
│   ├── build_exe.bat                 # Windows desktop .exe build script
│   ├── build_cli_exe.bat             # Windows CLI .exe build script
│   ├── build_package.ps1             # Combined PowerShell packaging script
│   ├── pyproject.toml                # Project metadata, Ruff & pytest config
│   ├── requirements.txt              # Python dependencies
│   ├── app.ico                       # Multi-resolution Windows icon
│   └── README.md                     # Persian desktop/CLI guide
├── e2e/analyzer.spec.ts              # Playwright E2E, mobile RTL & i18n tests
├── public/                           # App icon, PWA icons & security headers
└── .github/workflows/ci.yml          # CI pipeline (web, E2E, Python 3.15, Windows EXE)
```

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Web Frontend** | React 19, TypeScript 7 (strict), Vite 8, Tailwind CSS v4, Lucide Icons, `@tanstack/react-virtual` |
| **Offline & Fonts** | `vite-plugin-pwa`, Workbox, `@fontsource/vazirmatn`, `@fontsource/lalezar`, `@fontsource/jetbrains-mono` |
| **Python Engine** | Python 3.15 (`concurrent.futures`, `dataclasses`, `collections.Counter`), `pywebview`, `arabic-reshaper`, `python-bidi` |
| **Quality & CI** | Vitest, Playwright, Oxlint, ESLint, Prettier, Ruff, pytest, GitHub Actions |

---

## Quick Start

No environment variables or external API keys are required — all processing runs locally.

### 1. Web Application

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser. To create a production build:

```bash
npm run build
npm run preview
```

### 2. Python CLI (`python_app/main_cli.py`)

Requires **Python 3.15+**.

```bash
cd python_app
pip install -r requirements.txt
python main_cli.py
```

Pass a folder directly or disable BiDi reshaping for terminals with native RTL support:

```bash
python main_cli.py "/path/to/folder"
python main_cli.py --raw "/path/to/folder"
```

### 3. Windows Desktop App (`python_app/app_winui3.py`)

1. Build the web bundle from the repository root:
   ```bash
   npm install
   npm run build
   ```
2. Run the WebView2 desktop wrapper:
   ```bash
   cd python_app
   pip install -r requirements.txt
   python app_winui3.py
   ```

> **Note:** Microsoft Edge WebView2 Runtime is pre-installed on Windows 11 and updated Windows 10 systems. Startup diagnostics are written to `ParallelTextAnalyzer_error.log` if an error occurs.

### 4. Building Windows Executables (`.exe`)

Inside `python_app/`:

- **Desktop App:** run `build_exe.bat` → outputs `python_app/dist/ParallelTextAnalyzer.exe`
- **CLI App:** run `build_cli_exe.bat` → outputs `python_app/dist/TextAnalyzerCLI.exe`
- **PowerShell:** run `build_package.ps1`

Automated Windows `.exe` builds are also configured in `.github/workflows/ci.yml`.

---

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Ctrl + K` / `Cmd + K` | Focus and select the table search box |
| `Escape` | Close open modals, expanded preview, or dropdowns |

---

## Quality Checks & Testing

### Web & TypeScript

```bash
npm run lint           # TypeScript type-checking (tsc --noEmit)
npm run lint:code      # Oxlint static analysis
npm run eslint         # ESLint config check
npm run format:check   # Prettier formatting check
npm test               # Vitest unit tests
npm run test:e2e       # Playwright E2E, mobile RTL & i18n tests
npm run build          # Production build + PWA generation
```

### Python 3.15

```bash
cd python_app
pip install ruff pytest
ruff check .
pytest -v
```

---

## Academic / Presentation Notes

This project demonstrates several core software engineering concepts in a cohesive, runnable application:

1. **Data-parallel processing** with `ThreadPoolExecutor` (Python) and Web Workers (browser), including dynamic worker pool sizing.
2. **Typed data modeling & decorators** using Python 3.15 PEP 695 generics (`measure_time[T]`) and `@dataclass`.
3. **Cross-runtime parity**: Identical normalization, tokenization, `.trs` XML parsing, and output schemas verified by parallel `vitest` and `pytest` suites.
4. **Accessible bilingual UX**: Full RTL/LTR mirroring, keyboard navigation, and zero-dependency offline execution.
5. **Automated CI/CD**: Lint, type-check, unit tests, Playwright E2E tests, and Windows binary packaging via GitHub Actions.
