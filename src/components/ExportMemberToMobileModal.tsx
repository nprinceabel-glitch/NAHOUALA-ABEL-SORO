import React, { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import { Member, ChurchConfig } from '../types';
import { formatDate } from '../lib/formatters';
import { 
  X, 
  Smartphone, 
  QrCode, 
  Share2, 
  Download, 
  Copy, 
  Check, 
  ShieldCheck, 
  Send, 
  FileText,
  Camera,
  ExternalLink,
  Sparkles,
  Info
} from 'lucide-react';
import { downloadMemberRegistrationDocument } from '../lib/memberCardExport';

interface ExportMemberToMobileModalProps {
  isOpen: boolean;
  onClose: () => void;
  member: Member;
  config: ChurchConfig;
  onScanAnotherMember?: (scannedData: Partial<Member>) => void;
}

export const ExportMemberToMobileModal: React.FC<ExportMemberToMobileModalProps> = ({
  isOpen,
  onClose,
  member,
  config,
  onScanAnotherMember,
}) => {
  const [activeTab, setActiveTab] = useState<'qr' | 'share' | 'code'>('qr');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  // Generate lightweight JSON payload for mobile transfer
  const exportPayload = {
    type: 'MIDF_MEMBER_REGISTRATION_CARD',
    version: '1.2',
    church: config.acronym || 'MIDF',
    exportedAt: new Date().toISOString(),
    member: {
      matricule: member.matricule,
      firstName: member.firstName,
      lastName: member.lastName,
      gender: member.gender,
      phone: member.phone,
      email: member.email,
      address: member.address,
      city: member.city,
      profession: member.profession,
      birthDate: member.birthDate,
      joinDate: member.joinDate,
      status: member.status,
      department: member.department,
      cellGroup: member.cellGroup,
      isBaptized: member.isBaptized,
      baptismDate: member.baptismDate,
      baptismLocation: member.baptismLocation,
      maritalStatus: member.maritalStatus,
      emergencyContact: member.emergencyContact,
      prayerRequests: member.prayerRequests,
      pastoralNotes: member.pastoralNotes,
      photoUrl: member.photoUrl,
    },
  };

  const payloadString = JSON.stringify(exportPayload);
  const base64Code = typeof window !== 'undefined' ? btoa(unescape(encodeURIComponent(payloadString))) : '';

  useEffect(() => {
    if (!isOpen) return;

    // Compact payload for QR Code (to ensure fast scanning even on mobile cameras)
    const qrPayload = JSON.stringify({
      app: 'MIDF',
      v: '1.2',
      m: {
        mat: member.matricule,
        fn: member.firstName,
        ln: member.lastName,
        g: member.gender,
        p: member.phone,
        em: member.email,
        c: member.city,
        a: member.address,
        st: member.status,
        dep: member.department,
        cg: member.cellGroup,
        bap: member.isBaptized ? 1 : 0,
        ms: member.maritalStatus,
        jd: member.joinDate,
      },
    });

    QRCode.toDataURL(qrPayload, {
      width: 320,
      margin: 2,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        setQrDataUrl(url);
      })
      .catch((err) => {
        console.error('Failed to generate QR Code:', err);
      });
  }, [isOpen, member]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleCopyCode = () => {
    navigator.clipboard.writeText(base64Code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2500);
  };

  const handleDownloadJson = () => {
    const blob = new Blob([payloadString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const cleanName = `${member.lastName}_${member.firstName}`.replace(/[^a-zA-Z0-9_-]/g, '_');
    link.download = `fiche_membre_${cleanName}_${member.matricule}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setShareFeedback('Fichier mobile JSON téléchargé avec succès !');
    setTimeout(() => setShareFeedback(null), 3000);
  };

  const handleDownloadHtml = () => {
    downloadMemberRegistrationDocument(member, config);
    setShareFeedback('Fiche officielle HTML autonome téléchargée !');
    setTimeout(() => setShareFeedback(null), 3000);
  };

  const handleNativeShare = async () => {
    const title = `Fiche d'Inscription - ${member.firstName} ${member.lastName}`;
    const text = `Fiche officielle du membre ${member.firstName} ${member.lastName.toUpperCase()} (${member.matricule}) - ${config.churchName}. Téléphone: ${member.phone}. Département: ${member.department}.`;

    if (navigator.share) {
      try {
        const file = new File([payloadString], `fiche_${member.matricule}.json`, { type: 'application/json' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title,
            text,
            files: [file],
          });
        } else {
          await navigator.share({
            title,
            text,
          });
        }
        setShareFeedback('Partage mobile envoyé !');
        setTimeout(() => setShareFeedback(null), 3000);
      } catch (err: any) {
        if (err.name !== 'AbortError') {
          console.error(err);
        }
      }
    } else {
      // Fallback: Copy summary to clipboard
      navigator.clipboard.writeText(`${title}\n${text}\nCode de transfert:\n${base64Code.slice(0, 120)}...`);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    }
  };

  const handleWhatsAppShare = () => {
    const text = encodeURIComponent(
      `📋 *FICHE D'INSCRIPTION DU MEMBRE - ${config.acronym || 'MIDF'}*\n\n` +
      `👤 *Membre :* ${member.firstName} ${member.lastName.toUpperCase()}\n` +
      `🆔 *Matricule :* ${member.matricule}\n` +
      `📞 *Téléphone :* ${member.phone || 'N/A'}\n` +
      `📍 *Ville / Quartier :* ${member.city} - ${member.address || 'N/A'}\n` +
      `🏛️ *Département :* ${member.department}\n` +
      `🏠 *Cellule de maison :* ${member.cellGroup}\n` +
      `💧 *Baptisé :* ${member.isBaptized ? 'Oui' : 'Non'}\n` +
      `📅 *Date adhésion :* ${formatDate(member.joinDate)}\n\n` +
      `_Transmis depuis l'application ${config.churchName}_`
    );
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[60] flex items-center justify-center p-2 sm:p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-200 overflow-y-auto"
    >
      <div 
        className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-lg overflow-hidden flex flex-col max-h-[92vh] my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-5 bg-linear-to-r from-amber-600 via-amber-700 to-amber-800 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center backdrop-blur-xs text-white">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base leading-tight">Transférer vers un autre mobile</h3>
              <p className="text-xs text-amber-100 mt-0.5">
                {member.firstName} {member.lastName.toUpperCase()} ({member.matricule})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-4 pt-2 shrink-0 overflow-x-auto">
          <button
            onClick={() => setActiveTab('qr')}
            className={`flex-1 py-2.5 px-3 text-xs font-bold border-b-2 flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'qr'
                ? 'border-amber-600 text-amber-700 bg-white rounded-t-lg shadow-xs'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <QrCode className="w-4 h-4" />
            <span>1. Scan QR Instantané</span>
          </button>
          <button
            onClick={() => setActiveTab('share')}
            className={`flex-1 py-2.5 px-3 text-xs font-bold border-b-2 flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'share'
                ? 'border-amber-600 text-amber-700 bg-white rounded-t-lg shadow-xs'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <Share2 className="w-4 h-4" />
            <span>2. Partage WhatsApp & Réseaux</span>
          </button>
          <button
            onClick={() => setActiveTab('code')}
            className={`flex-1 py-2.5 px-3 text-xs font-bold border-b-2 flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'code'
                ? 'border-amber-600 text-amber-700 bg-white rounded-t-lg shadow-xs'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <Copy className="w-4 h-4" />
            <span>3. Fichier & Code Clé</span>
          </button>
        </div>

        {/* Feedback alert */}
        {shareFeedback && (
          <div className="mx-5 mt-4 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{shareFeedback}</span>
          </div>
        )}

        {/* Content Body */}
        <div className="p-4 sm:p-5 flex-1 min-h-0 overflow-y-auto space-y-4">
          {/* TAB 1: QR CODE */}
          {activeTab === 'qr' && (
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="bg-amber-50/80 border border-amber-200/80 rounded-xl p-3 text-xs text-amber-900 w-full text-left flex items-start gap-2">
                <Sparkles className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Comment faire ?</span> Approchez l'appareil photo de l'autre smartphone ou ouvrez l'application MIDF sur l'autre téléphone et cliquez sur <strong>Importer</strong> pour scanner ce code.
                </div>
              </div>

              {/* QR Code Container */}
              <div className="bg-white keep-white p-4 rounded-2xl border-2 border-slate-200 shadow-md inline-block">
                {qrDataUrl ? (
                  <img 
                    src={qrDataUrl} 
                    alt={`QR Code ${member.matricule}`} 
                    className="w-56 h-56 object-contain rounded-lg"
                  />
                ) : (
                  <div className="w-56 h-56 flex items-center justify-center text-slate-400 text-xs">
                    Génération du QR Code...
                  </div>
                )}
                <div className="mt-2 text-center text-xs font-mono font-bold text-slate-700">
                  {member.matricule}
                </div>
              </div>

              <div className="text-xs text-slate-500">
                Fiche complète de <strong className="text-slate-800">{member.firstName} {member.lastName}</strong> prête pour transfert direct.
              </div>
            </div>
          )}

          {/* TAB 2: WHATSAPP & SHARE */}
          {activeTab === 'share' && (
            <div className="space-y-4">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs text-slate-700">
                <p className="font-medium">
                  Partagez la fiche d'inscription directement par messagerie mobile vers le téléphone du pasteur, du secrétariat ou du fidèle :
                </p>
              </div>

              {/* WhatsApp Quick Send */}
              <button
                onClick={handleWhatsAppShare}
                className="w-full p-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>Envoyer directement par WhatsApp</span>
              </button>

              {/* Native System Share */}
              <button
                onClick={handleNativeShare}
                className="w-full p-3.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition-colors cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                <span>Menu de Partage Mobile (AirDrop, Bluetooth, SMS, Telegram)</span>
              </button>

              {/* HTML Printable Document */}
              <button
                onClick={handleDownloadHtml}
                className="w-full p-3.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition-colors cursor-pointer"
              >
                <FileText className="w-4 h-4 text-amber-600" />
                <span>Télécharger la Fiche Officielle HTML (A4 autonome)</span>
              </button>
            </div>
          )}

          {/* TAB 3: CODE & JSON FILE */}
          {activeTab === 'code' && (
            <div className="space-y-4">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs text-slate-700">
                <p>
                  Ce fichier ou code clé contient toutes les informations de la fiche d'inscription. Vous pouvez l'envoyer à un autre appareil qui pourra l'importer instantanément.
                </p>
              </div>

              {/* Download JSON */}
              <button
                onClick={handleDownloadJson}
                className="w-full p-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Télécharger le Fichier Mobile (.json)</span>
              </button>

              {/* Copyable Code Key */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-semibold text-slate-600">Code clé de transfert (à copier/coller) :</span>
                  <button
                    onClick={handleCopyCode}
                    className="text-xs font-bold text-amber-700 hover:text-amber-800 flex items-center gap-1 cursor-pointer"
                  >
                    {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedCode ? 'Copié !' : 'Copier le code'}</span>
                  </button>
                </div>
                <div className="bg-slate-900 text-slate-200 p-3 rounded-xl font-mono text-[11px] break-all max-h-28 overflow-y-auto select-all border border-slate-700">
                  {base64Code}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <div className="text-[11px] text-slate-500 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Données conformes secrétariat pastoral</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-semibold text-xs transition-colors cursor-pointer"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};
