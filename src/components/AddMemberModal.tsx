import React, { useState, useMemo, useEffect } from 'react';
import { Member, MemberStatus, Department, HomeCell, AgeGroupId } from '../types';
import { StorageService } from '../services/storage';
import {
  classifyMemberAge,
  ACTIVE_AGE_GROUPS,
  getRecommendedDepartmentByAgeAndGender,
  explainDepartmentAssignment,
  isDemographicDepartment,
} from '../lib/ageGroups';
import {
  extractMemberNeighborhood,
  findMatchingCellsForNeighborhood,
  formatHomeCellLabel,
  getKnownNeighborhoodSuggestions,
} from '../lib/neighborhoods';
import { MemberPhotoUpload } from './MemberPhotoUpload';
import { SignaturePadBox } from './SignaturePadBox';
import { VoiceInputButton } from './VoiceInputButton';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { parseVoiceInputToMemberFields } from '../lib/voiceMemberParser';
import { compressIdDocumentImage } from '../utils/idDocumentCompressor';
import { scanIdDocument } from '../services/idDocumentScanner';
import { 
  X, 
  UserPlus, 
  Save, 
  AlertCircle, 
  Printer, 
  Home, 
  Settings, 
  Church,
  Mic,
  MicOff,
  Sparkles,
  CheckCircle2,
  Volume2,
  FileText,
  Upload,
  Camera,
  Trash2,
  Image,
  CreditCard,
  Loader2,
  Eye,
  ScanLine,
  PenTool,
  ShieldCheck
} from 'lucide-react';

interface AddMemberModalProps {
  memberToEdit?: Member | null;
  onClose: () => void;
  onSave: (memberData: Omit<Member, 'id'> & { matricule?: string }, id?: string) => void;
  onPrintBlankForm?: () => void;
  onOpenHomeCells?: () => void;
  onOpenDevicePermissions?: (focus?: 'camera' | 'microphone') => void;
}

const DEPARTMENTS: Department[] = [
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

const CELL_GROUPS = [
  'Cellule Béthel - Riviera',
  'Cellule Victoire - Angré',
  'Cellule Sion - Yopougon',
  'Cellule Grâce - Marcory',
  'Cellule Réveil - Koumassi',
  'Cellule Espoir - Abobo',
  'Cellule Schékina - Deux Plateaux',
  'Autre / Nouvelle Cellule',
];

const AVATAR_COLORS = [
  'bg-blue-600',
  'bg-indigo-600',
  'bg-emerald-600',
  'bg-amber-600',
  'bg-rose-600',
  'bg-purple-600',
  'bg-teal-600',
  'bg-slate-700',
];

export const AddMemberModal: React.FC<AddMemberModalProps> = ({
  memberToEdit,
  onClose,
  onSave,
  onPrintBlankForm,
  onOpenHomeCells,
  onOpenDevicePermissions,
}) => {
  const homeCells = useMemo(() => StorageService.getHomeCells(), []);
  const branches = useMemo(() => StorageService.getBranches(), []);
  const churchConfig = useMemo(() => StorageService.getConfig(), []);

  const availableCells = useMemo(() => {
    const list = homeCells.map((c) => (c.neighborhood ? `${c.name} - ${c.neighborhood}` : c.name));
    return Array.from(new Set([...list, 'Autre / Nouvelle Cellule']));
  }, [homeCells]);

  const existingMembersList = useMemo(() => StorageService.getMembers(), []);
  const neighborhoodSuggestions = useMemo(
    () => getKnownNeighborhoodSuggestions(existingMembersList, homeCells),
    [existingMembersList, homeCells]
  );

  const [matriculeMode, setMatriculeMode] = useState<'auto' | 'manual'>(
    memberToEdit?.matricule ? 'manual' : 'auto'
  );
  const [customMatricule, setCustomMatricule] = useState(memberToEdit?.matricule || '');
  const [churchId, setChurchId] = useState(memberToEdit?.churchId || branches[0]?.id || 'branch-central');
  const [firstName, setFirstName] = useState(memberToEdit?.firstName || '');
  const [lastName, setLastName] = useState(memberToEdit?.lastName || '');
  const [gender, setGender] = useState<'M' | 'F'>(memberToEdit?.gender || 'M');
  const [phone, setPhone] = useState(memberToEdit?.phone || '');
  const [email, setEmail] = useState(memberToEdit?.email || '');
  const [address, setAddress] = useState(memberToEdit?.address || '');
  const [neighborhood, setNeighborhood] = useState(() => {
    if (memberToEdit?.neighborhood) return memberToEdit.neighborhood;
    if (memberToEdit) {
      const extracted = extractMemberNeighborhood(memberToEdit, homeCells);
      return extracted === 'Non renseigné' ? '' : extracted;
    }
    return '';
  });
  const [city, setCity] = useState(memberToEdit?.city || 'Abidjan');
  const [profession, setProfession] = useState(memberToEdit?.profession || '');
  const [birthDate, setBirthDate] = useState(memberToEdit?.birthDate || '');
  const [ageCategory, setAgeCategory] = useState<AgeGroupId | ''>(
    memberToEdit?.ageCategory && memberToEdit.ageCategory !== 'non_renseigne'
      ? memberToEdit.ageCategory
      : ''
  );
  const [birthPlace, setBirthPlace] = useState(memberToEdit?.birthPlace || '');
  const [nationality, setNationality] = useState(memberToEdit?.nationality || '');
  const [joinDate, setJoinDate] = useState(
    memberToEdit?.joinDate || new Date().toISOString().split('T')[0]
  );
  const [status, setStatus] = useState<MemberStatus>(memberToEdit?.status || 'nouveau');
  const initialRecommendedDept = getRecommendedDepartmentByAgeAndGender({
    birthDate: memberToEdit?.birthDate,
    ageCategory: memberToEdit?.ageCategory,
    gender: memberToEdit?.gender || 'M',
  });
  const [autoAssignDept, setAutoAssignDept] = useState<boolean>(() => {
    if (!memberToEdit) return true;
    return isDemographicDepartment(memberToEdit.department);
  });
  const [department, setDepartment] = useState<Department>(
    memberToEdit?.department || initialRecommendedDept
  );
  const [cellGroup, setCellGroup] = useState(
    memberToEdit?.cellGroup || (availableCells[0] || 'Cellule Béthel - Riviera')
  );
  const [autoAssignCellByNeighborhood, setAutoAssignCellByNeighborhood] = useState<boolean>(!memberToEdit);
  const [isBaptized, setIsBaptized] = useState(memberToEdit?.isBaptized ?? false);
  const [baptismDate, setBaptismDate] = useState(memberToEdit?.baptismDate || '');
  const [baptismLocation, setBaptismLocation] = useState(
    memberToEdit?.baptismLocation || 'Temple Central GES'
  );
  const [baptismOfficiant, setBaptismOfficiant] = useState(
    memberToEdit?.baptismOfficiant || ''
  );
  const [maritalStatus, setMaritalStatus] = useState<Member['maritalStatus']>(
    memberToEdit?.maritalStatus || 'Célibataire'
  );
  const [emergencyContact, setEmergencyContact] = useState(
    memberToEdit?.emergencyContact || ''
  );
  const [prayerRequests, setPrayerRequests] = useState(
    memberToEdit?.prayerRequests || ''
  );
  const [pastoralNotes, setPastoralNotes] = useState(
    memberToEdit?.pastoralNotes || ''
  );
  const [avatarBg, setAvatarBg] = useState(
    memberToEdit?.avatarBg || AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)]
  );
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(memberToEdit?.photoUrl);
  const [signatureUrl, setSignatureUrl] = useState<string | undefined>(memberToEdit?.signatureUrl);
  const [signatureUpdatedAt, setSignatureUpdatedAt] = useState<string | undefined>(
    memberToEdit?.signatureUpdatedAt
  );

  // Renseignements pour les membres venant d'autres églises
  const [isFromAnotherChurch, setIsFromAnotherChurch] = useState<boolean>(
    memberToEdit?.isFromAnotherChurch || Boolean(memberToEdit?.originChurchName)
  );
  const [originChurchName, setOriginChurchName] = useState(memberToEdit?.originChurchName || '');
  const [originCity, setOriginCity] = useState(memberToEdit?.originCity || '');
  const [departureReason, setDepartureReason] = useState(memberToEdit?.departureReason || '');
  const [originContactPerson, setOriginContactPerson] = useState(memberToEdit?.originContactPerson || '');
  const [stayDuration, setStayDuration] = useState(memberToEdit?.stayDuration || '');

  // Pièce d'identité, permis de conduire, passeport, carte CMU ou autre
  const [idDocumentType, setIdDocumentType] = useState<Member['idDocumentType']>(
    memberToEdit?.idDocumentType || undefined
  );
  const [idDocumentTypeOther, setIdDocumentTypeOther] = useState(
    memberToEdit?.idDocumentTypeOther || ''
  );
  const [idDocumentNumber, setIdDocumentNumber] = useState(
    memberToEdit?.idDocumentNumber || ''
  );
  const [idDocumentRectoUrl, setIdDocumentRectoUrl] = useState<string | undefined>(
    memberToEdit?.idDocumentRectoUrl || undefined
  );
  const [idDocumentVersoUrl, setIdDocumentVersoUrl] = useState<string | undefined>(
    memberToEdit?.idDocumentVersoUrl || undefined
  );
  const [isUploadingRecto, setIsUploadingRecto] = useState<boolean>(false);
  const [isUploadingVerso, setIsUploadingVerso] = useState<boolean>(false);
  const [previewDocImage, setPreviewDocImage] = useState<{ url: string; title: string } | null>(null);

  // Automatic AI ID Document Scanning & Recognition State
  const [isScanningIdDocument, setIsScanningIdDocument] = useState<boolean>(false);
  const [idScanFeedback, setIdScanFeedback] = useState<{
    type: 'success' | 'error' | 'info';
    message: string;
    details?: string;
    fieldsCount?: number;
  } | null>(null);

  const handleScanIdDocument = async (rectoUrlOverride?: string, versoUrlOverride?: string) => {
    const rectoToScan = rectoUrlOverride !== undefined ? rectoUrlOverride : idDocumentRectoUrl;
    const versoToScan = versoUrlOverride !== undefined ? versoUrlOverride : idDocumentVersoUrl;

    if (!rectoToScan && !versoToScan) {
      setIdScanFeedback({
        type: 'error',
        message: "Veuillez d'abord prendre une photo ou importer la pièce d'identité (recto ou verso).",
      });
      return;
    }

    setIsScanningIdDocument(true);
    setIdScanFeedback({
      type: 'info',
      message: "Lecture intelligente et extraction des informations par l'IA en cours...",
    });

    try {
      const result = await scanIdDocument(rectoToScan, versoToScan);
      if (!result.success || !result.data) {
        throw new Error(result.error || "Échec de l'analyse automatique de la pièce d'identité.");
      }

      const extracted = result.data;
      const appliedList: string[] = [];

      if (extracted.lastName) {
        setLastName(extracted.lastName);
        appliedList.push(`Nom : ${extracted.lastName}`);
      }
      if (extracted.firstName) {
        setFirstName(extracted.firstName);
        appliedList.push(`Prénom(s) : ${extracted.firstName}`);
      }
      if (extracted.gender) {
        setGender(extracted.gender);
        appliedList.push(`Genre : ${extracted.gender === 'M' ? 'Masculin' : 'Féminin'}`);
      }
      if (extracted.birthDate) {
        setBirthDate(extracted.birthDate);
        appliedList.push(`Date naiss. : ${extracted.birthDate}`);
      }
      if (extracted.birthPlace) {
        setBirthPlace(extracted.birthPlace);
        appliedList.push(`Lieu naiss. : ${extracted.birthPlace}`);
      }
      if (extracted.nationality) {
        setNationality(extracted.nationality);
        appliedList.push(`Nationalité : ${extracted.nationality}`);
      }
      if (extracted.idDocumentType) {
        setIdDocumentType(extracted.idDocumentType);
        appliedList.push(`Type : ${extracted.idDocumentType}`);
      }
      if (extracted.idDocumentTypeOther) {
        setIdDocumentTypeOther(extracted.idDocumentTypeOther);
      }
      if (extracted.idDocumentNumber) {
        setIdDocumentNumber(extracted.idDocumentNumber);
        appliedList.push(`N° pièce : ${extracted.idDocumentNumber}`);
      }
      if (extracted.profession && (!profession || profession.trim().length === 0)) {
        setProfession(extracted.profession);
        appliedList.push(`Profession : ${extracted.profession}`);
      }
      if (extracted.address && (!address || address.trim().length === 0)) {
        setAddress(extracted.address);
        appliedList.push(`Adresse : ${extracted.address}`);
        if (!neighborhood.trim()) {
          const detectedNb = extractMemberNeighborhood({ address: extracted.address, city: extracted.city || city }, homeCells);
          if (detectedNb && detectedNb !== 'Non renseigné') setNeighborhood(detectedNb);
        }
      }
      if (extracted.city && (!city || city.trim().length === 0)) {
        setCity(extracted.city);
        appliedList.push(`Ville : ${extracted.city}`);
      }

      setIdScanFeedback({
        type: 'success',
        message: "Pièce d'identité lue avec succès ! Les informations du membre ont été automatiquement renseignées.",
        details: appliedList.join(' • '),
        fieldsCount: appliedList.length,
      });
    } catch (err: any) {
      console.error('ID document scan error:', err);
      setIdScanFeedback({
        type: 'error',
        message: err?.message || "Impossible de lire la pièce d'identité. Assurez-vous que l'image est nette, bien éclairée et lisible.",
      });
    } finally {
      setIsScanningIdDocument(false);
    }
  };

  // Web Speech API Voice Dictation State
  const [showVoiceAssistant, setShowVoiceAssistant] = useState<boolean>(false);
  const [detectedVoiceTags, setDetectedVoiceTags] = useState<string[]>([]);
  const {
    isSupported: isSpeechSupported,
    isListening: isMasterVoiceListening,
    transcript: masterVoiceTranscript,
    interimTranscript: masterVoiceInterim,
    startListening: startMasterVoiceListening,
    stopListening: stopMasterVoiceListening,
    resetTranscript: resetMasterVoiceTranscript,
    error: masterVoiceError,
  } = useSpeechRecognition();

  const applyParsedVoice = (rawText: string) => {
    const { fields, matchedTags } = parseVoiceInputToMemberFields(rawText);
    if (fields.firstName) setFirstName(fields.firstName);
    if (fields.lastName) setLastName(fields.lastName);
    if (fields.phone) setPhone(fields.phone);
    if (fields.email) setEmail(fields.email);
    if (fields.profession) setProfession(fields.profession);
    if (fields.city) setCity(fields.city);
    if (fields.address) setAddress(fields.address);
    if (fields.emergencyContact) setEmergencyContact(fields.emergencyContact);
    if (fields.gender) setGender(fields.gender);
    if (fields.maritalStatus) setMaritalStatus(fields.maritalStatus);
    if (fields.status) setStatus(fields.status);
    if (fields.isBaptized !== undefined) setIsBaptized(fields.isBaptized);
    if (fields.prayerRequests) {
      setPrayerRequests((prev) => (prev ? `${prev} - ${fields.prayerRequests}` : fields.prayerRequests!));
    }
    if (fields.pastoralNotes) {
      setPastoralNotes((prev) => (prev ? `${prev}\n${fields.pastoralNotes}` : fields.pastoralNotes!));
    }
    if (fields.isFromAnotherChurch) {
      setIsFromAnotherChurch(true);
      if (fields.originChurchName) setOriginChurchName(fields.originChurchName);
      if (fields.originCity) setOriginCity(fields.originCity);
      if (fields.departureReason) setDepartureReason(fields.departureReason);
      if (fields.originContactPerson) setOriginContactPerson(fields.originContactPerson);
      if (fields.stayDuration) setStayDuration(fields.stayDuration);
    }
    if (matchedTags.length > 0) {
      setDetectedVoiceTags((prev) => Array.from(new Set([...prev, ...matchedTags])));
    }
  };

  const toggleMasterVoiceListening = () => {
    if (isMasterVoiceListening) {
      stopMasterVoiceListening();
    } else {
      setShowVoiceAssistant(true);
      startMasterVoiceListening({
        lang: 'fr-FR',
        continuous: true,
        interimResults: true,
        onResult: (text, isFinal) => {
          if (isFinal && text) {
            applyParsedVoice(text);
          }
        },
      });
    }
  };

  const recommendedDeptInfo = useMemo(
    () =>
      explainDepartmentAssignment({
        birthDate: birthDate || undefined,
        ageCategory: ageCategory || undefined,
        gender,
      }),
    [birthDate, ageCategory, gender]
  );

  useEffect(() => {
    if (autoAssignDept) {
      setDepartment(recommendedDeptInfo.department);
    }
  }, [autoAssignDept, recommendedDeptInfo.department]);

  const matchingNeighborhoodCells = useMemo(
    () => findMatchingCellsForNeighborhood(neighborhood, homeCells),
    [neighborhood, homeCells]
  );

  useEffect(() => {
    if (autoAssignCellByNeighborhood && matchingNeighborhoodCells.length > 0) {
      setCellGroup(formatHomeCellLabel(matchingNeighborhoodCells[0]));
    }
  }, [autoAssignCellByNeighborhood, matchingNeighborhoodCells]);

  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim()) {
      setError('Veuillez renseigner le nom et le prénom du membre.');
      return;
    }

    if (matriculeMode === 'manual' && !customMatricule.trim()) {
      setError('Veuillez saisir un matricule valide en mode manuel ou passer en génération automatique.');
      return;
    }

    const payload: Omit<Member, 'id'> & { matricule?: string } = {
      matricule: matriculeMode === 'manual' ? customMatricule.trim().toUpperCase() : undefined,
      churchId,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      gender,
      phone: phone.trim(),
      email: email.trim(),
      address: address.trim(),
      neighborhood: neighborhood.trim() || undefined,
      city: city.trim(),
      profession: profession.trim() || undefined,
      birthDate: birthDate || undefined,
      ageCategory: birthDate ? undefined : ageCategory || undefined,
      birthPlace: birthPlace.trim() || undefined,
      nationality: nationality.trim() || undefined,
      joinDate,
      status,
      department,
      cellGroup,
      isBaptized,
      baptismDate: isBaptized ? baptismDate : undefined,
      baptismLocation: isBaptized ? baptismLocation : undefined,
      baptismOfficiant: isBaptized ? baptismOfficiant.trim() || undefined : undefined,
      maritalStatus,
      emergencyContact: emergencyContact.trim() || undefined,
      prayerRequests: prayerRequests.trim() || undefined,
      pastoralNotes: pastoralNotes.trim() || undefined,
      avatarBg,
      photoUrl,
      signatureUrl,
      signatureUpdatedAt: signatureUrl ? (signatureUpdatedAt || new Date().toISOString()) : undefined,

      // Renseignements pour les membres venant d'autres églises
      isFromAnotherChurch,
      originChurchName: isFromAnotherChurch ? originChurchName.trim() || undefined : undefined,
      originCity: isFromAnotherChurch ? originCity.trim() || undefined : undefined,
      departureReason: isFromAnotherChurch ? departureReason.trim() || undefined : undefined,
      originContactPerson: isFromAnotherChurch ? originContactPerson.trim() || undefined : undefined,
      stayDuration: isFromAnotherChurch ? stayDuration.trim() || undefined : undefined,

      // Pièce d'identité et justificatif officiel
      idDocumentType,
      idDocumentTypeOther: idDocumentType === 'Autre' ? idDocumentTypeOther.trim() || undefined : undefined,
      idDocumentNumber: idDocumentNumber.trim() || undefined,
      idDocumentRectoUrl,
      idDocumentVersoUrl,
    };

    onSave(payload, memberToEdit?.id);
    onClose();
  };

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
          className="relative bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 my-auto"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="bg-slate-900 text-white p-4 sm:p-5 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/30 text-amber-400 flex items-center justify-center">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold font-serif">
                {memberToEdit ? 'Modifier la Fiche du Fidèle' : 'Enregistrer un Nouveau Fidèle'}
              </h2>
              <p className="text-xs text-amber-300/80">
                GES-E-PRO • Système Pastoral & Multi-Églises
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isSpeechSupported && (
              <button
                id="master-voice-dictation-btn"
                type="button"
                onClick={toggleMasterVoiceListening}
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                  isMasterVoiceListening
                    ? 'bg-rose-600 text-white border-rose-500 animate-pulse shadow-md ring-2 ring-rose-400'
                    : 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border-amber-500/50'
                }`}
                title="Remplir le formulaire à la voix (Web Speech API)"
              >
                <Mic className="w-3.5 h-3.5 text-amber-400" />
                <span className="hidden sm:inline">
                  {isMasterVoiceListening ? 'Arrêter Dictée' : 'Dictée Vocale Web Speech'}
                </span>
              </button>
            )}

            {onPrintBlankForm && (
              <button
                type="button"
                onClick={onPrintBlankForm}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Imprimer un formulaire vierge (format A4)"
              >
                <Printer className="w-3.5 h-3.5 text-amber-400" />
                <span className="hidden sm:inline">Imprimer Fiche Vierge</span>
              </button>
            )}

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="m-5 mb-0 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-5 overflow-y-auto text-xs flex-1 min-h-0">
          {/* Web Speech API Voice Dictation Banner */}
          {(showVoiceAssistant || isMasterVoiceListening) && (
            <div className="p-4 rounded-2xl bg-linear-to-r from-amber-950/80 via-slate-900 to-amber-950/80 text-white border border-amber-500/50 shadow-lg space-y-3 animate-in fade-in">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <span className={`w-3 h-3 rounded-full ${isMasterVoiceListening ? 'bg-rose-500 animate-ping' : 'bg-amber-400'}`} />
                  <span className="font-bold text-xs text-amber-300 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    Assistant Vocal Intelligent (Web Speech API)
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleMasterVoiceListening}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      isMasterVoiceListening
                        ? 'bg-rose-600 hover:bg-rose-700 text-white'
                        : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                    }`}
                  >
                    {isMasterVoiceListening ? 'Arrêter le micro' : 'Reprendre la dictée'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (isMasterVoiceListening) stopMasterVoiceListening();
                      setShowVoiceAssistant(false);
                    }}
                    className="text-slate-400 hover:text-white p-1"
                    title="Masquer l'assistant vocal"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800 space-y-1.5">
                <div className="text-[11px] text-slate-400 flex items-center justify-between">
                  <span>Transcription en direct :</span>
                  {masterVoiceTranscript && (
                    <button
                      type="button"
                      onClick={() => {
                        resetMasterVoiceTranscript();
                        setDetectedVoiceTags([]);
                      }}
                      className="text-amber-400 hover:underline text-[10px]"
                    >
                      Effacer
                    </button>
                  )}
                </div>
                <p className="text-xs font-medium text-amber-200 min-h-[20px] italic">
                  {masterVoiceTranscript || masterVoiceInterim || (isMasterVoiceListening ? 'Parlez à voix haute...' : 'Microphone en attente...')}
                </p>
                {masterVoiceError && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <p className="text-[11px] text-rose-400 font-semibold">{masterVoiceError}</p>
                    {onOpenDevicePermissions && (
                      <button
                        type="button"
                        onClick={() => onOpenDevicePermissions('microphone')}
                        className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[11px] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Autoriser le Micro (Guide)</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Detected and Auto-Filled Tags */}
              {detectedVoiceTags.length > 0 && (
                <div className="space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Champs renseignés automatiquement ({detectedVoiceTags.length}) :
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {detectedVoiceTags.map((tag, i) => (
                      <span
                        key={i}
                        className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-semibold flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <p className="text-[10px] text-slate-400 leading-relaxed bg-amber-500/10 p-2 rounded-lg border border-amber-500/20">
                💡 <strong>Astuce vocale :</strong> Vous pouvez dicter plusieurs champs à la suite. Exemple : <br />
                <em>« Nom Kouamé, Prénom David, Téléphone 07 08 09 10, Profession Médecin, Ville Abidjan, Quartier Angré, Genre Homme »</em>
              </p>
            </div>
          )}

          {/* Bannière Remplissage Express par Scan de Pièce d'Identité */}
          <div className="p-3.5 rounded-xl bg-linear-to-r from-slate-900 via-slate-800 to-amber-950 text-white border border-amber-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-md">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center shrink-0">
                <ScanLine className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                  <span>Numérisation Express par Pièce d'Identité</span>
                  <span className="px-1.5 py-0.5 bg-amber-500 text-slate-950 text-[9px] font-black rounded-sm uppercase tracking-wide">
                    IA Active
                  </span>
                </h4>
                <p className="text-[11px] text-slate-300">
                  Prenez en photo ou importez la CNI / Passeport : le Nom, Prénom, Date et Lieu de naissance sont détectés et remplis instantanément !
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
              <label className="flex-1 sm:flex-none px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-xs transition-transform active:scale-95">
                <Camera className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Scanner CNI</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setIsUploadingRecto(true);
                      try {
                        const opt = await compressIdDocumentImage(file);
                        setIdDocumentRectoUrl(opt);
                        await handleScanIdDocument(opt, idDocumentVersoUrl);
                      } catch (err: any) {
                        alert(err?.message || 'Erreur lors du traitement');
                      } finally {
                        setIsUploadingRecto(false);
                      }
                    }
                  }}
                />
              </label>

              <label className="flex-1 sm:flex-none px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
                <Upload className="w-3.5 h-3.5 text-amber-400" />
                <span>Importer Pièce</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setIsUploadingRecto(true);
                      try {
                        const opt = await compressIdDocumentImage(file);
                        setIdDocumentRectoUrl(opt);
                        await handleScanIdDocument(opt, idDocumentVersoUrl);
                      } catch (err: any) {
                        alert(err?.message || 'Erreur lors du traitement');
                      } finally {
                        setIsUploadingRecto(false);
                      }
                    }
                  }}
                />
              </label>
            </div>
          </div>

          {/* Section 1: Identité */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider border-b pb-1 text-slate-500">
              1. Identité & Photo Officielle
            </h3>

            {/* Photo d'identité */}
            <MemberPhotoUpload
              currentPhotoUrl={photoUrl}
              firstName={firstName}
              lastName={lastName}
              avatarBg={avatarBg}
              onPhotoChange={(newPhoto) => setPhotoUrl(newPhoto)}
            />

            {/* Matricule & Église de rattachement */}
            <div className="p-3 bg-amber-50/60 rounded-xl border border-amber-200/80 space-y-2.5">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="font-bold text-amber-950 text-xs">Matricule & Rattachement Ecclésial</span>
                <div className="flex items-center gap-1 bg-amber-100/70 p-0.5 rounded-lg text-[11px]">
                  <button
                    type="button"
                    onClick={() => setMatriculeMode('auto')}
                    className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
                      matriculeMode === 'auto'
                        ? 'bg-amber-600 text-white shadow-xs'
                        : 'text-amber-900 hover:text-amber-950'
                    }`}
                  >
                    Auto ({churchConfig.acronym || 'GES'}-YYYY-XXXX)
                  </button>
                  <button
                    type="button"
                    onClick={() => setMatriculeMode('manual')}
                    className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
                      matriculeMode === 'manual'
                        ? 'bg-amber-600 text-white shadow-xs'
                        : 'text-amber-900 hover:text-amber-950'
                    }`}
                  >
                    Saisie Manuelle
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Église / Assemblée Locale
                  </label>
                  <select
                    value={churchId}
                    onChange={(e) => setChurchId(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg border border-amber-300 bg-white text-xs focus:ring-2 focus:ring-amber-500/50"
                  >
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({b.city})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Matricule du Membre {matriculeMode === 'manual' && <span className="text-rose-500">*</span>}
                  </label>
                  {matriculeMode === 'auto' ? (
                    <div className="px-3 py-1.5 rounded-lg border border-dashed border-amber-300 bg-amber-50 text-amber-800 font-mono text-xs flex items-center justify-between">
                      <span>{memberToEdit?.matricule || `Généré automatiquement (${churchConfig.acronym || 'GES'}-...)`}</span>
                      <span className="text-[10px] bg-amber-200/80 text-amber-900 px-1.5 py-0.5 rounded font-sans">Automatique</span>
                    </div>
                  ) : (
                    <input
                      type="text"
                      value={customMatricule}
                      onChange={(e) => setCustomMatricule(e.target.value)}
                      placeholder="Ex: GES-CI-2024-042 ou PASTOR-01"
                      className="w-full px-3 py-1.5 rounded-lg border border-amber-300 bg-white font-mono text-xs focus:ring-2 focus:ring-amber-500/50 uppercase"
                    />
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-semibold text-slate-700">
                    Prénom(s) <span className="text-rose-500">*</span>
                  </label>
                  <VoiceInputButton
                    id="voice-firstname-btn"
                    fieldLabel="Prénom"
                    onTranscript={(txt) => setFirstName(txt.charAt(0).toUpperCase() + txt.slice(1))}
                  />
                </div>
                <input
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Ex: Jean-Marc"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-semibold text-slate-700">
                    Nom de famille <span className="text-rose-500">*</span>
                  </label>
                  <VoiceInputButton
                    id="voice-lastname-btn"
                    fieldLabel="Nom"
                    onTranscript={(txt) => setLastName(txt.toUpperCase())}
                  />
                </div>
                <input
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Ex: Diallo"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Genre</label>
                <div className="flex gap-4 pt-1">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="gender"
                      checked={gender === 'M'}
                      onChange={() => setGender('M')}
                      className="text-amber-600 focus:ring-amber-500"
                    />
                    <span>Homme</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="gender"
                      checked={gender === 'F'}
                      onChange={() => setGender('F')}
                      className="text-amber-600 focus:ring-amber-500"
                    />
                    <span>Femme</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">État Civil</label>
                <select
                  value={maritalStatus}
                  onChange={(e) => setMaritalStatus(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                >
                  <option value="Célibataire">Célibataire</option>
                  <option value="Marié(e)">Marié(e)</option>
                  <option value="Veuf/Veuve">Veuf/Veuve</option>
                  <option value="Autre">Autre</option>
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-semibold text-slate-700">Profession / Métier</label>
                  <VoiceInputButton
                    id="voice-profession-btn"
                    fieldLabel="Profession"
                    onTranscript={(txt) => setProfession(txt.charAt(0).toUpperCase() + txt.slice(1))}
                  />
                </div>
                <input
                  type="text"
                  value={profession}
                  onChange={(e) => setProfession(e.target.value)}
                  placeholder="Ex: Enseignant, Comptable, Commerçante..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Date de Naissance</label>
                <input
                  type="date"
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                />
                {(() => {
                  const previewAge = classifyMemberAge({
                    birthDate: birthDate || undefined,
                    ageCategory: ageCategory || undefined,
                    gender,
                  });
                  if (birthDate && previewAge.age !== null) {
                    return (
                      <div className="mt-1.5 flex items-center gap-2 flex-wrap">
                        <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${previewAge.group.badgeClass}`}>
                          Mention : {previewAge.mentionText} • {previewAge.rangeLabel}
                        </span>
                      </div>
                    );
                  }
                  return (
                    <div className="mt-1.5">
                      <select
                        value={ageCategory}
                        onChange={(e) => setAgeCategory(e.target.value as AgeGroupId | '')}
                        className="w-full px-2.5 py-1.5 text-[11px] rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/40 text-slate-700"
                        title="Mention manuelle si la date de naissance exacte est inconnue"
                      >
                        <option value="">Tranche d'âge (si date inconnue) : Non précisée</option>
                        {ACTIVE_AGE_GROUPS.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.label} ({g.rangeLabel})
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                })()}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-semibold text-slate-700">Lieu de Naissance</label>
                  <VoiceInputButton
                    id="voice-birth-place-btn"
                    fieldLabel="Lieu de naissance"
                    onTranscript={(txt) => setBirthPlace(txt.charAt(0).toUpperCase() + txt.slice(1))}
                  />
                </div>
                <input
                  type="text"
                  value={birthPlace}
                  onChange={(e) => setBirthPlace(e.target.value)}
                  placeholder="Ex: Abidjan, Bouaké, Paris, Dakar..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-semibold text-slate-700">Nationalité</label>
                  <VoiceInputButton
                    id="voice-nationality-btn"
                    fieldLabel="Nationalité"
                    onTranscript={(txt) => setNationality(txt.charAt(0).toUpperCase() + txt.slice(1))}
                  />
                </div>
                <input
                  type="text"
                  value={nationality}
                  onChange={(e) => setNationality(e.target.value)}
                  placeholder="Ex: Ivoirienne, Sénégalaise, Française..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Couleur du Badge</label>
                <div className="flex items-center gap-2 pt-1">
                  {AVATAR_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setAvatarBg(color)}
                      className={`w-6 h-6 rounded-full ${color} ${
                        avatarBg === color ? 'ring-2 ring-offset-2 ring-slate-900 scale-110' : 'opacity-70'
                      } transition-transform`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Contact */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b pb-1">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider text-slate-500">
                2. Coordonnées & Habitation
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-semibold text-slate-700">Numéro Téléphone / WhatsApp</label>
                  <VoiceInputButton
                    id="voice-phone-btn"
                    fieldLabel="Téléphone"
                    onTranscript={(txt) => setPhone(txt.replace(/[^\d+]/g, ' ').trim())}
                  />
                </div>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+225 07 00 00 00 00"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-semibold text-slate-700">Adresse Email</label>
                  <VoiceInputButton
                    id="voice-email-btn"
                    fieldLabel="Email"
                    onTranscript={(txt) => {
                      const clean = txt.replace(/\s*arobase\s*/gi, '@').replace(/\s*point\s*/gi, '.').replace(/\s+/g, '').toLowerCase();
                      setEmail(clean);
                    }}
                  />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="fidele@email.com"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-semibold text-slate-700">Ville / Commune</label>
                  <VoiceInputButton
                    id="voice-city-btn"
                    fieldLabel="Ville"
                    onTranscript={(txt) => setCity(txt.charAt(0).toUpperCase() + txt.slice(1))}
                  />
                </div>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Ex: Abidjan (Cocody)"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-semibold text-slate-700">Quartier d'Habitation / Zone</label>
                  <VoiceInputButton
                    id="voice-neighborhood-btn"
                    fieldLabel="Quartier"
                    onTranscript={(txt) => setNeighborhood(txt.charAt(0).toUpperCase() + txt.slice(1))}
                  />
                </div>
                <input
                  type="text"
                  list="member-neighborhood-suggestions"
                  value={neighborhood}
                  onChange={(e) => setNeighborhood(e.target.value)}
                  placeholder="Ex: Riviera, Angré, Yopougon, Treichville..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                />
                <datalist id="member-neighborhood-suggestions">
                  {neighborhoodSuggestions.map((nb) => (
                    <option key={nb} value={nb} />
                  ))}
                </datalist>
                <p className="text-[10px] text-slate-500 mt-1">
                  Permet le regroupement par quartier et l'orientation vers la cellule locale.
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-semibold text-slate-700">Adresse Précise / Repère</label>
                  <VoiceInputButton
                    id="voice-address-btn"
                    fieldLabel="Adresse"
                    onTranscript={(txt) => setAddress(txt)}
                  />
                </div>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Ex: Angré 8ème Tranche, Rue L12"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                />
              </div>

              <div className="sm:col-span-2">
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-semibold text-slate-700">Contact en cas d'urgence (Nom & N°)</label>
                  <VoiceInputButton
                    id="voice-emergency-btn"
                    fieldLabel="Contact Urgence"
                    onTranscript={(txt) => setEmergencyContact(txt)}
                  />
                </div>
                <input
                  type="text"
                  value={emergencyContact}
                  onChange={(e) => setEmergencyContact(e.target.value)}
                  placeholder="Ex: Conjoint(e), parent (+225 01...)"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                />
              </div>
            </div>
          </div>

          {/* Section 2b: Pièce d'Identité & Justificatif Officiel */}
          <div className="space-y-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex items-center justify-between border-b pb-1.5 border-slate-200 flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-amber-600" />
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  2b. Pièce d'Identité & Justificatif Officiel
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isScanningIdDocument || (!idDocumentRectoUrl && !idDocumentVersoUrl)}
                  onClick={() => handleScanIdDocument()}
                  className="px-2.5 py-1 rounded-lg bg-linear-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 text-white font-bold text-[11px] flex items-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                  title="Lire la pièce d'identité et renseigner automatiquement les champs du membre"
                >
                  {isScanningIdDocument ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Lecture IA en cours...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5 text-amber-200" />
                      <span>Relancer la lecture IA</span>
                    </>
                  )}
                </button>
                <span className="text-[10px] text-slate-500 font-medium hidden sm:inline">Registre certifié</span>
              </div>
            </div>

            {/* État de numérisation IA en cours */}
            {isScanningIdDocument && (
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-950 flex flex-col gap-2 animate-pulse">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
                    <Loader2 className="w-4 h-4 animate-spin" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-amber-900">Lecture et déchiffrement de la pièce d'identité en cours...</h4>
                    <p className="text-[11px] text-amber-800">
                      L'intelligence artificielle analyse le document pour extraire : Nom, Prénom, Date et Lieu de naissance, et Numéro de pièce.
                    </p>
                  </div>
                </div>
                <div className="w-full bg-amber-200/50 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-amber-600 h-full w-2/3 animate-[pulse_1s_ease-in-out_infinite]" />
                </div>
              </div>
            )}

            {/* Notification de résultat de lecture IA */}
            {idScanFeedback && !isScanningIdDocument && (
              <div
                className={`p-3 rounded-xl border flex items-start gap-2.5 text-xs transition-all ${
                  idScanFeedback.type === 'success'
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                    : idScanFeedback.type === 'error'
                    ? 'bg-rose-50 border-rose-300 text-rose-950'
                    : 'bg-blue-50 border-blue-300 text-blue-950'
                }`}
              >
                {idScanFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                )}
                <div className="flex-1 min-w-0">
                  <div className="font-bold flex items-center justify-between">
                    <span>{idScanFeedback.message}</span>
                    <button
                      type="button"
                      onClick={() => setIdScanFeedback(null)}
                      className="text-slate-400 hover:text-slate-600 cursor-pointer ml-2"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {idScanFeedback.details && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {idScanFeedback.details.split(' • ').map((item, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center px-2 py-0.5 rounded-md bg-white border border-emerald-200 text-emerald-800 font-semibold text-[10px] shadow-2xs"
                        >
                          ✓ {item}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Type de Document d'Identité</label>
                <select
                  value={idDocumentType || ''}
                  onChange={(e) => setIdDocumentType((e.target.value as any) || undefined)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/50 text-xs"
                >
                  <option value="">-- Sélectionner le type de pièce --</option>
                  <option value="CNI">Carte Nationale d'Identité (CNI)</option>
                  <option value="Permis de conduire">Permis de conduire</option>
                  <option value="Passeport">Passeport biométrique</option>
                  <option value="Carte CMU">Carte CMU (Couverture Maladie Universelle)</option>
                  <option value="Autre">Autre pièce (à préciser)</option>
                </select>
              </div>

              {idDocumentType === 'Autre' && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Préciser la nature du document *</label>
                  <input
                    type="text"
                    required
                    value={idDocumentTypeOther}
                    onChange={(e) => setIdDocumentTypeOther(e.target.value)}
                    placeholder="Ex: Carte Consulaire, Attestation d'Identité..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs focus:ring-2 focus:ring-amber-500/50"
                  />
                </div>
              )}

              <div className={idDocumentType === 'Autre' ? 'sm:col-span-2' : ''}>
                <label className="block font-semibold text-slate-700 mb-1">Numéro de la Pièce d'Identité</label>
                <input
                  type="text"
                  value={idDocumentNumber}
                  onChange={(e) => setIdDocumentNumber(e.target.value)}
                  placeholder="Ex: C0123456789, CI-ABJ-2024-..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-xs focus:ring-2 focus:ring-amber-500/50"
                />
              </div>
            </div>

            {/* Photos Recto & Verso de la Pièce d'Identité */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200">
              {/* Photo Recto */}
              <div className="space-y-1.5">
                <label className="block font-semibold text-slate-700 text-xs flex items-center justify-between">
                  <span>Photo Recto (Face Avant)</span>
                  {idDocumentRectoUrl && <span className="text-emerald-600 font-bold text-[10px]">✓ Optimisée</span>}
                </label>
                {idDocumentRectoUrl ? (
                  <div className="relative border border-amber-300 rounded-xl p-2.5 bg-amber-50/50 flex items-center gap-3">
                    <img
                      src={idDocumentRectoUrl}
                      alt="Recto"
                      onClick={() => setPreviewDocImage({ url: idDocumentRectoUrl, title: 'Pièce d\'Identité (Recto)' })}
                      className="w-16 h-12 object-cover rounded-lg border border-slate-200 shadow-2xs cursor-pointer hover:scale-105 transition-transform"
                      title="Cliquer pour agrandir"
                    />
                    <div className="flex-1 min-w-0">
                      <span className="text-[11px] font-bold text-slate-800 block truncate">Photo Recto Chargée</span>
                      <div className="flex items-center gap-2 mt-1">
                        <button
                          type="button"
                          onClick={() => setPreviewDocImage({ url: idDocumentRectoUrl, title: 'Pièce d\'Identité (Recto)' })}
                          className="text-[10px] text-amber-700 hover:underline flex items-center gap-1 cursor-pointer font-semibold"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Agrandir</span>
                        </button>
                        <span className="text-slate-300">•</span>
                        <button
                          type="button"
                          onClick={() => setIdDocumentRectoUrl(undefined)}
                          className="text-[10px] text-rose-600 hover:underline flex items-center gap-1 cursor-pointer font-semibold"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Supprimer</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="border-2 border-dashed border-slate-300 hover:border-amber-500 rounded-xl p-3 bg-white transition-colors text-center space-y-2">
                    {isUploadingRecto ? (
                      <div className="py-2 flex flex-col items-center justify-center gap-1.5 text-amber-700">
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span className="text-xs font-bold">Optimisation et compression...</span>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center justify-center gap-2">
                          <label className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors">
                            <Camera className="w-3.5 h-3.5 stroke-[2.5]" />
                            <span>Prendre Photo</span>
                            <input
                              type="file"
                              accept="image/*"
                              capture="environment"
                              className="hidden"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  setIsUploadingRecto(true);
                                  try {
                                    const opt = await compressIdDocumentImage(file);
                                    setIdDocumentRectoUrl(opt);
                                    await handleScanIdDocument(opt, idDocumentVersoUrl);
                                  } catch (err: any) {
                                    alert(err?.message || 'Erreur lors du traitement');
                                  } finally {
                                    setIsUploadingRecto(false);
                                  }
                                }
                              }}
                            />
                          </label>

                          <label className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] flex items-center gap-1.5 cursor-pointer border border-slate-300 transition-colors">
                            <Upload className="w-3.5 h-3.5 text-slate-600" />
                            <span>Importer Fichier</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  setIsUploadingRecto(true);
                                  try {
                                    const opt = await compressIdDocumentImage(file);
                                    setIdDocumentRectoUrl(opt);
                                    await handleScanIdDocument(opt, idDocumentVersoUrl);
                                  } catch (err: any) {
                                    alert(err?.message || 'Erreur lors du traitement');
                                  } finally {
                                    setIsUploadingRecto(false);
                                  }
                                }
                              }}
                            />
                          </label>
                        </div>
                        <p className="text-[10px] text-slate-400">Scanner ou photographier la face avant (CNI, Permis, Passeport)</p>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Photo Verso */}
              <div className="space-y-1.5">
                <label className="block font-semibold text-slate-700 text-xs flex items-center justify-between">
                  <span>Photo Verso (Face Arrière)</span>
                  {idDocumentVersoUrl && <span className="text-emerald-600 font-bold text-[10px]">✓ Optimisée</span>}
                </label>
                {idDocumentVersoUrl ? (
                  <div className="relative border border-amber-300 rounded-xl p-2.5 bg-amber-50/50 flex items-center gap-3">
                    <img
                      src={idDocumentVersoUrl}
                      alt="Verso"
                      onClick={() => setPreviewDocImage({ url: idDocumentVersoUrl, title: 'Pièce d\'Identité (Verso)' })}
                      className="w-16 h-12 object-cover rounded-lg border border-slate-200 shadow-2xs cursor-pointer hover:scale-105 transition-transform"
                      title="Cliquer pour agrandir"
                    />
                    <div className="flex-1 min-w-0">
                      <span className="text-[11px] font-bold text-slate-800 block truncate">Photo Verso Chargée</span>
                      <div className="flex items-center gap-2 mt-1">
                        <button
                          type="button"
                          onClick={() => setPreviewDocImage({ url: idDocumentVersoUrl, title: 'Pièce d\'Identité (Verso)' })}
                          className="text-[10px] text-amber-700 hover:underline flex items-center gap-1 cursor-pointer font-semibold"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Agrandir</span>
                        </button>
                        <span className="text-slate-300">•</span>
                        <button
                          type="button"
                          onClick={() => setIdDocumentVersoUrl(undefined)}
                          className="text-[10px] text-rose-600 hover:underline flex items-center gap-1 cursor-pointer font-semibold"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Supprimer</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="border-2 border-dashed border-slate-300 hover:border-amber-500 rounded-xl p-3 bg-white transition-colors text-center space-y-2">
                    {isUploadingVerso ? (
                      <div className="py-2 flex flex-col items-center justify-center gap-1.5 text-amber-700">
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span className="text-xs font-bold">Optimisation et compression...</span>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center justify-center gap-2">
                          <label className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors">
                            <Camera className="w-3.5 h-3.5 stroke-[2.5]" />
                            <span>Prendre Photo</span>
                            <input
                              type="file"
                              accept="image/*"
                              capture="environment"
                              className="hidden"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  setIsUploadingVerso(true);
                                  try {
                                    const opt = await compressIdDocumentImage(file);
                                    setIdDocumentVersoUrl(opt);
                                    await handleScanIdDocument(idDocumentRectoUrl, opt);
                                  } catch (err: any) {
                                    alert(err?.message || 'Erreur lors du traitement');
                                  } finally {
                                    setIsUploadingVerso(false);
                                  }
                                }
                              }}
                            />
                          </label>

                          <label className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] flex items-center gap-1.5 cursor-pointer border border-slate-300 transition-colors">
                            <Upload className="w-3.5 h-3.5 text-slate-600" />
                            <span>Importer Fichier</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  setIsUploadingVerso(true);
                                  try {
                                    const opt = await compressIdDocumentImage(file);
                                    setIdDocumentVersoUrl(opt);
                                    await handleScanIdDocument(idDocumentRectoUrl, opt);
                                  } catch (err: any) {
                                    alert(err?.message || 'Erreur lors du traitement');
                                  } finally {
                                    setIsUploadingVerso(false);
                                  }
                                }
                              }}
                            />
                          </label>
                        </div>
                        <p className="text-[10px] text-slate-400">Scanner ou photographier le dos / verso de la pièce d'identité</p>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Section 3: Engagement Ecclésial & Spirituel */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider border-b pb-1 text-slate-500">
              3. Vie dans l'Église & Ministère
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Statut du Membre</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as MemberStatus)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                >
                  <option value="actif">Membre Actif</option>
                  <option value="ancien">Ancien / Responsable</option>
                  <option value="nouveau">Nouveau Converti</option>
                  <option value="visiteur">Visiteur Régulier</option>
                  <option value="inactif">Inactif / En pause</option>
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="block font-semibold text-slate-700">Département d'Activité</label>
                  <label className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-800 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={autoAssignDept}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setAutoAssignDept(checked);
                        if (checked) {
                          setDepartment(recommendedDeptInfo.department);
                        }
                      }}
                      className="w-3.5 h-3.5 text-amber-600 rounded focus:ring-amber-500"
                    />
                    <span>Affectation auto (Âge & Sexe)</span>
                  </label>
                </div>
                <select
                  value={department}
                  onChange={(e) => {
                    const chosen = e.target.value as Department;
                    setDepartment(chosen);
                    if (chosen !== recommendedDeptInfo.department) {
                      setAutoAssignDept(false);
                    }
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                >
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
                <div className="mt-1.5 flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[10px] text-slate-600 font-medium">
                    Règle Âge & Sexe : <strong className="text-slate-900">{recommendedDeptInfo.reason}</strong>
                  </span>
                  {department !== recommendedDeptInfo.department && (
                    <button
                      type="button"
                      onClick={() => {
                        setAutoAssignDept(true);
                        setDepartment(recommendedDeptInfo.department);
                      }}
                      className="text-[10px] font-bold text-amber-700 hover:underline cursor-pointer"
                    >
                      Appliquer ({recommendedDeptInfo.department})
                    </button>
                  )}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-semibold text-slate-700">Cellule de Maison</label>
                  {onOpenHomeCells && (
                    <button
                      type="button"
                      onClick={onOpenHomeCells}
                      className="text-[11px] font-semibold text-amber-700 hover:text-amber-800 hover:underline flex items-center gap-1 cursor-pointer"
                      title="Modifier les informations des cellules (quartier, nom, responsable)"
                    >
                      <Home className="w-3 h-3" />
                      <span>Gérer les cellules</span>
                    </button>
                  )}
                </div>
                <select
                  value={cellGroup}
                  onChange={(e) => {
                    setAutoAssignCellByNeighborhood(false);
                    setCellGroup(e.target.value);
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/50 text-xs text-slate-900"
                >
                  {availableCells.map((cell) => {
                    const match = homeCells.find(
                      (c) => (c.neighborhood ? `${c.name} - ${c.neighborhood}` : c.name) === cell || c.name === cell
                    );
                    return (
                      <option key={cell} value={cell}>
                        {cell} {match?.leader ? `(Resp: ${match.leader})` : ''}
                      </option>
                    );
                  })}
                </select>
                {neighborhood.trim() && (
                  <div className="mt-1.5 text-[11px]">
                    {matchingNeighborhoodCells.length > 0 ? (
                      <div className="flex flex-wrap items-center justify-between gap-1.5 text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1">
                        <span>
                          Cellule du quartier « {neighborhood} » : <strong>{formatHomeCellLabel(matchingNeighborhoodCells[0])}</strong>
                        </span>
                        {cellGroup !== formatHomeCellLabel(matchingNeighborhoodCells[0]) && (
                          <button
                            type="button"
                            onClick={() => {
                              setAutoAssignCellByNeighborhood(true);
                              setCellGroup(formatHomeCellLabel(matchingNeighborhoodCells[0]));
                            }}
                            className="font-bold text-emerald-700 hover:underline cursor-pointer"
                          >
                            Affecter ici
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1">
                        Aucune cellule recensée dans le quartier « {neighborhood} » (nouveau noyau potentiel).
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Date d'adhésion à l'église</label>
                <input
                  type="date"
                  value={joinDate}
                  onChange={(e) => setJoinDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                />
              </div>

              <div className="sm:col-span-2 p-3 bg-teal-50/50 rounded-xl border border-teal-200 space-y-3">
                <label className="flex items-center gap-2 cursor-pointer font-semibold text-teal-950">
                  <input
                    type="checkbox"
                    checked={isBaptized}
                    onChange={(e) => setIsBaptized(e.target.checked)}
                    className="w-4 h-4 text-teal-600 rounded focus:ring-teal-500"
                  />
                  <span>Ce fidèle a déjà été baptisé par immersion d'eau</span>
                </label>

                {isBaptized && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">Date du Baptême</label>
                      <input
                        type="date"
                        value={baptismDate}
                        onChange={(e) => setBaptismDate(e.target.value)}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">Lieu du Baptême / Temple</label>
                      <input
                        type="text"
                        value={baptismLocation}
                        onChange={(e) => setBaptismLocation(e.target.value)}
                        placeholder="Ex: Temple Central ou Autre église"
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">
                        Pasteur ayant fait le baptême
                      </label>
                      <input
                        type="text"
                        value={baptismOfficiant}
                        onChange={(e) => setBaptismOfficiant(e.target.value)}
                        placeholder="Ex: Pasteur Kouamé Jean, Pasteur Principal..."
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Section 4: Suivi Spirituel & Notes */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider border-b pb-1 text-slate-500">
              4. Requêtes de Prière & Suivi Pastoral
            </h3>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block font-semibold text-slate-700">
                  Requêtes de Prière & Sujets d'Intercession (Délivrance, santé, famille, travail...)
                </label>
                <VoiceInputButton
                  id="voice-prayer-btn"
                  fieldLabel="Requête de Prière"
                  onTranscript={(txt) => setPrayerRequests((prev) => (prev ? `${prev} - ${txt}` : txt))}
                />
              </div>
              <textarea
                rows={2}
                value={prayerRequests}
                onChange={(e) => setPrayerRequests(e.target.value)}
                placeholder="Ex: Prière pour la délivrance des blocages d'élévation, paix dans le foyer..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block font-semibold text-slate-700">
                  Notes Pastorales Confidentielles
                </label>
                <VoiceInputButton
                  id="voice-notes-btn"
                  fieldLabel="Notes Pastorales"
                  onTranscript={(txt) => setPastoralNotes((prev) => (prev ? `${prev}\n${txt}` : txt))}
                />
              </div>
              <textarea
                rows={2}
                value={pastoralNotes}
                onChange={(e) => setPastoralNotes(e.target.value)}
                placeholder="Ex: Reçu en entretien pastoral le..., conseils prodigués..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
              />
            </div>
          </div>

          {/* Section 5: Membre venant d'une autre église / communauté */}
          <div className="space-y-3 p-4 rounded-xl bg-amber-50/50 border border-amber-200">
            <div className="flex items-center justify-between border-b border-amber-200 pb-2">
              <h3 className="text-xs font-bold text-amber-950 uppercase tracking-wider flex items-center gap-2">
                <Church className="w-4 h-4 text-amber-600" />
                5. Membre venant d'une autre communauté ou église
              </h3>
              <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-amber-900">
                <input
                  type="checkbox"
                  checked={isFromAnotherChurch}
                  onChange={(e) => setIsFromAnotherChurch(e.target.checked)}
                  className="w-4 h-4 text-amber-600 rounded focus:ring-amber-500 cursor-pointer"
                />
                <span>Membre en provenance d'une autre église</span>
              </label>
            </div>

            {isFromAnotherChurch && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 animate-in fade-in">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      Nom de la communauté d'origine
                    </label>
                    <VoiceInputButton
                      id="voice-origin-church-btn"
                      fieldLabel="Église d'origine"
                      onTranscript={(txt) => setOriginChurchName(txt)}
                    />
                  </div>
                  <input
                    type="text"
                    value={originChurchName}
                    onChange={(e) => setOriginChurchName(e.target.value)}
                    placeholder="Ex: Assemblée de Dieu, Église Méthodiste..."
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      Ville d'origine
                    </label>
                    <VoiceInputButton
                      id="voice-origin-city-btn"
                      fieldLabel="Ville d'origine"
                      onTranscript={(txt) => setOriginCity(txt)}
                    />
                  </div>
                  <input
                    type="text"
                    value={originCity}
                    onChange={(e) => setOriginCity(e.target.value)}
                    placeholder="Ex: Bouaké, Yamoussoukro, Paris, Kinshasa..."
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                  />
                </div>

                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      Motif de départ
                    </label>
                    <VoiceInputButton
                      id="voice-departure-reason-btn"
                      fieldLabel="Motif de départ"
                      onTranscript={(txt) => setDepartureReason(txt)}
                    />
                  </div>
                  <input
                    type="text"
                    value={departureReason}
                    onChange={(e) => setDepartureReason(e.target.value)}
                    placeholder="Ex: Mutation professionnelle, mariage, déménagement, lettre de recommandation..."
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      Nom, prénom et contact de la communauté d'origine
                    </label>
                    <VoiceInputButton
                      id="voice-origin-contact-btn"
                      fieldLabel="Référent d'origine"
                      onTranscript={(txt) => setOriginContactPerson(txt)}
                    />
                  </div>
                  <input
                    type="text"
                    value={originContactPerson}
                    onChange={(e) => setOriginContactPerson(e.target.value)}
                    placeholder="Ex: Pasteur Jean Koffi (+225 07 11 22 33)"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      Temps de séjour
                    </label>
                    <VoiceInputButton
                      id="voice-stay-duration-btn"
                      fieldLabel="Temps de séjour"
                      onTranscript={(txt) => setStayDuration(txt)}
                    />
                  </div>
                  <input
                    type="text"
                    value={stayDuration}
                    onChange={(e) => setStayDuration(e.target.value)}
                    placeholder="Ex: 3 ans, 6 mois, séjour temporaire..."
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Section 6: Espace de Signature du Fidèle */}
          <div className="space-y-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <PenTool className="w-4 h-4 text-blue-700" />
                6. Signature du Fidèle (Conservée pour cartes & documents)
              </h3>
              {signatureUrl && (
                <span className="text-[11px] font-bold text-emerald-700">✓ Signature enregistrée</span>
              )}
            </div>
            <SignaturePadBox
              value={signatureUrl}
              onChange={(url) => {
                setSignatureUrl(url);
                setSignatureUpdatedAt(url ? new Date().toISOString() : undefined);
              }}
              config={churchConfig}
              ownerLabel={
                firstName || lastName
                  ? `${firstName.trim()} ${lastName.trim()}`.trim()
                  : 'Signature du Fidèle'
              }
              ownerRole="Membre"
              allowVaultSave={true}
              showVaultPicker={true}
              compact={true}
              helperText="Cette signature est conservée sur la fiche du fidèle et réutilisée automatiquement sur sa fiche d'inscription, sa carte de membre, sa carte de baptême et ses certificats."
            />
          </div>

          {/* Buttons */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold transition-all shadow-md flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              <span>{memberToEdit ? 'Enregistrer les Modifications' : 'Ajouter le Membre'}</span>
            </button>
          </div>
          </form>
        </div>
      </div>

      {/* Zoom / Fullscreen Modal for Identity Document */}
      {previewDocImage && (
        <div 
          className="fixed inset-0 z-[70] bg-black/90 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-in fade-in"
          onClick={() => setPreviewDocImage(null)}
        >
          <div 
            className="max-w-4xl w-full max-h-[92vh] my-auto bg-slate-900 border border-slate-700 rounded-2xl overflow-hidden shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-3 bg-slate-950 border-b border-slate-800 flex items-center justify-between text-white shrink-0">
              <span className="font-bold text-sm text-amber-400">{previewDocImage.title}</span>
              <button 
                type="button"
                onClick={() => setPreviewDocImage(null)}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-2 overflow-auto flex-1 min-h-0 flex items-center justify-center">
              <img 
                src={previewDocImage.url} 
                alt={previewDocImage.title} 
                className="max-w-full max-h-[75vh] object-contain rounded-lg shadow-lg"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
};
