import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Member, ChurchConfig } from '../types';
import { formatDate } from '../lib/formatters';
import { X, Printer, Cross, CheckCircle2, ShieldCheck, Sparkles, PenTool } from 'lucide-react';
import { SignatureQuickModal } from './SignatureQuickModal';
import { StorageService } from '../services/storage';

interface MemberCardBadgeModalProps {
  member: Member;
  config: ChurchConfig;
  onClose: () => void;
  onOpenCardDesigner?: (member: Member) => void;
  onUpdateMember?: (updated: Member) => void;
}

export const MemberCardBadgeModal: React.FC<MemberCardBadgeModalProps> = ({
  member,
  config,
  onClose,
  onOpenCardDesigner,
  onUpdateMember,
}) => {
  const [isSigModalOpen, setIsSigModalOpen] = useState(false);
  const [memberSigUrl, setMemberSigUrl] = useState<string | undefined>(member.signatureUrl);
  const [qrCodeUrl, setQrCodeUrl] = useState<string>('');

  useEffect(() => {
    setMemberSigUrl(member.signatureUrl);
  }, [member.id, member.signatureUrl]);

  useEffect(() => {
    const payload = JSON.stringify({
      app: 'GES-E-PRO',
      type: 'MEMBER_CARD',
      id: member.id,
      mat: member.matricule,
      name: `${member.firstName} ${member.lastName}`.trim(),
      church: config.acronym || config.churchName,
      verified: true,
    });
    QRCode.toDataURL(payload, {
      width: 180,
      margin: 1,
      errorCorrectionLevel: 'M',
    })
      .then((url) => setQrCodeUrl(url))
      .catch(() => setQrCodeUrl(''));
  }, [member.id, member.matricule, member.firstName, member.lastName, config.acronym, config.churchName]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div 
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      <div 
        className="relative bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-md max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Top controls */}
        <div className="bg-slate-900 px-5 py-3 text-white flex items-center justify-between no-print flex-wrap gap-2 shrink-0">
          <span className="text-xs font-semibold text-amber-400 uppercase tracking-wider">
            Badge Membre Officiel
          </span>
          <div className="flex items-center gap-2">
            {onOpenCardDesigner && (
              <button
                onClick={() => {
                  onClose();
                  onOpenCardDesigner(member);
                }}
                className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-bold text-xs flex items-center gap-1.5 transition-colors border border-amber-500/30 cursor-pointer"
                title="Ouvrir le concepteur complet avec thèmes de prestige, Recto/Verso et QR Code"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>Concepteur Avancé</span>
              </button>
            )}
            <button
              onClick={handlePrint}
              className="px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Imprimer
            </button>
            <button
              onClick={onClose}
              className="p-1 rounded text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Badge Card Area */}
        <div className="p-4 sm:p-6 flex flex-col items-center justify-start bg-slate-100 dark:bg-slate-950 print:bg-white print:p-0 overflow-y-auto min-h-0 flex-1">
          {/* Card Frame */}
          <div 
            id="midf-printable-member-badge"
            className="w-full max-w-sm my-auto rounded-2xl overflow-hidden bg-gradient-to-b from-slate-900 via-slate-900 to-indigo-950 text-white shadow-xl border-2 border-amber-500/40 relative print:shadow-none print:border-slate-800"
          >
            {/* Church Header Banner */}
            <div className="bg-gradient-to-r from-amber-600 via-amber-500 to-amber-700 p-3 text-center text-slate-950">
              <div className="flex items-center justify-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-white p-0.5 border border-amber-400/40 text-amber-400 flex items-center justify-center overflow-hidden shrink-0">
                  {config.logoUrl ? (
                    <img
                      src={config.logoUrl}
                      alt={config.acronym}
                      className="w-full h-full object-contain"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <Cross className="w-4 h-4 stroke-[3]" />
                  )}
                </div>
                <h3 className="font-serif font-black text-sm tracking-wider uppercase">
                  {config.acronym}
                </h3>
              </div>
              <p className="text-[9px] font-bold uppercase tracking-tight mt-0.5 leading-tight">
                {config.churchName}
              </p>
            </div>

            {/* Sub-header motto */}
            <div className="bg-slate-950/80 px-4 py-1 text-center border-b border-amber-500/20">
              <span className="text-[10px] text-amber-300 italic font-serif">
                « {config.tagline} »
              </span>
            </div>

            {/* Member Photo & Details */}
            <div className="p-5 flex flex-col items-center text-center space-y-3">
              {/* Photo box */}
              <div className="relative">
                {member.photoUrl ? (
                  <div className="w-24 h-24 rounded-2xl overflow-hidden shadow-lg border-2 border-amber-400 bg-slate-900">
                    <img
                      src={member.photoUrl}
                      alt={`${member.firstName} ${member.lastName}`}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <div className={`w-24 h-24 rounded-2xl ${member.avatarBg || 'bg-blue-600'} text-white flex items-center justify-center text-3xl font-bold font-serif shadow-lg border-2 border-amber-400`}>
                    {member.firstName.charAt(0)}{member.lastName.charAt(0)}
                  </div>
                )}
                {member.isBaptized && (
                  <div 
                    title="Baptisé par immersion"
                    className="absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-full bg-teal-500 text-white flex items-center justify-center shadow-md"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                )}
              </div>

              {/* Name & Matricule */}
              <div>
                <h4 className="text-lg font-bold font-serif text-white tracking-tight">
                  {member.firstName} {member.lastName}
                </h4>
                <div className="inline-block mt-0.5 px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 font-mono text-[11px] text-amber-300 font-semibold">
                  {member.matricule}
                </div>
              </div>

              {/* Attributes Grid */}
              <div className="w-full bg-slate-800/60 rounded-xl p-3 border border-slate-700/60 text-left text-[11px] space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-400">Département:</span>
                  <span className="font-semibold text-white truncate max-w-[170px] text-right">{member.department}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Cellule:</span>
                  <span className="font-semibold text-amber-200">{member.cellGroup.split(' - ')[0]}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Statut:</span>
                  <span className="font-semibold text-emerald-400 capitalize">{member.status}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Téléphone:</span>
                  <span className="font-mono text-slate-200">{member.phone || '-'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Membre depuis:</span>
                  <span className="text-slate-300">{formatDate(member.joinDate)}</span>
                </div>
              </div>

              {/* Holder & Pastoral Signature Strip */}
              <div className="w-full pt-1 flex items-center justify-between gap-2 text-[9px]">
                <div className="flex-1 text-left">
                  <span className="text-[8px] text-slate-400 uppercase block mb-0.5">
                    Signature du Titulaire
                  </span>
                  {memberSigUrl ? (
                    <button
                      type="button"
                      onClick={() => setIsSigModalOpen(true)}
                      className="h-9 w-full bg-white/95 rounded-md px-2 py-0.5 flex items-center justify-center cursor-pointer"
                      title="Cliquer pour modifier la signature"
                    >
                      <img src={memberSigUrl} alt="Signature titulaire" className="max-h-full max-w-full object-contain" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIsSigModalOpen(true)}
                      className="no-print h-9 w-full rounded-md border border-dashed border-slate-600 text-slate-300 hover:border-amber-400 hover:text-amber-300 flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <PenTool className="w-3 h-3" />
                      <span>Signer</span>
                    </button>
                  )}
                </div>

                {(config.signatureUrl || config.stampUrl) && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    {config.stampUrl && (
                      <img src={config.stampUrl} alt="Sceau" className="w-9 h-9 object-contain opacity-85" />
                    )}
                    {config.signatureUrl && (
                      <div className="h-9 bg-white/95 rounded-md px-1.5 py-0.5 flex items-center justify-center">
                        <img src={config.signatureUrl} alt="Signature Église" className="max-h-full max-w-[70px] object-contain" />
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Scannable QR Code for Attendance Check-In */}
              <div className="w-full pt-1 flex items-center justify-center gap-3">
                {qrCodeUrl && (
                  <div className="w-16 h-16 bg-white p-1 rounded-lg border border-amber-400/60 shadow-sm shrink-0 qr-code-box">
                    <img src={qrCodeUrl} alt={`QR ${member.matricule}`} className="w-full h-full object-contain" />
                  </div>
                )}
                <div className="text-left">
                  <span className="text-[10px] font-bold text-amber-300 uppercase block">
                    QR Code Pointage Culte
                  </span>
                  <span className="text-[9px] font-mono text-slate-300 block">
                    {member.matricule}
                  </span>
                  <span className="text-[8px] text-slate-400 block mt-0.5">
                    Scannable à l'entrée pour pointer la présence
                  </span>
                </div>
              </div>
            </div>

            {/* Footer Pastor signature line */}
            <div className="bg-slate-950 px-4 py-2 flex items-center justify-between text-[9px] border-t border-slate-800 text-slate-400">
              <div className="flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-amber-400" />
                <span>Doc. Authentifié</span>
              </div>
              <span className="font-serif italic text-amber-300">
                {config.signatoryTitle || config.leadPastor || 'Collège Pastoral GES-E-PRO'}
              </span>
            </div>
          </div>
        </div>

        {/* Action helper */}
        <div className="p-4 bg-slate-50 text-center text-xs text-slate-500 border-t border-slate-200 no-print">
          Cette carte peut être imprimée ou plastifiée pour servir de passe d'accès aux cultes et formations.
        </div>
      </div>

      <SignatureQuickModal
        isOpen={isSigModalOpen}
        onClose={() => setIsSigModalOpen(false)}
        title={`Signature de ${member.firstName} ${member.lastName}`}
        subtitle="Cette signature est conservée pour le badge et tous les autres documents du membre."
        initialSignatureUrl={memberSigUrl}
        member={member}
        config={config}
        ownerLabel={`${member.firstName} ${member.lastName}`}
        ownerRole={`Membre (${member.matricule})`}
        onApplySignature={(url) => {
          setMemberSigUrl(url);
          const updated: Member = {
            ...member,
            signatureUrl: url,
            signatureUpdatedAt: url ? new Date().toISOString() : undefined,
          };
          StorageService.updateMember(updated);
          onUpdateMember?.(updated);
        }}
      />
    </div>
  );
};
