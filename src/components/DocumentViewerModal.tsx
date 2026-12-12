import React, { useEffect, useState } from 'react';
import { CourseDocument, TrainingProgram } from '../types';
import { 
  X, 
  Download, 
  Printer, 
  Calendar, 
  BookOpen, 
  FileText, 
  ExternalLink, 
  Clock, 
  User, 
  Sparkles,
  Share2
} from 'lucide-react';
import { 
  downloadCourseDocument, 
  formatFileSize, 
  getDocumentBlob,
  generatePdfDocumentContent,
  generateWordDocumentContent
} from '../services/documentStorage';

interface DocumentViewerModalProps {
  isOpen: boolean;
  document: CourseDocument | null;
  program: TrainingProgram | null;
  onClose: () => void;
}

export const DocumentViewerModal: React.FC<DocumentViewerModalProps> = ({
  isOpen,
  document: doc,
  program,
  onClose,
}) => {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [downloadSuccess, setDownloadSuccess] = useState<boolean>(false);

  useEffect(() => {
    let active = true;

    async function loadData() {
      if (!doc) return;
      setIsLoading(true);

      let data = doc.fileData;
      if (!data) {
        data = (await getDocumentBlob(doc.id)) || undefined;
      }

      if (!data) {
        // Fallback generate content for demo files
        if (doc.fileType === 'docx' || doc.fileType === 'doc') {
          const wordHtml = generateWordDocumentContent(
            doc.title,
            doc.type,
            program?.title || 'Formation GES-E-PRO',
            doc.description,
            doc.dueDate
          );
          data = `data:text/html;charset=utf-8,${encodeURIComponent(wordHtml)}`;
        } else {
          const pdfHtml = generatePdfDocumentContent(
            doc.title,
            doc.type,
            program?.title || 'Formation GES-E-PRO',
            doc.description,
            doc.dueDate
          );
          data = `data:text/html;charset=utf-8,${encodeURIComponent(pdfHtml)}`;
        }
      }

      if (active) {
        setBlobUrl(data);
        setIsLoading(false);
      }
    }

    if (isOpen && doc) {
      loadData();
    } else {
      setBlobUrl(null);
    }

    return () => {
      active = false;
    };
  }, [isOpen, doc, program]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !doc) return null;

  const handleDownload = async () => {
    if (!doc) return;
    await downloadCourseDocument(doc, program?.title);
    setDownloadSuccess(true);
    setTimeout(() => setDownloadSuccess(false), 3000);
  };

  const handlePrint = () => {
    window.print();
  };

  const isHomework = doc.type === 'devoir' || doc.type === 'exercice' || doc.type === 'examen';

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[70] flex items-center justify-center p-2 sm:p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl max-w-4xl w-full flex flex-col max-h-[92vh] my-auto shadow-2xl border border-slate-200 dark:border-slate-800 animate-in fade-in zoom-in-95 duration-200 overflow-hidden"
      >
        
        {/* Top bar */}
        <div className="px-4 sm:px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs uppercase shrink-0 ${
                doc.fileType === 'pdf'
                  ? 'bg-rose-100 text-rose-700 border border-rose-200'
                  : 'bg-blue-100 text-blue-700 border border-blue-200'
              }`}
            >
              {doc.fileType}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                    isHomework
                      ? 'bg-amber-100 text-amber-900 border border-amber-200'
                      : 'bg-blue-100 text-blue-900 border border-blue-200'
                  }`}
                >
                  {doc.type === 'devoir' ? 'Devoir à Rendre' : doc.type === 'examen' ? 'Examen Final' : 'Support de Cours'}
                </span>
                <span className="text-[11px] text-slate-400 font-mono">
                  {formatFileSize(doc.fileSize)}
                </span>
              </div>
              <h2 className="text-sm font-bold text-slate-900 truncate mt-0.5">
                {doc.title}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleDownload}
              className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors shadow-xs"
              title="Télécharger sur votre appareil"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{downloadSuccess ? 'Téléchargé !' : 'Télécharger'}</span>
            </button>

            <button
              onClick={handlePrint}
              className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-200 transition-colors flex items-center justify-center cursor-pointer"
              title="Imprimer"
            >
              <Printer className="w-4 h-4" />
            </button>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Preview Viewport (includes Metadata Banner so small screens keep full document scroll space) */}
        <div className="flex-1 min-h-0 overflow-y-auto bg-slate-100 p-3 sm:p-6 flex flex-col items-center justify-start gap-3">
          {/* Metadata Banner */}
          <div className="w-full max-w-3xl px-4 py-2.5 bg-white rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 shrink-0">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-amber-600" />
                <span className="font-semibold text-slate-800">{program?.title || 'Formation GES-E-PRO'}</span>
              </div>

              {doc.dueDate && (
                <div className="flex items-center gap-1.5 bg-rose-50 text-rose-700 px-2 py-0.5 rounded-md font-medium border border-rose-200">
                  <Calendar className="w-3.5 h-3.5 text-rose-600" />
                  <span>Date limite : {doc.dueDate}</span>
                </div>
              )}

              {doc.authorOrInstructor && (
                <div className="flex items-center gap-1 text-slate-500">
                  <User className="w-3.5 h-3.5" />
                  <span>{doc.authorOrInstructor}</span>
                </div>
              )}
            </div>

            <div className="text-[11px] text-slate-500">
              Fichier : <span className="font-mono font-medium text-slate-700">{doc.fileName}</span>
            </div>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center p-12 text-xs text-slate-500">
              Chargement du document en cours...
            </div>
          ) : (
            <div className="w-full max-w-3xl bg-white rounded-xl shadow-md border border-slate-200 overflow-hidden flex flex-col min-h-[420px]">
              
              {/* Document notice banner */}
              {doc.description && (
                <div className="p-4 bg-amber-50/70 border-b border-amber-200/80 text-xs text-amber-950">
                  <div className="font-bold mb-0.5 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                    Consignes & Directives :
                  </div>
                  <div className="text-slate-700 leading-relaxed">{doc.description}</div>
                </div>
              )}

              {/* In-app frame or preview container */}
              {blobUrl ? (
                <iframe
                  src={blobUrl}
                  title={doc.title}
                  className="w-full flex-1 border-none min-h-[600px] bg-white"
                />
              ) : (
                <div className="p-12 text-center my-auto">
                  <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                  <h3 className="text-sm font-bold text-slate-800">
                    Aperçu disponible via téléchargement
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                    Ce document ({doc.fileName}) peut être ouvert directement dans Microsoft Word, LibreOffice ou votre lecteur PDF habituel.
                  </p>
                  <button
                    onClick={handleDownload}
                    className="mt-4 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-xs inline-flex items-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    <span>Télécharger le Fichier ({formatFileSize(doc.fileSize)})</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="px-5 py-3 border-t border-slate-100 bg-white flex items-center justify-between text-xs text-slate-500">
          <div>
            Document protégé • Utilisation exclusive pour les étudiants de GES-E-PRO
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleDownload}
              className="text-amber-800 hover:text-amber-900 font-bold underline cursor-pointer"
            >
              Télécharger {doc.fileName}
            </button>
            <button
              onClick={onClose}
              className="px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
            >
              Fermer
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
