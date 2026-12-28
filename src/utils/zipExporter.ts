import { strToU8, zip, type Zippable } from 'fflate';
import { BUILD_SCRIPT_FILES, PYTHON_PROJECT_FILES } from '../data/pythonProject';
import { SAMPLE_TEXT_FILES } from '../data/sampleFiles';
import { AnalysisReport } from '../types/analyzer';
import {
  serializeReportForPythonJson,
  serializeReportToCsv,
} from './parallelAnalyzer';

const GITHUB_WORKFLOW_YML = `name: Build Windows Executables

on:
  push:
    branches: [main, master]
    tags: ['v*']
  workflow_dispatch:

jobs:
  build-windows:
    runs-on: windows-latest
    permissions:
      contents: read
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: '3.15'
          cache: 'pip'
      - name: Build WinUI 3 and CLI executables
        shell: pwsh
        run: |
          python -m pip install --upgrade pip
          pip install -r requirements.txt
          pyinstaller --noconfirm --clean --onefile --noconsole --name "ParallelTextAnalyzer" --add-data "MainPage.xaml;." --collect-all win32more app_winui3.py
          pyinstaller --noconfirm --clean --onefile --console --name "TextAnalyzerCLI" main_cli.py
      - uses: actions/upload-artifact@v4
        with:
          name: ParallelTextAnalyzer-Windows-EXE
          path: dist/*.exe
`;

/**
 * Generates and downloads a real ZIP archive using lightweight fflate compression,
 * containing Python 3.15 + WinUI 3 sources, PyInstaller build scripts, GitHub Actions
 * Windows CI workflow, sample files (.txt, .json, .trs), and current JSON/CSV reports.
 */
export async function downloadCompleteProjectZip(
  currentReport: AnalysisReport | null
): Promise<void> {
  const prefix = 'ParallelTextAnalyzer_WinUI3_Py315/';
  const files: Zippable = {};

  for (const file of PYTHON_PROJECT_FILES) {
    files[`${prefix}${file.fileName}`] = strToU8(file.code);
  }

  for (const script of BUILD_SCRIPT_FILES) {
    files[`${prefix}${script.fileName}`] = strToU8(script.code);
  }

  files[`${prefix}.github/workflows/build-exe.yml`] =
    strToU8(GITHUB_WORKFLOW_YML);

  for (const sample of SAMPLE_TEXT_FILES) {
    const innerPath = sample.relativePath.replace(/^sample_files\//, '');
    files[`${prefix}sample_files/${innerPath}`] = strToU8(sample.content);
  }

  if (currentReport) {
    files[`${prefix}results.json`] = strToU8(
      serializeReportForPythonJson(currentReport, true)
    );
    files[`${prefix}results.csv`] = strToU8(
      serializeReportToCsv(currentReport)
    );
  }

  const zipped = await new Promise<Uint8Array>((resolve, reject) => {
    zip(files, { level: 6 }, (err, data) => {
      if (err) reject(err);
      else resolve(data);
    });
  });

  const blob = new Blob([zipped.slice().buffer], { type: 'application/zip' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'ParallelTextAnalyzer_WinUI3_Py315.zip';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
