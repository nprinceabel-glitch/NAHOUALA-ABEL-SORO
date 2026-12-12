import React, { useState, useEffect } from 'react';
import { X, PenTool, CheckCircle2 } from 'lucide-react';
import { ChurchConfig, Member } from '../types';
import { SignaturePadBox } from './SignaturePadBox';
import { SignatureService } from '../services/signatureService';

interface SignatureQuickModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  initialSignatureUrl?: string;
  member?: Member | null;
  config?: ChurchConfig;
  onUpdateConfig?: (updated: ChurchConfig) => void;
  ownerLabel?: string;
  ownerRole?: string;
  onApplySignature: (signatureUrl: string | undefined) => void;
}

export const SignatureQuickModal: React.FC<SignatureQuickModalProps> = ({
  isOpen,
  onClose,
  title = 'Espace de Signature',
  subtitle = 'Signez directement ou sélectionnez une signature déjà conservée pour ce document.',
  initialSignatureUrl,
  member,
  config,
  onUpdateConfig,
  ownerLabel,
  ownerRole,
  onApplySignature,
}) => {
  const [draftSignature, setDraftSignature] = useState<string | undefined>(initialSignatureUrl);

  useEffect(() => {
    if (isOpen) {
      setDraftSignature(initialSignatureUrl);
    }
  }, [isOpen, initialSignatureUrl]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const resolvedLabel =
    ownerLabel || (member ? `${member.firstName} ${member.lastName}` : 'Signataire');
  const resolvedRole =
    ownerRole || (member ? `Membre (${member.matricule})` : 'Signature conservée');

  const memberSavedList = SignatureService.getAvailableSignaturesForMember(member, config);

  const handleConfirm = () => {
    onApplySignature(draftSignature);
    onClose();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[90] overflow-y-auto bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-xl max-h-[92vh] flex flex-col overflow-hidden my-auto"
      >
        {/* Header */}
        <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0">
              <PenTool className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold font-serif truncate">{title}</h3>
              <p className="text-[11px] text-slate-400 truncate">{subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1 min-h-0">
          {/* Quick shortcut if member already has a saved signature */}
          {member?.signatureUrl && draftSignature !== member.signatureUrl && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-10 w-24 rounded-lg bg-white border border-amber-200 flex items-center justify-center p-1 shrink-0">
                  <img
                    src={member.signatureUrl}
                    alt={resolvedLabel}
                    className="max-h-full max-w-full object-contain"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="min-w-0">
                  <span className="text-xs font-bold text-amber-950 block truncate">
                    Signature enregistrée de {member.firstName} {member.lastName}
                  </span>
                  <span className="text-[11px] text-amber-800 block">
                    Conservée depuis sa fiche membre
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDraftSignature(member.signatureUrl)}
                className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shrink-0 cursor-pointer"
              >
                Utiliser
              </button>
            </div>
          )}

          {!member?.signatureUrl && memberSavedList.length > 0 && !draftSignature && (
            <div className="text-[11px] text-slate-600 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200">
              Vous pouvez dessiner une nouvelle signature, importer une photo, ou choisir parmi vos{' '}
              <strong>{memberSavedList.length}</strong> signature(s) conservée(s) dans l'onglet « Conservées ».
            </div>
          )}

          <SignaturePadBox
            value={draftSignature}
            onChange={setDraftSignature}
            config={config}
            onUpdateConfig={onUpdateConfig}
            ownerLabel={resolvedLabel}
            ownerRole={resolvedRole}
            allowVaultSave={true}
            showVaultPicker={true}
            compact={false}
          />
        </div>

        {/* Footer */}
        <div className="bg-slate-50 dark:bg-slate-950/70 px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-semibold cursor-pointer"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Appliquer sur le document</span>
          </button>
        </div>
      </div>
    </div>
  );
};
