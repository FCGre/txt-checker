import { InputTextFile } from '../types/analyzer';

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(mb >= 100 ? 0 : 2)} MB`;
}

/** Reads browser File objects using bounded concurrency with byte-level progress tracking */
export async function readFilesWithQueue(
  files: File[],
  concurrency = 6,
  onProgress?: (
    done: number,
    total: number,
    loadedBytes: number,
    totalBytes: number
  ) => void
): Promise<InputTextFile[]> {
  const results: InputTextFile[] = Array.from({ length: files.length });
  const totalBytes = files.reduce((sum, f) => sum + f.size, 0);
  let loadedBytes = 0;
  let nextIndex = 0;
  let completed = 0;

  const workerCount = Math.max(1, Math.min(concurrency, files.length));
  const runners = Array.from({ length: workerCount }, async () => {
    while (nextIndex < files.length) {
      const idx = nextIndex++;
      const file = files[idx];
      const content = await file.text();
      const relativePath =
        (file as File & { webkitRelativePath?: string }).webkitRelativePath ||
        file.name;
      results[idx] = {
        name: file.name,
        relativePath,
        content,
      };
      completed++;
      loadedBytes += file.size;
      onProgress?.(completed, files.length, loadedBytes, totalBytes);
    }
  });

  await Promise.all(runners);
  return results;
}

export function triggerBlobDownload(blob: Blob, fileName: string): void {
  const nativeSave = window.pywebview?.api?.save_text_file;
  if (nativeSave) {
    void blob
      .arrayBuffer()
      .then((buf) => {
        const content = new TextDecoder('utf-8', { ignoreBOM: true }).decode(
          buf
        );
        return nativeSave(fileName, content);
      })
      .catch(() => {});
    return;
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function triggerTextDownload(
  content: string,
  fileName: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: mimeType });
  triggerBlobDownload(blob, fileName);
}
