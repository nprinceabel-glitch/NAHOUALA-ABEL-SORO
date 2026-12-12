import React, { useState, useEffect } from 'react';
import { Member, ChurchConfig } from '../types';
import { formatDate } from '../lib/formatters';
import { classifyMemberAge, ACTIVE_AGE_GROUPS } from '../lib/ageGroups';
import { 
  X, 
  Printer, 
  FileText, 
  CheckCircle2, 
  Cross, 
  User, 
  Phone, 
  Mail, 
  MapPin, 
  Calendar, 
  ShieldCheck, 
  HeartHandshake,
  Droplets,
  Sparkles,
  Users,
  Share2,
  Download,
  Copy,
  Stamp,
  PenTool,
  Smartphone,
  ExternalLink,
  Loader2
} from 'lucide-react';
import { DigitalSignatureStampModal } from './DigitalSignatureStampModal';
import { SignatureQuickModal } from './SignatureQuickModal';
import { StorageService } from '../services/storage';
import { SignatureService } from '../services/signatureService';
import { 
  downloadMemberRegistrationDocument, 
  printMemberRegistrationDocument, 
  openMemberRegistrationInNewTab 
} from '../lib/memberCardExport';

interface MemberRegistrationFormModalProps {
  initialMember?: Member | null;
  allMembers?: Member[];
  config: ChurchConfig;
  onClose: () => void;
  onUpdateConfig?: (newConfig: ChurchConfig) => void;
  onUpdateMember?: (updated: Member) => void;
}

export const MemberRegistrationFormModal: React.FC<MemberRegistrationFormModalProps> = ({
  initialMember,
  allMembers = [],
  config,
  onClose,
  onUpdateConfig,
  onUpdateMember,
}) => {
  // Mode: blank form (vierge) or pre-filled with member data
  const [isVierge, setIsVierge] = useState<boolean>(!initialMember);
  const [selectedMemberId, setSelectedMemberId] = useState<string>(initialMember?.id || allMembers[0]?.id || '');
  const [isSigStampModalOpen, setIsSigStampModalOpen] = useState<boolean>(false);
  const [isMemberSigModalOpen, setIsMemberSigModalOpen] = useState<boolean>(false);
  const [localMemberSigUrl, setLocalMemberSigUrl] = useState<string | undefined>(undefined);
  const [applyDigitalSignature, setApplyDigitalSignature] = useState<boolean>(true);
  const [shareToast, setShareToast] = useState<string | null>(null);
  const [isPrinting, setIsPrinting] = useState<boolean>(false);

  const activeMember = isVierge 
    ? null 
    : (allMembers.find(m => m.id === selectedMemberId) || initialMember || null);

  const showShareFeedback = (msg: string) => {
    setShareToast(msg);
    setTimeout(() => setShareToast(null), 3500);
  };

  const handlePrint = () => {
    setIsPrinting(true);
    showShareFeedback(
      isVierge 
        ? "Lancement de l'impression de la fiche d'inscription vierge A4..." 
        : `Lancement de l'impression de la fiche de ${activeMember?.firstName || 'Membre'}...`
    );

    try {
      // Direct window.print() leverages the refined @media print stylesheet in index.css
      // which isolates #midf-printable-member-form in full A4 format
      window.print();
    } catch (err) {
      console.warn('Native window.print failed, attempting iframe print', err);
      try {
        printMemberRegistrationDocument(activeMember, config);
      } catch (err2) {
        console.warn('Iframe print failed, downloading document', err2);
        downloadMemberRegistrationDocument(activeMember, config);
        showShareFeedback("Impression bloquée par le navigateur. Fiche A4 téléchargée pour impression !");
      }
    } finally {
      setTimeout(() => setIsPrinting(false), 800);
    }
  };

  // Open full-screen printable document in a new browser tab for 100% unrestricted printing
  const handleOpenNewTab = () => {
    openMemberRegistrationInNewTab(activeMember, config);
    showShareFeedback("Fiche A4 ouverte dans un nouvel onglet pour impression sans restriction (Ctrl+P) !");
  };

  // Export printable registration document (HTML / A4 format)
  const handleExportDocument = () => {
    downloadMemberRegistrationDocument(activeMember, config);
    showShareFeedback(
      isVierge 
        ? "Formulaire vierge A4 téléchargé avec succès (prêt à imprimer ou à archiver) !" 
        : "Fiche d'inscription officielle A4 téléchargée avec succès !"
    );
  };

  // Export and Share member registration card
  const handleShareMemberCard = async () => {
    if (!activeMember) {
      showShareFeedback("Veuillez sélectionner un membre pour partager sa fiche.");
      return;
    }

    const payload = {
      type: 'CHURCH_MEMBER_REGISTRATION_CARD',
      version: '1.0',
      exportedAt: new Date().toISOString(),
      church: {
        name: config.churchName,
        acronym: config.acronym,
      },
      member: activeMember,
    };

    const jsonString = JSON.stringify(payload, null, 2);
    const fileName = `fiche_membre_${activeMember.firstName.toLowerCase()}_${activeMember.lastName.toLowerCase()}.json`;

    // Try Web Share API (mobile native share to WhatsApp, Bluetooth, etc.)
    if (navigator.share) {
      try {
        const file = new File([jsonString], fileName, { type: 'application/json' });
        await navigator.share({
          title: `Fiche d'inscription ${config.acronym} - ${activeMember.firstName} ${activeMember.lastName}`,
          text: `Fiche d'inscription de membre de ${activeMember.firstName} ${activeMember.lastName} (${config.acronym} - Matricule : ${activeMember.matricule})`,
          files: [file],
        });
        showShareFeedback('Fiche partagée avec succès !');
        return;
      } catch (err: any) {
        // If aborted by user, do nothing; else fall back to file download
        if (err.name === 'AbortError') return;
      }
    }

    // Fallback: download the mobile JSON file
    const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
    showShareFeedback('Fiche mobile (.json) téléchargée. Vous pouvez l\'envoyer par WhatsApp ou Bluetooth.');
  };

  // Copy textual summary to clipboard
  const handleCopyText = () => {
    if (!activeMember) return;
    const summary = `FICHE D'INSCRIPTION MEMBRE - ${config.churchName} (${config.acronym})
Matricule: ${activeMember.matricule}
Nom: ${activeMember.lastName.toUpperCase()}
Prénom: ${activeMember.firstName}
Genre: ${activeMember.gender === 'F' ? 'Femme' : 'Homme'}
Téléphone: ${activeMember.phone}
Ville: ${activeMember.city} - ${activeMember.address}
Cellule de maison: ${activeMember.cellGroup}
Département: ${activeMember.department}
Baptisé: ${activeMember.isBaptized ? 'OUI' : 'NON'}
Date d'adhésion: ${activeMember.joinDate}`;

    navigator.clipboard.writeText(summary);
    showShareFeedback('Renseignements de la fiche copiés dans le presse-papier !');
  };

  const todayStr = new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(new Date());

  const DEPARTMENTS_LIST = [
    'Pastorale',
    'Intercession & Délivrance',
    'Louange & Adoration',
    'Protocole & Accueil',
    'Médias & Communication',
    'École du Dimanche (Enfants)',
    'Jeunesse (Impact)',
    'Département des Femmes',
    'Département des Hommes',
    'Action Sociale & Diaconat',
  ];

  useEffect(() => {
    setLocalMemberSigUrl(undefined);
  }, [selectedMemberId, isVierge]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <>
      <div 
        className="fixed inset-0 z-[60] overflow-y-auto bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
        onClick={onClose}
      >
        <div 
          className="relative bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-4xl max-h-[94vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 my-auto"
          onClick={(e) => e.stopPropagation()}
        >
          
          {/* Top Control Bar (Hidden on Print) */}
          <div className="bg-slate-900 px-4 sm:px-6 py-3.5 text-white flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 no-print shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-bold">
              <FileText className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                Fiche d'Enregistrement Membre
                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-bold border border-amber-500/30">
                  Format A4 Imprimable
                </span>
              </h2>
              <p className="text-[11px] text-slate-400">
                Formulaire officiel pour l'adhésion, les nouveaux convertis et les archives pastorales
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Toggle Vierge / Rempli */}
            <div className="flex bg-slate-800 p-1 rounded-xl border border-slate-700 text-xs">
              <button
                type="button"
                onClick={() => setIsVierge(true)}
                className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                  isVierge 
                    ? 'bg-amber-500 text-slate-950 font-bold shadow-xs' 
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                📄 Formulaire Vierge
              </button>
              <button
                type="button"
                onClick={() => setIsVierge(false)}
                className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                  !isVierge 
                    ? 'bg-amber-500 text-slate-950 font-bold shadow-xs' 
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                👤 Fiche Membre Remplie
              </button>
            </div>

            {/* Member selector if not blank */}
            {!isVierge && allMembers.length > 0 && (
              <select
                value={selectedMemberId}
                onChange={(e) => setSelectedMemberId(e.target.value)}
                className="bg-slate-800 text-white border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-medium focus:outline-none focus:border-amber-500"
              >
                {allMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.lastName.toUpperCase()} {m.firstName} ({m.matricule})
                  </option>
                ))}
              </select>
            )}

            {/* Share Member Registration Form (WhatsApp, Mobile JSON, Copy) */}
            {!isVierge && activeMember && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleShareMemberCard}
                  className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
                  title="Partager cette fiche d'inscription vers un autre téléphone (WhatsApp, Bluetooth ou fichier .json)"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Partager la Fiche</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyText}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer border border-slate-700"
                  title="Copier le résumé texte de la fiche"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Digital Signature & Stamp Button */}
            <button
              type="button"
              onClick={() => setIsSigStampModalOpen(true)}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-400 font-semibold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
              title="Importer signature et tampon numérique officiels de l'église"
            >
              <Stamp className="w-3.5 h-3.5 text-amber-400" />
              <span>Signature & Tampon</span>
            </button>

            {/* Toggle Apply Digital Signature on Form */}
            {(config.signatureUrl || config.stampUrl) && (
              <label className="flex items-center gap-1.5 text-xs text-slate-300 bg-slate-800 px-2.5 py-1.5 rounded-xl border border-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={applyDigitalSignature}
                  onChange={(e) => setApplyDigitalSignature(e.target.checked)}
                  className="w-3.5 h-3.5 rounded text-amber-500 accent-amber-500 cursor-pointer"
                />
                <span className="text-[11px] text-amber-300 font-medium">Apposer Tampon & Signature</span>
              </label>
            )}

            {/* Open in new tab button */}
            <button
              id="open-tab-member-registration-doc-btn"
              type="button"
              onClick={handleOpenNewTab}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
              title="Ouvrir la fiche dans un nouvel onglet plein écran pour impression sans restriction (Ctrl+P)"
            >
              <ExternalLink className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Plein Écran</span>
            </button>

            {/* Export document button */}
            <button
              id="export-member-registration-doc-btn"
              type="button"
              onClick={handleExportDocument}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
              title="Télécharger la fiche officielle (format A4) pour impression hors-ligne ou archivage"
            >
              <Download className="w-4 h-4" />
              <span>Télécharger (A4)</span>
            </button>

            {/* Print button */}
            <button
              id="print-member-registration-form-btn"
              onClick={handlePrint}
              disabled={isPrinting}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-all shadow-md active:scale-95 cursor-pointer disabled:opacity-75"
              title={isVierge ? "Lancer l'impression directe de la fiche d'inscription vierge au format A4" : "Lancer l'impression directe au format A4"}
            >
              {isPrinting ? (
                <Loader2 className="w-4 h-4 animate-spin stroke-[2.5]" />
              ) : (
                <Printer className="w-4 h-4 stroke-[2.5]" />
              )}
              <span>{isVierge ? 'Imprimer Fiche Vierge (A4)' : 'Imprimer Fiche (A4)'}</span>
            </button>

            {/* Close button */}
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              title="Fermer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Informative Sub-header banner for quick actions */}
        <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2.5 text-xs text-amber-950 no-print">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0"></span>
            <span className="text-[11.5px]">
              {isVierge ? (
                <span>
                  <strong className="font-bold text-amber-950">Fiche d'Inscription Vierge (A4) :</strong> À faire remplir manuellement par les nouveaux adhérents ou fidèles.
                </span>
              ) : (
                <span>
                  <strong className="font-bold text-amber-950">Fiche de {activeMember?.firstName} {activeMember?.lastName} :</strong> Formulaire officiel pré-rempli et prêt pour signature.
                </span>
              )}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleOpenNewTab}
              className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 hover:bg-amber-100/70 font-bold text-amber-900 text-[11px] inline-flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
            >
              <ExternalLink className="w-3 h-3 text-amber-600" />
              <span>Ouvrir dans un nouvel onglet</span>
            </button>
            <button
              type="button"
              onClick={handleExportDocument}
              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 font-bold text-white text-[11px] inline-flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
            >
              <Download className="w-3 h-3" />
              <span>Télécharger le Fichier A4</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 font-black text-slate-950 text-[11px] inline-flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
            >
              <Printer className="w-3 h-3" />
              <span>Imprimer A4</span>
            </button>
          </div>
        </div>

        {/* Share notification toast */}
        {shareToast && (
          <div className="bg-emerald-500 text-slate-950 font-bold text-xs py-2 px-4 text-center flex items-center justify-center gap-2 shadow-sm animate-in fade-in no-print">
            <CheckCircle2 className="w-4 h-4" />
            <span>{shareToast}</span>
          </div>
        )}

        {/* Printable Form Content Area */}
        <div className="p-3 sm:p-8 bg-slate-100/80 dark:bg-slate-950/80 print:bg-white print:p-0 overflow-auto flex-1 min-h-0">
          <div
            id="midf-printable-member-form"
            className="w-full min-w-[680px] sm:min-w-0 max-w-[210mm] mx-auto bg-white keep-white p-6 sm:p-8 border border-slate-300 print:border-none shadow-lg print:shadow-none text-slate-900 text-[11px] leading-tight space-y-4 font-sans"
            style={{ minHeight: '297mm' }}
          >
            {/* Header: Church Identity, Subtitle, Contact & Photo Box */}
            <div className="flex items-start justify-between gap-4 border-b-2 border-slate-900 pb-3">
              {/* Church Logo */}
              <div className="w-20 h-20 rounded-xl border border-slate-300 p-1 flex items-center justify-center bg-white shrink-0 overflow-hidden">
                {config.logoUrl ? (
                  <img
                    src={config.logoUrl}
                    alt={config.acronym}
                    className="w-full h-full object-contain"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-full h-full rounded-lg bg-slate-900 text-amber-400 flex items-center justify-center">
                    <Cross className="w-8 h-8 stroke-[2.5]" />
                  </div>
                )}
              </div>

              {/* Church Title & Details */}
              <div className="flex-1 text-center space-y-1">
                <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                  Église Évangélique & Missionnaire
                </div>
                <h1 className="text-base sm:text-lg font-black tracking-tight text-slate-950 uppercase font-serif">
                  {config.churchName}
                </h1>
                <div className="text-xs font-bold text-amber-700 italic">
                  « {config.tagline} »
                </div>
                <div className="text-[10px] text-slate-600 flex flex-wrap justify-center gap-x-3 gap-y-0.5 pt-0.5">
                  <span>📍 Siège : {config.address}, {config.city}</span>
                  <span>📞 Tél : {config.phone}</span>
                  {config.email && <span>✉️ Email : {config.email}</span>}
                </div>
                {config.legalRegistrationNumber && (
                  <div className="text-[9.5px] text-slate-600 font-semibold pt-0.5">
                    🏛️ Récépissé de Dépôt / Agrément : <span className="font-mono text-slate-800">{config.legalRegistrationNumber}</span>
                    {config.officialJournalNumber && <span> • {config.officialJournalNumber}</span>}
                  </div>
                )}
              </div>

              {/* Photo Box (Top Right) */}
              <div className="w-24 h-28 border-2 border-dashed border-slate-400 rounded-lg flex flex-col items-center justify-center text-center p-1 bg-slate-50 shrink-0 overflow-hidden">
                {!isVierge && activeMember?.photoUrl ? (
                  <img
                    src={activeMember.photoUrl}
                    alt={`${activeMember.firstName} ${activeMember.lastName}`}
                    className="w-full h-full object-cover rounded"
                  />
                ) : (
                  <div className="text-[9px] text-slate-400 font-medium space-y-1">
                    <User className="w-6 h-6 mx-auto text-slate-300" />
                    <span>PHOTO D'IDENTITÉ</span>
                    <span className="text-[8px] text-slate-400 block">(3,5 x 4,5 cm)</span>
                  </div>
                )}
              </div>
            </div>

            {/* Official Title Banner */}
            <div className="bg-slate-900 text-white px-4 py-2 rounded-lg flex items-center justify-between">
              <div>
                <h2 className="text-xs sm:text-sm font-black tracking-wider uppercase">
                  FICHE D'ENREGISTREMENT ET DE RENSEIGNEMENTS MEMBRE
                </h2>
                <span className="text-[9px] text-amber-300 font-medium">
                  Registre Officiel du Secrétariat Général & Direction Pastorale
                </span>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-slate-300 block">
                  Matricule : <strong className="text-white text-xs font-mono">{activeMember?.matricule || 'MIDF-__________'}</strong>
                </span>
                <span className="text-[9px] text-slate-400">
                  Date d'enregistrement : {activeMember?.joinDate ? formatDate(activeMember.joinDate) : todayStr}
                </span>
              </div>
            </div>

            {/* Section 1: ÉTAT CIVIL & INFORMATIONS PERSONNELLES */}
            <div className="border border-slate-300 rounded-lg overflow-hidden">
              <div className="bg-slate-100 px-3 py-1 border-b border-slate-300 font-bold text-[10px] uppercase tracking-wide text-slate-800 flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full bg-slate-900 text-amber-400 inline-flex items-center justify-center text-[9px] font-bold">1</span>
                <span>État Civil & Coordonnées Personnelles</span>
              </div>

              <div className="p-3 grid grid-cols-12 gap-x-3 gap-y-2.5">
                {/* Nom */}
                <div className="col-span-6 border-b border-slate-200 pb-1">
                  <span className="text-[9px] text-slate-500 uppercase font-semibold block">Nom de famille :</span>
                  <div className="text-xs font-bold text-slate-900 font-mono min-h-[18px]">
                    {activeMember?.lastName ? activeMember.lastName.toUpperCase() : '.......................................................................................................'}
                  </div>
                </div>

                {/* Prénoms */}
                <div className="col-span-6 border-b border-slate-200 pb-1">
                  <span className="text-[9px] text-slate-500 uppercase font-semibold block">Prénom(s) :</span>
                  <div className="text-xs font-bold text-slate-900 font-mono min-h-[18px]">
                    {activeMember?.firstName || '.......................................................................................................'}
                  </div>
                </div>

                {/* Genre */}
                <div className="col-span-4 border-b border-slate-200 pb-1">
                  <span className="text-[9px] text-slate-500 uppercase font-semibold block">Genre / Sexe :</span>
                  <div className="text-xs font-medium text-slate-900 flex items-center gap-4 mt-0.5">
                    <span className="flex items-center gap-1">
                      <span className={`w-3.5 h-3.5 rounded-sm border border-slate-500 inline-flex items-center justify-center text-[9px] ${activeMember?.gender === 'M' ? 'bg-slate-900 text-white font-bold' : ''}`}>
                        {activeMember?.gender === 'M' ? '✓' : ''}
                      </span>
                      Masculin
                    </span>
                    <span className="flex items-center gap-1">
                      <span className={`w-3.5 h-3.5 rounded-sm border border-slate-500 inline-flex items-center justify-center text-[9px] ${activeMember?.gender === 'F' ? 'bg-slate-900 text-white font-bold' : ''}`}>
                        {activeMember?.gender === 'F' ? '✓' : ''}
                      </span>
                      Féminin
                    </span>
                  </div>
                </div>

                {/* Date de Naissance */}
                <div className="col-span-4 border-b border-slate-200 pb-1">
                  <span className="text-[9px] text-slate-500 uppercase font-semibold block">Date de Naissance :</span>
                  <div className="text-xs font-medium text-slate-900 min-h-[18px]">
                    {activeMember?.birthDate ? formatDate(activeMember.birthDate) : '....... / ....... / 19........'}
                  </div>
                </div>

                {/* Situation Matrimoniale */}
                <div className="col-span-4 border-b border-slate-200 pb-1">
                  <span className="text-[9px] text-slate-500 uppercase font-semibold block">Situation Matrimoniale :</span>
                  <div className="text-[10px] font-medium text-slate-900 flex items-center gap-2 mt-0.5">
                    {(['Célibataire', 'Marié(e)', 'Veuf/Veuve'] as const).map((sit) => (
                      <span key={sit} className="flex items-center gap-1">
                        <span className={`w-3 h-3 rounded-sm border border-slate-500 inline-flex items-center justify-center text-[8px] ${activeMember?.maritalStatus === sit ? 'bg-slate-900 text-white font-bold' : ''}`}>
                          {activeMember?.maritalStatus === sit ? '✓' : ''}
                        </span>
                        {sit}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Téléphone Principal */}
                <div className="col-span-4 border-b border-slate-200 pb-1">
                  <span className="text-[9px] text-slate-500 uppercase font-semibold block">Téléphone Principal :</span>
                  <div className="text-xs font-bold text-slate-900 font-mono min-h-[18px]">
                    {activeMember?.phone || '+225 ..... ..... ..... .....'}
                  </div>
                </div>

                {/* Email */}
                <div className="col-span-4 border-b border-slate-200 pb-1">
                  <span className="text-[9px] text-slate-500 uppercase font-semibold block">Adresse Email :</span>
                  <div className="text-xs font-medium text-slate-900 min-h-[18px]">
                    {activeMember?.email || '..........................................................'}
                  </div>
                </div>

                {/* Profession */}
                <div className="col-span-4 border-b border-slate-200 pb-1">
                  <span className="text-[9px] text-slate-500 uppercase font-semibold block">Profession / Métier :</span>
                  <div className="text-xs font-medium text-slate-900 min-h-[18px]">
                    {activeMember?.profession || '..........................................................'}
                  </div>
                </div>

                {/* Lieu d'habitation / Quartier */}
                <div className="col-span-5 border-b border-slate-200 pb-1">
                  <span className="text-[9px] text-slate-500 uppercase font-semibold block">Adresse / Repère :</span>
                  <div className="text-xs font-medium text-slate-900 min-h-[18px]">
                    {activeMember?.address || '..........................................................................................'}
                  </div>
                </div>

                {/* Quartier d'habitation */}
                <div className="col-span-4 border-b border-slate-200 pb-1">
                  <span className="text-[9px] text-slate-500 uppercase font-semibold block">Quartier d'Habitation :</span>
                  <div className="text-xs font-bold text-slate-900 min-h-[18px]">
                    {activeMember?.neighborhood || '...........................................'}
                  </div>
                </div>

                {/* Ville */}
                <div className="col-span-3 border-b border-slate-200 pb-1">
                  <span className="text-[9px] text-slate-500 uppercase font-semibold block">Ville / Commune :</span>
                  <div className="text-xs font-bold text-slate-900 min-h-[18px]">
                    {activeMember?.city || 'Abidjan'}
                  </div>
                </div>

                {/* Mention Tranche d'âge / Catégorie démographique */}
                <div className="col-span-12 pt-0.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                    <span className="text-[9px] text-slate-500 uppercase font-semibold">
                      Tranche d'Âge / Mention Catégorie :
                    </span>
                    {activeMember && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-300 uppercase">
                        Mention : {classifyMemberAge(activeMember).mentionText}
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] font-medium text-slate-900 flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-0.5">
                    {ACTIVE_AGE_GROUPS.map((grp) => {
                      const activeGroupId = activeMember ? classifyMemberAge(activeMember).groupId : 'non_renseigne';
                      const isChecked = activeMember ? activeGroupId === grp.id : false;
                      return (
                        <span key={grp.id} className="flex items-center gap-1.5">
                          <span
                            className={`w-3.5 h-3.5 rounded-sm border border-slate-500 inline-flex items-center justify-center text-[9px] ${
                              isChecked ? 'bg-slate-900 text-white font-bold' : ''
                            }`}
                          >
                            {isChecked ? '✓' : ''}
                          </span>
                          <span className={isChecked ? 'font-bold text-slate-950' : ''}>
                            {grp.label} <span className="text-[9px] text-slate-500">({grp.rangeLabel})</span>
                          </span>
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Section 2: PARCOURS SPIRITUEL & SACREMENTS */}
            <div className="border border-slate-300 rounded-lg overflow-hidden">
              <div className="bg-slate-100 px-3 py-1 border-b border-slate-300 font-bold text-[10px] uppercase tracking-wide text-slate-800 flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full bg-slate-900 text-amber-400 inline-flex items-center justify-center text-[9px] font-bold">2</span>
                <span>Parcours Spirituel & Vie de l'Église</span>
              </div>

              <div className="p-3 grid grid-cols-12 gap-x-3 gap-y-2.5">
                {/* Date d'arrivée / adhésion */}
                <div className="col-span-4 border-b border-slate-200 pb-1">
                  <span className="text-[9px] text-slate-500 uppercase font-semibold block">Date d'intégration :</span>
                  <div className="text-xs font-bold text-slate-900 min-h-[18px]">
                    {activeMember?.joinDate ? formatDate(activeMember.joinDate) : '....... / ....... / 20........'}
                  </div>
                </div>

                {/* Statut Ecclésial */}
                <div className="col-span-8 border-b border-slate-200 pb-1">
                  <span className="text-[9px] text-slate-500 uppercase font-semibold block">Statut Actuel :</span>
                  <div className="text-[10px] font-medium text-slate-900 flex items-center gap-3 mt-0.5">
                    {[
                      { key: 'nouveau', label: 'Nouveau Converti' },
                      { key: 'actif', label: 'Membre Actif' },
                      { key: 'ancien', label: 'Ancien / Leader' },
                      { key: 'visiteur', label: 'Visiteur' },
                    ].map((st) => (
                      <span key={st.key} className="flex items-center gap-1">
                        <span className={`w-3 h-3 rounded-sm border border-slate-500 inline-flex items-center justify-center text-[8px] ${activeMember?.status === st.key ? 'bg-slate-900 text-white font-bold' : ''}`}>
                          {activeMember?.status === st.key ? '✓' : ''}
                        </span>
                        {st.label}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Baptême d'eau par immersion */}
                <div className="col-span-12 grid grid-cols-12 gap-3 pt-0.5">
                  <div className="col-span-4">
                    <span className="text-[9px] text-slate-500 uppercase font-semibold block">Baptisé(e) par immersion d'eau :</span>
                    <div className="text-xs font-medium text-slate-900 flex items-center gap-4 mt-0.5">
                      <span className="flex items-center gap-1">
                        <span className={`w-3.5 h-3.5 rounded-sm border border-slate-500 inline-flex items-center justify-center text-[9px] ${activeMember?.isBaptized ? 'bg-slate-900 text-white font-bold' : ''}`}>
                          {activeMember?.isBaptized ? '✓' : ''}
                        </span>
                        OUI
                      </span>
                      <span className="flex items-center gap-1">
                        <span className={`w-3.5 h-3.5 rounded-sm border border-slate-500 inline-flex items-center justify-center text-[9px] ${activeMember && !activeMember.isBaptized ? 'bg-slate-900 text-white font-bold' : ''}`}>
                          {activeMember && !activeMember.isBaptized ? '✓' : ''}
                        </span>
                        NON
                      </span>
                    </div>
                  </div>

                  <div className="col-span-3">
                    <span className="text-[9px] text-slate-500 uppercase font-semibold block">Date du Baptême :</span>
                    <div className="text-xs font-medium text-slate-900 min-h-[18px]">
                      {activeMember?.baptismDate ? formatDate(activeMember.baptismDate) : '....... / ....... / 20........'}
                    </div>
                  </div>

                  <div className="col-span-3">
                    <span className="text-[9px] text-slate-500 uppercase font-semibold block">Lieu / Temple :</span>
                    <div className="text-xs font-medium text-slate-900 min-h-[18px]">
                      {activeMember?.baptismLocation || config.churchName || 'Temple Central'}
                    </div>
                  </div>

                  <div className="col-span-3">
                    <span className="text-[9px] text-slate-500 uppercase font-semibold block">Pasteur ayant baptisé :</span>
                    <div className="text-xs font-medium text-slate-900 min-h-[18px]">
                      {activeMember?.baptismOfficiant || config.leadPastor || '...........................................'}
                    </div>
                  </div>
                </div>

                {/* Baptême du Saint-Esprit */}
                <div className="col-span-12 pt-1 border-t border-slate-100 flex items-center justify-between">
                  <div>
                    <span className="text-[9px] text-slate-500 uppercase font-semibold block">Baptême du Saint-Esprit (Parler en langues) :</span>
                    <div className="text-xs font-medium text-slate-900 flex items-center gap-4 mt-0.5">
                      <span className="flex items-center gap-1">
                        <span className="w-3.5 h-3.5 rounded-sm border border-slate-500 inline-flex items-center justify-center text-[9px]"></span>
                        OUI
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="w-3.5 h-3.5 rounded-sm border border-slate-500 inline-flex items-center justify-center text-[9px]"></span>
                        NON
                      </span>
                    </div>
                  </div>
                </div>

                {/* Église de provenance & Renseignements supplémentaires */}
                <div className="col-span-12 pt-2 border-t border-slate-200">
                  <span className="text-[9px] text-slate-700 uppercase font-bold block mb-1">
                    Informations Complémentaires pour les Membres venant d'autres Églises :
                  </span>
                  <div className="grid grid-cols-12 gap-2 text-xs">
                    <div className="col-span-6">
                      <span className="text-[8px] text-slate-500 uppercase font-semibold block">Nom de la communauté d'origine :</span>
                      <div className="font-semibold text-slate-900 border-b border-dotted border-slate-400 min-h-[16px]">
                        {activeMember?.originChurchName || '...................................................'}
                      </div>
                    </div>
                    <div className="col-span-6">
                      <span className="text-[8px] text-slate-500 uppercase font-semibold block">Ville d'origine :</span>
                      <div className="font-semibold text-slate-900 border-b border-dotted border-slate-400 min-h-[16px]">
                        {activeMember?.originCity || '...................................................'}
                      </div>
                    </div>
                    <div className="col-span-12">
                      <span className="text-[8px] text-slate-500 uppercase font-semibold block">Motif de départ :</span>
                      <div className="text-slate-800 border-b border-dotted border-slate-400 min-h-[16px]">
                        {activeMember?.departureReason || '......................................................................................................'}
                      </div>
                    </div>
                    <div className="col-span-7">
                      <span className="text-[8px] text-slate-500 uppercase font-semibold block">Nom, prénom et contact de la communauté d'origine :</span>
                      <div className="font-semibold text-slate-900 border-b border-dotted border-slate-400 min-h-[16px]">
                        {activeMember?.originContactPerson || '...................................................'}
                      </div>
                    </div>
                    <div className="col-span-5">
                      <span className="text-[8px] text-slate-500 uppercase font-semibold block">Temps de séjour :</span>
                      <div className="font-semibold text-slate-900 border-b border-dotted border-slate-400 min-h-[16px]">
                        {activeMember?.stayDuration || '...................................................'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Section 3: MINISTÈRE, DÉPARTEMENT & CELLULE DE MAISON */}
            <div className="border border-slate-300 rounded-lg overflow-hidden">
              <div className="bg-slate-100 px-3 py-1 border-b border-slate-300 font-bold text-[10px] uppercase tracking-wide text-slate-800 flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full bg-slate-900 text-amber-400 inline-flex items-center justify-center text-[9px] font-bold">3</span>
                <span>Département de Service & Cellule de Maison</span>
              </div>

              <div className="p-3 space-y-2.5">
                <div>
                  <span className="text-[9px] text-slate-500 uppercase font-semibold block mb-1">
                    Département / Ministère d'engagement (Cocher le choix principal) :
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[10px]">
                    {DEPARTMENTS_LIST.map((dept) => {
                      const isSelected = activeMember?.department === dept;
                      return (
                        <div key={dept} className="flex items-center gap-1.5">
                          <span className={`w-3.5 h-3.5 rounded-sm border border-slate-500 inline-flex items-center justify-center text-[9px] shrink-0 ${isSelected ? 'bg-slate-900 text-white font-bold' : ''}`}>
                            {isSelected ? '✓' : ''}
                          </span>
                          <span className={isSelected ? 'font-bold text-slate-900' : 'text-slate-700'}>
                            {dept}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-12 gap-3 pt-2 border-t border-slate-200">
                  <div className="col-span-7">
                    <span className="text-[9px] text-slate-500 uppercase font-semibold block">Cellule de Prière de Maison (Secteur) :</span>
                    <div className="text-xs font-bold text-slate-900 min-h-[18px]">
                      {activeMember?.cellGroup || 'Cellule Victoire - Angré'}
                    </div>
                  </div>
                  <div className="col-span-5">
                    <span className="text-[9px] text-slate-500 uppercase font-semibold block">Participation Trésorerie & Talents :</span>
                    <div className="text-xs font-medium text-slate-900 min-h-[18px]">
                      Dîmes, Offrandes & Ministères de service
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Section 4: PERSONNE À CONTACTER EN CAS D'URGENCE */}
            <div className="border border-slate-300 rounded-lg overflow-hidden">
              <div className="bg-slate-100 px-3 py-1 border-b border-slate-300 font-bold text-[10px] uppercase tracking-wide text-slate-800 flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full bg-slate-900 text-amber-400 inline-flex items-center justify-center text-[9px] font-bold">4</span>
                <span>Contact en Cas d'Urgence</span>
              </div>

              <div className="p-3 grid grid-cols-12 gap-3">
                <div className="col-span-6">
                  <span className="text-[9px] text-slate-500 uppercase font-semibold block">Nom & Prénoms du Contact :</span>
                  <div className="text-xs font-bold text-slate-900 min-h-[18px]">
                    {activeMember?.emergencyContact ? activeMember.emergencyContact.split('(')[0].trim() : '..........................................................................................'}
                  </div>
                </div>
                <div className="col-span-3">
                  <span className="text-[9px] text-slate-500 uppercase font-semibold block">Lien de Parenté :</span>
                  <div className="text-xs font-medium text-slate-900 min-h-[18px]">
                    Conjoint(e) / Parent
                  </div>
                </div>
                <div className="col-span-3">
                  <span className="text-[9px] text-slate-500 uppercase font-semibold block">Numéro d'Urgence :</span>
                  <div className="text-xs font-bold text-slate-900 font-mono min-h-[18px]">
                    {activeMember?.emergencyContact?.includes(':') 
                      ? activeMember.emergencyContact.split(':')[1]?.trim() 
                      : '+225 ..... ..... .....'}
                  </div>
                </div>
              </div>
            </div>

            {/* Section 5: REQUÊTES DE PRIÈRE & BESOINS PASTORAUX */}
            <div className="border border-slate-300 rounded-lg overflow-hidden">
              <div className="bg-slate-100 px-3 py-1 border-b border-slate-300 font-bold text-[10px] uppercase tracking-wide text-slate-800 flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full bg-slate-900 text-amber-400 inline-flex items-center justify-center text-[9px] font-bold">5</span>
                <span>Requêtes Particulières de Prière & Besoins Pastoraux</span>
              </div>

              <div className="p-2.5">
                <div className="text-[10px] text-slate-800 min-h-[36px] italic leading-relaxed">
                  {activeMember?.prayerRequests || '..........................................................................................................................................................................................................................................................................................................................................................................................................................................................................................................'}
                </div>
              </div>
            </div>

            {/* Section 6: ENGAGEMENT DU FIDÈLE & VISA DU SECRÉTARIAT PASTORAL */}
            <div className="border-2 border-slate-900 rounded-lg p-3 space-y-3 bg-slate-50/50">
              <p className="text-[9px] text-slate-700 italic text-justify leading-relaxed">
                « Je soussigné(e), déclare sur l'honneur la sincérité et l'exactitude des informations fournies ci-dessus. Je sollicite mon inscription au registre de <strong>{config.churchName} ({config.acronym})</strong> et m'engage à participer loyalement à la vie de prière, à l'édification du corps de Christ et au respect de la doctrine biblique. »
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                {/* 1. Signature Membre */}
                <div className="border border-slate-300 rounded-lg p-2.5 bg-white text-center space-y-2 flex flex-col justify-between">
                  <div className="text-[9px] font-bold uppercase text-slate-800 border-b border-slate-200 pb-1">
                    1. Signature du Fidèle
                  </div>
                  <div className="h-16 flex flex-col items-center justify-center relative">
                    {!isVierge && (activeMember?.signatureUrl || localMemberSigUrl) ? (
                      <img
                        src={localMemberSigUrl || activeMember?.signatureUrl}
                        alt="Signature du fidèle"
                        onClick={() => setIsMemberSigModalOpen(true)}
                        className="max-h-14 max-w-[140px] object-contain cursor-pointer select-none"
                        title="Cliquer pour modifier la signature du fidèle"
                        referrerPolicy="no-referrer"
                      />
                    ) : isVierge && localMemberSigUrl ? (
                      <img
                        src={localMemberSigUrl}
                        alt="Signature du fidèle"
                        onClick={() => setIsMemberSigModalOpen(true)}
                        className="max-h-14 max-w-[140px] object-contain cursor-pointer select-none"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="text-center space-y-1">
                        <div className="text-[9.5px] text-slate-400 italic">
                          (Signature manuscrite)
                        </div>
                        <button
                          type="button"
                          onClick={() => setIsMemberSigModalOpen(true)}
                          className="no-print inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 text-blue-800 border border-blue-200 text-[9px] font-bold hover:bg-blue-100 cursor-pointer"
                        >
                          <PenTool className="w-2.5 h-2.5 text-blue-700" />
                          <span>Signer à l'écran</span>
                        </button>
                      </div>
                    )}
                    {(localMemberSigUrl || (!isVierge && activeMember?.signatureUrl)) && (
                      <button
                        type="button"
                        onClick={() => setIsMemberSigModalOpen(true)}
                        className="no-print absolute -top-1 right-0 px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-[8.5px] font-semibold text-slate-700 border border-slate-200 cursor-pointer"
                      >
                        Modifier
                      </button>
                    )}
                  </div>
                  <div className="text-[8.5px] text-slate-500 italic border-t border-slate-100 pt-1">
                    {config.address ? config.address.split(',')[0].trim() : 'Abidjan'}, le ..... / ..... / 20.....
                  </div>
                </div>

                {/* 2. Visa Administratif du Secrétariat Général (Collaborateur uniquement) */}
                {(() => {
                  const secretariatCollab = SignatureService.resolveCollaboratorForRole('secretariat');
                  const secretariatSigUrl = SignatureService.resolveRoleSignature('secretariat', config);
                  const secretariatStampUrl = SignatureService.resolveRoleStamp('secretariat', config, {
                    collaboratorId: secretariatCollab?.id,
                    collaboratorName: secretariatCollab?.name,
                  });

                  return (
                    <div className="border border-slate-300 rounded-lg p-2.5 bg-white text-center flex flex-col justify-between relative overflow-hidden">
                      <div className="text-[9px] font-bold uppercase text-blue-950 border-b border-slate-200 pb-1">
                        2. Visa du Secrétariat Général
                      </div>

                      <div className="h-16 relative flex items-center justify-center">
                        {applyDigitalSignature && secretariatStampUrl && (
                          <img
                            src={secretariatStampUrl}
                            alt="Tampon Secrétariat Général"
                            className="absolute right-1 w-14 h-14 object-contain opacity-85 rotate-[-5deg] pointer-events-none select-none"
                            referrerPolicy="no-referrer"
                          />
                        )}

                        {applyDigitalSignature && secretariatSigUrl ? (
                          <img
                            src={secretariatSigUrl}
                            alt="Signature Secrétariat Général"
                            className="max-h-13 max-w-[130px] object-contain relative z-10 select-none filter contrast-125"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <span className="text-[9px] text-slate-400 italic">
                            (Visa administratif)
                          </span>
                        )}
                      </div>

                      <div className="text-[8.5px] font-bold text-slate-800 border-t border-slate-100 pt-1 truncate">
                        {secretariatCollab?.name || 'Secrétariat Général'}
                      </div>
                    </div>
                  );
                })()}

                {/* 3. Approbation & Sceau du Pasteur Principal (Pasteur uniquement) */}
                {(() => {
                  const pastorSigUrl = SignatureService.resolveRoleSignature('pasteur', config, config.leadPastor);
                  const pastorStampUrl =
                    config.stampUrl ||
                    SignatureService.resolveRoleStamp('pasteur', config, {
                      collaboratorName: config.leadPastor,
                    });

                  return (
                    <div className="border border-amber-300 rounded-lg p-2.5 bg-amber-50/20 text-center flex flex-col justify-between relative overflow-hidden">
                      <div className="text-[9px] font-bold uppercase text-amber-950 border-b border-amber-200 pb-1">
                        3. Approbation Pastorale
                      </div>

                      <div className="h-16 relative flex items-center justify-center">
                        {applyDigitalSignature && pastorStampUrl && (
                          <img
                            src={pastorStampUrl}
                            alt="Sceau Direction Pastorale"
                            className="absolute right-1 w-14 h-14 object-contain opacity-85 rotate-[-6deg] pointer-events-none select-none"
                            referrerPolicy="no-referrer"
                          />
                        )}

                        {applyDigitalSignature && pastorSigUrl ? (
                          <img
                            src={pastorSigUrl}
                            alt="Signature Pasteur Principal"
                            className="max-h-13 max-w-[130px] object-contain relative z-10 select-none filter contrast-125"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <button
                            type="button"
                            onClick={() => setIsSigStampModalOpen(true)}
                            className="no-print inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-900 border border-amber-300 text-[9px] font-bold hover:bg-amber-100 cursor-pointer"
                          >
                            <Stamp className="w-2.5 h-2.5 text-amber-600" />
                            <span>Signer / Sceau</span>
                          </button>
                        )}
                      </div>

                      <div className="text-[8.5px] font-bold text-slate-900 border-t border-amber-200/70 pt-1 truncate">
                        {config.signatoryTitle || `${config.leadPastor} - Pasteur Principal`}
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* Footer Notice */}
            <div className="text-center text-[8px] text-slate-500 pt-1">
              Document officiel {config.acronym} • Ce formulaire est conservé dans les archives confidentielles du secrétariat pastoral de l'église • {config.churchName} ({config.acronym})
            </div>
          </div>
        </div>

        {/* Modal Bottom Footer (Hidden on Print) */}
        <div className="bg-slate-50 dark:bg-slate-950/70 px-4 sm:px-6 py-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 no-print shrink-0">
          <span className="text-xs text-slate-500">
            Conseil d'impression : Dans la boîte de dialogue d'impression, choisissez le format <strong>A4</strong> et cochez <strong>« Graphiques d'arrière-plan »</strong>.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsSigStampModalOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Stamp className="w-3.5 h-3.5 text-amber-600" />
              <span>Gérer Signature & Tampon</span>
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold transition-colors cursor-pointer"
            >
              Fermer
            </button>
          </div>
        </div>

      </div>
    </div>

      {/* Digital Signature & Stamp Configuration Modal */}
      {isSigStampModalOpen && (
        <DigitalSignatureStampModal
          isOpen={isSigStampModalOpen}
          onClose={() => setIsSigStampModalOpen(false)}
          config={config}
          onSaveConfig={(updated) => {
            if (onUpdateConfig) {
              onUpdateConfig(updated);
            }
            setApplyDigitalSignature(true);
          }}
        />
      )}

      {/* Member Signature Quick Modal */}
      <SignatureQuickModal
        isOpen={isMemberSigModalOpen}
        onClose={() => setIsMemberSigModalOpen(false)}
        title={
          !isVierge && activeMember
            ? `Signature de ${activeMember.firstName} ${activeMember.lastName}`
            : 'Signature du Fidèle'
        }
        subtitle="Signez à l'écran ou choisissez une signature conservée. Elle sera enregistrée pour les futurs documents."
        initialSignatureUrl={
          (!isVierge ? activeMember?.signatureUrl : undefined) || localMemberSigUrl
        }
        member={!isVierge ? activeMember : null}
        config={config}
        onUpdateConfig={onUpdateConfig}
        ownerLabel={
          !isVierge && activeMember
            ? `${activeMember.firstName} ${activeMember.lastName}`
            : 'Nouveau Fidèle'
        }
        ownerRole={!isVierge && activeMember ? `Membre (${activeMember.matricule})` : 'Adhésion'}
        onApplySignature={(sigUrl) => {
          setLocalMemberSigUrl(sigUrl);
          if (!isVierge && activeMember) {
            const updated: Member = {
              ...activeMember,
              signatureUrl: sigUrl,
              signatureUpdatedAt: sigUrl ? new Date().toISOString() : undefined,
            };
            StorageService.updateMember(updated);
            onUpdateMember?.(updated);
          }
          showShareFeedback(
            sigUrl
              ? 'Signature du fidèle appliquée et conservée !'
              : 'Signature retirée de la fiche.'
          );
        }}
      />
    </>
  );
};
