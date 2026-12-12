import React, { useState, useRef, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  ScanLine,
  Camera,
  Upload,
  FileText,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Users,
  HandCoins,
  Receipt,
  Landmark,
  HeartHandshake,
  Calendar,
  Archive,
  Trash2,
  Download,
  Eye,
  ShieldCheck,
  FileCheck2,
  FileX2,
  RefreshCw,
  FolderOpen,
} from 'lucide-react';
import {
  ChurchConfig,
  Member,
  ScannedDocumentArchive,
  ScannedDocumentDomain,
  Department,
  ContributionType,
  PaymentMethod,
  ExpenseCategory,
  AssetCategory,
  AssetAcquisitionMode,
  EventCategory,
} from '../types';
import {
  analyzeUniversalDocument,
  prepareScannableFile,
  UniversalDocumentScanResult,
} from '../services/universalDocumentScanner';
import { StorageService } from '../services/storage';
import { storeDocumentBlob, getDocumentBlob, formatFileSize } from '../services/documentStorage';
import { getRecommendedDepartmentByAgeAndGender, isDemographicDepartment } from '../lib/ageGroups';

export interface UniversalScannerSavePayload {
  domain: ScannedDocumentDomain;
  saveScannedFile: boolean;
  attachAsMemberIdImages?: boolean;
  scannedFile?: {
    dataUrl: string;
    mimeType: string;
    fileName: string;
    fileSize: number;
  } | null;
  secondaryFileDataUrl?: string | null;
  documentTitle: string;
  documentCategory: string;
  extractedSummary: string;
  targetMemberId?: string; // if updating existing member or linking entity to a member
  memberData?: {
    firstName: string;
    lastName: string;
    gender: 'M' | 'F';
    birthDate?: string;
    birthPlace?: string;
    nationality?: string;
    phone: string;
    email: string;
    address: string;
    city: string;
    profession?: string;
    maritalStatus: 'Célibataire' | 'Marié(e)' | 'Veuf/Veuve' | 'Autre';
    idDocumentType?: 'CNI' | 'Permis de conduire' | 'Passeport' | 'Carte CMU' | 'Autre';
    idDocumentTypeOther?: string;
    idDocumentNumber?: string;
    isBaptized: boolean;
    baptismDate?: string;
    baptismLocation?: string;
    baptismOfficiant?: string;
    originChurchName?: string;
    originCity?: string;
    pastoralNotes?: string;
    department: Department;
  };
  contributionData?: {
    memberId?: string;
    donorName: string;
    amount: number;
    currency: string;
    type: ContributionType;
    paymentMethod: PaymentMethod;
    transactionRef?: string;
    date: string;
    serviceOrCulte: string;
    notes?: string;
  };
  expenseData?: {
    title: string;
    category: ExpenseCategory;
    amount: number;
    currency: string;
    date: string;
    paymentMethod: PaymentMethod;
    beneficiary?: string;
    receiptRef?: string;
    serviceOrOccasion?: string;
    notes?: string;
  };
  assetData?: {
    name: string;
    category: AssetCategory;
    quantity: number;
    acquisitionDate: string;
    acquisitionMode: AssetAcquisitionMode;
    unitValue: number;
    currency: string;
    donorName?: string;
    donorMemberId?: string;
    ownerOrLessorName?: string;
    ownerOrLessorMemberId?: string;
    ownerOrLessorPhone?: string;
    possessionEndDate?: string;
    rentalAmount?: number;
    rentalPeriod?: string;
    dispositionLabel?: string;
    dispositionConditions?: string;
    supplierOrOrigin?: string;
    invoiceOrReceiptRef?: string;
    brandModel?: string;
    serialNumber?: string;
    location: string;
    notes?: string;
  };
  pastoralCareData?: {
    memberId: string;
    memberName: string;
    date: string;
    counselorName: string;
    sessionType: string;
    spiritualIssues?: string;
    interviewNotes?: string;
    scripturesGiven?: string;
    followUpRecommendations?: string;
  };
  eventData?: {
    title: string;
    category: EventCategory;
    date: string;
    startTime: string;
    endTime: string;
    location: string;
    preacherOrHost: string;
    theme?: string;
    biblePassage?: string;
    description: string;
  };
  generalDocumentData?: {
    title: string;
    documentType: string;
    referenceNumber?: string;
    date?: string;
    authorOrIssuer?: string;
    recipientOrSubject?: string;
    keyDetails?: string;
    linkedMemberId?: string;
  };
}

interface UniversalDocumentScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  members: Member[];
  config: ChurchConfig;
  initialDomainHint?: ScannedDocumentDomain | 'auto';
  initialMemberId?: string;
  allowedDomains?: ScannedDocumentDomain[];
  onApplyScannedData: (payload: UniversalScannerSavePayload) => Promise<void> | void;
  onOpenDevicePermissions?: (focus?: 'camera' | 'microphone' | 'notifications' | 'all') => void;
}

const DOMAIN_OPTIONS: {
  id: ScannedDocumentDomain;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeColor: string;
}[] = [
  { id: 'member', label: 'Membre & Identité', shortLabel: 'Membre', icon: Users, badgeColor: 'bg-blue-100 text-blue-800 border-blue-200' },
  { id: 'contribution', label: 'Recette / Dîme / Don', shortLabel: 'Recette', icon: HandCoins, badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  { id: 'expense', label: 'Dépense / Facture', shortLabel: 'Dépense', icon: Receipt, badgeColor: 'bg-rose-100 text-rose-800 border-rose-200' },
  { id: 'asset', label: 'Bien & Patrimoine', shortLabel: 'Bien', icon: Landmark, badgeColor: 'bg-amber-100 text-amber-800 border-amber-200' },
  { id: 'pastoral_care', label: "Cure d'Âme & Pastoral", shortLabel: 'Pastoral', icon: HeartHandshake, badgeColor: 'bg-purple-100 text-purple-800 border-purple-200' },
  { id: 'event', label: 'Culte / Événement', shortLabel: 'Événement', icon: Calendar, badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
  { id: 'general_document', label: 'Archive Documentaire', shortLabel: 'Archive', icon: Archive, badgeColor: 'bg-slate-100 text-slate-800 border-slate-200' },
];

const ASSET_CATEGORIES: AssetCategory[] = [
  'Sonorisation & Audio',
  'Instruments de Musique',
  'Médias, Vidéo & Informatique',
  'Mobilier & Culte',
  'Immobilier & Terrains',
  'Véhicules & Logistique',
  'Énergie & Sécurité',
  'Livres, Bibles & Sacrements',
  'Autre Bien',
];

const EVENT_CATEGORIES: EventCategory[] = [
  'Culte Dominical',
  'Prière & Délivrance',
  'Veillée de Prière',
  'Étude Biblique & Enseignement',
  'Réunion de Cellule',
  'Jeunesse (Impact)',
  'Département des Femmes',
  'Département des Hommes',
  'Séminaire & Conférence',
  'Baptême & Fête Chrétienne',
  'Autre Culte',
];

export const UniversalDocumentScannerModal: React.FC<UniversalDocumentScannerModalProps> = ({
  isOpen,
  onClose,
  members,
  config,
  initialDomainHint = 'auto',
  initialMemberId,
  allowedDomains,
  onApplyScannedData,
  onOpenDevicePermissions,
}) => {
  const visibleDomains = useMemo(() => {
    if (allowedDomains && allowedDomains.length > 0) {
      const filtered = DOMAIN_OPTIONS.filter((opt) => allowedDomains.includes(opt.id));
      return filtered.length > 0 ? filtered : DOMAIN_OPTIONS;
    }
    return DOMAIN_OPTIONS;
  }, [allowedDomains]);

  const [activeTab, setActiveTab] = useState<'scan' | 'archives'>('scan');
  const [domainHint, setDomainHint] = useState<ScannedDocumentDomain | 'auto'>(() => {
    if (initialDomainHint === 'auto') return 'auto';
    if (allowedDomains && allowedDomains.length > 0 && !allowedDomains.includes(initialDomainHint)) {
      return allowedDomains[0];
    }
    return initialDomainHint;
  });

  // Scanned file state
  const [primaryFile, setPrimaryFile] = useState<{
    dataUrl: string;
    mimeType: string;
    fileName: string;
    fileSize: number;
  } | null>(null);
  const [secondaryFile, setSecondaryFile] = useState<{
    dataUrl: string;
    mimeType: string;
    fileName: string;
    fileSize: number;
  } | null>(null);

  // Live Camera state
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Analysis state
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<UniversalDocumentScanResult | null>(null);
  const [activeDomain, setActiveDomain] = useState<ScannedDocumentDomain>(
    visibleDomains[0]?.id || 'member'
  );

  // Explicit Save Decision by User (default true, cleanly toggleable!)
  const [saveScannedFile, setSaveScannedFile] = useState<boolean>(true);
  const [attachAsMemberIdImages, setAttachAsMemberIdImages] = useState<boolean>(true);
  const [documentTitle, setDocumentTitle] = useState<string>('');
  const [documentCategory, setDocumentCategory] = useState<string>('');
  const [extractedSummary, setExtractedSummary] = useState<string>('');

  // Editable Member state
  const [memberActionMode, setMemberActionMode] = useState<'create' | 'update'>(
    initialMemberId ? 'update' : 'create'
  );
  const [selectedMemberId, setSelectedMemberId] = useState<string>(initialMemberId || '');
  const [memberForm, setMemberForm] = useState({
    firstName: '',
    lastName: '',
    gender: 'M' as 'M' | 'F',
    birthDate: '',
    birthPlace: '',
    nationality: '',
    phone: '',
    email: '',
    address: '',
    city: 'Abidjan',
    profession: '',
    maritalStatus: 'Célibataire' as 'Célibataire' | 'Marié(e)' | 'Veuf/Veuve' | 'Autre',
    idDocumentType: '' as '' | 'CNI' | 'Permis de conduire' | 'Passeport' | 'Carte CMU' | 'Autre',
    idDocumentTypeOther: '',
    idDocumentNumber: '',
    isBaptized: false,
    baptismDate: '',
    baptismLocation: '',
    baptismOfficiant: '',
    originChurchName: '',
    originCity: '',
    pastoralNotes: '',
    department: 'Département des Hommes' as Department,
  });
  const [autoAssignScannedDept, setAutoAssignScannedDept] = useState<boolean>(true);

  // Editable Contribution state
  const [contribForm, setContribForm] = useState({
    memberId: initialMemberId || '',
    donorName: '',
    amount: 0,
    currency: config.currency || 'FCFA',
    type: 'Dîme',
    paymentMethod: 'Espèces',
    transactionRef: '',
    date: new Date().toISOString().slice(0, 10),
    serviceOrCulte: 'Culte Dominical',
    notes: '',
  });

  // Editable Expense state
  const [expenseForm, setExpenseForm] = useState({
    title: '',
    category: 'Autre Dépense',
    amount: 0,
    currency: config.currency || 'FCFA',
    date: new Date().toISOString().slice(0, 10),
    paymentMethod: 'Espèces',
    beneficiary: '',
    receiptRef: '',
    serviceOrOccasion: '',
    notes: '',
  });

  // Editable Asset state
  const [assetForm, setAssetForm] = useState({
    name: '',
    category: 'Autre Bien' as AssetCategory,
    quantity: 1,
    acquisitionDate: new Date().toISOString().slice(0, 10),
    acquisitionMode: 'achat_fonds' as AssetAcquisitionMode,
    unitValue: 0,
    currency: config.currency || 'FCFA',
    donorName: '',
    donorMemberId: initialMemberId || '',
    ownerOrLessorName: '',
    ownerOrLessorPhone: '',
    possessionEndDate: '',
    rentalAmount: 0,
    rentalPeriod: 'mois',
    dispositionLabel: '',
    dispositionConditions: '',
    supplierOrOrigin: '',
    invoiceOrReceiptRef: '',
    brandModel: '',
    serialNumber: '',
    location: 'Temple Principal',
    notes: '',
  });

  // Editable Pastoral Care state
  const [pastoralForm, setPastoralForm] = useState({
    memberId: initialMemberId || (members[0]?.id || ''),
    date: new Date().toISOString().slice(0, 10),
    counselorName: config.leadPastor || 'Pasteur Principal',
    sessionType: "Cure d'âme",
    spiritualIssues: '',
    interviewNotes: '',
    scripturesGiven: '',
    followUpRecommendations: '',
  });

  // Editable Event state
  const [eventForm, setEventForm] = useState({
    title: '',
    category: 'Culte Dominical' as EventCategory,
    date: new Date().toISOString().slice(0, 10),
    startTime: '09:00',
    endTime: '12:00',
    location: 'Temple Principal',
    preacherOrHost: config.leadPastor || 'Pasteur Principal',
    theme: '',
    biblePassage: '',
    description: '',
  });

  // Editable General Document state
  const [generalDocForm, setGeneralDocForm] = useState({
    title: '',
    documentType: 'Document administratif',
    referenceNumber: '',
    date: new Date().toISOString().slice(0, 10),
    authorOrIssuer: '',
    recipientOrSubject: '',
    keyDetails: '',
    linkedMemberId: initialMemberId || '',
  });

  const [isSaving, setIsSaving] = useState(false);

  // Archives view states
  const [archives, setArchives] = useState<ScannedDocumentArchive[]>(() => StorageService.getScannedDocuments());
  const [archiveFilter, setArchiveFilter] = useState<string>('all');
  const [previewArchive, setPreviewArchive] = useState<{
    item: ScannedDocumentArchive;
    dataUrl: string;
  } | null>(null);
  const [confirmDeleteArchiveId, setConfirmDeleteArchiveId] = useState<string | null>(null);
  const [archiveErrorMessage, setArchiveErrorMessage] = useState<string | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
  };

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      return;
    }
    setArchives(StorageService.getScannedDocuments());
    const fallbackDomain = visibleDomains[0]?.id || 'member';
    if (!visibleDomains.some((opt) => opt.id === activeDomain)) {
      setActiveDomain(fallbackDomain);
    }
    if (
      initialDomainHint !== 'auto' &&
      visibleDomains.some((opt) => opt.id === initialDomainHint)
    ) {
      setDomainHint(initialDomainHint);
    } else if (
      domainHint !== 'auto' &&
      !visibleDomains.some((opt) => opt.id === domainHint)
    ) {
      setDomainHint(visibleDomains.length === 1 ? fallbackDomain : 'auto');
    }
    if (archiveFilter !== 'all' && !visibleDomains.some((opt) => opt.id === archiveFilter)) {
      setArchiveFilter('all');
    }
  }, [isOpen, visibleDomains, initialDomainHint]);

  useEffect(() => {
    return () => stopCamera();
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (previewArchive) {
          setPreviewArchive(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, previewArchive, onClose]);

  const startLiveCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError("Votre navigateur n'autorise pas l'accès direct à la caméra. Utilisez le bouton Photo / Fichier ci-dessous.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1600 }, height: { ideal: 1200 } },
        audio: false,
      });
      streamRef.current = stream;
      setIsCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch (err: any) {
      setCameraError(
        err?.name === 'NotAllowedError'
          ? "Accès à la caméra refusé. Cliquez sur « Autoriser Caméra » ou importez une photo."
          : 'Impossible de démarrer la caméra sur cet appareil.'
      );
    }
  };

  const captureFromCamera = async () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 960;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    const approxBytes = Math.round((dataUrl.length * 3) / 4);
    const captured = {
      dataUrl,
      mimeType: 'image/jpeg',
      fileName: `scan-camera-${new Date().toISOString().slice(0, 10)}.jpg`,
      fileSize: approxBytes,
    };
    setPrimaryFile(captured);
    stopCamera();
    await runAnalysis(captured, secondaryFile);
  };

  const handleFileSelected = async (file: File, slot: 'primary' | 'secondary') => {
    setAnalysisError(null);
    try {
      const prepared = await prepareScannableFile(file);
      if (slot === 'primary') {
        setPrimaryFile(prepared);
        await runAnalysis(prepared, secondaryFile);
      } else {
        setSecondaryFile(prepared);
        if (primaryFile) {
          await runAnalysis(primaryFile, prepared);
        }
      }
    } catch (err: any) {
      setAnalysisError(err?.message || 'Erreur lors de la préparation du fichier.');
    }
  };

  const findMatchingMember = (
    firstName?: string,
    lastName?: string,
    phone?: string,
    idNumber?: string
  ): Member | undefined => {
    if (initialMemberId) {
      const explicit = members.find((m) => m.id === initialMemberId);
      if (explicit) return explicit;
    }
    const cleanPhone = (phone || '').replace(/\s+/g, '');
    const cleanId = (idNumber || '').trim().toLowerCase();
    const fn = (firstName || '').trim().toLowerCase();
    const ln = (lastName || '').trim().toLowerCase();

    return members.find((m) => {
      if (cleanId && m.idDocumentNumber && m.idDocumentNumber.trim().toLowerCase() === cleanId) return true;
      if (cleanPhone && m.phone && m.phone.replace(/\s+/g, '') === cleanPhone) return true;
      if (fn && ln && m.firstName.toLowerCase().includes(fn) && m.lastName.toLowerCase() === ln) return true;
      return false;
    });
  };

  const runAnalysis = async (
    targetPrimary: { dataUrl: string; mimeType: string; fileName: string; fileSize: number },
    targetSecondary: { dataUrl: string; mimeType: string; fileName: string; fileSize: number } | null
  ) => {
    setIsAnalyzing(true);
    setAnalysisError(null);

    const res = await analyzeUniversalDocument({
      fileDataUrl: targetPrimary.dataUrl,
      secondaryFileDataUrl: targetSecondary?.dataUrl,
      domainHint,
      fileName: targetPrimary.fileName,
    });

    setIsAnalyzing(false);

    if (!res.success || !res.data) {
      setAnalysisError(res.error || "L'analyse automatique a échoué. Vérifiez le document et réessayez.");
      return;
    }

    const d = res.data;
    const resolvedDomain = visibleDomains.some((opt) => opt.id === d.detectedDomain)
      ? d.detectedDomain
      : (visibleDomains[0]?.id || 'member');
    setScanResult(d);
    setActiveDomain(resolvedDomain);
    setDocumentTitle(d.documentTitle || targetPrimary.fileName);
    setDocumentCategory(d.documentCategory || 'Document scanné');
    setExtractedSummary(d.summary || '');

    // Populate Member Form
    const matched = findMatchingMember(
      d.member?.firstName || d.contribution?.donorName || d.pastoralCare?.memberName || d.asset?.donorName,
      d.member?.lastName,
      d.member?.phone,
      d.member?.idDocumentNumber
    );

    if (matched) {
      setMemberActionMode('update');
      setSelectedMemberId(matched.id);
    } else {
      setMemberActionMode('create');
      setSelectedMemberId('');
    }

    const resolvedGender = (d.member?.gender || matched?.gender || 'M') as 'M' | 'F';
    const resolvedBirthDate = d.member?.birthDate || matched?.birthDate || '';
    const recommendedDept = getRecommendedDepartmentByAgeAndGender({
      birthDate: resolvedBirthDate || undefined,
      gender: resolvedGender,
    });
    const shouldAutoDept = !matched || isDemographicDepartment(matched.department);
    setAutoAssignScannedDept(shouldAutoDept);

    setMemberForm({
      firstName: d.member?.firstName || matched?.firstName || '',
      lastName: d.member?.lastName || matched?.lastName || '',
      gender: resolvedGender,
      birthDate: resolvedBirthDate,
      birthPlace: d.member?.birthPlace || matched?.birthPlace || '',
      nationality: d.member?.nationality || matched?.nationality || '',
      phone: d.member?.phone || matched?.phone || '',
      email: d.member?.email || matched?.email || '',
      address: d.member?.address || matched?.address || '',
      city: d.member?.city || matched?.city || 'Abidjan',
      profession: d.member?.profession || matched?.profession || '',
      maritalStatus: (['Célibataire', 'Marié(e)', 'Veuf/Veuve', 'Autre'].includes(d.member?.maritalStatus || '')
        ? d.member?.maritalStatus
        : matched?.maritalStatus || 'Célibataire') as any,
      idDocumentType: (d.member?.idDocumentType || matched?.idDocumentType || '') as any,
      idDocumentTypeOther: d.member?.idDocumentTypeOther || matched?.idDocumentTypeOther || '',
      idDocumentNumber: d.member?.idDocumentNumber || matched?.idDocumentNumber || '',
      isBaptized: d.member?.isBaptized ?? matched?.isBaptized ?? false,
      baptismDate: d.member?.baptismDate || matched?.baptismDate || '',
      baptismLocation: d.member?.baptismLocation || matched?.baptismLocation || '',
      baptismOfficiant: d.member?.baptismOfficiant || matched?.baptismOfficiant || '',
      originChurchName: d.member?.originChurchName || matched?.originChurchName || '',
      originCity: d.member?.originCity || matched?.originCity || '',
      pastoralNotes: d.member?.pastoralNotes || matched?.pastoralNotes || '',
      department: shouldAutoDept ? recommendedDept : matched!.department,
    });

    // Populate Contribution Form
    setContribForm({
      memberId: matched?.id || '',
      donorName:
        d.contribution?.donorName ||
        (matched ? `${matched.firstName} ${matched.lastName}` : '') ||
        `${d.member?.firstName || ''} ${d.member?.lastName || ''}`.trim(),
      amount: d.contribution?.amount ?? 0,
      currency: d.contribution?.currency || config.currency || 'FCFA',
      type: d.contribution?.type || 'Dîme',
      paymentMethod: d.contribution?.paymentMethod || 'Espèces',
      transactionRef: d.contribution?.transactionRef || '',
      date: d.contribution?.date || new Date().toISOString().slice(0, 10),
      serviceOrCulte: d.contribution?.serviceOrCulte || 'Culte Dominical',
      notes: d.contribution?.notes || d.summary || '',
    });

    // Populate Expense Form
    setExpenseForm({
      title: d.expense?.title || d.documentTitle || '',
      category: d.expense?.category || 'Autre Dépense',
      amount: d.expense?.amount ?? 0,
      currency: d.expense?.currency || config.currency || 'FCFA',
      date: d.expense?.date || new Date().toISOString().slice(0, 10),
      paymentMethod: d.expense?.paymentMethod || 'Espèces',
      beneficiary: d.expense?.beneficiary || '',
      receiptRef: d.expense?.receiptRef || '',
      serviceOrOccasion: d.expense?.serviceOrOccasion || '',
      notes: d.expense?.notes || d.summary || '',
    });

    // Populate Asset Form
    const matchedAssetCat = ASSET_CATEGORIES.find(
      (c) => c.toLowerCase() === (d.asset?.category || '').toLowerCase()
    ) || 'Autre Bien';
    setAssetForm({
      name: d.asset?.name || d.documentTitle || '',
      category: matchedAssetCat,
      quantity: d.asset?.quantity && d.asset.quantity > 0 ? d.asset.quantity : 1,
      acquisitionDate: d.asset?.acquisitionDate || new Date().toISOString().slice(0, 10),
      acquisitionMode: d.asset?.acquisitionMode || 'achat_fonds',
      unitValue: d.asset?.unitValue ?? 0,
      currency: d.asset?.currency || config.currency || 'FCFA',
      donorName: d.asset?.donorName || (matched ? `${matched.firstName} ${matched.lastName}` : ''),
      donorMemberId: matched?.id || '',
      ownerOrLessorName:
        d.asset?.ownerOrLessorName ||
        (matched ? `${matched.firstName} ${matched.lastName}` : ''),
      ownerOrLessorPhone: d.asset?.ownerOrLessorPhone || '',
      possessionEndDate: d.asset?.possessionEndDate || '',
      rentalAmount: d.asset?.rentalAmount ?? 0,
      rentalPeriod: d.asset?.rentalPeriod || 'mois',
      dispositionLabel: d.asset?.dispositionLabel || '',
      dispositionConditions: d.asset?.dispositionConditions || '',
      supplierOrOrigin: d.asset?.supplierOrOrigin || '',
      invoiceOrReceiptRef: d.asset?.invoiceOrReceiptRef || '',
      brandModel: d.asset?.brandModel || '',
      serialNumber: d.asset?.serialNumber || '',
      location: d.asset?.location || 'Temple Principal',
      notes: d.asset?.notes || d.summary || '',
    });

    // Populate Pastoral Care Form
    setPastoralForm({
      memberId: matched?.id || members[0]?.id || '',
      date: d.pastoralCare?.date || new Date().toISOString().slice(0, 10),
      counselorName: d.pastoralCare?.counselorName || config.leadPastor || 'Pasteur Principal',
      sessionType: d.pastoralCare?.sessionType || "Cure d'âme",
      spiritualIssues: d.pastoralCare?.spiritualIssues || '',
      interviewNotes: d.pastoralCare?.interviewNotes || d.summary || '',
      scripturesGiven: d.pastoralCare?.scripturesGiven || '',
      followUpRecommendations: d.pastoralCare?.followUpRecommendations || '',
    });

    // Populate Event Form
    const matchedEvtCat = EVENT_CATEGORIES.find(
      (c) => c.toLowerCase() === (d.event?.category || '').toLowerCase()
    ) || 'Culte Dominical';
    setEventForm({
      title: d.event?.title || d.documentTitle || '',
      category: matchedEvtCat,
      date: d.event?.date || new Date().toISOString().slice(0, 10),
      startTime: d.event?.startTime || '09:00',
      endTime: d.event?.endTime || '12:00',
      location: d.event?.location || 'Temple Principal',
      preacherOrHost: d.event?.preacherOrHost || config.leadPastor || 'Pasteur Principal',
      theme: d.event?.theme || '',
      biblePassage: d.event?.biblePassage || '',
      description: d.event?.description || d.summary || '',
    });

    // Populate General Document Form
    setGeneralDocForm({
      title: d.generalDocument?.title || d.documentTitle || targetPrimary.fileName,
      documentType: d.generalDocument?.documentType || d.documentCategory || 'Document administratif',
      referenceNumber: d.generalDocument?.referenceNumber || '',
      date: d.generalDocument?.date || new Date().toISOString().slice(0, 10),
      authorOrIssuer: d.generalDocument?.authorOrIssuer || '',
      recipientOrSubject: d.generalDocument?.recipientOrSubject || '',
      keyDetails: d.generalDocument?.keyDetails || d.summary || '',
      linkedMemberId: matched?.id || '',
    });
  };

  const handleResetScan = () => {
    setPrimaryFile(null);
    setSecondaryFile(null);
    setScanResult(null);
    setAnalysisError(null);
    stopCamera();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!primaryFile && !scanResult) return;
    setIsSaving(true);
    try {
      const targetPastoralMember = members.find((m) => m.id === pastoralForm.memberId);

      const payload: UniversalScannerSavePayload = {
        domain: activeDomain,
        saveScannedFile,
        attachAsMemberIdImages: activeDomain === 'member' && saveScannedFile && attachAsMemberIdImages && primaryFile?.mimeType.startsWith('image/'),
        scannedFile: saveScannedFile ? primaryFile : null,
        secondaryFileDataUrl: saveScannedFile ? secondaryFile?.dataUrl : null,
        documentTitle: documentTitle.trim() || primaryFile?.fileName || 'Document scanné',
        documentCategory: documentCategory.trim() || 'Document numérisé',
        extractedSummary: extractedSummary.trim(),
        targetMemberId:
          activeDomain === 'member'
            ? memberActionMode === 'update'
              ? selectedMemberId
              : undefined
            : activeDomain === 'contribution'
            ? contribForm.memberId || undefined
            : activeDomain === 'asset'
            ? assetForm.donorMemberId || undefined
            : activeDomain === 'pastoral_care'
            ? pastoralForm.memberId || undefined
            : activeDomain === 'general_document'
            ? generalDocForm.linkedMemberId || undefined
            : undefined,
        memberData: activeDomain === 'member' ? {
          ...memberForm,
          idDocumentType: memberForm.idDocumentType || undefined,
        } : undefined,
        contributionData: activeDomain === 'contribution' ? {
          ...contribForm,
          memberId: contribForm.memberId || undefined,
          donorName: contribForm.donorName || 'Fidèle',
          amount: Number(contribForm.amount) || 0,
        } : undefined,
        expenseData: activeDomain === 'expense' ? {
          ...expenseForm,
          amount: Number(expenseForm.amount) || 0,
        } : undefined,
        assetData: activeDomain === 'asset' ? {
          ...assetForm,
          quantity: Number(assetForm.quantity) || 1,
          unitValue: Number(assetForm.unitValue) || 0,
          rentalAmount: assetForm.acquisitionMode === 'location' ? (Number(assetForm.rentalAmount) || 0) : undefined,
          rentalPeriod: assetForm.acquisitionMode === 'location' ? assetForm.rentalPeriod : undefined,
          donorMemberId: assetForm.donorMemberId || undefined,
          ownerOrLessorMemberId:
            assetForm.acquisitionMode === 'pret_determine' ||
            assetForm.acquisitionMode === 'pret_indetermine' ||
            assetForm.acquisitionMode === 'location' ||
            assetForm.acquisitionMode === 'autre_mise_a_disposition'
              ? assetForm.donorMemberId || undefined
              : undefined,
        } : undefined,
        pastoralCareData: activeDomain === 'pastoral_care' ? {
          ...pastoralForm,
          memberName: targetPastoralMember
            ? `${targetPastoralMember.firstName} ${targetPastoralMember.lastName}`
            : 'Fidèle',
        } : undefined,
        eventData: activeDomain === 'event' ? { ...eventForm } : undefined,
        generalDocumentData: activeDomain === 'general_document' ? { ...generalDocForm } : undefined,
      };

      await onApplyScannedData(payload);
      setArchives(StorageService.getScannedDocuments());
      handleResetScan();
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  const handleOpenArchivedDoc = async (doc: ScannedDocumentArchive) => {
    setArchiveErrorMessage(null);
    const blob = await getDocumentBlob(doc.id);
    if (!blob) {
      setArchiveErrorMessage('Le fichier binaire n’a pas été conservé pour cette fiche (mode sans sauvegarde de fichier).');
      return;
    }
    setPreviewArchive({ item: doc, dataUrl: blob });
  };

  const handleDownloadArchivedDoc = async (doc: ScannedDocumentArchive) => {
    const blob = await getDocumentBlob(doc.id);
    if (!blob) return;
    const link = document.createElement('a');
    link.href = blob;
    link.download = doc.fileName || `${doc.title.replace(/\s+/g, '_')}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDeleteArchive = (id: string) => {
    StorageService.deleteScannedDocument(id);
    setConfirmDeleteArchiveId(null);
    setArchives(StorageService.getScannedDocuments());
    if (previewArchive?.item.id === id) setPreviewArchive(null);
  };

  const scopedArchives = useMemo(() => {
    return archives.filter((a) => visibleDomains.some((opt) => opt.id === a.domain));
  }, [archives, visibleDomains]);

  const filteredArchives = useMemo(() => {
    if (archiveFilter === 'all') return scopedArchives;
    return scopedArchives.filter((a) => a.domain === archiveFilter);
  }, [scopedArchives, archiveFilter]);

  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[80] overflow-y-auto bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="relative bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-4xl overflow-hidden my-auto flex flex-col max-h-[93vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 flex items-center justify-center shadow-lg shrink-0">
              <ScanLine className="w-6 h-6 stroke-[2.3]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold font-serif text-white truncate">
                Scanner Universel de Documents (IA)
              </h2>
              <p className="text-xs text-slate-300 truncate">
                Numérisez CNI, fiches, reçus, factures, dons, biens ou PDF — avec ou sans archivage du fichier
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer shrink-0"
            title="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Sub-tabs */}
        <div className="px-4 sm:px-6 pt-3 pb-2 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('scan')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'scan'
                  ? 'bg-slate-900 text-amber-400 dark:bg-amber-500 dark:text-slate-950 shadow-xs'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Scanner & Analyser</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setArchives(StorageService.getScannedDocuments());
                setActiveTab('archives');
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'archives'
                  ? 'bg-slate-900 text-amber-400 dark:bg-amber-500 dark:text-slate-950 shadow-xs'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>Documents Sauvegardés ({scopedArchives.length})</span>
            </button>
          </div>

          {onOpenDevicePermissions && (
            <button
              type="button"
              onClick={() => onOpenDevicePermissions('camera')}
              className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Autoriser Caméra</span>
            </button>
          )}
        </div>

        {/* Main Scrollable Content */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 min-h-0 space-y-5">
          {activeTab === 'scan' ? (
            <>
              {/* Step 1: Domain Hint & Capture */}
              {!scanResult && (
                <div className="space-y-4">
                  {/* Optional Domain Hint Selector */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      1. Domaine concerné par le document (optionnel — l'IA détecte automatiquement)
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {visibleDomains.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setDomainHint('auto')}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                            domainHint === 'auto'
                              ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-xs'
                              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-amber-400'
                          }`}
                        >
                          Détection automatique
                        </button>
                      )}
                      {visibleDomains.map((opt) => {
                        const Icon = opt.icon;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setDomainHint(opt.id)}
                            className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition-all cursor-pointer ${
                              domainHint === opt.id
                                ? 'bg-slate-900 text-amber-300 border-slate-900 dark:bg-amber-500/20 dark:border-amber-400'
                                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-400'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                            <span>{opt.shortLabel}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Camera / File Drop Zone */}
                  <div className="rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 p-5 text-center space-y-4">
                    {isCameraActive ? (
                      <div className="space-y-3">
                        <div className="relative rounded-2xl overflow-hidden bg-black max-h-72 mx-auto border border-slate-700">
                          <video
                            ref={videoRef}
                            autoPlay
                            playsInline
                            muted
                            className="w-full max-h-72 object-contain mx-auto"
                          />
                        </div>
                        <div className="flex flex-wrap items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={captureFromCamera}
                            className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-md cursor-pointer"
                          >
                            <Camera className="w-4 h-4" />
                            <span>Capturer & Analyser le Document</span>
                          </button>
                          <button
                            type="button"
                            onClick={stopCamera}
                            className="px-4 py-2.5 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 font-semibold text-xs cursor-pointer"
                          >
                            Annuler caméra
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 flex items-center justify-center mx-auto">
                          <ScanLine className="w-6 h-6" />
                        </div>
                        <div className="space-y-1 max-w-lg mx-auto">
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                            Numériser n'importe quel document
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            CNI, passeport, fiche d'inscription papier, attestation de baptême, reçu Mobile Money, facture fournisseur, bon de donation ou PDF officiel.
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center justify-center gap-2.5">
                          <button
                            type="button"
                            onClick={startLiveCamera}
                            className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 font-bold text-xs flex items-center gap-2 shadow-sm cursor-pointer"
                          >
                            <Camera className="w-4 h-4" />
                            <span>Caméra en direct</span>
                          </button>

                          <label className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-sm cursor-pointer">
                            <Camera className="w-4 h-4" />
                            <span>Photo Appareil</span>
                            <input
                              type="file"
                              accept="image/*"
                              capture="environment"
                              className="hidden"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) handleFileSelected(f, 'primary');
                                e.target.value = '';
                              }}
                            />
                          </label>

                          <label className="px-4 py-2.5 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-100 font-bold text-xs flex items-center gap-2 shadow-xs cursor-pointer">
                            <Upload className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                            <span>Importer Image ou PDF</span>
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp,image/gif,application/pdf"
                              className="hidden"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) handleFileSelected(f, 'primary');
                                e.target.value = '';
                              }}
                            />
                          </label>
                        </div>

                        {cameraError && (
                          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-xs text-amber-900 dark:text-amber-200 max-w-md mx-auto flex flex-col gap-2">
                            <span>{cameraError}</span>
                            {onOpenDevicePermissions && (
                              <button
                                type="button"
                                onClick={() => onOpenDevicePermissions('camera')}
                                className="px-3 py-1 rounded-lg bg-amber-500 text-slate-950 font-bold self-center cursor-pointer"
                              >
                                Guide Autorisation Caméra
                              </button>
                            )}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* Analyzing indicator */}
              {isAnalyzing && (
                <div className="p-5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700 flex items-center gap-3 text-amber-950 dark:text-amber-200">
                  <Loader2 className="w-6 h-6 animate-spin text-amber-600 shrink-0" />
                  <div>
                    <div className="text-sm font-bold">Lecture intelligente du document en cours...</div>
                    <p className="text-xs opacity-80">
                      Identification automatique du domaine et extraction structurée des informations.
                    </p>
                  </div>
                </div>
              )}

              {/* Error banner */}
              {analysisError && (
                <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-700 flex items-start gap-2.5 text-xs text-rose-900 dark:text-rose-200">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div className="flex-1 space-y-1">
                    <div className="font-bold">Analyse impossible</div>
                    <div>{analysisError}</div>
                  </div>
                </div>
              )}

              {/* Step 2: Review Extracted Fields + Target Domain + Explicit Save Choice */}
              {scanResult && primaryFile && !isAnalyzing && (
                <form onSubmit={handleSubmit} className="space-y-5">
                  {/* Top Summary + Re-scan / Verso Card */}
                  <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-4 flex flex-col sm:flex-row gap-4">
                    {/* Thumbnail */}
                    <div className="flex items-center gap-3 shrink-0">
                      {primaryFile.mimeType === 'application/pdf' ? (
                        <div className="w-20 h-24 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 flex flex-col items-center justify-center text-rose-700 dark:text-rose-300 p-2">
                          <FileText className="w-7 h-7" />
                          <span className="text-[10px] font-bold mt-1">PDF</span>
                          <span className="text-[9px] opacity-75">{formatFileSize(primaryFile.fileSize)}</span>
                        </div>
                      ) : (
                        <img
                          src={primaryFile.dataUrl}
                          alt="Document scanné"
                          className="w-24 h-24 object-cover rounded-xl border border-slate-300 dark:border-slate-600 bg-white"
                        />
                      )}
                      {secondaryFile && secondaryFile.mimeType.startsWith('image/') && (
                        <img
                          src={secondaryFile.dataUrl}
                          alt="Verso / Page 2"
                          className="w-20 h-24 object-cover rounded-xl border border-slate-300 dark:border-slate-600 bg-white"
                        />
                      )}
                    </div>

                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 text-[11px] font-bold flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{scanResult.documentCategory}</span>
                          </span>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            Lisibilité : <strong>{scanResult.confidence}</strong>
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          {!secondaryFile && (
                            <label className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 cursor-pointer flex items-center gap-1">
                              <Upload className="w-3 h-3" />
                              <span>+ Verso / Page 2</span>
                              <input
                                type="file"
                                accept="image/*,application/pdf"
                                className="hidden"
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (f) handleFileSelected(f, 'secondary');
                                  e.target.value = '';
                                }}
                              />
                            </label>
                          )}
                          <button
                            type="button"
                            onClick={handleResetScan}
                            className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 cursor-pointer flex items-center gap-1"
                          >
                            <RefreshCw className="w-3 h-3" />
                            <span>Autre document</span>
                          </button>
                        </div>
                      </div>

                      <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                        {extractedSummary}
                      </p>

                      {/* Target Domain Selector */}
                      <div className="pt-1">
                        <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block mb-1">
                          Domaine cible où renseigner les informations :
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {visibleDomains.map((opt) => {
                            const Icon = opt.icon;
                            const active = activeDomain === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => setActiveDomain(opt.id)}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border flex items-center gap-1 transition-all cursor-pointer ${
                                  active
                                    ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-xs'
                                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-amber-400'
                                }`}
                              >
                                <Icon className="w-3 h-3" />
                                <span>{opt.shortLabel}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* DOMAIN-SPECIFIC EDITABLE FIELDS */}
                  {activeDomain === 'member' && (
                    <div className="rounded-2xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/30 dark:bg-blue-950/20 p-4 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-blue-200/70 dark:border-blue-900/40 pb-3">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <Users className="w-4 h-4 text-blue-600" />
                          <span>Informations du Membre</span>
                        </h3>
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <label className="flex items-center gap-1.5 font-semibold cursor-pointer">
                            <input
                              type="radio"
                              checked={memberActionMode === 'create'}
                              onChange={() => setMemberActionMode('create')}
                            />
                            <span>Nouveau membre</span>
                          </label>
                          <label className="flex items-center gap-1.5 font-semibold cursor-pointer">
                            <input
                              type="radio"
                              checked={memberActionMode === 'update'}
                              onChange={() => setMemberActionMode('update')}
                            />
                            <span>Mettre à jour un membre</span>
                          </label>
                        </div>
                      </div>

                      {memberActionMode === 'update' && (
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            Sélectionner le membre à mettre à jour
                          </label>
                          <select
                            required
                            value={selectedMemberId}
                            onChange={(e) => {
                              const id = e.target.value;
                              setSelectedMemberId(id);
                              const m = members.find((item) => item.id === id);
                              if (m) {
                                const nextGender = memberForm.gender || m.gender;
                                const nextBirthDate = memberForm.birthDate || m.birthDate || '';
                                const shouldAuto = isDemographicDepartment(m.department);
                                setAutoAssignScannedDept(shouldAuto);
                                setMemberForm((prev) => ({
                                  ...prev,
                                  firstName: prev.firstName || m.firstName,
                                  lastName: prev.lastName || m.lastName,
                                  gender: nextGender,
                                  phone: prev.phone || m.phone,
                                  email: prev.email || m.email,
                                  address: prev.address || m.address,
                                  city: prev.city || m.city,
                                  profession: prev.profession || m.profession || '',
                                  birthDate: nextBirthDate,
                                  birthPlace: prev.birthPlace || m.birthPlace || '',
                                  nationality: prev.nationality || m.nationality || '',
                                  idDocumentNumber: prev.idDocumentNumber || m.idDocumentNumber || '',
                                  department: shouldAuto
                                    ? getRecommendedDepartmentByAgeAndGender({
                                        birthDate: nextBirthDate || undefined,
                                        gender: nextGender,
                                      })
                                    : m.department,
                                }));
                              }
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                          >
                            <option value="">-- Choisir un membre --</option>
                            {members.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.firstName} {m.lastName} ({m.matricule}) {m.phone ? `• ${m.phone}` : ''}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                        <div>
                          <label className="block font-semibold mb-1">Nom *</label>
                          <input
                            type="text"
                            required
                            value={memberForm.lastName}
                            onChange={(e) => setMemberForm({ ...memberForm, lastName: e.target.value.toUpperCase() })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Prénom(s) *</label>
                          <input
                            type="text"
                            required
                            value={memberForm.firstName}
                            onChange={(e) => setMemberForm({ ...memberForm, firstName: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Sexe</label>
                          <select
                            value={memberForm.gender}
                            onChange={(e) => {
                              const nextGender = e.target.value as 'M' | 'F';
                              setMemberForm((prev) => ({
                                ...prev,
                                gender: nextGender,
                                department: autoAssignScannedDept
                                  ? getRecommendedDepartmentByAgeAndGender({
                                      birthDate: prev.birthDate || undefined,
                                      gender: nextGender,
                                    })
                                  : prev.department,
                              }));
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          >
                            <option value="M">Homme (M)</option>
                            <option value="F">Femme (F)</option>
                          </select>
                        </div>

                        <div>
                          <label className="block font-semibold mb-1">Date de naissance</label>
                          <input
                            type="date"
                            value={memberForm.birthDate}
                            onChange={(e) => {
                              const nextBirth = e.target.value;
                              setMemberForm((prev) => ({
                                ...prev,
                                birthDate: nextBirth,
                                department: autoAssignScannedDept
                                  ? getRecommendedDepartmentByAgeAndGender({
                                      birthDate: nextBirth || undefined,
                                      gender: prev.gender,
                                    })
                                  : prev.department,
                              }));
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Lieu de naissance</label>
                          <input
                            type="text"
                            value={memberForm.birthPlace}
                            onChange={(e) => setMemberForm({ ...memberForm, birthPlace: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Nationalité</label>
                          <input
                            type="text"
                            value={memberForm.nationality}
                            onChange={(e) => setMemberForm({ ...memberForm, nationality: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>

                        <div>
                          <label className="block font-semibold mb-1">Téléphone</label>
                          <input
                            type="text"
                            value={memberForm.phone}
                            onChange={(e) => setMemberForm({ ...memberForm, phone: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Email</label>
                          <input
                            type="email"
                            value={memberForm.email}
                            onChange={(e) => setMemberForm({ ...memberForm, email: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Profession</label>
                          <input
                            type="text"
                            value={memberForm.profession}
                            onChange={(e) => setMemberForm({ ...memberForm, profession: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>

                        <div>
                          <label className="block font-semibold mb-1">Adresse / Quartier</label>
                          <input
                            type="text"
                            value={memberForm.address}
                            onChange={(e) => setMemberForm({ ...memberForm, address: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Ville</label>
                          <input
                            type="text"
                            value={memberForm.city}
                            onChange={(e) => setMemberForm({ ...memberForm, city: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">État civil</label>
                          <select
                            value={memberForm.maritalStatus}
                            onChange={(e) => setMemberForm({ ...memberForm, maritalStatus: e.target.value as any })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          >
                            <option value="Célibataire">Célibataire</option>
                            <option value="Marié(e)">Marié(e)</option>
                            <option value="Veuf/Veuve">Veuf/Veuve</option>
                            <option value="Autre">Autre</option>
                          </select>
                        </div>

                        <div>
                          <label className="block font-semibold mb-1">Type de pièce</label>
                          <select
                            value={memberForm.idDocumentType}
                            onChange={(e) => setMemberForm({ ...memberForm, idDocumentType: e.target.value as any })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          >
                            <option value="">-- Aucun / Non précisé --</option>
                            <option value="CNI">CNI</option>
                            <option value="Passeport">Passeport</option>
                            <option value="Permis de conduire">Permis de conduire</option>
                            <option value="Carte CMU">Carte CMU</option>
                            <option value="Autre">Autre</option>
                          </select>
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">N° de pièce d'identité</label>
                          <input
                            type="text"
                            value={memberForm.idDocumentNumber}
                            onChange={(e) => setMemberForm({ ...memberForm, idDocumentNumber: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Département (Affectation auto âge/sexe)</label>
                          <select
                            value={memberForm.department}
                            onChange={(e) => {
                              setAutoAssignScannedDept(false);
                              setMemberForm({ ...memberForm, department: e.target.value as Department });
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          >
                            <option value="École du Dimanche (Enfants)">École du Dimanche (Enfants)</option>
                            <option value="Jeunesse (Impact)">Jeunesse (Impact)</option>
                            <option value="Département des Femmes">Département des Femmes</option>
                            <option value="Département des Hommes">Département des Hommes</option>
                            <option value="Pastorale">Pastorale</option>
                            <option value="Intercession & Délivrance">Intercession & Délivrance</option>
                            <option value="Louange & Adoration">Louange & Adoration</option>
                            <option value="Protocole & Accueil">Protocole & Accueil</option>
                            <option value="Médias & Communication">Médias & Communication</option>
                            <option value="Action Sociale & Diaconat">Action Sociale & Diaconat</option>
                          </select>
                        </div>
                        <div className="flex items-end pb-2">
                          <label className="flex items-center gap-2 font-semibold cursor-pointer">
                            <input
                              type="checkbox"
                              checked={memberForm.isBaptized}
                              onChange={(e) => setMemberForm({ ...memberForm, isBaptized: e.target.checked })}
                            />
                            <span>Baptisé(e) par immersion</span>
                          </label>
                        </div>

                        {memberForm.isBaptized && (
                          <>
                            <div>
                              <label className="block font-semibold mb-1">Date de baptême</label>
                              <input
                                type="date"
                                value={memberForm.baptismDate}
                                onChange={(e) => setMemberForm({ ...memberForm, baptismDate: e.target.value })}
                                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                              />
                            </div>
                            <div>
                              <label className="block font-semibold mb-1">Lieu de baptême</label>
                              <input
                                type="text"
                                value={memberForm.baptismLocation}
                                onChange={(e) => setMemberForm({ ...memberForm, baptismLocation: e.target.value })}
                                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                              />
                            </div>
                            <div>
                              <label className="block font-semibold mb-1">Pasteur officiant</label>
                              <input
                                type="text"
                                value={memberForm.baptismOfficiant}
                                onChange={(e) => setMemberForm({ ...memberForm, baptismOfficiant: e.target.value })}
                                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                              />
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  )}

                  {activeDomain === 'contribution' && (
                    <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/30 dark:bg-emerald-950/20 p-4 space-y-3 text-xs">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <HandCoins className="w-4 h-4 text-emerald-600" />
                        <span>Recette / Dîme / Offrande détectée</span>
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block font-semibold mb-1">Lier à un membre (optionnel)</label>
                          <select
                            value={contribForm.memberId}
                            onChange={(e) => {
                              const id = e.target.value;
                              const m = members.find((item) => item.id === id);
                              setContribForm({
                                ...contribForm,
                                memberId: id,
                                donorName: m ? `${m.firstName} ${m.lastName}` : contribForm.donorName,
                              });
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          >
                            <option value="">-- Donateur libre / visiteur --</option>
                            {members.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.firstName} {m.lastName} ({m.matricule})
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Nom du donateur *</label>
                          <input
                            type="text"
                            required
                            value={contribForm.donorName}
                            onChange={(e) => setContribForm({ ...contribForm, donorName: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Date *</label>
                          <input
                            type="date"
                            required
                            value={contribForm.date}
                            onChange={(e) => setContribForm({ ...contribForm, date: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Montant *</label>
                          <input
                            type="number"
                            min={0}
                            required
                            value={contribForm.amount}
                            onChange={(e) => setContribForm({ ...contribForm, amount: Number(e.target.value) })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Type de contribution</label>
                          <input
                            type="text"
                            value={contribForm.type}
                            onChange={(e) => setContribForm({ ...contribForm, type: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Moyen de paiement</label>
                          <input
                            type="text"
                            value={contribForm.paymentMethod}
                            onChange={(e) => setContribForm({ ...contribForm, paymentMethod: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Référence transaction / reçu</label>
                          <input
                            type="text"
                            value={contribForm.transactionRef}
                            onChange={(e) => setContribForm({ ...contribForm, transactionRef: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block font-semibold mb-1">Notes</label>
                          <input
                            type="text"
                            value={contribForm.notes}
                            onChange={(e) => setContribForm({ ...contribForm, notes: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {activeDomain === 'expense' && (
                    <div className="rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/30 dark:bg-rose-950/20 p-4 space-y-3 text-xs">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Receipt className="w-4 h-4 text-rose-600" />
                        <span>Dépense / Facture extraite</span>
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="sm:col-span-2">
                          <label className="block font-semibold mb-1">Libellé de la dépense *</label>
                          <input
                            type="text"
                            required
                            value={expenseForm.title}
                            onChange={(e) => setExpenseForm({ ...expenseForm, title: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Date *</label>
                          <input
                            type="date"
                            required
                            value={expenseForm.date}
                            onChange={(e) => setExpenseForm({ ...expenseForm, date: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Montant *</label>
                          <input
                            type="number"
                            min={0}
                            required
                            value={expenseForm.amount}
                            onChange={(e) => setExpenseForm({ ...expenseForm, amount: Number(e.target.value) })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Catégorie</label>
                          <input
                            type="text"
                            value={expenseForm.category}
                            onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Fournisseur / Bénéficiaire</label>
                          <input
                            type="text"
                            value={expenseForm.beneficiary}
                            onChange={(e) => setExpenseForm({ ...expenseForm, beneficiary: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">N° Facture / Pièce</label>
                          <input
                            type="text"
                            value={expenseForm.receiptRef}
                            onChange={(e) => setExpenseForm({ ...expenseForm, receiptRef: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Moyen de règlement</label>
                          <input
                            type="text"
                            value={expenseForm.paymentMethod}
                            onChange={(e) => setExpenseForm({ ...expenseForm, paymentMethod: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Notes</label>
                          <input
                            type="text"
                            value={expenseForm.notes}
                            onChange={(e) => setExpenseForm({ ...expenseForm, notes: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {activeDomain === 'asset' && (
                    <div className="rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/30 dark:bg-amber-950/20 p-4 space-y-3 text-xs">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Landmark className="w-4 h-4 text-amber-600" />
                        <span>Bien & Patrimoine détecté</span>
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="sm:col-span-2">
                          <label className="block font-semibold mb-1">Désignation du bien *</label>
                          <input
                            type="text"
                            required
                            value={assetForm.name}
                            onChange={(e) => setAssetForm({ ...assetForm, name: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Catégorie</label>
                          <select
                            value={assetForm.category}
                            onChange={(e) => setAssetForm({ ...assetForm, category: e.target.value as AssetCategory })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          >
                            {ASSET_CATEGORIES.map((c) => (
                              <option key={c} value={c}>{c}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Mode d'acquisition / détention</label>
                          <select
                            value={assetForm.acquisitionMode}
                            onChange={(e) => setAssetForm({ ...assetForm, acquisitionMode: e.target.value as AssetAcquisitionMode })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          >
                            <option value="achat_fonds">Acheté avec les fonds de l'église</option>
                            <option value="don_volontaire">Don volontaire</option>
                            <option value="don_mixte">Co-financement Don + Église</option>
                            <option value="pret_determine">Bien prêté · Durée déterminée</option>
                            <option value="pret_indetermine">Bien prêté · Durée indéterminée</option>
                            <option value="location">Bien loué / Bail</option>
                            <option value="autre_mise_a_disposition">Autre mise à disposition</option>
                          </select>
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Quantité</label>
                          <input
                            type="number"
                            min={1}
                            value={assetForm.quantity}
                            onChange={(e) => setAssetForm({ ...assetForm, quantity: Number(e.target.value) })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">
                            {assetForm.acquisitionMode === 'location'
                              ? `Montant du loyer (${assetForm.currency})`
                              : `Valeur unitaire (${assetForm.currency})`}
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={assetForm.acquisitionMode === 'location' ? assetForm.rentalAmount : assetForm.unitValue}
                            onChange={(e) =>
                              assetForm.acquisitionMode === 'location'
                                ? setAssetForm({ ...assetForm, rentalAmount: Number(e.target.value) })
                                : setAssetForm({ ...assetForm, unitValue: Number(e.target.value) })
                            }
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">
                            {assetForm.acquisitionMode === 'location' ||
                            assetForm.acquisitionMode === 'pret_determine' ||
                            assetForm.acquisitionMode === 'pret_indetermine' ||
                            assetForm.acquisitionMode === 'autre_mise_a_disposition'
                              ? 'Date de début'
                              : "Date d'acquisition"}
                          </label>
                          <input
                            type="date"
                            value={assetForm.acquisitionDate}
                            onChange={(e) => setAssetForm({ ...assetForm, acquisitionDate: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">
                            {assetForm.acquisitionMode === 'don_volontaire'
                              ? 'Donateur'
                              : assetForm.acquisitionMode === 'location'
                              ? 'Bailleur / Loueur'
                              : assetForm.acquisitionMode === 'pret_determine' ||
                                assetForm.acquisitionMode === 'pret_indetermine' ||
                                assetForm.acquisitionMode === 'autre_mise_a_disposition'
                              ? 'Prêteur / Propriétaire'
                              : 'Fournisseur / Donateur'}
                          </label>
                          <input
                            type="text"
                            value={
                              assetForm.acquisitionMode === 'don_volontaire'
                                ? assetForm.donorName
                                : assetForm.acquisitionMode === 'pret_determine' ||
                                  assetForm.acquisitionMode === 'pret_indetermine' ||
                                  assetForm.acquisitionMode === 'location' ||
                                  assetForm.acquisitionMode === 'autre_mise_a_disposition'
                                ? assetForm.ownerOrLessorName
                                : assetForm.supplierOrOrigin
                            }
                            onChange={(e) => {
                              if (assetForm.acquisitionMode === 'don_volontaire') {
                                setAssetForm({ ...assetForm, donorName: e.target.value });
                              } else if (
                                assetForm.acquisitionMode === 'pret_determine' ||
                                assetForm.acquisitionMode === 'pret_indetermine' ||
                                assetForm.acquisitionMode === 'location' ||
                                assetForm.acquisitionMode === 'autre_mise_a_disposition'
                              ) {
                                setAssetForm({ ...assetForm, ownerOrLessorName: e.target.value });
                              } else {
                                setAssetForm({ ...assetForm, supplierOrOrigin: e.target.value });
                              }
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                        {(assetForm.acquisitionMode === 'pret_determine' ||
                          assetForm.acquisitionMode === 'location' ||
                          assetForm.acquisitionMode === 'autre_mise_a_disposition') && (
                          <div>
                            <label className="block font-semibold mb-1">Date de fin / échéance</label>
                            <input
                              type="date"
                              value={assetForm.possessionEndDate}
                              onChange={(e) => setAssetForm({ ...assetForm, possessionEndDate: e.target.value })}
                              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                            />
                          </div>
                        )}
                        <div>
                          <label className="block font-semibold mb-1">Référence facture / contrat</label>
                          <input
                            type="text"
                            value={assetForm.invoiceOrReceiptRef}
                            onChange={(e) => setAssetForm({ ...assetForm, invoiceOrReceiptRef: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {activeDomain === 'pastoral_care' && (
                    <div className="rounded-2xl border border-purple-200 dark:border-purple-900/60 bg-purple-50/30 dark:bg-purple-950/20 p-4 space-y-3 text-xs">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <HeartHandshake className="w-4 h-4 text-purple-600" />
                        <span>Fiche de Cure d'Âme / Suivi Pastoral</span>
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block font-semibold mb-1">Membre concerné *</label>
                          <select
                            required
                            value={pastoralForm.memberId}
                            onChange={(e) => setPastoralForm({ ...pastoralForm, memberId: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          >
                            {members.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.firstName} {m.lastName} ({m.matricule})
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Date</label>
                          <input
                            type="date"
                            value={pastoralForm.date}
                            onChange={(e) => setPastoralForm({ ...pastoralForm, date: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Type d'accompagnement</label>
                          <input
                            type="text"
                            value={pastoralForm.sessionType}
                            onChange={(e) => setPastoralForm({ ...pastoralForm, sessionType: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <label className="block font-semibold mb-1">Notes / Compte-rendu extrait</label>
                          <textarea
                            rows={3}
                            value={pastoralForm.interviewNotes}
                            onChange={(e) => setPastoralForm({ ...pastoralForm, interviewNotes: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <label className="block font-semibold mb-1">Recommandations / Versets</label>
                          <input
                            type="text"
                            value={pastoralForm.followUpRecommendations}
                            onChange={(e) => setPastoralForm({ ...pastoralForm, followUpRecommendations: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {activeDomain === 'event' && (
                    <div className="rounded-2xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/30 dark:bg-indigo-950/20 p-4 space-y-3 text-xs">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-indigo-600" />
                        <span>Culte / Événement extrait</span>
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="sm:col-span-2">
                          <label className="block font-semibold mb-1">Titre du programme *</label>
                          <input
                            type="text"
                            required
                            value={eventForm.title}
                            onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Catégorie</label>
                          <select
                            value={eventForm.category}
                            onChange={(e) => setEventForm({ ...eventForm, category: e.target.value as EventCategory })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          >
                            {EVENT_CATEGORIES.map((c) => (
                              <option key={c} value={c}>{c}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Date</label>
                          <input
                            type="date"
                            value={eventForm.date}
                            onChange={(e) => setEventForm({ ...eventForm, date: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Heure début</label>
                          <input
                            type="text"
                            value={eventForm.startTime}
                            onChange={(e) => setEventForm({ ...eventForm, startTime: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Lieu</label>
                          <input
                            type="text"
                            value={eventForm.location}
                            onChange={(e) => setEventForm({ ...eventForm, location: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Orateur / Hôte</label>
                          <input
                            type="text"
                            value={eventForm.preacherOrHost}
                            onChange={(e) => setEventForm({ ...eventForm, preacherOrHost: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block font-semibold mb-1">Thème / Description</label>
                          <input
                            type="text"
                            value={eventForm.description || eventForm.theme}
                            onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {activeDomain === 'general_document' && (
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-3 text-xs">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Archive className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                        <span>Informations du Document / Courrier</span>
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="sm:col-span-2">
                          <label className="block font-semibold mb-1">Titre du document *</label>
                          <input
                            type="text"
                            required
                            value={generalDocForm.title}
                            onChange={(e) => {
                              setGeneralDocForm({ ...generalDocForm, title: e.target.value });
                              setDocumentTitle(e.target.value);
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Membre rattaché (optionnel)</label>
                          <select
                            value={generalDocForm.linkedMemberId}
                            onChange={(e) => setGeneralDocForm({ ...generalDocForm, linkedMemberId: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          >
                            <option value="">-- Document général de l'église --</option>
                            {members.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.firstName} {m.lastName} ({m.matricule})
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Référence</label>
                          <input
                            type="text"
                            value={generalDocForm.referenceNumber}
                            onChange={(e) => setGeneralDocForm({ ...generalDocForm, referenceNumber: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Émetteur</label>
                          <input
                            type="text"
                            value={generalDocForm.authorOrIssuer}
                            onChange={(e) => setGeneralDocForm({ ...generalDocForm, authorOrIssuer: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Date du document</label>
                          <input
                            type="date"
                            value={generalDocForm.date}
                            onChange={(e) => setGeneralDocForm({ ...generalDocForm, date: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <label className="block font-semibold mb-1">Contenu / Points clés extraits</label>
                          <textarea
                            rows={2}
                            value={generalDocForm.keyDetails}
                            onChange={(e) => {
                              setGeneralDocForm({ ...generalDocForm, keyDetails: e.target.value });
                              setExtractedSummary(e.target.value);
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* EXPLICIT DOCUMENT FILE RETENTION CHOICE */}
                  <div className="rounded-2xl border-2 border-amber-300 dark:border-amber-700/70 bg-amber-50/50 dark:bg-amber-950/20 p-4 space-y-3">
                    <div className="text-xs font-bold uppercase tracking-wider text-amber-900 dark:text-amber-300">
                      Choix de sauvegarde du document scanné
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <button
                        type="button"
                        onClick={() => setSaveScannedFile(true)}
                        className={`text-left p-3.5 rounded-xl border-2 transition-all cursor-pointer flex items-start gap-2.5 ${
                          saveScannedFile
                            ? 'bg-white dark:bg-slate-900 border-emerald-500 shadow-sm'
                            : 'bg-white/60 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700 opacity-75 hover:opacity-100'
                        }`}
                      >
                        <FileCheck2 className={`w-5 h-5 shrink-0 mt-0.5 ${saveScannedFile ? 'text-emerald-600' : 'text-slate-400'}`} />
                        <div>
                          <div className="font-bold text-slate-900 dark:text-white">
                            Sauvegarder le document scanné
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            Conserve l'image ou le PDF dans les archives et sur la fiche liée pour consultation ultérieure.
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSaveScannedFile(false)}
                        className={`text-left p-3.5 rounded-xl border-2 transition-all cursor-pointer flex items-start gap-2.5 ${
                          !saveScannedFile
                            ? 'bg-white dark:bg-slate-900 border-amber-500 shadow-sm'
                            : 'bg-white/60 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700 opacity-75 hover:opacity-100'
                        }`}
                      >
                        <FileX2 className={`w-5 h-5 shrink-0 mt-0.5 ${!saveScannedFile ? 'text-amber-600' : 'text-slate-400'}`} />
                        <div>
                          <div className="font-bold text-slate-900 dark:text-white">
                            Ne pas sauvegarder le document
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            Renseigne uniquement les informations extraites sans conserver le fichier scanné.
                          </p>
                        </div>
                      </button>
                    </div>

                    {saveScannedFile && (
                      <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div>
                          <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            Titre du document archivé
                          </label>
                          <input
                            type="text"
                            value={documentTitle}
                            onChange={(e) => setDocumentTitle(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                        {activeDomain === 'member' && primaryFile.mimeType.startsWith('image/') && (
                          <div className="flex items-end pb-2">
                            <label className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={attachAsMemberIdImages}
                                onChange={(e) => setAttachAsMemberIdImages(e.target.checked)}
                              />
                              <span>Joindre aussi aux photos Recto/Verso du membre</span>
                            </label>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Submit Action */}
                  <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold cursor-pointer"
                    >
                      Annuler
                    </button>
                    <button
                      type="submit"
                      disabled={isSaving}
                      className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-md cursor-pointer disabled:opacity-60"
                    >
                      {isSaving ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Enregistrement...</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          <span>
                            {saveScannedFile
                              ? 'Renseigner & Sauvegarder le Document'
                              : 'Renseigner Uniquement les Informations'}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </>
          ) : (
            /* TAB 2: ARCHIVED SCANNED DOCUMENTS */
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setArchiveFilter('all')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                      archiveFilter === 'all'
                        ? 'bg-slate-900 text-amber-400'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Tous ({scopedArchives.length})
                  </button>
                  {visibleDomains.map((opt) => {
                    const count = scopedArchives.filter((a) => a.domain === opt.id).length;
                    if (count === 0) return null;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setArchiveFilter(opt.id)}
                        className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                          archiveFilter === opt.id
                            ? 'bg-slate-900 text-amber-400'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {opt.shortLabel} ({count})
                      </button>
                    );
                  })}
                </div>
              </div>

              {archiveErrorMessage && (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 text-xs font-semibold flex items-center justify-between gap-2">
                  <span>{archiveErrorMessage}</span>
                  <button
                    type="button"
                    onClick={() => setArchiveErrorMessage(null)}
                    className="p-1 rounded-md hover:bg-amber-100 dark:hover:bg-amber-900 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {filteredArchives.length === 0 ? (
                <div className="p-10 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 space-y-2">
                  <FolderOpen className="w-9 h-9 text-slate-300 dark:text-slate-600 mx-auto" />
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                    Aucun document scanné archivé
                  </p>
                  <p className="text-xs text-slate-500">
                    Lorsque vous choisissez « Sauvegarder le document scanné », vos fichiers apparaissent ici.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredArchives.map((doc) => {
                    const domainMeta = DOMAIN_OPTIONS.find((d) => d.id === doc.domain);
                    return (
                      <div
                        key={doc.id}
                        className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${domainMeta?.badgeColor || 'bg-slate-100 text-slate-700'}`}>
                              {domainMeta?.shortLabel || doc.domain}
                            </span>
                            <span className="text-[10px] font-mono text-slate-400">
                              {new Date(doc.scannedAt).toLocaleDateString('fr-FR')}
                            </span>
                            {doc.hasFileBlob ? (
                              <span className="text-[10px] font-bold text-emerald-600">
                                Fichier conservé ({formatFileSize(doc.fileSize)})
                              </span>
                            ) : (
                              <span className="text-[10px] text-slate-400">
                                Métadonnées seules
                              </span>
                            )}
                          </div>
                          <h4 className="font-bold text-xs text-slate-900 dark:text-white truncate">
                            {doc.title}
                          </h4>
                          {doc.linkedEntityLabel && (
                            <p className="text-[11px] font-semibold text-blue-700 dark:text-blue-300 truncate">
                              Lié à : {doc.linkedEntityLabel}
                            </p>
                          )}
                          {doc.extractedSummary && (
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                              {doc.extractedSummary}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {doc.hasFileBlob && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleOpenArchivedDoc(doc)}
                                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-amber-100 text-slate-700 dark:text-slate-200 cursor-pointer"
                                title="Aperçu"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDownloadArchivedDoc(doc)}
                                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-emerald-100 text-slate-700 dark:text-slate-200 cursor-pointer"
                                title="Télécharger"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                          {confirmDeleteArchiveId === doc.id ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleDeleteArchive(doc.id)}
                                className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-bold cursor-pointer"
                              >
                                Confirmer
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteArchiveId(null)}
                                className="px-2 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 text-[10px] font-semibold cursor-pointer"
                              >
                                Annuler
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteArchiveId(doc.id)}
                              className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 text-rose-600 cursor-pointer"
                              title="Supprimer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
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
        </div>
      </div>

      {/* Preview Lightbox Modal for Archived Scanned Document */}
      {previewArchive && (
        <div
          onClick={() => setPreviewArchive(null)}
          className="fixed inset-0 z-[95] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-slate-900 rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col p-4 border border-slate-700 text-white space-y-3"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <div className="min-w-0">
                <h4 className="font-bold text-sm text-amber-300 truncate">{previewArchive.item.title}</h4>
                <p className="text-[11px] text-slate-400 truncate">{previewArchive.item.fileName}</p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewArchive(null)}
                className="p-1.5 rounded-full hover:bg-white/10 text-slate-300 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-auto bg-black/50 rounded-xl p-2 flex items-center justify-center">
              {previewArchive.item.mimeType === 'application/pdf' ? (
                <iframe
                  src={previewArchive.dataUrl}
                  title={previewArchive.item.title}
                  className="w-full h-[65vh] rounded-lg bg-white"
                />
              ) : (
                <img
                  src={previewArchive.dataUrl}
                  alt={previewArchive.item.title}
                  className="max-w-full max-h-[65vh] object-contain rounded-lg"
                />
              )}
            </div>
            <div className="flex justify-end gap-2">
              <a
                href={previewArchive.dataUrl}
                download={previewArchive.item.fileName}
                className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Télécharger</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>,
    document.body
  );
};
