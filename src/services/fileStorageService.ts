import { StorageService } from './storage';
import { ExportArchiveItem } from '../types';

export interface DownloadArchiveOptions {
  fileName: string;
  content: string | Blob;
  format: 'excel' | 'csv' | 'word' | 'pdf' | 'json' | string;
  description: string;
  mimeType?: string;
  recordCount?: number;
}

export const FileStorageService = {
  /**
   * Downloads a file to user device storage (Downloads or selected folder)
   * AND automatically records it in the application's internal Storage Box ("Boîte de Stockage").
   */
  async downloadAndArchive(options: DownloadArchiveOptions): Promise<void> {
    const { fileName, content, format, description, mimeType, recordCount } = options;

    let blob: Blob;
    let snippet = '';

    if (typeof content === 'string') {
      snippet = content.slice(0, 100000); // store up to 100KB snippet for instant preview/redownload
      let type = mimeType || 'text/plain;charset=utf-8;';
      if (format === 'csv') type = 'text/csv;charset=utf-8;';
      else if (format === 'excel') type = 'application/vnd.ms-excel;charset=utf-8;';
      else if (format === 'word') type = 'application/msword;charset=utf-8;';
      else if (format === 'json') type = 'application/json;charset=utf-8;';
      else if (format === 'pdf') type = 'application/pdf;charset=utf-8;';
      blob = new Blob([content], { type });
    } else {
      blob = content;
    }

    // 1. Device Download via anchor
    try {
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      setTimeout(() => {
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }, 500);
    } catch (e) {
      console.error('File download error:', e);
    }

    // 2. Format human-readable file size
    const sizeInBytes = blob.size || (typeof content === 'string' ? content.length : 0);
    let fileSize = '1 Ko';
    if (sizeInBytes >= 1024 * 1024) {
      fileSize = `${(sizeInBytes / (1024 * 1024)).toFixed(1)} Mo`;
    } else if (sizeInBytes > 0) {
      fileSize = `${Math.max(1, Math.round(sizeInBytes / 1024))} Ko`;
    }

    // 3. Record in Application Storage Box (StorageService archives)
    try {
      StorageService.recordExportArchive({
        fileName,
        format: (format === 'excel' ? 'csv' : format) as any,
        fileSize,
        recordCount: recordCount || 1,
        description: description || `Fichier téléchargé : ${fileName}`,
        contentSnippet: snippet,
      });
      window.dispatchEvent(new CustomEvent('ges-storage-archives-updated'));
    } catch (err) {
      console.warn('Failed to record file in storage box:', err);
    }
  },

  /**
   * Records an imported file (or external document) into the Storage Box.
   */
  archiveImportedFile(options: {
    fileName: string;
    format: string;
    description: string;
    fileSize?: string;
    recordCount?: number;
    contentSnippet?: string;
  }): void {
    try {
      StorageService.recordExportArchive({
        fileName: options.fileName,
        format: options.format as any,
        fileSize: options.fileSize || 'Fichier importé',
        recordCount: options.recordCount || 1,
        description: options.description || `Fichier importé dans l'application : ${options.fileName}`,
        contentSnippet: options.contentSnippet || '',
      });
      window.dispatchEvent(new CustomEvent('ges-storage-archives-updated'));
    } catch (err) {
      console.warn('Failed to archive imported file:', err);
    }
  },

  /**
   * Triggers device directory connection via File System Access API
   */
  async requestDeviceFolderAccess(): Promise<string | null> {
    if (typeof window !== 'undefined' && 'showDirectoryPicker' in window) {
      try {
        const dirHandle = await (window as any).showDirectoryPicker({
          id: 'ges_e_pro_device_folder',
          mode: 'readwrite',
        });
        if (dirHandle && dirHandle.name) {
          localStorage.setItem('ges_connected_native_folder_name', dirHandle.name);
          return dirHandle.name;
        }
      } catch (err: any) {
        if (err.name !== 'AbortError') {
          console.warn('Directory Picker error:', err);
        }
      }
    }
    return null;
  }
};
