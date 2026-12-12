import React, { useState, useEffect } from 'react';
import { ExportArchiveItem, ChurchConfig } from '../types';
import { StorageService } from '../services/storage';
import { FileStorageService } from '../services/fileStorageService';
import { formatDate } from '../lib/formatters';
import {
  X,
  Folder,
  FolderOpen,
  Download,
  Trash2,
  FileText,
  FileSpreadsheet,
  FileCode,
  Printer,
  HardDrive,
  CheckCircle2,
  AlertCircle,
  Search,
  RefreshCw,
  FolderPlus,
  ExternalLink,
  Sparkles
} from 'lucide-react';

interface DeviceStorageFolderModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: ChurchConfig;
  onOpenExport?: () => void;
  onOpenImport?: () => void;
}

export const DeviceStorageFolderModal: React.FC<DeviceStorageFolderModalProps> = ({
  isOpen,
  onClose,
  config,
  onOpenExport,
  onOpenImport,
}) => {
  const [archives, setArchives] = useState<ExportArchiveItem[]>(() => StorageService.getExportArchives());
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFormat, setSelectedFormat] = useState<string>('all');
  const [nativeDirectoryName, setNativeDirectoryName] = useState<string | null>(() => {
    return localStorage.getItem('ges_connected_native_folder_name') || null;
  });
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    const handleUpdate = () => reloadArchives();
    window.addEventListener('ges-storage-archives-updated', handleUpdate);
    return () => window.removeEventListener('ges-storage-archives-updated', handleUpdate);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const reloadArchives = () => {
    setArchives(StorageService.getExportArchives());
  };

  const handleDelete = (id: string) => {
    if (confirm('Voulez-vous supprimer ce fichier du dossier de stockage ?')) {
      StorageService.deleteExportArchive(id);
      reloadArchives();
    }
  };

  const handleClearAll = () => {
    if (confirm('Attention : Voulez-vous vider tous les fichiers du dossier de stockage ?')) {
      StorageService.clearExportArchives();
      reloadArchives();
    }
  };

  // Re-download archived file if snippet is present
  const handleRedownload = (item: ExportArchiveItem) => {
    if (!item.contentSnippet) {
      alert(`Fichier « ${item.fileName} » : Téléchargement initial déjà effectué dans votre dossier de téléchargements.`);
      return;
    }

    let mimeType = 'text/plain;charset=utf-8;';
    if (item.format === 'csv') mimeType = 'text/csv;charset=utf-8;';
    else if (item.format === 'json') mimeType = 'application/json;charset=utf-8;';
    else if (item.format === 'word') mimeType = 'application/msword;charset=utf-8;';

    const blob = new Blob([item.contentSnippet], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = item.fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setFeedback(`Fichier « ${item.fileName} » téléchargé de nouveau.`);
    setTimeout(() => setFeedback(null), 3000);
  };

  // Connect native directory via File System Access API
  const handleConnectNativeFolder = async () => {
    try {
      if ('showDirectoryPicker' in window) {
        const dirHandle = await (window as any).showDirectoryPicker({
          id: 'ges_e_pro_folder',
          mode: 'readwrite',
        });
        if (dirHandle && dirHandle.name) {
          setNativeDirectoryName(dirHandle.name);
          localStorage.setItem('ges_connected_native_folder_name', dirHandle.name);
          setFeedback(`Dossier physique « ${dirHandle.name} » connecté avec succès sur l'appareil !`);
          setTimeout(() => setFeedback(null), 4000);
        }
      } else {
        alert('Votre navigateur utilise le dossier de stockage local sécurisé de l\'appareil (Téléchargements / Documents). Tous vos exports sont enregistrés et archivés ici.');
      }
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        console.warn('Directory picker error:', err);
      }
    }
  };

  const getFormatBadge = (fmt: string) => {
    switch (fmt) {
      case 'csv':
        return { label: 'Tableur CSV', icon: FileSpreadsheet, color: 'text-emerald-700 bg-emerald-50 border-emerald-200' };
      case 'json':
        return { label: 'JSON Universel', icon: FileCode, color: 'text-blue-700 bg-blue-50 border-blue-200' };
      case 'word':
        return { label: 'Document Word', icon: FileText, color: 'text-indigo-700 bg-indigo-50 border-indigo-200' };
      case 'pdf':
        return { label: 'Rapport PDF A4', icon: Printer, color: 'text-rose-700 bg-rose-50 border-rose-200' };
      default:
        return { label: fmt.toUpperCase(), icon: FileText, color: 'text-slate-700 bg-slate-50 border-slate-200' };
    }
  };

  const filtered = archives.filter((a) => {
    const matchSearch =
      a.fileName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchFormat = selectedFormat === 'all' || a.format === selectedFormat;
    return matchSearch && matchFormat;
  });

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in overflow-y-auto"
      onClick={onClose}
    >
      <div 
        className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-3xl overflow-hidden flex flex-col max-h-[92vh] my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white flex flex-wrap items-center justify-between gap-3 border-b border-slate-700 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
              <FolderOpen className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-base font-bold text-white">Dossier de Stockage de l'Appareil</h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-slate-950">
                  {archives.length} fichier{archives.length > 1 ? 's' : ''}
                </span>
              </div>
              <p className="text-xs text-slate-300 truncate">
                Emplacement centralisé pour retrouver facilement tous vos exports (CSV, Word, PDF, JSON)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onOpenExport && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenExport();
                }}
                className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Nouvel Export</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Body (Banner + Search + Files List) */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3">
          {/* Folder Location Banner */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 shadow-xs">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                <HardDrive className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-slate-900">Emplacement sur cet appareil :</span>
                  <span className="px-2 py-0.5 rounded-md text-[11px] font-mono bg-white text-slate-700 border border-slate-300 break-all">
                    {nativeDirectoryName ? `📁 ${nativeDirectoryName}` : '📁 Dossier Téléchargements / Documents GES-E-PRO'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Tous les fichiers exportés sont conservés dans cette archive pour être téléchargés à tout instant sans connexion.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleConnectNativeFolder}
              className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold shrink-0 flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Choisir ou synchroniser un dossier physique spécifique sur l'ordinateur ou le téléphone"
            >
              <FolderPlus className="w-4 h-4 text-amber-600" />
              <span>{nativeDirectoryName ? 'Changer de dossier' : 'Choisir un dossier'}</span>
            </button>
          </div>

          {/* Feedback message */}
          {feedback && (
            <div className="px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{feedback}</span>
            </div>
          )}

          {/* Search & Filter Bar */}
          <div className="p-3 rounded-2xl bg-white border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-2">
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Rechercher un fichier..."
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:outline-hidden focus:border-amber-500"
              />
            </div>

            <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto">
              {['all', 'csv', 'word', 'pdf', 'json'].map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setSelectedFormat(fmt)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                    selectedFormat === fmt
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {fmt === 'all' ? 'Tous' : fmt.toUpperCase()}
                </button>
              ))}

              {archives.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearAll}
                  title="Vider l'historique"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer ml-auto"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Files List */}
          {filtered.length === 0 ? (
            <div className="p-10 text-center rounded-2xl border-2 border-dashed border-slate-200">
              <Folder className="w-12 h-12 text-slate-300 mx-auto mb-2" />
              <h4 className="text-sm font-bold text-slate-700">Aucun fichier dans le dossier de stockage</h4>
              <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1 mb-4">
                {searchTerm
                  ? 'Aucun export ne correspond à votre recherche.'
                  : 'Dès que vous effectuez un export (CSV, Word, PDF ou JSON), il apparaîtra ici pour un accès rapide.'}
              </p>
              {onOpenExport && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenExport();
                  }}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs inline-flex items-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Exporter un fichier maintenant</span>
                </button>
              )}
            </div>
          ) : (
            filtered.map((item) => {
              const badge = getFormatBadge(item.format);
              const BadgeIcon = badge.icon;

              return (
                <div
                  key={item.id}
                  className="p-3.5 rounded-2xl bg-white border border-slate-200 hover:border-slate-300 shadow-xs flex items-center justify-between gap-3 transition-all"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${badge.color}`}>
                      <BadgeIcon className="w-5 h-5" />
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-xs font-bold text-slate-900 truncate max-w-xs sm:max-w-md" title={item.fileName}>
                          {item.fileName}
                        </h4>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${badge.color}`}>
                          {badge.label}
                        </span>
                        <span className="text-[10px] text-slate-400 font-medium">
                          {item.fileSize}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 text-[11px] text-slate-500 mt-0.5">
                        <span>{formatDate(item.date.slice(0, 10))} à {new Date(item.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        <span>•</span>
                        <span>{item.description}</span>
                        {item.recordCount > 0 && (
                          <>
                            <span>•</span>
                            <span className="font-semibold text-slate-700">{item.recordCount} fiches</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleRedownload(item)}
                      title="Télécharger à nouveau ce fichier"
                      className="p-2 rounded-xl bg-slate-100 hover:bg-amber-100 text-slate-700 hover:text-amber-800 transition-colors cursor-pointer flex items-center gap-1"
                    >
                      <Download className="w-4 h-4" />
                      <span className="text-xs font-bold">Récupérer</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      title="Supprimer du dossier"
                      className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-2 shrink-0">
          <span>
            {archives.length} document(s) archivé(s) dans le stockage local de l'appareil
          </span>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-colors cursor-pointer"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};
