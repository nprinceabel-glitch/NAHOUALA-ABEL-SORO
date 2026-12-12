import React, { useRef, useState, useEffect } from 'react';
import { Member, Contribution, TrainingProgram, ChurchConfig, PastoralCareRecord, ScannedDocumentArchive } from '../types';
import { formatDate, formatCurrency, getStatusBadge, getDepartmentColor } from '../lib/formatters';
import { classifyMemberAge } from '../lib/ageGroups';
import { extractMemberNeighborhood } from '../lib/neighborhoods';
import { StorageService } from '../services/storage';
import { getDocumentBlob, formatFileSize } from '../services/documentStorage';
import { ExportMemberToMobileModal } from './ExportMemberToMobileModal';
import { AddEditPastoralCareModal } from './AddEditPastoralCareModal';
import { compressIdDocumentImage } from '../utils/idDocumentCompressor';
import { scanIdDocument } from '../services/idDocumentScanner';
import { 
  X, 
  Phone, 
  Mail, 
  MapPin, 
  Calendar, 
  Droplets, 
  HeartHandshake, 
  BookOpen, 
  Edit, 
  IdCard, 
  ShieldCheck, 
  AlertCircle,
  Receipt,
  Camera,
  Upload,
  Printer,
  Briefcase,
  Smartphone,
  Lock,
  Church,
  CreditCard,
  Eye,
  Crown,
  Award,
  Loader2,
  Trash2,
  CheckCircle2,
  MessageSquare,
  FileText,
  Sparkles,
  ScanLine,
  PenTool,
  Download,
  FolderOpen
} from 'lucide-react';
import { SignatureQuickModal } from './SignatureQuickModal';

interface MemberDetailModalProps {
  member: Member;
  contributions: Contribution[];
  trainings: TrainingProgram[];
  config: ChurchConfig;
  allMembers?: Member[];
  onClose: () => void;
  onEdit: (member: Member) => void;
  onShowBadge: (member: Member) => void;
  onViewReceipt: (contribution: Contribution) => void;
  onUpdatePhoto?: (memberId: string, photoUrl: string | undefined) => void;
  onUpdateMember?: (updated: Member) => void;
  onPrintForm?: (member: Member) => void;
  onOpenPastoralCard?: (member: Member) => void;
  onOpenCardDesigner?: (member: Member, type?: 'member_card' | 'baptism_card') => void;
  onOpenWhatsApp?: (member: Member) => void;
  onOpenAnnualTithingCertificate?: (member: Member) => void;
  onViewCertificate?: (member: Member, program: TrainingProgram, enrollment: any) => void;
  onOpenUniversalDocumentScanner?: (member: Member) => void;
  canEditMember?: boolean;
  canViewPrivateDetails?: boolean;
  canViewTreasury?: boolean;
  canViewTrainings?: boolean;
  isPastor?: boolean;
}

export const MemberDetailModal: React.FC<MemberDetailModalProps> = ({
  member,
  contributions,
  trainings,
  config,
  allMembers = [],
  onClose,
  onEdit,
  onShowBadge,
  onViewReceipt,
  onUpdatePhoto,
  onUpdateMember,
  onPrintForm,
  onOpenPastoralCard,
  onOpenCardDesigner,
  onOpenWhatsApp,
  onOpenAnnualTithingCertificate,
  onViewCertificate,
  onOpenUniversalDocumentScanner,
  canEditMember = true,
  canViewPrivateDetails = true,
  canViewTreasury = true,
  canViewTrainings = true,
  isPastor = true,
}) => {
  const badge = getStatusBadge(member.status);
  const deptColor = getDepartmentColor(member.department);
  const ageInfo = classifyMemberAge(member);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);
  const [isExportMobileOpen, setIsExportMobileOpen] = useState(false);
  const [isPastoralCareOpen, setIsPastoralCareOpen] = useState(false);
  const [isSignatureModalOpen, setIsSignatureModalOpen] = useState(false);
  const [pastoralRecords, setPastoralRecords] = useState<PastoralCareRecord[]>(() =>
    StorageService.getPastoralCareRecordsByMember(member.id)
  );
  const [linkedScannedDocs, setLinkedScannedDocs] = useState<ScannedDocumentArchive[]>(() =>
    StorageService.getScannedDocumentsByEntity(member.id)
  );
  const [previewDocImage, setPreviewDocImage] = useState<{ url: string; title: string } | null>(null);

  const [currentMember, setCurrentMember] = useState<Member>(member);
  const [isUploadingRecto, setIsUploadingRecto] = useState<boolean>(false);
  const [isUploadingVerso, setIsUploadingVerso] = useState<boolean>(false);
  const [isScanningIdDoc, setIsScanningIdDoc] = useState<boolean>(false);
  const [confirmDeleteDocSide, setConfirmDeleteDocSide] = useState<'recto' | 'verso' | null>(null);
  const [idDocSuccessToast, setIdDocSuccessToast] = useState<string | null>(null);
  const [idDocScanFeedback, setIdDocScanFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
    details?: string;
  } | null>(null);

  React.useEffect(() => {
    setCurrentMember(member);
    setLinkedScannedDocs(StorageService.getScannedDocumentsByEntity(member.id));
  }, [member]);

  const handleScanMemberDoc = async (rectoOverride?: string, versoOverride?: string) => {
    const recto = rectoOverride !== undefined ? rectoOverride : currentMember.idDocumentRectoUrl;
    const verso = versoOverride !== undefined ? versoOverride : currentMember.idDocumentVersoUrl;

    if (!recto && !verso) {
      setIdDocScanFeedback({
        type: 'error',
        message: "Veuillez d'abord ajouter une photo (recto ou verso) de la pièce d'identité.",
      });
      return;
    }

    setIsScanningIdDoc(true);
    setIdDocScanFeedback(null);

    try {
      const result = await scanIdDocument(recto, verso);
      if (!result.success || !result.data) {
        throw new Error(result.error || "Impossible de lire la pièce d'identité.");
      }

      const data = result.data;
      const updated: Member = {
        ...currentMember,
        firstName: data.firstName || currentMember.firstName,
        lastName: data.lastName || currentMember.lastName,
        gender: data.gender || currentMember.gender,
        birthDate: data.birthDate || currentMember.birthDate,
        birthPlace: data.birthPlace || currentMember.birthPlace,
        nationality: data.nationality || currentMember.nationality,
        idDocumentType: data.idDocumentType || currentMember.idDocumentType,
        idDocumentTypeOther: data.idDocumentTypeOther || currentMember.idDocumentTypeOther,
        idDocumentNumber: data.idDocumentNumber || currentMember.idDocumentNumber,
        profession: data.profession || currentMember.profession,
        address: data.address || currentMember.address,
        city: data.city || currentMember.city,
      };

      StorageService.updateMember(updated);
      setCurrentMember(updated);

      setIdDocScanFeedback({
        type: 'success',
        message: "Pièce d'identité lue avec succès ! Les informations du membre ont été automatiquement actualisées.",
        details: result.appliedSummary?.join(' • '),
      });
    } catch (err: any) {
      console.error('Scan member ID doc error:', err);
      setIdDocScanFeedback({
        type: 'error',
        message: err?.message || "Erreur lors de la lecture intelligente de la pièce d'identité.",
      });
    } finally {
      setIsScanningIdDoc(false);
    }
  };

  const handleUpdateIdDocImage = async (side: 'recto' | 'verso', file: File) => {
    if (side === 'recto') setIsUploadingRecto(true);
    else setIsUploadingVerso(true);

    try {
      const optimized = await compressIdDocumentImage(file);
      const updated: Member = {
        ...currentMember,
        idDocumentRectoUrl: side === 'recto' ? optimized : currentMember.idDocumentRectoUrl,
        idDocumentVersoUrl: side === 'verso' ? optimized : currentMember.idDocumentVersoUrl,
      };
      StorageService.updateMember(updated);
      setCurrentMember(updated);
      setIdDocSuccessToast(`Photo ${side === 'recto' ? 'Recto' : 'Verso'} de la pièce enregistrée avec succès !`);
      setTimeout(() => setIdDocSuccessToast(null), 3500);

      // Auto-scan et extraction des infos immédiatement après l'ajout !
      await handleScanMemberDoc(
        side === 'recto' ? optimized : currentMember.idDocumentRectoUrl,
        side === 'verso' ? optimized : currentMember.idDocumentVersoUrl
      );
    } catch (err: any) {
      setIdDocScanFeedback({
        type: 'error',
        message: err?.message || "Erreur lors du traitement de l'image.",
      });
    } finally {
      if (side === 'recto') setIsUploadingRecto(false);
      else setIsUploadingVerso(false);
    }
  };

  const handleDeleteIdDocImage = (side: 'recto' | 'verso') => {
    const updated: Member = {
      ...currentMember,
      idDocumentRectoUrl: side === 'recto' ? undefined : currentMember.idDocumentRectoUrl,
      idDocumentVersoUrl: side === 'verso' ? undefined : currentMember.idDocumentVersoUrl,
    };
    StorageService.updateMember(updated);
    setCurrentMember(updated);
    setConfirmDeleteDocSide(null);
  };

  const handleQuickPhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onUpdatePhoto) return;

    setIsProcessingPhoto(true);
    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      const img = new Image();
      img.onload = () => {
        const TARGET_SIZE = 320;
        const canvas = document.createElement('canvas');
        canvas.width = TARGET_SIZE;
        canvas.height = TARGET_SIZE;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          onUpdatePhoto(member.id, result);
          setIsProcessingPhoto(false);
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const startX = (img.width - minSide) / 2;
        const startY = (img.height - minSide) / 2;
        ctx.drawImage(img, startX, startY, minSide, minSide, 0, 0, TARGET_SIZE, TARGET_SIZE);
        const optimizedUrl = canvas.toDataURL('image/jpeg', 0.88);
        onUpdatePhoto(member.id, optimizedUrl);
        setIsProcessingPhoto(false);
      };
      img.onerror = () => setIsProcessingPhoto(false);
      img.src = result;
    };
    reader.onerror = () => setIsProcessingPhoto(false);
    reader.readAsDataURL(file);
    if (e.target) e.target.value = '';
  };

  // Member contributions
  const memberContribs = contributions.filter(
    (c) => c.memberId === member.id || c.donorName.toLowerCase().includes(member.lastName.toLowerCase())
  );
  const totalMemberContribAmount = memberContribs.reduce((sum, c) => sum + c.amount, 0);

  // Member trainings
  const enrolledTrainings = trainings.filter((t) =>
    t.enrollments.some((e) => e.memberId === member.id)
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (previewDocImage) {
          setPreviewDocImage(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, previewDocImage]);

  return (
    <>
      <div 
        className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
        onClick={onClose}
      >
        <div 
          className="relative bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 my-auto"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header with Church Cover */}
          <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-900 p-4 sm:p-5 text-white relative shrink-0">
          <button
            onClick={onClose}
            className="absolute top-3.5 right-3.5 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3.5 pr-8">
            <div className="relative group shrink-0 self-start sm:self-center">
              <div className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl overflow-hidden shadow-lg border-2 border-amber-400/80 ${!member.photoUrl ? (member.avatarBg || 'bg-blue-600') : 'bg-slate-800'} text-white flex items-center justify-center text-xl font-bold font-serif relative`}>
                {member.photoUrl ? (
                  <img
                    src={member.photoUrl}
                    alt={`${member.firstName} ${member.lastName}`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span>{member.firstName.charAt(0)}{member.lastName.charAt(0)}</span>
                )}

                {isProcessingPhoto && (
                  <div className="absolute inset-0 bg-slate-950/70 flex items-center justify-center text-[10px] text-white">
                    ...
                  </div>
                )}
              </div>

              {/* Quick photo change button */}
              {canEditMember && onUpdatePhoto && (
                <button
                  onClick={() => fileInputRef.current?.click()}
                  title="Modifier la photo d'identité"
                  className="absolute -bottom-1.5 -right-1.5 p-1.5 rounded-full bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md transition-transform hover:scale-105 cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleQuickPhotoChange}
              className="hidden"
            />
            
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 font-mono font-semibold border border-amber-500/30">
                  {member.matricule}
                </span>
                <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${badge.bg} ${badge.color}`}>
                  {badge.label}
                </span>
                <span className={`text-xs px-2.5 py-0.5 rounded-full font-semibold border ${ageInfo.group.badgeClass}`}>
                  {ageInfo.mentionText}
                </span>
                {member.isBaptized && (
                  <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-teal-50 text-teal-700 border border-teal-200 flex items-center gap-1">
                    <Droplets className="w-3 h-3" /> Baptisé
                  </span>
                )}
              </div>
              <h2 className="text-lg sm:text-xl font-bold font-serif text-white truncate">
                {member.firstName} {member.lastName}
              </h2>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-300">
                {member.profession && (
                  <span className="flex items-center gap-1 text-amber-300 font-medium">
                    <Briefcase className="w-3 h-3" />
                    <span>{member.profession}</span>
                  </span>
                )}
                <span>
                  Département : <span className="font-semibold text-white">{member.department}</span> • Cellule : {member.cellGroup}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Body Content (Action Bar + Details inside scrollable area so nothing is crushed) */}
        <div className="p-4 sm:p-6 space-y-5 overflow-y-auto min-h-0 flex-1">
          {/* Action Bar */}
          <div className="bg-slate-50 dark:bg-slate-800/70 p-3 rounded-2xl border border-slate-200 dark:border-slate-700 flex flex-col gap-2.5 text-xs">
            <div className="text-slate-500 dark:text-slate-400">
              Fidèle enregistré depuis le <span className="font-semibold text-slate-700 dark:text-slate-200">{formatDate(member.joinDate)}</span>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {/* WhatsApp & SMS Pastoral Messaging */}
              {onOpenWhatsApp && (
                <button
                  onClick={() => onOpenWhatsApp(member)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                  title="Envoyer un message pastoral personnalisé sur WhatsApp ou SMS en 1 clic"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Message WhatsApp</span>
                </button>
              )}

              {/* Annual Tithing Certificate */}
              {canViewTreasury && onOpenAnnualTithingCertificate && (
                <button
                  onClick={() => onOpenAnnualTithingCertificate(member)}
                  className="px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700 hover:bg-amber-100 font-bold transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                  title="Générer l'attestation annuelle récapitulative des dîmes et libéralités chrétiennes (Format A4)"
                >
                  <FileText className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
                  <span>Attestation Dîmes</span>
                </button>
              )}

              {/* Export registration card to another mobile phone */}
              {canEditMember && (
                <button
                  onClick={() => setIsExportMobileOpen(true)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700 hover:bg-emerald-100 font-semibold transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                  title="Exporter la fiche d'inscription vers un autre téléphone par QR Code, WhatsApp, Bluetooth ou Fichier"
                >
                  <Smartphone className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Transférer vers Mobile</span>
                </button>
              )}

              {/* Pastoral Care (Cure d'Âme Word / PDF / Notes) */}
              {canViewPrivateDetails && (
                <button
                  onClick={() => setIsPastoralCareOpen(true)}
                  className="px-3 py-1.5 rounded-lg bg-purple-50 dark:bg-purple-950/50 text-purple-800 dark:text-purple-200 border border-purple-300 dark:border-purple-700 hover:bg-purple-100 font-semibold transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                  title="Consulter ou insérer une fiche de cure d'âme Word / PDF imprimable"
                >
                  <HeartHandshake className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                  <span>Cure d'Âme ({pastoralRecords.length})</span>
                </button>
              )}

              {canEditMember && onPrintForm && (
                <button
                  onClick={() => onPrintForm(member)}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-amber-300 border border-slate-700 font-medium transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                  title="Imprimer la fiche de renseignement officielle du membre"
                >
                  <Printer className="w-3.5 h-3.5 text-amber-400" />
                  <span>Imprimer la Fiche</span>
                </button>
              )}

              {isPastor && onOpenPastoralCard && (
                <button
                  onClick={() => onOpenPastoralCard(member)}
                  className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-slate-900 to-indigo-950 hover:from-slate-800 hover:to-indigo-900 text-amber-300 font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs border border-amber-500/40"
                  title="Émettre la carte pastorale ou missionnaire officielle (Réservé au Pasteur Fondateur)"
                >
                  <Crown className="w-3.5 h-3.5 text-amber-400" />
                  <span>Carte Pastorale / Missionnaire</span>
                </button>
              )}

              {canEditMember && onOpenCardDesigner && (
                <>
                  <button
                    onClick={() => onOpenCardDesigner(member, 'member_card')}
                    className="px-3 py-1.5 rounded-lg bg-amber-500/20 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700 hover:bg-amber-500/30 font-bold transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                    title="Concevoir la carte de membre officielle (Recto/Verso, thèmes & QR Code)"
                  >
                    <CreditCard className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
                    <span>Concevoir Carte Membre</span>
                  </button>
                  <button
                    onClick={() => onOpenCardDesigner(member, 'baptism_card')}
                    className="px-3 py-1.5 rounded-lg bg-sky-500/20 text-sky-950 dark:text-sky-200 border border-sky-300 dark:border-sky-700 hover:bg-sky-500/30 font-bold transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                    title="Concevoir le certificat ou la carte de baptême par immersion"
                  >
                    <Droplets className="w-3.5 h-3.5 text-sky-700 dark:text-sky-400" />
                    <span>Carte / Baptême</span>
                  </button>
                </>
              )}

              {canEditMember && (
                <button
                  onClick={() => onShowBadge(member)}
                  className="px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700 hover:bg-amber-100 font-medium transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <IdCard className="w-3.5 h-3.5" />
                  Carte GES-E-PRO
                </button>
              )}

              {canEditMember && onOpenUniversalDocumentScanner && (
                <button
                  onClick={() => onOpenUniversalDocumentScanner(currentMember)}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-amber-300 border border-amber-500/40 font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                  title="Scanner un document pour compléter cette fiche ou archiver un justificatif"
                >
                  <ScanLine className="w-3.5 h-3.5 text-amber-400" />
                  <span>Scanner un document</span>
                </button>
              )}

              {canEditMember ? (
                <button
                  onClick={() => onEdit(member)}
                  className="px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-200 border border-blue-200 dark:border-blue-700 hover:bg-blue-100 font-medium transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Edit className="w-3.5 h-3.5" />
                  Modifier
                </button>
              ) : (
                <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 text-xs font-medium flex items-center gap-1">
                  <Lock className="w-3 h-3 text-slate-400" />
                  Lecture Seule
                </span>
              )}
            </div>
          </div>
          {/* Coordinates & Personal Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs text-slate-700">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-blue-600" />
                Coordonnées & Contact
              </h3>
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-slate-400" />
                <span className="font-medium text-slate-900">{member.phone || 'Non renseigné'}</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                <span>{member.email || 'Non renseigné'}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                <span>
                  <strong className="text-slate-900">
                    Quartier : {extractMemberNeighborhood(currentMember, StorageService.getHomeCells())}
                  </strong>
                  {member.address ? ` • ${member.address}` : ''}
                  {member.city ? `, ${member.city}` : ''}
                </span>
              </div>
              {member.profession && (
                <div className="flex items-center gap-2">
                  <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                  <span className="font-medium text-slate-800">Profession : <strong className="text-slate-900">{member.profession}</strong></span>
                </div>
              )}
              {member.emergencyContact && (
                <div className="pt-2 border-t border-slate-200 text-slate-500">
                  <span className="font-semibold text-slate-700">Contact d'urgence:</span> {member.emergencyContact}
                </div>
              )}
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs text-slate-700">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Calendar className="w-4 h-4 text-amber-600" />
                Informations Spirituelles
              </h3>
              <div>
                <span className="text-slate-500">Genre & État civil : </span>
                <span className="font-semibold text-slate-800">
                  {member.gender === 'M' ? 'Homme' : 'Femme'} • {member.maritalStatus}
                </span>
              </div>
              {currentMember.birthDate && (
                <div>
                  <span className="text-slate-500">Date & Lieu de naissance : </span>
                  <span className="font-semibold text-slate-800">
                    {formatDate(currentMember.birthDate)}
                    {currentMember.birthPlace ? ` à ${currentMember.birthPlace}` : ''}
                  </span>
                </div>
              )}
              <div>
                <span className="text-slate-500">Tranche d'âge / Catégorie : </span>
                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold border ${classifyMemberAge(currentMember).group.badgeClass}`}>
                  {classifyMemberAge(currentMember).mentionText} • {classifyMemberAge(currentMember).rangeLabel}
                </span>
              </div>
              {currentMember.nationality && (
                <div>
                  <span className="text-slate-500">Nationalité : </span>
                  <span className="font-semibold text-slate-800">{currentMember.nationality}</span>
                </div>
              )}
              <div className="sm:col-span-2 p-2.5 rounded-xl bg-teal-50/80 border border-teal-200">
                <span className="text-teal-950 font-bold block mb-1">Statut du Baptême : </span>
                {member.isBaptized ? (
                  <div className="space-y-1 text-teal-900">
                    <p className="font-semibold flex items-center gap-1.5 flex-wrap">
                      <Droplets className="w-3.5 h-3.5 text-teal-600" />
                      <span>Baptisé par immersion le {formatDate(member.baptismDate)} {member.baptismLocation ? `à ${member.baptismLocation}` : ''}</span>
                    </p>
                    {member.baptismOfficiant ? (
                      <p className="text-xs text-slate-800 font-medium flex items-center gap-1.5 bg-white/70 px-2 py-1 rounded-lg border border-teal-200/80">
                        <Church className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                        <span>Baptême administré par le Pasteur : <strong className="text-teal-950 font-bold">{member.baptismOfficiant}</strong></span>
                      </p>
                    ) : (
                      <p className="text-[11px] text-teal-700/80 italic">
                        {canEditMember
                          ? 'Pasteur officiant : non renseigné (cliquez sur "Modifier" pour l\'ajouter)'
                          : 'Pasteur officiant : non renseigné'}
                      </p>
                    )}
                  </div>
                ) : (
                  <span className="font-semibold text-amber-700">
                    Non encore baptisé par immersion (En préparation)
                  </span>
                )}
              </div>
              <div>
                <span className="text-slate-500">Cellule de Prière : </span>
                <span className="font-semibold text-slate-800">{member.cellGroup}</span>
              </div>
            </div>
          </div>

          {/* Pièce d'Identité & Justificatif Officiel (Secrétariat & Direction) */}
          {(canEditMember || isPastor) && (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-3">
            <div className="flex items-center justify-between border-b pb-1.5 border-slate-200 flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-amber-600" />
                <h3 className="font-bold text-slate-900 text-sm">
                  Pièce d'Identité & Justificatif Officiel
                </h3>
                {currentMember.idDocumentType ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold text-[10px]">
                    {currentMember.idDocumentType === 'Autre' ? (currentMember.idDocumentTypeOther || 'Autre') : currentMember.idDocumentType}
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-600 font-semibold text-[10px]">
                    À compléter
                  </span>
                )}
              </div>

              <button
                type="button"
                disabled={isScanningIdDoc || (!currentMember.idDocumentRectoUrl && !currentMember.idDocumentVersoUrl)}
                onClick={() => handleScanMemberDoc()}
                className="px-2.5 py-1 rounded-lg bg-linear-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 text-white font-bold text-[11px] flex items-center gap-1.5 shadow-2xs cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                title="Lire la pièce d'identité avec l'IA et actualiser automatiquement la fiche du membre"
              >
                {isScanningIdDoc ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Lecture IA...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-amber-200" />
                    <span>Lire la pièce & Actualiser</span>
                  </>
                )}
              </button>
            </div>

            {/* État de lecture IA en cours */}
            {isScanningIdDoc && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-950 flex flex-col gap-1.5 animate-pulse">
                <div className="flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-amber-600" />
                  <span className="font-bold text-xs">Lecture intelligente de la pièce d'identité en cours...</span>
                </div>
                <p className="text-[11px] text-amber-800">
                  Extraction du Nom, Prénom, Date et Lieu de naissance et Numéro officiel pour actualiser la fiche.
                </p>
              </div>
            )}

            {/* Notification de résultat de lecture IA */}
            {idDocScanFeedback && (
              <div
                className={`p-3 rounded-xl border flex items-start gap-2 text-xs animate-in fade-in ${
                  idDocScanFeedback.type === 'success'
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                    : 'bg-rose-50 border-rose-300 text-rose-950'
                }`}
              >
                {idDocScanFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                )}
                <div className="flex-1 min-w-0">
                  <div className="font-bold flex items-center justify-between">
                    <span>{idDocScanFeedback.message}</span>
                    <button
                      type="button"
                      onClick={() => setIdDocScanFeedback(null)}
                      className="text-slate-400 hover:text-slate-600 cursor-pointer ml-2"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {idDocScanFeedback.details && (
                    <p className="mt-1 text-[11px] font-semibold text-emerald-800">
                      Champs mis à jour : {idDocScanFeedback.details}
                    </p>
                  )}
                </div>
              </div>
            )}

            {idDocSuccessToast && (
              <div className="p-2 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center gap-2 animate-in fade-in">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{idDocSuccessToast}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-slate-500">Nature du document : </span>
                <span className="font-semibold text-slate-900">
                  {currentMember.idDocumentType === 'Autre' ? (currentMember.idDocumentTypeOther || 'Autre pièce') : (currentMember.idDocumentType || 'Non spécifié')}
                </span>
              </div>
              <div>
                <span className="text-slate-500">N° de la pièce : </span>
                <span className="font-mono font-bold text-slate-900">
                  {currentMember.idDocumentNumber || 'Non renseigné'}
                </span>
              </div>
            </div>

            {/* Photos Recto & Verso Upload & Preview */}
            <div className="pt-2 border-t border-slate-200 space-y-3">
              <span className="text-[11px] font-bold text-slate-700 block">
                Images de la Pièce d'Identité (Recto & Verso) :
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Recto */}
                <div className="space-y-1.5">
                  <span className="text-[11px] font-bold text-slate-600 flex items-center justify-between">
                    <span>Face Recto (Avant)</span>
                    {currentMember.idDocumentRectoUrl && <span className="text-emerald-600 text-[10px] font-bold">✓ Enregistrée</span>}
                  </span>

                  {currentMember.idDocumentRectoUrl ? (
                    <div className="p-2 rounded-xl bg-white border border-amber-300 shadow-2xs flex items-center gap-3">
                      <img 
                        src={currentMember.idDocumentRectoUrl} 
                        alt="Recto" 
                        onClick={() => setPreviewDocImage({ url: currentMember.idDocumentRectoUrl!, title: `Pièce d'Identité (Recto) • ${currentMember.firstName} ${currentMember.lastName}` })}
                        className="w-16 h-12 object-cover rounded-lg border border-slate-200 cursor-pointer hover:scale-105 transition-transform shrink-0" 
                        title="Cliquer pour agrandir"
                      />
                      <div className="flex-1 min-w-0">
                        <span className="font-bold text-slate-800 text-xs block truncate">Photo Recto</span>
                        <div className="flex items-center gap-2 mt-1">
                          <button
                            type="button"
                            onClick={() => setPreviewDocImage({ url: currentMember.idDocumentRectoUrl!, title: `Pièce d'Identité (Recto) • ${currentMember.firstName} ${currentMember.lastName}` })}
                            className="text-[10px] text-amber-700 hover:underline flex items-center gap-1 cursor-pointer font-semibold"
                          >
                            <Eye className="w-3 h-3" />
                            <span>Agrandir</span>
                          </button>
                          <span className="text-slate-300">•</span>
                          {confirmDeleteDocSide === 'recto' ? (
                            <span className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleDeleteIdDocImage('recto')}
                                className="text-[10px] text-rose-700 font-bold hover:underline cursor-pointer"
                              >
                                Confirmer
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteDocSide(null)}
                                className="text-[10px] text-slate-500 font-semibold hover:underline cursor-pointer"
                              >
                                Annuler
                              </button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteDocSide('recto')}
                              className="text-[10px] text-rose-600 hover:underline flex items-center gap-1 cursor-pointer font-semibold"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Retirer</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 rounded-xl bg-white border-2 border-dashed border-slate-300 text-center space-y-2">
                      {isUploadingRecto ? (
                        <div className="py-2 flex items-center justify-center gap-2 text-amber-700 font-bold text-xs">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Optimisation de l'image...</span>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center justify-center gap-2">
                            <label className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors">
                              <Camera className="w-3.5 h-3.5 stroke-[2.5]" />
                              <span>Prendre Photo</span>
                              <input
                                type="file"
                                accept="image/*"
                                capture="environment"
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) handleUpdateIdDocImage('recto', file);
                                }}
                              />
                            </label>
                            <label className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] flex items-center gap-1.5 cursor-pointer border border-slate-300 transition-colors">
                              <Upload className="w-3.5 h-3.5 text-slate-600" />
                              <span>Importer Recto</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) handleUpdateIdDocImage('recto', file);
                                }}
                              />
                            </label>
                          </div>
                          <p className="text-[10px] text-slate-400">Scanner la face avant de la pièce</p>
                        </>
                      )}
                    </div>
                  )}
                </div>

                {/* Verso */}
                <div className="space-y-1.5">
                  <span className="text-[11px] font-bold text-slate-600 flex items-center justify-between">
                    <span>Face Verso (Arrière)</span>
                    {currentMember.idDocumentVersoUrl && <span className="text-emerald-600 text-[10px] font-bold">✓ Enregistrée</span>}
                  </span>

                  {currentMember.idDocumentVersoUrl ? (
                    <div className="p-2 rounded-xl bg-white border border-amber-300 shadow-2xs flex items-center gap-3">
                      <img 
                        src={currentMember.idDocumentVersoUrl} 
                        alt="Verso" 
                        onClick={() => setPreviewDocImage({ url: currentMember.idDocumentVersoUrl!, title: `Pièce d'Identité (Verso) • ${currentMember.firstName} ${currentMember.lastName}` })}
                        className="w-16 h-12 object-cover rounded-lg border border-slate-200 cursor-pointer hover:scale-105 transition-transform shrink-0" 
                        title="Cliquer pour agrandir"
                      />
                      <div className="flex-1 min-w-0">
                        <span className="font-bold text-slate-800 text-xs block truncate">Photo Verso</span>
                        <div className="flex items-center gap-2 mt-1">
                          <button
                            type="button"
                            onClick={() => setPreviewDocImage({ url: currentMember.idDocumentVersoUrl!, title: `Pièce d'Identité (Verso) • ${currentMember.firstName} ${currentMember.lastName}` })}
                            className="text-[10px] text-amber-700 hover:underline flex items-center gap-1 cursor-pointer font-semibold"
                          >
                            <Eye className="w-3 h-3" />
                            <span>Agrandir</span>
                          </button>
                          <span className="text-slate-300">•</span>
                          {confirmDeleteDocSide === 'verso' ? (
                            <span className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleDeleteIdDocImage('verso')}
                                className="text-[10px] text-rose-700 font-bold hover:underline cursor-pointer"
                              >
                                Confirmer
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteDocSide(null)}
                                className="text-[10px] text-slate-500 font-semibold hover:underline cursor-pointer"
                              >
                                Annuler
                              </button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteDocSide('verso')}
                              className="text-[10px] text-rose-600 hover:underline flex items-center gap-1 cursor-pointer font-semibold"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Retirer</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 rounded-xl bg-white border-2 border-dashed border-slate-300 text-center space-y-2">
                      {isUploadingVerso ? (
                        <div className="py-2 flex items-center justify-center gap-2 text-amber-700 font-bold text-xs">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Optimisation de l'image...</span>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center justify-center gap-2">
                            <label className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors">
                              <Camera className="w-3.5 h-3.5 stroke-[2.5]" />
                              <span>Prendre Photo</span>
                              <input
                                type="file"
                                accept="image/*"
                                capture="environment"
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) handleUpdateIdDocImage('verso', file);
                                }}
                              />
                            </label>
                            <label className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] flex items-center gap-1.5 cursor-pointer border border-slate-300 transition-colors">
                              <Upload className="w-3.5 h-3.5 text-slate-600" />
                              <span>Importer Verso</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) handleUpdateIdDocImage('verso', file);
                                }}
                              />
                            </label>
                          </div>
                          <p className="text-[10px] text-slate-400">Scanner la face arrière de la pièce</p>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
          )}

          {/* Signature Conservée du Fidèle */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
              <div className="flex items-center gap-2">
                <PenTool className="w-4 h-4 text-blue-700" />
                <span className="font-bold text-slate-900 text-sm">Signature Manuscrite Conservée</span>
              </div>
              {canEditMember && (
                <button
                  type="button"
                  onClick={() => setIsSignatureModalOpen(true)}
                  className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <PenTool className="w-3.5 h-3.5" />
                  <span>{currentMember.signatureUrl ? 'Modifier la signature' : 'Signer maintenant'}</span>
                </button>
              )}
            </div>

            {currentMember.signatureUrl ? (
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="h-16 w-48 rounded-lg bg-white border border-slate-300 flex items-center justify-center p-2 shrink-0">
                  <img
                    src={currentMember.signatureUrl}
                    alt={`Signature ${currentMember.firstName} ${currentMember.lastName}`}
                    className="max-h-full max-w-full object-contain"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="space-y-1">
                  <div className="font-bold text-emerald-700 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Signature conservée et prête à l'emploi</span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Utilisée automatiquement sur la fiche d'inscription, les cartes membres/baptême, les attestations et reçus.
                  </p>
                  {currentMember.signatureUpdatedAt && (
                    <span className="text-[10px] text-slate-400 block">
                      Mise à jour le {formatDate(currentMember.signatureUpdatedAt)}
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-slate-500 italic">
                {canEditMember
                  ? 'Aucune signature enregistrée pour ce fidèle. Cliquez sur « Signer maintenant » pour capturer et conserver sa signature.'
                  : 'Aucune signature enregistrée pour ce fidèle.'}
              </p>
            )}
          </div>

          {/* Documents Scannés Archivés liés au Membre */}
          {(canEditMember || isPastor) && linkedScannedDocs.length > 0 && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2.5">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <div className="flex items-center gap-2">
                  <FolderOpen className="w-4 h-4 text-amber-600" />
                  <span className="font-bold text-slate-900 text-sm">
                    Documents Scannés Archivés ({linkedScannedDocs.length})
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {linkedScannedDocs.map((doc) => (
                  <div
                    key={doc.id}
                    className="p-2.5 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 truncate">{doc.title}</div>
                      <div className="text-[10px] text-slate-500 truncate">
                        {doc.documentCategory} • {new Date(doc.scannedAt).toLocaleDateString('fr-FR')}
                        {doc.hasFileBlob ? ` • ${formatFileSize(doc.fileSize)}` : ''}
                      </div>
                    </div>
                    {doc.hasFileBlob && (
                      <div className="flex items-center gap-1 shrink-0">
                        {doc.mimeType.startsWith('image/') && (
                          <button
                            type="button"
                            onClick={async () => {
                              const blob = await getDocumentBlob(doc.id);
                              if (blob) setPreviewDocImage({ url: blob, title: doc.title });
                            }}
                            className="p-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 cursor-pointer"
                            title="Aperçu"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={async () => {
                            const blob = await getDocumentBlob(doc.id);
                            if (!blob) return;
                            const a = document.createElement('a');
                            a.href = blob;
                            a.download = doc.fileName || doc.title;
                            document.body.appendChild(a);
                            a.click();
                            document.body.removeChild(a);
                          }}
                          className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 cursor-pointer"
                          title="Télécharger"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        {canEditMember && (
                          <button
                            type="button"
                            onClick={() => {
                              StorageService.deleteScannedDocument(doc.id);
                              setLinkedScannedDocs(StorageService.getScannedDocumentsByEntity(member.id));
                            }}
                            className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                            title="Supprimer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Renseignements Membre venant d'une autre communauté */}
          {(member.isFromAnotherChurch || member.originChurchName) && (
            <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-slate-700 space-y-2.5">
              <h3 className="font-bold text-amber-950 text-sm flex items-center gap-2">
                <Church className="w-4 h-4 text-amber-600" />
                Provenance & Église d'Origine
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-slate-500">Communauté d'origine : </span>
                  <span className="font-bold text-slate-900">{member.originChurchName || 'Non spécifié'}</span>
                </div>
                <div>
                  <span className="text-slate-500">Ville d'origine : </span>
                  <span className="font-semibold text-slate-900">{member.originCity || 'Non spécifié'}</span>
                </div>
                {member.departureReason && (
                  <div className="sm:col-span-2">
                    <span className="text-slate-500">Motif de départ : </span>
                    <span className="font-medium text-slate-800">{member.departureReason}</span>
                  </div>
                )}
                {member.originContactPerson && (
                  <div>
                    <span className="text-slate-500">Responsable / Contact : </span>
                    <span className="font-semibold text-slate-900">{member.originContactPerson}</span>
                  </div>
                )}
                {member.stayDuration && (
                  <div>
                    <span className="text-slate-500">Temps de séjour : </span>
                    <span className="font-semibold text-slate-900">{member.stayDuration}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Prayer Requests & Pastoral Notes (Confidentialité Pastorale stricte) */}
          {canViewPrivateDetails && (member.prayerRequests || member.pastoralNotes) && (
            <div className="space-y-3">
              {member.prayerRequests && (
                <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-200 text-xs">
                  <h4 className="font-bold text-amber-900 flex items-center gap-1.5 mb-1.5">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-700" />
                    Sujet de Prière & Intercession
                  </h4>
                  <p className="text-amber-950 whitespace-pre-line leading-relaxed italic">
                    « {member.prayerRequests} »
                  </p>
                </div>
              )}

              {member.pastoralNotes && (
                <div className="p-4 rounded-xl bg-slate-100 border border-slate-200 text-xs">
                  <h4 className="font-bold text-slate-900 mb-1">Notes Pastorales (Confidentiel)</h4>
                  <p className="text-slate-700 whitespace-pre-line leading-relaxed">
                    {member.pastoralNotes}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Formations suivies */}
          {canViewTrainings && (
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-indigo-600" />
              Parcours de Formation GES-E-PRO ({enrolledTrainings.length})
            </h3>

            {enrolledTrainings.length === 0 ? (
              <p className="text-xs text-slate-500 italic p-3 bg-slate-50 rounded-lg border border-slate-100">
                Ce fidèle n'est encore inscrit à aucun programme d'enseignement ou d'école de délivrance.
              </p>
            ) : (
              <div className="space-y-2">
                {enrolledTrainings.map((prog) => {
                  const enrollment = prog.enrollments.find((e) => e.memberId === member.id);
                  const completedModulesCount = enrollment?.completedModules.length || 0;
                  const totalModules = prog.modules.length;
                  const pct = totalModules > 0 ? Math.round((completedModulesCount / totalModules) * 100) : 0;
                  const isCert = enrollment?.status === 'certifié';

                  return (
                    <div
                      key={prog.id}
                      className="p-3 bg-white rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-slate-900">{prog.title}</div>
                        <div className="text-slate-500 mt-0.5">
                          {prog.code} • {prog.category} • Assiduité : {enrollment?.attendanceRate}%
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="text-right">
                          <span className={`px-2 py-0.5 rounded-full font-medium ${
                            isCert ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'
                          }`}>
                            {isCert ? 'Certifié avec succès' : `En cours (${pct}%)`}
                          </span>
                        </div>

                        {onViewCertificate && enrollment && (
                          <button
                            type="button"
                            onClick={() => onViewCertificate(member, prog, enrollment)}
                            className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1 shadow-2xs transition-all cursor-pointer"
                            title="Voir, personnaliser et imprimer l'attestation ou diplôme officiel"
                          >
                            <Award className="w-3.5 h-3.5" />
                            <span>Diplôme</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          )}

          {/* Historique des Dîmes & Contributions */}
          {canViewTreasury && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <HeartHandshake className="w-4 h-4 text-emerald-600" />
                Historique des Contributions Financières ({memberContribs.length})
              </h3>
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                Cumul : {formatCurrency(totalMemberContribAmount, config.currency)}
              </span>
            </div>

            {memberContribs.length === 0 ? (
              <p className="text-xs text-slate-500 italic p-3 bg-slate-50 rounded-lg border border-slate-100">
                Aucune contribution individuelle enregistrée sous ce nom pour le moment.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600 border border-slate-200 rounded-xl overflow-hidden">
                  <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
                    <tr>
                      <th className="p-2.5">Date</th>
                      <th className="p-2.5">N° Reçu</th>
                      <th className="p-2.5">Type</th>
                      <th className="p-2.5">Moyen</th>
                      <th className="p-2.5 text-right">Montant</th>
                      <th className="p-2.5 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {memberContribs.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50">
                        <td className="p-2.5 whitespace-nowrap">{formatDate(c.date)}</td>
                        <td className="p-2.5 font-mono text-[11px] text-slate-500">{c.receiptNumber}</td>
                        <td className="p-2.5 font-medium text-slate-900">{c.type}</td>
                        <td className="p-2.5 text-slate-500">{c.paymentMethod}</td>
                        <td className="p-2.5 text-right font-semibold text-emerald-700">
                          {formatCurrency(c.amount, c.currency)}
                        </td>
                        <td className="p-2.5 text-center">
                          <button
                            onClick={() => onViewReceipt(c)}
                            className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-amber-50 text-amber-900 hover:bg-amber-100 border border-amber-200"
                          >
                            <Receipt className="w-3 h-3" /> Reçu
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-slate-50 dark:bg-slate-950/70 px-6 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold transition-colors cursor-pointer"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>

      {/* Lightbox Image Preview Modal */}
      {previewDocImage && (
        <div 
          onClick={() => setPreviewDocImage(null)}
          className="fixed inset-0 z-[75] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-in fade-in"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="relative bg-slate-900 rounded-2xl max-w-2xl w-full max-h-[92vh] my-auto flex flex-col p-4 border border-slate-700 shadow-2xl text-white space-y-3"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-2 shrink-0">
              <h4 className="font-bold text-sm text-amber-300 flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-amber-400" />
                {previewDocImage.title}
              </h4>
              <button 
                onClick={() => setPreviewDocImage(null)}
                className="p-1 rounded-full text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-auto flex items-center justify-center bg-black/50 rounded-xl p-2 border border-slate-800">
              <img 
                src={previewDocImage.url} 
                alt="Document preview" 
                className="max-w-full max-h-[65vh] object-contain rounded-lg shadow-lg" 
              />
            </div>
            <div className="flex justify-between items-center text-xs text-slate-400 pt-1 shrink-0">
              <span>Aperçu sécurisé du document</span>
              <a
                href={previewDocImage.url}
                download="document_identite.png"
                className="text-amber-400 hover:underline font-bold"
              >
                Télécharger l'image
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Export Member Registration Card to Another Mobile Phone Modal */}
      {isExportMobileOpen && (
        <ExportMemberToMobileModal
          isOpen={isExportMobileOpen}
          onClose={() => setIsExportMobileOpen(false)}
          member={member}
          config={config}
        />
      )}

      {/* Pastoral Care (Cure d'âme Word / PDF) Modal */}
      {isPastoralCareOpen && (
        <AddEditPastoralCareModal
          isOpen={isPastoralCareOpen}
          onClose={() => setIsPastoralCareOpen(false)}
          members={allMembers.length > 0 ? allMembers : [member]}
          config={config}
          initialMemberId={member.id}
          onSave={(recordData, id) => {
            if (id) {
              const existing = pastoralRecords.find((r) => r.id === id);
              if (existing) {
                StorageService.updatePastoralCareRecord({ ...existing, ...recordData });
              }
            } else {
              StorageService.addPastoralCareRecord(recordData);
            }
            setPastoralRecords(StorageService.getPastoralCareRecordsByMember(member.id));
            setIsPastoralCareOpen(false);
          }}
        />
      )}

      {/* Member Signature Quick Modal */}
      <SignatureQuickModal
        isOpen={isSignatureModalOpen}
        onClose={() => setIsSignatureModalOpen(false)}
        title={`Signature de ${currentMember.firstName} ${currentMember.lastName}`}
        subtitle="Cette signature sera conservée sur la fiche du membre et pour tous ses futurs documents."
        initialSignatureUrl={currentMember.signatureUrl}
        member={currentMember}
        config={config}
        ownerLabel={`${currentMember.firstName} ${currentMember.lastName}`}
        ownerRole={`Membre (${currentMember.matricule})`}
        onApplySignature={(url) => {
          const updated: Member = {
            ...currentMember,
            signatureUrl: url,
            signatureUpdatedAt: url ? new Date().toISOString() : undefined,
          };
          StorageService.updateMember(updated);
          setCurrentMember(updated);
          onUpdateMember?.(updated);
        }}
      />
    </>
  );
};
