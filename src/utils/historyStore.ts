import { AnalysisReport } from '../types/analyzer';

export interface HistoryEntry {
  id: string;
  savedAt: string;
  folderPath: string;
  totalFiles: number;
  totalLines: number;
  totalWords: number;
  executionTimeMs: number;
  maxWorkers: number;
  report: AnalysisReport;
}

const DB_NAME = 'parallel_text_analyzer_db';
const DB_VERSION = 1;
const STORE_NAME = 'analysis_history';
const MAX_HISTORY_ITEMS = 12;

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('savedAt', 'savedAt', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function listHistoryEntries(): Promise<HistoryEntry[]> {
  if (!hasIndexedDb()) return [];
  try {
    const db = await openDatabase();
    return await new Promise<HistoryEntry[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = (req.result as HistoryEntry[]) ?? [];
        items.sort((a, b) => b.savedAt.localeCompare(a.savedAt));
        resolve(items);
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
      tx.onabort = () => {
        db.close();
        reject(tx.error);
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
      tx.oncomplete = () => db.close();
    });
  } catch {
    return [];
  }
}

export async function saveHistoryEntry(
  report: AnalysisReport
): Promise<HistoryEntry | null> {
  if (!hasIndexedDb() || report.files.length === 0) return null;
  try {
    const entry: HistoryEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      savedAt: report.generated_at || new Date().toISOString(),
      folderPath: report.folder_path,
      totalFiles: report.total_files,
      totalLines: report.total_lines,
      totalWords: report.total_words,
      executionTimeMs: report.execution_time_ms,
      maxWorkers: report.max_workers,
      report,
    };

    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(entry);

      const allReq = store.getAll();
      allReq.onsuccess = () => {
        const items = (allReq.result as HistoryEntry[]) ?? [];
        if (items.length > MAX_HISTORY_ITEMS) {
          items.sort((a, b) => b.savedAt.localeCompare(a.savedAt));
          for (const stale of items.slice(MAX_HISTORY_ITEMS)) {
            store.delete(stale.id);
          }
        }
      };

      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onabort = () => {
        db.close();
        reject(tx.error);
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });

    return entry;
  } catch {
    return null;
  }
}

export async function deleteHistoryEntry(id: string): Promise<void> {
  if (!hasIndexedDb()) return;
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onabort = () => {
        db.close();
        reject(tx.error);
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
}

export async function clearAllHistory(): Promise<void> {
  if (!hasIndexedDb()) return;
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onabort = () => {
        db.close();
        reject(tx.error);
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    // Ignore storage errors gracefully
  }
}
