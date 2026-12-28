import { InputTextFile } from '../types/analyzer';

/** Reads browser File objects using bounded concurrency to avoid RAM spikes on large folders */
export async function readFilesWithQueue(
  files: File[],
  concurrency = 6,
  onProgress?: (done: number, total: number) => void
): Promise<InputTextFile[]> {
  const results: InputTextFile[] = Array.from({ length: files.length });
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
      onProgress?.(completed, files.length);
    }
  });

  await Promise.all(runners);
  return results;
}

export function triggerBlobDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function triggerTextDownload(
  content: string,
  fileName: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: mimeType });
  triggerBlobDownload(blob, fileName);
}
