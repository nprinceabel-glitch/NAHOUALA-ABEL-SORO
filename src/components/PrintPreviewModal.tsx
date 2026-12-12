import React, { useState } from 'react';
import { ChurchConfig } from '../types';
import { 
  X, 
  Printer, 
  Download, 
  ZoomIn, 
  ZoomOut, 
  Maximize2, 
  ShieldCheck, 
  Cross,
  PenTool
} from 'lucide-react';
import { SignatureQuickModal } from './SignatureQuickModal';
import { SignatureService } from '../services/signatureService';

interface PrintPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  config: ChurchConfig;
  children: React.ReactNode;
  onConfirmPrint?: () => void;
}

export const PrintPreviewModal: React.FC<PrintPreviewModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  config,
  children,
  onConfirmPrint,
}) => {
  const [scale, setScale] = useState<number>(100);
  const [secretarySignatureUrl, setSecretarySignatureUrl] = useState<string | undefined>(() =>
    SignatureService.getDocumentSlotSignature('print-preview-secretary')
  );
  const [pastorSignatureUrl, setPastorSignatureUrl] = useState<string | undefined>(() =>
    SignatureService.getDocumentSlotSignature('print-preview-pastor') || config.signatureUrl
  );
  const [sigSlot, setSigSlot] = useState<'secretary' | 'pastor' | null>(null);

  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handlePrint = () => {
    if (onConfirmPrint) {
      onConfirmPrint();
    } else {
      window.print();
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[70] flex items-center justify-center p-2 sm:p-4 bg-slate-900/80 backdrop-blur-xs animate-in fade-in duration-200 overflow-y-auto"
    >
      <div 
        className="bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-300 dark:border-slate-800 w-full max-w-5xl max-h-[92vh] my-auto flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Control Bar */}
        <div className="p-3.5 sm:px-6 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
              <Printer className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs uppercase tracking-wider font-bold text-amber-400">Aperçu Avant Impression</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700 font-mono">Format A4</span>
              </div>
              <h2 className="text-sm sm:text-base font-bold text-white truncate max-w-md">
                {title}
              </h2>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Zoom Controls */}
            <div className="flex items-center gap-1 bg-slate-800 rounded-lg p-1 border border-slate-700 text-xs">
              <button
                onClick={() => setScale((s) => Math.max(50, s - 10))}
                className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-700 rounded transition-colors cursor-pointer"
                title="Zoom Arrière"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="px-2 font-mono text-slate-300 text-[11px] min-w-10 text-center">
                {scale}%
              </span>
              <button
                onClick={() => setScale((s) => Math.min(150, s + 10))}
                className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-700 rounded transition-colors cursor-pointer"
                title="Zoom Avant"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setScale(100)}
                className="px-2 py-1 text-[11px] text-amber-400 hover:text-amber-300 hover:bg-slate-700 rounded transition-colors cursor-pointer"
                title="Taille Réelle 100%"
              >
                100%
              </button>
            </div>

            {/* Print Button */}
            <button
              onClick={handlePrint}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-sm transition-all cursor-pointer"
            >
              <Printer className="w-4 h-4 stroke-[2.5]" />
              <span className="hidden sm:inline">Lancer l'Impression</span>
              <span className="sm:hidden">Imprimer</span>
            </button>

            {/* Close */}
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              title="Fermer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Paper Container Canvas */}
        <div className="flex-1 min-h-0 overflow-auto p-3 sm:p-8 bg-slate-200/90 dark:bg-slate-950 print:bg-white print:p-0">
          <div 
            style={{ 
              transform: `scale(${scale / 100})`, 
              transformOrigin: 'top center',
              transition: 'transform 0.15s ease-out'
            }}
            className="w-[210mm] min-h-[297mm] mx-auto bg-white keep-white text-slate-900 shadow-2xl p-8 sm:p-10 border border-slate-300 print:border-none print:shadow-none print:p-6 print:m-0 rounded-sm"
          >
            {/* Standard Church Official Header on Printouts */}
            <div className="border-b-2 border-slate-800 pb-4 mb-6 flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-lg border border-slate-300 p-1 flex items-center justify-center overflow-hidden bg-white">
                  {config.logoUrl ? (
                    <img 
                      src={config.logoUrl} 
                      alt={config.acronym} 
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <Cross className="w-8 h-8 text-amber-600" />
                  )}
                </div>
                <div>
                  <h1 className="text-base font-black tracking-tight uppercase text-slate-900">
                    {config.churchName} ({config.acronym})
                  </h1>
                  <p className="text-xs italic text-slate-600">
                    « {config.tagline} »
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {config.address} • Tél: {config.phone} • Email: {config.email}
                  </p>
                </div>
              </div>

              <div className="text-right">
                <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 block">
                  Document Officiel
                </span>
                <span className="text-xs font-mono font-semibold text-slate-700">
                  {new Date().toLocaleDateString('fr-FR', {
                    day: '2-digit',
                    month: 'long',
                    year: 'numeric'
                  })}
                </span>
              </div>
            </div>

            {/* Document Content */}
            <div className="document-body">
              {children}
            </div>

            {/* Official Signatures & Seal Section */}
            <div className="mt-12 pt-6 border-t border-slate-300 flex items-center justify-between text-xs text-slate-600">
              <div className="text-center w-48">
                <p className="font-semibold text-slate-700">Le Secrétariat Pastoral</p>
                <button
                  type="button"
                  onClick={() => setSigSlot('secretary')}
                  title="Cliquer pour signer ou choisir une signature conservée"
                  className="h-14 w-full flex items-center justify-center cursor-pointer group"
                >
                  {secretarySignatureUrl ? (
                    <img src={secretarySignatureUrl} alt="Signature Secrétariat" className="max-h-12 max-w-[150px] object-contain" />
                  ) : (
                    <span className="text-[10px] italic text-slate-400 flex items-center gap-1">
                      <span>Signature autorisée</span>
                      <PenTool className="w-3 h-3 text-blue-600 no-print opacity-75 group-hover:opacity-100" />
                    </span>
                  )}
                </button>
              </div>

              <div className="text-center">
                {config.stampUrl ? (
                  <img 
                    src={config.stampUrl} 
                    alt="Sceau Officiel" 
                    className="w-16 h-16 object-contain opacity-80 mx-auto"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-full border-2 border-dashed border-slate-300 flex items-center justify-center mx-auto text-[9px] text-slate-400 uppercase font-mono">
                    Sceau Église
                  </div>
                )}
                <span className="text-[10px] text-slate-400 uppercase tracking-wider block mt-1">Sceau de l'Église</span>
              </div>

              <div className="text-center w-48">
                <p className="font-semibold text-slate-700">{config.signatoryTitle || 'Le Pasteur Principal'}</p>
                <button
                  type="button"
                  onClick={() => setSigSlot('pastor')}
                  title="Cliquer pour signer ou choisir une signature conservée"
                  className="h-14 w-full flex items-center justify-center cursor-pointer group"
                >
                  {pastorSignatureUrl ? (
                    <img 
                      src={pastorSignatureUrl} 
                      alt="Signature" 
                      className="max-h-12 max-w-[150px] object-contain"
                    />
                  ) : (
                    <span className="text-[10px] italic text-slate-400 flex items-center gap-1">
                      <span>{config.leadPastor}</span>
                      <PenTool className="w-3 h-3 text-amber-700 no-print opacity-75 group-hover:opacity-100" />
                    </span>
                  )}
                </button>
              </div>
            </div>

            <div className="mt-6 text-center text-[10px] text-slate-400 border-t border-slate-200 pt-2">
              {config.churchName} • Église membre et reconnue • Document généré pour archivage pastoral et administratif
            </div>
          </div>
        </div>

        {/* Footer info */}
        <div className="p-3 bg-white dark:bg-slate-950/70 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 shrink-0">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Aperçu conforme pour impression papier A4 ou export PDF depuis le navigateur</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold cursor-pointer"
          >
            Fermer l'aperçu
          </button>
        </div>
      </div>

      <SignatureQuickModal
        isOpen={sigSlot !== null}
        onClose={() => setSigSlot(null)}
        title={sigSlot === 'secretary' ? 'Signature du Secrétariat Pastoral' : (config.signatoryTitle || 'Signature du Pasteur Principal')}
        subtitle="Signez ou sélectionnez une signature conservée pour vos rapports imprimés."
        initialSignatureUrl={sigSlot === 'secretary' ? secretarySignatureUrl : pastorSignatureUrl}
        config={config}
        ownerLabel={sigSlot === 'secretary' ? 'Secrétariat Pastoral' : (config.leadPastor || 'Pasteur Principal')}
        ownerRole={sigSlot === 'secretary' ? 'Secrétariat' : 'Direction Pastorale'}
        onApplySignature={(url) => {
          if (sigSlot === 'secretary') {
            setSecretarySignatureUrl(url);
            SignatureService.setDocumentSlotSignature('print-preview-secretary', url);
          } else if (sigSlot === 'pastor') {
            setPastorSignatureUrl(url);
            SignatureService.setDocumentSlotSignature('print-preview-pastor', url);
          }
        }}
      />
    </div>
  );
};
