import type { InputTextFile } from './analyzer';

export interface DesktopPickResult {
  folderName: string;
  files: InputTextFile[];
  supportedCount: number;
}

export interface DesktopSaveResult {
  saved: boolean;
  cancelled: boolean;
  path?: string;
  error?: string;
}

export interface DesktopBridgeApi {
  set_window_theme?: (isDark: boolean) => Promise<boolean>;
  set_window_title?: (title: string) => Promise<boolean>;
  pick_folder_files?: () => Promise<DesktopPickResult | null>;
  pick_files?: (multiple: boolean) => Promise<DesktopPickResult | null>;
  save_text_file?: (
    defaultName: string,
    content: string
  ) => Promise<DesktopSaveResult>;
}

declare global {
  interface Window {
    pywebview?: {
      api?: DesktopBridgeApi;
    };
  }
}

export {};
