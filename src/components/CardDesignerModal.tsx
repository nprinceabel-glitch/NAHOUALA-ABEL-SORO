import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Printer,
  Download,
  CreditCard,
  Droplets,
  Sparkles,
  QrCode,
  ShieldCheck,
  Check,
  CheckCircle2,
  Calendar,
  User,
  Cross,
  Phone,
  MapPin,
  Church,
  Palette,
  Layers,
  Copy,
  FileText,
  RotateCw,
  Search,
  Upload,
  RefreshCw,
  Award,
  ChevronDown,
  Wine,
  PenTool,
  Stamp
} from 'lucide-react';
import QRCode from 'qrcode';
import html2canvas from 'html2canvas';
import { Member, ChurchConfig } from '../types';
import { formatDate } from '../lib/formatters';
import { SignatureQuickModal } from './SignatureQuickModal';
import { DigitalSignatureStampModal } from './DigitalSignatureStampModal';
import { StorageService } from '../services/storage';
import { SignatureService } from '../services/signatureService';

export type CardDocumentType = 'member_card' | 'baptism_card';
export type BaptismCardMode = 'simple' | 'communion';
export type CommunionSlotPreset = '12_months' | '6_months' | '24_months' | 'custom';
export type CommunionLabelType = 'month_names' | 'session_numbers';
export type CommunionGridLayout = '4x3' | '6x2';
export type CardOrientation = 'landscape' | 'portrait' | 'certificate_a4';
export type CardThemeKey = 'gold' | 'royal_blue' | 'crimson' | 'emerald' | 'pure_white' | 'deep_black';

interface CardDesignerModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: ChurchConfig;
  members: Member[];
  initialMember?: Member | null;
  initialType?: CardDocumentType;
  onUpdateMember?: (updatedMember: Member) => void;
  onUpdateConfig?: (updatedConfig: ChurchConfig) => void;
}

interface ThemeConfig {
  id: CardThemeKey;
  name: string;
  badge: string;
  primaryBg: string;
  cardBg: string;
  accentBorder: string;
  textTitle: string;
  textMuted: string;
  bannerGradient: string;
  goldShine: string;
  sealColor: string;
}

const THEMES: Record<CardThemeKey, ThemeConfig> = {
  gold: {
    id: 'gold',
    name: 'Or Impérial Ecclésial',
    badge: 'bg-amber-500/20 text-amber-900 dark:text-amber-300 border-amber-400/40',
    primaryBg: 'from-amber-950 via-slate-900 to-amber-950',
    cardBg: 'bg-gradient-to-br from-slate-900 via-amber-950/40 to-slate-900 text-white',
    accentBorder: 'border-amber-500/70',
    textTitle: 'text-amber-400',
    textMuted: 'text-amber-200/80',
    bannerGradient: 'from-amber-600 via-amber-500 to-amber-700',
    goldShine: 'from-amber-400/20 via-amber-300/10 to-transparent',
    sealColor: '#d97706',
  },
  royal_blue: {
    id: 'royal_blue',
    name: 'Bleu Majesté Céleste',
    badge: 'bg-blue-500/20 text-blue-900 dark:text-blue-300 border-blue-400/40',
    primaryBg: 'from-blue-950 via-slate-900 to-blue-950',
    cardBg: 'bg-gradient-to-br from-slate-900 via-blue-950/50 to-slate-950 text-white',
    accentBorder: 'border-blue-500/70',
    textTitle: 'text-blue-400',
    textMuted: 'text-blue-200/80',
    bannerGradient: 'from-blue-700 via-indigo-600 to-blue-800',
    goldShine: 'from-blue-400/20 via-sky-300/10 to-transparent',
    sealColor: '#2563eb',
  },
  crimson: {
    id: 'crimson',
    name: 'Pourpre Royale & Alliance',
    badge: 'bg-rose-500/20 text-rose-900 dark:text-rose-300 border-rose-400/40',
    primaryBg: 'from-rose-950 via-slate-900 to-rose-950',
    cardBg: 'bg-gradient-to-br from-slate-900 via-rose-950/40 to-slate-950 text-white',
    accentBorder: 'border-rose-500/70',
    textTitle: 'text-rose-400',
    textMuted: 'text-rose-200/80',
    bannerGradient: 'from-rose-700 via-rose-600 to-red-800',
    goldShine: 'from-rose-400/20 via-amber-300/10 to-transparent',
    sealColor: '#e11d48',
  },
  emerald: {
    id: 'emerald',
    name: 'Vert Espérance & Sanctuaire',
    badge: 'bg-emerald-500/20 text-emerald-900 dark:text-emerald-300 border-emerald-400/40',
    primaryBg: 'from-emerald-950 via-slate-900 to-emerald-950',
    cardBg: 'bg-gradient-to-br from-slate-900 via-emerald-950/40 to-slate-950 text-white',
    accentBorder: 'border-emerald-500/70',
    textTitle: 'text-emerald-400',
    textMuted: 'text-emerald-200/80',
    bannerGradient: 'from-emerald-700 via-teal-600 to-emerald-800',
    goldShine: 'from-emerald-400/20 via-teal-300/10 to-transparent',
    sealColor: '#059669',
  },
  pure_white: {
    id: 'pure_white',
    name: 'Blanc Épuré & Dorures (Spécial Baptême)',
    badge: 'bg-slate-100 text-slate-800 border-slate-300',
    primaryBg: 'from-slate-100 via-white to-slate-200',
    cardBg: 'keep-white bg-white text-slate-900 border-2 border-amber-600/60 shadow-xl',
    accentBorder: 'border-amber-600/60',
    textTitle: 'text-amber-800',
    textMuted: 'text-slate-600',
    bannerGradient: 'from-amber-600 via-amber-500 to-amber-700 text-white',
    goldShine: 'from-amber-200/30 via-transparent to-transparent',
    sealColor: '#b45309',
  },
  deep_black: {
    id: 'deep_black',
    name: 'Noir Ébène Minimaliste & Or',
    badge: 'bg-slate-800 text-slate-200 border-slate-700',
    primaryBg: 'from-black via-slate-950 to-black',
    cardBg: 'bg-slate-950 text-white border-2 border-amber-500/80 shadow-2xl',
    accentBorder: 'border-amber-500/80',
    textTitle: 'text-amber-400',
    textMuted: 'text-slate-300',
    bannerGradient: 'from-amber-500 via-amber-400 to-amber-600 text-slate-950',
    goldShine: 'from-amber-400/20 via-transparent to-transparent',
    sealColor: '#f59e0b',
  },
};

const BAPTISM_VERSES = [
  {
    ref: 'Romains 6:4',
    text: 'Nous avons donc été ensevelis avec lui par le baptême en sa mort, afin que, comme Christ est ressuscité des morts par la gloire du Père, de même nous aussi nous marchions en nouveauté de vie.',
  },
  {
    ref: 'Marc 16:16',
    text: 'Celui qui croira et qui sera baptisé sera sauvé, mais celui qui ne croira pas sera condamné.',
  },
  {
    ref: 'Galates 3:27',
    text: 'Vous tous, qui avez été baptisés en Christ, vous avez revêtu Christ.',
  },
  {
    ref: 'Actes 2:38',
    text: 'Repentez-vous, et que chacun de vous soit baptisé au nom de Jésus-Christ, pour le pardon de vos péchés ; et vous recevrez le don du Saint-Esprit.',
  },
  {
    ref: 'Colossiens 2:12',
    text: 'Ayant été ensevelis avec lui par le baptême, vous êtes aussi ressuscités en lui et avec lui, par la foi en la puissance de Dieu.',
  },
  {
    ref: '1 Pierre 3:21',
    text: 'Cette eau était une figure du baptême, qui n\'est pas la purification des souillures du corps, mais l\'engagement d\'une bonne conscience envers Dieu.',
  },
  {
    ref: 'Matthieu 28:19',
    text: 'Allez, faites de toutes les nations des disciples, les baptisant au nom du Père, du Fils et du Saint-Esprit.',
  },
];

const MEMBER_VERSES = [
  {
    ref: 'Romains 12:4-5',
    text: 'Car, comme nous avons plusieurs membres dans un seul corps, et que tous les membres n\'ont pas la même fonction, ainsi, nous qui sommes plusieurs, nous formons un seul corps en Christ.',
  },
  {
    ref: 'Psaume 133:1',
    text: 'Voici, oh ! qu\'il est agréable, qu\'il est doux pour des frères de demeurer ensemble !',
  },
  {
    ref: 'Hébreux 10:24-25',
    text: 'Veillons les uns sur les autres, pour nous exciter à la charité et aux bonnes œuvres. N\'abandonnons pas notre assemblée.',
  },
  {
    ref: 'Éphésiens 2:19',
    text: 'Ainsi donc, vous n\'êtes plus des étrangers, ni des gens du dehors ; mais vous êtes concitoyens des saints, gens de la maison de Dieu.',
  },
  {
    ref: '1 Corinthiens 12:27',
    text: 'Vous êtes le corps de Christ, et vous êtes ses membres, chacun pour sa part.',
  },
];

const COMMUNION_VERSES = [
  {
    ref: '1 Corinthiens 11:26',
    text: 'Car toutes les fois que vous mangez ce pain et que vous buvez cette coupe, vous annoncez la mort du Seigneur, jusqu\'à ce qu\'il vienne.',
  },
  {
    ref: '1 Corinthiens 11:28',
    text: 'Que chacun donc s\'éprouve soi-même, et qu\'ainsi il mange de ce pain et boive de cette coupe.',
  },
  {
    ref: 'Luc 22:19',
    text: 'Faites ceci en mémoire de moi.',
  },
  {
    ref: '1 Corinthiens 10:16-17',
    text: 'La coupe de bénédiction que nous bénissons, n\'est-elle pas la communion au sang de Christ ? Le pain que nous rompons, n\'est-il pas la communion au corps de Christ ?',
  },
  {
    ref: 'Jean 6:54',
    text: 'Celui qui mange ma chair et qui boit mon sang a la vie éternelle ; et je le ressusciterai au dernier jour.',
  },
];

const MONTHS_FR = [
  'JANVIER',
  'FÉVRIER',
  'MARS',
  'AVRIL',
  'MAI',
  'JUIN',
  'JUILLET',
  'AOÛT',
  'SEPTEMBRE',
  'OCTOBRE',
  'NOVEMBRE',
  'DÉCEMBRE',
];

const MONTHS_SHORT_FR = [
  'JANV.',
  'FÉVR.',
  'MARS',
  'AVR.',
  'MAI',
  'JUIN',
  'JUIL.',
  'AOÛT',
  'SEPT.',
  'OCT.',
  'NOV.',
  'DÉC.',
];

export const CardDesignerModal: React.FC<CardDesignerModalProps> = ({
  isOpen,
  onClose,
  config,
  members,
  initialMember,
  initialType = 'member_card',
  onUpdateMember,
  onUpdateConfig,
}) => {
  // Document Type & View Mode
  const [docType, setDocType] = useState<CardDocumentType>(initialType);
  const [viewFace, setViewFace] = useState<'both' | 'front' | 'back'>('both');
  const [themeKey, setThemeKey] = useState<CardThemeKey>('gold');
  const isLightCard = themeKey === 'pure_white';
  const [orientation, setOrientation] = useState<CardOrientation>('landscape');

  // Selected Member
  const [selectedMemberId, setSelectedMemberId] = useState<string>(
    initialMember ? initialMember.id : members[0]?.id || ''
  );
  const [memberSearchQuery, setMemberSearchQuery] = useState<string>('');
  const [filterBaptizedOnly, setFilterBaptizedOnly] = useState<boolean>(false);

  // Editable Card Fields (initialized from selected member or defaults)
  const [customFirstName, setCustomFirstName] = useState<string>('');
  const [customLastName, setCustomLastName] = useState<string>('');
  const [customMatricule, setCustomMatricule] = useState<string>('');
  const [customDepartment, setCustomDepartment] = useState<string>('');
  const [customCellGroup, setCustomCellGroup] = useState<string>('');
  const [customPhone, setCustomPhone] = useState<string>('');
  const [customJoinDate, setCustomJoinDate] = useState<string>('');
  const [customPhotoUrl, setCustomPhotoUrl] = useState<string>('');

  // Baptism-specific Fields
  const [baptismDate, setBaptismDate] = useState<string>('');
  const [baptismLocation, setBaptismLocation] = useState<string>('Baptistère de l\'Église');
  const [baptismOfficiant, setBaptismOfficiant] = useState<string>(config.leadPastor || 'Le Pasteur Principal');
  const [baptismWitnesses, setBaptismWitnesses] = useState<string>('');
  const [baptismRegistryNumber, setBaptismRegistryNumber] = useState<string>('');
  const [birthDate, setBirthDate] = useState<string>('');
  const [birthPlace, setBirthPlace] = useState<string>('');

  // Text & Title Customization
  const [cardCustomTitle, setCardCustomTitle] = useState<string>('');
  const [selectedVerseIndex, setSelectedVerseIndex] = useState<number>(0);
  const [customVerseText, setCustomVerseText] = useState<string>('');
  const [customVerseRef, setCustomVerseRef] = useState<string>('');

  // Holy Communion / Sainte Cène States
  const [baptismCardMode, setBaptismCardMode] = useState<BaptismCardMode>('communion');
  const [communionSlotPreset, setCommunionSlotPreset] = useState<CommunionSlotPreset>('12_months');
  const [communionSlotsCount, setCommunionSlotsCount] = useState<number>(12);
  const [communionYear, setCommunionYear] = useState<string>(`${new Date().getFullYear()}`);
  const [communionLabelType, setCommunionLabelType] = useState<CommunionLabelType>('month_names');
  const [communionGridLayout, setCommunionGridLayout] = useState<CommunionGridLayout>('4x3');
  const [communionPreSigned, setCommunionPreSigned] = useState<boolean>(false);

  const getCommunionSlotLabels = (): string[] => {
    if (communionLabelType === 'session_numbers') {
      return Array.from({ length: communionSlotsCount }, (_, i) => `CÈNE ${i + 1}`);
    }

    if (communionSlotsCount <= 12) {
      return MONTHS_FR.slice(0, communionSlotsCount);
    }

    const result: string[] = [];
    const startYr = parseInt(communionYear, 10) || new Date().getFullYear();
    for (let i = 0; i < communionSlotsCount; i++) {
      const monthName = MONTHS_SHORT_FR[i % 12];
      const yearOffset = Math.floor(i / 12);
      const yrSuffix = yearOffset > 0 ? ` '${String(startYr + yearOffset).slice(-2)}` : '';
      result.push(`${monthName}${yrSuffix}`);
    }
    return result;
  };

  // Options toggles
  const [showQrCode, setShowQrCode] = useState<boolean>(true);
  const [showStamp, setShowStamp] = useState<boolean>(true);
  const [showSignature, setShowSignature] = useState<boolean>(true);
  const [showHolderSignature, setShowHolderSignature] = useState<boolean>(true);
  const [showPhoto, setShowPhoto] = useState<boolean>(true);
  const [showWatermark, setShowWatermark] = useState<boolean>(true);
  const [customHolderSignatureUrl, setCustomHolderSignatureUrl] = useState<string>('');
  const [isHolderSigModalOpen, setIsHolderSigModalOpen] = useState<boolean>(false);
  const [isChurchSigModalOpen, setIsChurchSigModalOpen] = useState<boolean>(false);

  // Generated QR Code Data URL
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>('');

  // Toast & Export states
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isExportingPng, setIsExportingPng] = useState<boolean>(false);
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);

  // Card element refs for capture
  const cardContainerRef = useRef<HTMLDivElement>(null);
  const frontCardRef = useRef<HTMLDivElement>(null);
  const backCardRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Current theme object
  const activeTheme = THEMES[themeKey] || THEMES.gold;

  // Selected member object
  const selectedMember = members.find((m) => m.id === selectedMemberId);

  // Sync state when selected member changes
  useEffect(() => {
    if (selectedMember) {
      setCustomFirstName(selectedMember.firstName);
      setCustomLastName(selectedMember.lastName);
      setCustomMatricule(selectedMember.matricule || `GES-${new Date().getFullYear()}-001`);
      setCustomDepartment(selectedMember.department || 'Membre Actif');
      setCustomCellGroup(selectedMember.cellGroup || 'Assemblée Principale');
      setCustomPhone(selectedMember.phone || '');
      setCustomJoinDate(selectedMember.joinDate || new Date().toISOString().split('T')[0]);
      setCustomPhotoUrl(selectedMember.photoUrl || '');
      setCustomHolderSignatureUrl(selectedMember.signatureUrl || '');
      setBirthDate(selectedMember.birthDate || '');
      setBirthPlace(selectedMember.city || '');

      setBaptismDate(
        selectedMember.baptismDate || new Date().toISOString().split('T')[0]
      );
      setBaptismLocation(
        selectedMember.baptismLocation || 'Baptistère de l\'Église'
      );
      if (selectedMember.baptismOfficiant) {
        setBaptismOfficiant(selectedMember.baptismOfficiant);
      } else if (config.leadPastor) {
        setBaptismOfficiant(config.leadPastor);
      }
      setBaptismRegistryNumber(
        `BAP-${new Date().getFullYear()}-${selectedMember.matricule ? selectedMember.matricule.replace(/\D/g, '').slice(-3).padStart(3, '0') : '001'}`
      );
    } else {
      // Default sample member
      setCustomFirstName('Emmanuel');
      setCustomLastName('Kouassi');
      setCustomMatricule(`GES-${new Date().getFullYear()}-001`);
      setCustomDepartment('Louange & Adoration');
      setCustomCellGroup('Cellule Victoire');
      setCustomPhone(config.phone || '+225 07 00 00 00 00');
      setCustomJoinDate(new Date().toISOString().split('T')[0]);
      setCustomPhotoUrl('');
      setCustomHolderSignatureUrl('');
      setBirthDate('1995-04-12');
      setBirthPlace(config.address || 'Abidjan');
      setBaptismDate(new Date().toISOString().split('T')[0]);
      setBaptismLocation('Baptistère de l\'Église');
      setBaptismRegistryNumber(`BAP-${new Date().getFullYear()}-001`);
    }
  }, [selectedMemberId, members]);

  // Adjust theme and titles when docType or baptismCardMode changes
  useEffect(() => {
    if (docType === 'baptism_card') {
      if (baptismCardMode === 'communion') {
        setCardCustomTitle('BAPTÊME & SAINTE CÈNE');
        setSelectedVerseIndex(0);
        setCustomVerseText(COMMUNION_VERSES[0].text);
        setCustomVerseRef(COMMUNION_VERSES[0].ref);
      } else {
        setCardCustomTitle('CERTIFICAT DE BAPTÊME');
        setSelectedVerseIndex(0);
        setCustomVerseText(BAPTISM_VERSES[0].text);
        setCustomVerseRef(BAPTISM_VERSES[0].ref);
      }
      if (themeKey === 'gold') {
        // Pure white or royal blue looks amazing for baptism
        setThemeKey('pure_white');
      }
    } else {
      setCardCustomTitle('CARTE DE MEMBRE');
      if (themeKey === 'pure_white') {
        setThemeKey('gold');
      }
      setSelectedVerseIndex(0);
      setCustomVerseText(MEMBER_VERSES[0].text);
      setCustomVerseRef(MEMBER_VERSES[0].ref);
    }
  }, [docType, baptismCardMode]);

  // Update verse text when verse index changes
  const handleVerseSelect = (idx: number) => {
    setSelectedVerseIndex(idx);
    const list =
      docType === 'baptism_card'
        ? baptismCardMode === 'communion'
          ? COMMUNION_VERSES
          : BAPTISM_VERSES
        : MEMBER_VERSES;
    if (list[idx]) {
      setCustomVerseText(list[idx].text);
      setCustomVerseRef(list[idx].ref);
    }
  };

  // Generate QR Code dynamically
  useEffect(() => {
    const payload = JSON.stringify({
      app: 'GES-E-PRO',
      type: docType === 'baptism_card' ? 'BAPTISM_CERT' : 'MEMBER_CARD',
      church: config.acronym || config.churchName,
      name: `${customFirstName} ${customLastName}`.trim(),
      mat: customMatricule,
      reg: docType === 'baptism_card' ? baptismRegistryNumber : undefined,
      date: docType === 'baptism_card' ? baptismDate : customJoinDate,
      pastor: baptismOfficiant || config.leadPastor,
      communion: docType === 'baptism_card' && baptismCardMode === 'communion' ? {
        year: communionYear,
        slots: communionSlotsCount,
      } : undefined,
      verified: true,
    });

    QRCode.toDataURL(payload, {
      width: 220,
      margin: 1,
      color: {
        dark: themeKey === 'pure_white' ? '#1e293b' : '#0f172a',
        light: '#ffffff',
      },
      errorCorrectionLevel: 'M',
    })
      .then((url) => setQrCodeDataUrl(url))
      .catch((err) => console.error('QR code error', err));
  }, [
    customFirstName,
    customLastName,
    customMatricule,
    docType,
    baptismRegistryNumber,
    baptismDate,
    baptismOfficiant,
    baptismCardMode,
    communionYear,
    communionSlotsCount,
    customJoinDate,
    config,
    themeKey,
  ]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Photo upload handler
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 3 * 1024 * 1024) {
        showToast('Image trop volumineuse (max 3 Mo)');
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setCustomPhotoUrl(event.target.result as string);
          showToast('Photo mise à jour pour la carte !');
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Print Handler
  const handlePrint = () => {
    window.print();
  };

  // Download High-Definition PNG (front, back, or combined)
  const handleDownloadPng = async (targetRef?: React.RefObject<HTMLDivElement | null>, nameSuffix = 'complete') => {
    const element = targetRef?.current || cardContainerRef.current;
    if (!element) return;

    try {
      setIsExportingPng(true);
      showToast('Génération de l\'image haute définition...');

      const canvas = await html2canvas(element, {
        scale: 2.5, // Crisp retina quality
        useCORS: true,
        allowTaint: true,
        backgroundColor: null,
        logging: false,
      });

      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      const filename = `${docType === 'baptism_card' ? 'Carte_Bapteme' : 'Carte_Membre'}_${customFirstName}_${customLastName}_${nameSuffix}.png`
        .replace(/\s+/g, '_')
        .toLowerCase();

      link.href = dataUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      showToast('Image téléchargée avec succès !');
    } catch (err) {
      console.error('Download PNG failed', err);
      showToast('Erreur lors de la capture de l\'image.');
    } finally {
      setIsExportingPng(false);
    }
  };

  // Save changes to member record (e.g. baptism status, photo, date, location)
  const handleSaveToMemberRecord = () => {
    if (!selectedMember || !onUpdateMember) {
      showToast('Veuillez sélectionner un membre existant pour enregistrer.');
      return;
    }

    const updated: Member = {
      ...selectedMember,
      firstName: customFirstName || selectedMember.firstName,
      lastName: customLastName || selectedMember.lastName,
      matricule: customMatricule || selectedMember.matricule,
      photoUrl: customPhotoUrl || selectedMember.photoUrl,
      isBaptized: docType === 'baptism_card' ? true : selectedMember.isBaptized,
      baptismDate: docType === 'baptism_card' ? baptismDate : selectedMember.baptismDate,
      baptismLocation: docType === 'baptism_card' ? baptismLocation : selectedMember.baptismLocation,
      baptismOfficiant: docType === 'baptism_card' ? (baptismOfficiant || selectedMember.baptismOfficiant) : selectedMember.baptismOfficiant,
      department: (customDepartment as any) || selectedMember.department,
      cellGroup: customCellGroup || selectedMember.cellGroup,
      phone: customPhone || selectedMember.phone,
      signatureUrl: customHolderSignatureUrl || undefined,
      signatureUpdatedAt: customHolderSignatureUrl ? (selectedMember.signatureUpdatedAt || new Date().toISOString()) : undefined,
    };

    onUpdateMember(updated);
    setSavedSuccess(true);
    showToast('Informations enregistrées avec succès sur la fiche du fidèle !');
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  // Filter members list based on query and baptism status
  const filteredMembers = members.filter((m) => {
    const fullName = `${m.firstName} ${m.lastName} ${m.matricule}`.toLowerCase();
    const matchesQuery = fullName.includes(memberSearchQuery.toLowerCase());
    if (filterBaptizedOnly) {
      return matchesQuery && m.isBaptized;
    }
    return matchesQuery;
  });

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

  const effectiveOfficialStamp =
    config.stampUrl ||
    SignatureService.resolveRoleStamp('pasteur', config, { collaboratorName: config.leadPastor });
  const effectiveOfficialSignature =
    SignatureService.resolveRoleSignature('pasteur', config, config.leadPastor);

  return (
    <div 
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 print:p-0 print:bg-white print:static animate-in fade-in"
      onClick={onClose}
    >
      <div 
        className="relative bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl w-full max-w-7xl max-h-[92vh] my-auto flex flex-col overflow-hidden text-slate-100 print:shadow-none print:border-none print:max-w-none print:max-h-none print:rounded-none"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Floating Toast Notification */}
        {toastMessage && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 bg-amber-500 text-slate-950 font-bold px-4 py-2 rounded-2xl shadow-xl border border-amber-300 flex items-center gap-2 text-xs animate-in fade-in slide-in-from-top-3 no-print">
            <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* Modal Top Header Bar */}
        <div className="px-5 py-3.5 bg-slate-950 border-b border-slate-800/80 flex items-center justify-between gap-4 flex-wrap no-print shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center shadow-xs">
              {docType === 'baptism_card' ? (
                <Droplets className="w-5 h-5 stroke-[2.2]" />
              ) : (
                <CreditCard className="w-5 h-5 stroke-[2.2]" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-bold text-white tracking-wide">
                  Concepteur de Cartes & Certificats Officiels
                </h2>
                <span className="text-[10px] bg-amber-500/20 text-amber-300 font-bold px-2.5 py-0.5 rounded-full border border-amber-500/30">
                  {docType === 'baptism_card' ? 'Sacrement de Baptême' : 'Carte de Membre ID'}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                {config.churchName} • Personnalisation, Recto/Verso, QR Code & Impression Haute Définition
              </p>
            </div>
          </div>

          {/* Action buttons (Print, PNG, Close) */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => handleDownloadPng()}
              disabled={isExportingPng}
              className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-all border border-slate-700 cursor-pointer shadow-xs active:scale-95"
              title="Télécharger l'image PNG haute résolution"
            >
              <Download className="w-3.5 h-3.5 text-amber-400" />
              <span>{isExportingPng ? 'Capture...' : 'Télécharger PNG'}</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer shadow-md shadow-amber-500/20 active:scale-95"
              title="Imprimer directement au format carte ou planche A4"
            >
              <Printer className="w-3.5 h-3.5 text-slate-950 stroke-[2.5]" />
              <span>Imprimer (A4 / Carte)</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              title="Fermer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Main Grid: Left Controls (1/3) + Right Live Preview (2/3) */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden min-h-0">
          
          {/* LEFT PANEL: Controls, Member selection, Theme & Customization */}
          <div className="w-full lg:w-96 xl:w-[420px] bg-slate-950/70 border-b lg:border-b-0 lg:border-r border-slate-800/80 p-4 sm:p-5 lg:overflow-y-auto lg:min-h-0 space-y-5 no-print shrink-0">
            
            {/* 1. DOCUMENT TYPE SELECTOR (Member Card vs Baptism Card) */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Type de document à concevoir
              </label>
              <div className="grid grid-cols-2 gap-2 bg-slate-900 p-1 rounded-2xl border border-slate-800">
                <button
                  type="button"
                  onClick={() => setDocType('member_card')}
                  className={`py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    docType === 'member_card'
                      ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Carte de Membre</span>
                </button>

                <button
                  type="button"
                  onClick={() => setDocType('baptism_card')}
                  className={`py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    docType === 'baptism_card'
                      ? 'bg-sky-500 text-slate-950 shadow-md shadow-sky-500/20'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <Droplets className="w-3.5 h-3.5" />
                  <span>Carte de Baptême</span>
                </button>
              </div>
            </div>

            {/* 1b. BAPTISM CARD VARIANT (Simple vs Sainte Cène) */}
            {docType === 'baptism_card' && (
              <div className="bg-sky-950/40 p-3 rounded-2xl border border-sky-500/30 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold text-sky-300 uppercase tracking-wider flex items-center gap-1.5">
                    <Wine className="w-3.5 h-3.5 text-sky-400" />
                    <span>Modèle de Carte Baptismale</span>
                  </label>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/30">
                    {baptismCardMode === 'communion' ? 'Avec Sainte Cène' : 'Simple'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setBaptismCardMode('simple');
                      setCardCustomTitle('CERTIFICAT DE BAPTÊME');
                    }}
                    className={`py-2 px-2 rounded-xl font-bold transition-all cursor-pointer border flex flex-col items-center justify-center text-center gap-0.5 ${
                      baptismCardMode === 'simple'
                        ? 'bg-sky-500 text-slate-950 border-sky-400 shadow-md'
                        : 'bg-slate-900/80 text-slate-300 border-slate-700 hover:text-white hover:border-slate-600'
                    }`}
                  >
                    <span className="font-extrabold flex items-center gap-1">🕊️ Carte Simple</span>
                    <span className="text-[9.5px] opacity-80 font-normal">Attestation & Vœu</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setBaptismCardMode('communion');
                      setCardCustomTitle('BAPTÊME & SAINTE CÈNE');
                    }}
                    className={`py-2 px-2 rounded-xl font-bold transition-all cursor-pointer border flex flex-col items-center justify-center text-center gap-0.5 ${
                      baptismCardMode === 'communion'
                        ? 'bg-sky-500 text-slate-950 border-sky-400 shadow-md'
                        : 'bg-slate-900/80 text-slate-300 border-slate-700 hover:text-white hover:border-slate-600'
                    }`}
                  >
                    <span className="font-extrabold flex items-center gap-1">🍷 Avec Sainte Cène</span>
                    <span className="text-[9.5px] opacity-80 font-normal">Grille Signatures</span>
                  </button>
                </div>

                {/* Configuration Options for Holy Communion */}
                {baptismCardMode === 'communion' && (
                  <div className="pt-2 border-t border-sky-500/20 space-y-2 text-xs">
                    <div>
                      <span className="text-[10px] font-bold text-sky-200 block mb-1">
                        Nombre de Séances / Mois à émarger :
                      </span>
                      <div className="grid grid-cols-4 gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setCommunionSlotPreset('12_months');
                            setCommunionSlotsCount(12);
                            setCommunionLabelType('month_names');
                          }}
                          className={`py-1 px-1 rounded-lg text-[9.5px] font-bold border transition-colors cursor-pointer text-center ${
                            communionSlotPreset === '12_months'
                              ? 'bg-amber-500 text-slate-950 border-amber-400'
                              : 'bg-slate-900 text-slate-300 border-slate-700 hover:text-white'
                          }`}
                        >
                          12 Mois (Standard)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setCommunionSlotPreset('6_months');
                            setCommunionSlotsCount(6);
                            setCommunionLabelType('month_names');
                          }}
                          className={`py-1 px-1 rounded-lg text-[9.5px] font-bold border transition-colors cursor-pointer text-center ${
                            communionSlotPreset === '6_months'
                              ? 'bg-amber-500 text-slate-950 border-amber-400'
                              : 'bg-slate-900 text-slate-300 border-slate-700 hover:text-white'
                          }`}
                        >
                          6 Mois
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setCommunionSlotPreset('24_months');
                            setCommunionSlotsCount(24);
                            setCommunionLabelType('month_names');
                          }}
                          className={`py-1 px-1 rounded-lg text-[9.5px] font-bold border transition-colors cursor-pointer text-center ${
                            communionSlotPreset === '24_months'
                              ? 'bg-amber-500 text-slate-950 border-amber-400'
                              : 'bg-slate-900 text-slate-300 border-slate-700 hover:text-white'
                          }`}
                        >
                          24 Mois (2 Ans)
                        </button>
                        <button
                          type="button"
                          onClick={() => setCommunionSlotPreset('custom')}
                          className={`py-1 px-1 rounded-lg text-[9.5px] font-bold border transition-colors cursor-pointer text-center ${
                            communionSlotPreset === 'custom'
                              ? 'bg-amber-500 text-slate-950 border-amber-400'
                              : 'bg-slate-900 text-slate-300 border-slate-700 hover:text-white'
                          }`}
                        >
                          Personnalisé
                        </button>
                      </div>
                    </div>

                    {/* Custom number of slots input */}
                    {communionSlotPreset === 'custom' && (
                      <div className="flex items-center gap-2 bg-slate-950 p-2 rounded-xl border border-slate-800">
                        <label className="text-[10px] text-slate-400 shrink-0">Nombre de cases :</label>
                        <input
                          type="number"
                          min={1}
                          max={36}
                          value={communionSlotsCount}
                          onChange={(e) => setCommunionSlotsCount(Math.max(1, Math.min(36, parseInt(e.target.value, 10) || 12)))}
                          className="w-16 px-2 py-0.5 text-xs bg-slate-900 border border-slate-700 rounded-lg text-white font-mono text-center"
                        />
                        <span className="text-[10px] text-slate-400">cases (1 à 36)</span>
                      </div>
                    )}

                    {/* Year & Label Type */}
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-0.5">Année de validité</label>
                        <input
                          type="text"
                          value={communionYear}
                          onChange={(e) => setCommunionYear(e.target.value)}
                          placeholder="Ex: 2026"
                          className="w-full px-2 py-1 text-xs bg-slate-950 border border-slate-800 rounded-lg text-white font-mono focus:border-amber-500"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-0.5">Libellé des cases</label>
                        <select
                          value={communionLabelType}
                          onChange={(e) => setCommunionLabelType(e.target.value as any)}
                          className="w-full px-2 py-1 text-xs bg-slate-950 border border-slate-800 rounded-lg text-white cursor-pointer focus:border-amber-500"
                        >
                          <option value="month_names">Mois (Janv, Févr...)</option>
                          <option value="session_numbers">Séances (Cène 1, 2...)</option>
                        </select>
                      </div>
                    </div>

                    {/* Layout choice & Pre-signed option */}
                    <div className="pt-1 space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-400">Disposition :</span>
                        <div className="flex items-center gap-2">
                          <label className="flex items-center gap-1 cursor-pointer text-slate-300 text-[10px]">
                            <input
                              type="radio"
                              name="communionGridLayout"
                              value="4x3"
                              checked={communionGridLayout === '4x3'}
                              onChange={() => setCommunionGridLayout('4x3')}
                              className="text-amber-500"
                            />
                            <span>4 col × 3 lig</span>
                          </label>
                          <label className="flex items-center gap-1 cursor-pointer text-slate-300 text-[10px]">
                            <input
                              type="radio"
                              name="communionGridLayout"
                              value="6x2"
                              checked={communionGridLayout === '6x2'}
                              onChange={() => setCommunionGridLayout('6x2')}
                              className="text-amber-500"
                            />
                            <span>6 col × 2 lig</span>
                          </label>
                        </div>
                      </div>

                      <label className="flex items-center gap-2 cursor-pointer text-slate-300 pt-0.5">
                        <input
                          type="checkbox"
                          checked={communionPreSigned}
                          onChange={(e) => setCommunionPreSigned(e.target.checked)}
                          className="rounded border-slate-700 text-amber-500"
                        />
                        <span className="text-[10px] text-slate-300">Pré-imprimer la signature pastorale / cachet</span>
                      </label>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 2. MEMBER SELECTOR */}
            <div className="space-y-2 bg-slate-900/60 p-3.5 rounded-2xl border border-slate-800">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-amber-400" />
                  <span>Sélectionner le Fidèle</span>
                </label>
                {docType === 'baptism_card' && (
                  <button
                    type="button"
                    onClick={() => setFilterBaptizedOnly(!filterBaptizedOnly)}
                    className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border transition-colors cursor-pointer ${
                      filterBaptizedOnly
                        ? 'bg-teal-500/20 text-teal-300 border-teal-500/40'
                        : 'bg-slate-800 text-slate-400 border-slate-700'
                    }`}
                  >
                    {filterBaptizedOnly ? 'Baptisés uniquement ✓' : 'Tous les membres'}
                  </button>
                )}
              </div>

              {/* Search in members */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Rechercher par nom ou matricule..."
                  value={memberSearchQuery}
                  onChange={(e) => setMemberSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-500 focus:outline-hidden focus:border-amber-500"
                />
              </div>

              {/* Member select dropdown */}
              <div className="relative">
                <select
                  value={selectedMemberId}
                  onChange={(e) => setSelectedMemberId(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-950 border border-slate-800 rounded-xl text-white appearance-none cursor-pointer focus:outline-hidden focus:border-amber-500"
                >
                  <option value="">-- Modèle Vierge / Saisie Libre --</option>
                  {filteredMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.firstName} {m.lastName} ({m.matricule}) {m.isBaptized ? '🌊 [Baptisé]' : ''}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              {selectedMember && (
                <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                  <span>
                    Statut : <strong className="text-white">{selectedMember.status}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={handleSaveToMemberRecord}
                    className="text-amber-400 hover:text-amber-300 font-bold underline cursor-pointer"
                  >
                    {savedSuccess ? 'Enregistré ✓' : 'Enregistrer sur fiche'}
                  </button>
                </div>
              )}
            </div>

            {/* 3. THEME & COLOR PALETTE */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-amber-400" />
                <span>Thème & Palette de Prestige</span>
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(THEMES) as CardThemeKey[]).map((key) => {
                  const th = THEMES[key];
                  const isSelected = themeKey === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setThemeKey(key)}
                      className={`p-2 rounded-xl text-left border text-xs font-semibold transition-all flex items-center gap-2 cursor-pointer ${
                        isSelected
                          ? 'border-amber-500 bg-amber-500/10 text-white shadow-xs'
                          : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:text-white hover:border-slate-700'
                      }`}
                    >
                      <div
                        className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/20"
                        style={{ backgroundColor: th.sealColor }}
                      />
                      <span className="truncate">{th.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4. VIEW & FACE SELECTION (Both / Front / Back) */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-amber-400" />
                <span>Faces à afficher</span>
              </label>
              <div className="grid grid-cols-3 gap-1.5 bg-slate-900 p-1 rounded-2xl border border-slate-800 text-xs">
                <button
                  type="button"
                  onClick={() => setViewFace('both')}
                  className={`py-1.5 px-2 rounded-xl font-bold transition-all cursor-pointer ${
                    viewFace === 'both' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Recto & Verso
                </button>
                <button
                  type="button"
                  onClick={() => setViewFace('front')}
                  className={`py-1.5 px-2 rounded-xl font-bold transition-all cursor-pointer ${
                    viewFace === 'front' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Recto Seul
                </button>
                <button
                  type="button"
                  onClick={() => setViewFace('back')}
                  className={`py-1.5 px-2 rounded-xl font-bold transition-all cursor-pointer ${
                    viewFace === 'back' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Verso Seul
                </button>
              </div>
            </div>

            {/* 5. EDITABLE MEMBER & BAPTISM DETAILS */}
            <div className="space-y-3 bg-slate-900/60 p-3.5 rounded-2xl border border-slate-800">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center justify-between">
                <span>Détails & Personnalisation</span>
                <span className="text-[10px] text-amber-400 font-normal">Modifications en direct</span>
              </h4>

              {/* Title of the Card */}
              <div>
                <label className="text-[10px] text-slate-400 font-semibold block mb-1">
                  Titre du document
                </label>
                <input
                  type="text"
                  value={cardCustomTitle}
                  onChange={(e) => setCardCustomTitle(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-hidden focus:border-amber-500"
                />
              </div>

              {/* First & Last Name */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-slate-400 font-semibold block mb-1">
                    Prénom(s)
                  </label>
                  <input
                    type="text"
                    value={customFirstName}
                    onChange={(e) => setCustomFirstName(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-hidden focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 font-semibold block mb-1">
                    Nom de famille
                  </label>
                  <input
                    type="text"
                    value={customLastName}
                    onChange={(e) => setCustomLastName(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-hidden focus:border-amber-500"
                  />
                </div>
              </div>

              {/* Matricule & Phone */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-slate-400 font-semibold block mb-1">
                    Matricule / Identifiant
                  </label>
                  <input
                    type="text"
                    value={customMatricule}
                    onChange={(e) => setCustomMatricule(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-slate-950 border border-slate-800 rounded-xl text-white font-mono focus:outline-hidden focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 font-semibold block mb-1">
                    Département / Rôle
                  </label>
                  <input
                    type="text"
                    value={customDepartment}
                    onChange={(e) => setCustomDepartment(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-hidden focus:border-amber-500"
                  />
                </div>
              </div>

              {/* Photo & Upload */}
              <div className="flex items-center gap-3 pt-1">
                <div className="relative w-12 h-12 rounded-xl bg-slate-800 border border-slate-700 overflow-hidden shrink-0 flex items-center justify-center">
                  {customPhotoUrl ? (
                    <img src={customPhotoUrl} alt="Photo" className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-6 h-6 text-slate-500" />
                  )}
                </div>
                <div className="flex-1">
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handlePhotoUpload}
                    accept="image/*"
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 hover:text-white border border-slate-700 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3 h-3 text-amber-400" />
                    <span>Changer la photo</span>
                  </button>
                  {customPhotoUrl && (
                    <button
                      type="button"
                      onClick={() => setCustomPhotoUrl('')}
                      className="text-[10px] text-rose-400 hover:underline block mt-0.5 cursor-pointer"
                    >
                      Supprimer la photo
                    </button>
                  )}
                </div>
              </div>

              {/* BAPTISM SPECIFIC FIELDS */}
              {docType === 'baptism_card' && (
                <div className="pt-2 border-t border-slate-800/80 space-y-2">
                  <span className="text-[10px] font-bold text-sky-400 uppercase tracking-wider block">
                    Informations du Sacrement de Baptême
                  </span>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Date du Baptême</label>
                      <input
                        type="date"
                        value={baptismDate}
                        onChange={(e) => setBaptismDate(e.target.value)}
                        className="w-full px-2.5 py-1 text-xs bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-hidden focus:border-amber-500"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">N° Registre Baptême</label>
                      <input
                        type="text"
                        value={baptismRegistryNumber}
                        onChange={(e) => setBaptismRegistryNumber(e.target.value)}
                        className="w-full px-2.5 py-1 text-xs bg-slate-950 border border-slate-800 rounded-xl text-white font-mono focus:outline-hidden focus:border-amber-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Lieu du Baptême</label>
                    <input
                      type="text"
                      value={baptismLocation}
                      onChange={(e) => setBaptismLocation(e.target.value)}
                      placeholder="Ex: Baptistère de l'Église, Fleuve Jourdain, Mer..."
                      className="w-full px-2.5 py-1 text-xs bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-hidden focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Pasteur / Ministre Officiant</label>
                    <input
                      type="text"
                      value={baptismOfficiant}
                      onChange={(e) => setBaptismOfficiant(e.target.value)}
                      className="w-full px-2.5 py-1 text-xs bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-hidden focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Témoins / Parrain / Marraine</label>
                    <input
                      type="text"
                      value={baptismWitnesses}
                      onChange={(e) => setBaptismWitnesses(e.target.value)}
                      placeholder="Ex: Ancien Koffi & Diaconesse Marie"
                      className="w-full px-2.5 py-1 text-xs bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-hidden focus:border-amber-500"
                    />
                  </div>
                </div>
              )}

              {/* BIBLE VERSE SELECTOR */}
              <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
                <label className="text-[10px] text-slate-400 font-semibold block">
                  Verset biblique d'édification
                </label>
                <select
                  value={selectedVerseIndex}
                  onChange={(e) => handleVerseSelect(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-xs bg-slate-950 border border-slate-800 rounded-xl text-white appearance-none cursor-pointer focus:outline-hidden focus:border-amber-500"
                >
                  {(docType === 'baptism_card' ? BAPTISM_VERSES : MEMBER_VERSES).map((v, i) => (
                    <option key={i} value={i}>
                      {v.ref} - {v.text.slice(0, 45)}...
                    </option>
                  ))}
                </select>
              </div>

              {/* TOGGLES: QR Code, Stamp, Signature */}
              <div className="pt-2 border-t border-slate-800/80 space-y-1.5 text-xs">
                <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                  <input
                    type="checkbox"
                    checked={showQrCode}
                    onChange={(e) => setShowQrCode(e.target.checked)}
                    className="rounded border-slate-700 text-amber-500 focus:ring-amber-500"
                  />
                  <span>Afficher le QR Code sécurisé</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                  <input
                    type="checkbox"
                    checked={showStamp}
                    onChange={(e) => setShowStamp(e.target.checked)}
                    className="rounded border-slate-700 text-amber-500 focus:ring-amber-500"
                  />
                  <span>Afficher le Cachet Officiel d'Église</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                  <input
                    type="checkbox"
                    checked={showSignature}
                    onChange={(e) => setShowSignature(e.target.checked)}
                    className="rounded border-slate-700 text-amber-500 focus:ring-amber-500"
                  />
                  <span>Afficher la Signature Pastorale</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                  <input
                    type="checkbox"
                    checked={showHolderSignature}
                    onChange={(e) => setShowHolderSignature(e.target.checked)}
                    className="rounded border-slate-700 text-amber-500 focus:ring-amber-500"
                  />
                  <span>Afficher la Signature du Titulaire (Verso)</span>
                </label>

                <div className="pt-2 grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    onClick={() => setIsHolderSigModalOpen(true)}
                    className="w-full py-1.5 px-3 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/40 text-blue-200 font-bold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <PenTool className="w-3.5 h-3.5 text-blue-300" />
                    <span>
                      {customHolderSignatureUrl
                        ? 'Modifier la signature du titulaire'
                        : 'Signer le titulaire (Verso)'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsChurchSigModalOpen(true)}
                    className="w-full py-1.5 px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 font-bold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Stamp className="w-3.5 h-3.5 text-amber-300" />
                    <span>Signature & Tampon de l'Église</span>
                  </button>
                </div>
              </div>
            </div>

          </div>

          {/* RIGHT PANEL: LIVE HIGH-FIDELITY PREVIEW CANVAS & ACTIONS */}
          <div className="flex-1 bg-slate-950/40 p-4 sm:p-6 lg:p-8 lg:overflow-y-auto lg:min-h-0 shrink-0 lg:shrink flex flex-col items-center justify-start gap-6 print:bg-white print:p-0">
            
            {/* Top Preview Controls / Info */}
            <div className="w-full max-w-3xl flex items-center justify-between flex-wrap gap-2 text-xs text-slate-400 no-print">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-800 border border-slate-700 text-slate-300 font-semibold">
                  <Sparkles className="w-3 h-3 text-amber-400" />
                  Format CR80 Plastifiable (85.6 × 54 mm)
                </span>
                <span className="hidden sm:inline text-slate-500">•</span>
                <span className="hidden sm:inline">Repères de coupe prêts pour massicot</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDownloadPng(frontCardRef, 'recto')}
                  className="text-amber-400 hover:text-amber-300 font-semibold cursor-pointer underline text-[11px]"
                >
                  Télécharger Recto seul
                </button>
                <span className="text-slate-600">|</span>
                <button
                  type="button"
                  onClick={() => handleDownloadPng(backCardRef, 'verso')}
                  className="text-amber-400 hover:text-amber-300 font-semibold cursor-pointer underline text-[11px]"
                >
                  Télécharger Verso seul
                </button>
              </div>
            </div>

            {/* PRINT & PREVIEW CONTAINER */}
            <div 
              ref={cardContainerRef}
              className="flex flex-col xl:flex-row items-center justify-center gap-8 print:gap-4 print:m-0 w-full max-w-4xl"
            >
              
              {/* ==================================================== */}
              {/* 1. FRONT FACE (RECTO)                                */}
              {/* ==================================================== */}
              {(viewFace === 'both' || viewFace === 'front') && (
                <div className="flex flex-col items-center gap-1">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider no-print">
                    Face Avant (Recto)
                  </span>
                  
                  {/* Card Physical Box */}
                  <div
                    ref={frontCardRef}
                    id="card-designer-front"
                    className={`relative w-[360px] sm:w-[390px] h-[240px] sm:h-[250px] rounded-2xl overflow-hidden border-2 ${activeTheme.accentBorder} ${activeTheme.cardBg} shadow-2xl flex flex-col justify-between p-3.5 print:shadow-none print:w-[85.6mm] print:h-[54mm] print:rounded-lg print:border-slate-800`}
                    style={{
                      boxSizing: 'border-box',
                    }}
                  >
                    {/* Background decorative watermark */}
                    {showWatermark && (
                      <div className="absolute inset-0 pointer-events-none opacity-5 flex items-center justify-center overflow-hidden">
                        <Cross className="w-56 h-56 stroke-[1]" />
                      </div>
                    )}

                    {/* TOP CHURCH HEADER BANNER */}
                    <div className={`relative z-10 flex items-center justify-between border-b pb-2 ${isLightCard ? 'border-amber-500/30' : 'border-amber-500/20'}`}>
                      <div className="flex items-center gap-2">
                        <div className={`w-8 h-8 rounded-lg backdrop-blur-xs border p-0.5 flex items-center justify-center overflow-hidden shrink-0 ${isLightCard ? 'bg-amber-50 border-amber-400/60' : 'bg-white/10 border-amber-400/40'}`}>
                          {config.logoUrl ? (
                            <img src={config.logoUrl} alt="Logo" className="w-full h-full object-contain" />
                          ) : (
                            <Cross className={`w-4 h-4 stroke-[2.5] ${isLightCard ? 'text-amber-700' : 'text-amber-400'}`} />
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className={`font-serif font-black text-xs sm:text-sm tracking-wider uppercase ${isLightCard ? 'text-amber-800' : 'text-amber-400'}`}>
                              {config.acronym || 'ÉGLISE'}
                            </span>
                            <span className={`text-[9px] px-1.5 py-0.2 rounded-full font-bold border ${isLightCard ? 'bg-amber-100 text-amber-900 border-amber-300' : 'bg-amber-500/20 text-amber-300 border-amber-500/30'}`}>
                              {docType === 'baptism_card' ? 'BAPTÊME' : 'MEMBRE'}
                            </span>
                          </div>
                          <p className={`text-[9px] font-medium truncate max-w-[200px] leading-tight ${isLightCard ? 'text-slate-700' : 'text-slate-300'}`}>
                            {config.churchName}
                          </p>
                        </div>
                      </div>

                      {/* Church Tagline or Seal Badge */}
                      <div className="text-right">
                        <span className={`text-[8px] font-mono font-bold uppercase tracking-widest block ${isLightCard ? 'text-amber-800' : 'text-amber-400/90'}`}>
                          {docType === 'baptism_card' ? baptismRegistryNumber : customMatricule}
                        </span>
                        <span className={`text-[8px] italic font-serif ${isLightCard ? 'text-slate-600' : 'text-slate-400'}`}>
                          {config.tagline ? `« ${config.tagline.slice(0, 22)}... »` : 'En Christ nous sommes un'}
                        </span>
                      </div>
                    </div>

                    {/* CARD BODY: Photo + Member Info + Details */}
                    <div className="relative z-10 flex items-center gap-3 py-1 flex-1">
                      {/* Photo Column */}
                      {showPhoto && (
                        <div className="relative shrink-0">
                          <div className={`w-20 h-24 sm:w-22 sm:h-26 rounded-xl overflow-hidden border-2 shadow-md flex items-center justify-center ${isLightCard ? 'border-amber-600/70 bg-slate-100' : 'border-amber-400/60 bg-slate-950'}`}>
                            {customPhotoUrl ? (
                              <img
                                src={customPhotoUrl}
                                alt="Membre"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className={`w-full h-full flex flex-col items-center justify-center ${isLightCard ? 'bg-slate-200 text-amber-800' : 'bg-slate-800 text-amber-400'}`}>
                                <User className="w-8 h-8 opacity-60" />
                                <span className={`text-[9px] font-bold mt-1 ${isLightCard ? 'text-slate-700' : 'text-slate-300'}`}>
                                  {customFirstName.charAt(0)}{customLastName.charAt(0)}
                                </span>
                              </div>
                            )}
                          </div>
                          {docType === 'baptism_card' && (
                            <div 
                              title="Baptisé par immersion"
                              className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-teal-500 text-white flex items-center justify-center shadow-md border border-white"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            </div>
                          )}
                        </div>
                      )}

                      {/* Text Column */}
                      <div className="flex-1 min-w-0 space-y-1">
                        <div>
                          <span className={`text-[8px] uppercase tracking-wider font-bold block ${isLightCard ? 'text-amber-800' : 'text-amber-400'}`}>
                            {cardCustomTitle || (docType === 'baptism_card' ? 'CERTIFICAT DE BAPTÊME' : 'CARTE DE MEMBRE')}
                          </span>
                          <h3 className={`font-serif font-bold text-sm sm:text-base truncate tracking-tight ${isLightCard ? 'text-slate-900' : 'text-white'}`}>
                            {customFirstName} {customLastName}
                          </h3>
                        </div>

                        {docType === 'member_card' ? (
                          <div className={`grid grid-cols-2 gap-x-2 gap-y-0.5 text-[9px] ${isLightCard ? 'text-slate-700' : 'text-slate-300'}`}>
                            <div>
                              <span className={`text-[8px] block ${isLightCard ? 'text-slate-500' : 'text-slate-400'}`}>Département :</span>
                              <strong className={`font-medium truncate block ${isLightCard ? 'text-slate-900' : 'text-white'}`}>
                                {customDepartment || 'Assemblée'}
                              </strong>
                            </div>
                            <div>
                              <span className={`text-[8px] block ${isLightCard ? 'text-slate-500' : 'text-slate-400'}`}>Cellule :</span>
                              <strong className={`font-medium truncate block ${isLightCard ? 'text-slate-900' : 'text-white'}`}>
                                {customCellGroup || 'Cellule Locale'}
                              </strong>
                            </div>
                            <div>
                              <span className={`text-[8px] block ${isLightCard ? 'text-slate-500' : 'text-slate-400'}`}>Membre depuis :</span>
                              <strong className={`font-medium block ${isLightCard ? 'text-amber-800' : 'text-amber-300'}`}>
                                {formatDate(customJoinDate)}
                              </strong>
                            </div>
                            <div>
                              <span className={`text-[8px] block ${isLightCard ? 'text-slate-500' : 'text-slate-400'}`}>Téléphone :</span>
                              <strong className={`font-mono block truncate ${isLightCard ? 'text-slate-800' : 'text-slate-200'}`}>
                                {customPhone || config.phone}
                              </strong>
                            </div>
                          </div>
                        ) : (
                          <div className={`space-y-0.5 text-[9px] ${isLightCard ? 'text-slate-700' : 'text-slate-300'}`}>
                            <div>
                              <span className={`text-[8px] block ${isLightCard ? 'text-slate-500' : 'text-slate-400'}`}>Baptisé par immersion le :</span>
                              <strong className={`font-bold ${isLightCard ? 'text-sky-800' : 'text-sky-300'}`}>
                                {formatDate(baptismDate)}
                              </strong>
                            </div>
                            <div>
                              <span className={`text-[8px] block ${isLightCard ? 'text-slate-500' : 'text-slate-400'}`}>Lieu :</span>
                              <strong className={`font-medium truncate block ${isLightCard ? 'text-slate-900' : 'text-white'}`}>
                                {baptismLocation}
                              </strong>
                            </div>
                            <div>
                              <span className={`text-[8px] block ${isLightCard ? 'text-slate-500' : 'text-slate-400'}`}>Officiant :</span>
                              <strong className={`font-medium truncate block ${isLightCard ? 'text-amber-800' : 'text-amber-300'}`}>
                                {baptismOfficiant}
                              </strong>
                            </div>
                            {baptismCardMode === 'communion' && (
                              <div className="pt-0.5">
                                <span className={`text-[7.5px] font-bold uppercase tracking-wider inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm border ${isLightCard ? 'text-amber-900 bg-amber-100 border-amber-300' : 'text-amber-300 bg-amber-500/20 border-amber-500/30'}`}>
                                  <Wine className={`w-2.5 h-2.5 ${isLightCard ? 'text-amber-700' : 'text-amber-400'}`} />
                                  <span>Sainte Cène : {communionSlotsCount} séances (Verso)</span>
                                </span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* BOTTOM BAR: QR Code + Signatures + Verification */}
                    <div className={`relative z-10 flex items-center justify-between border-t pt-1.5 mt-1 ${isLightCard ? 'border-amber-500/30' : 'border-amber-500/20'}`}>
                      {/* Left: QR Code */}
                      {showQrCode && qrCodeDataUrl ? (
                        <div className="flex items-center gap-1.5">
                          <div className="w-10 h-10 sm:w-11 sm:h-11 bg-white p-0.5 rounded-lg shadow-xs shrink-0 flex items-center justify-center border border-slate-200">
                            <img src={qrCodeDataUrl} alt="QR Code" className="w-full h-full object-contain" />
                          </div>
                          <div className={`text-[7.5px] leading-tight ${isLightCard ? 'text-slate-600' : 'text-slate-400'}`}>
                            <span className={`font-bold block ${isLightCard ? 'text-amber-800' : 'text-amber-400'}`}>QR SÉCURISÉ</span>
                            <span>Scannable au culte</span>
                          </div>
                        </div>
                      ) : (
                        <div className={`text-[8px] italic ${isLightCard ? 'text-slate-600' : 'text-slate-400'}`}>
                          {config.acronym} Officiel
                        </div>
                      )}

                      {/* Right: Signature & Stamp */}
                      <div className="flex items-center gap-2">
                        {showStamp && effectiveOfficialStamp && (
                          <div className={`w-9 h-9 sm:w-10 sm:h-10 shrink-0 ${isLightCard ? 'opacity-90 mix-blend-multiply' : 'opacity-95 bg-white/90 rounded-full p-0.5'}`}>
                            <img src={effectiveOfficialStamp} alt="Cachet" className="w-full h-full object-contain" />
                          </div>
                        )}
                        {showSignature && effectiveOfficialSignature && (
                          <div className="h-7 sm:h-8 bg-white/95 rounded-md px-1.5 py-0.5 flex items-center justify-center shrink-0 border border-slate-200">
                            <img src={effectiveOfficialSignature} alt="Signature" className="h-full object-contain" />
                          </div>
                        )}
                        <div className="text-right">
                          <span className={`text-[7.5px] uppercase block leading-tight ${isLightCard ? 'text-slate-600' : 'text-slate-400'}`}>
                            {config.signatoryTitle || 'Le Pasteur Principal'}
                          </span>
                          <span className={`text-[8.5px] font-bold block truncate max-w-[110px] ${isLightCard ? 'text-amber-800' : 'text-amber-400'}`}>
                            {config.leadPastor}
                          </span>
                        </div>
                      </div>
                    </div>

                  </div>
                </div>
              )}

              {/* ==================================================== */}
              {/* 2. BACK FACE (VERSO)                                 */}
              {/* ==================================================== */}
              {(viewFace === 'both' || viewFace === 'back') && (
                <div className="flex flex-col items-center gap-1">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider no-print">
                    Face Arrière (Verso)
                  </span>

                  {/* Card Physical Box */}
                  <div
                    ref={backCardRef}
                    id="card-designer-back"
                    className={`relative w-[360px] sm:w-[390px] h-[240px] sm:h-[250px] rounded-2xl overflow-hidden border-2 ${activeTheme.accentBorder} ${activeTheme.cardBg} shadow-2xl flex flex-col justify-between p-3.5 print:shadow-none print:w-[85.6mm] print:h-[54mm] print:rounded-lg print:border-slate-800`}
                    style={{
                      boxSizing: 'border-box',
                    }}
                  >
                    {/* Top verse quote */}
                    <div className={`relative z-10 border-b pb-1.5 text-center ${isLightCard ? 'border-amber-500/30' : 'border-amber-500/20'}`}>
                      <span className={`text-[9px] font-serif italic leading-tight block ${isLightCard ? 'text-amber-900' : 'text-amber-300'}`}>
                        « {customVerseText || 'Car comme les membres d\'un même corps sont plusieurs...'} »
                      </span>
                      <span className={`text-[8px] font-bold block mt-0.5 ${isLightCard ? 'text-amber-700' : 'text-amber-400/90'}`}>
                        — {customVerseRef || 'Parole de Dieu'}
                      </span>
                    </div>

                    {/* Middle: Legal and Fellowship Engagement */}
                    <div className={`relative z-10 py-1.5 space-y-1.5 text-[8.5px] leading-tight ${isLightCard ? 'text-slate-700' : 'text-slate-300'}`}>
                      {docType === 'member_card' ? (
                        <>
                          <p className={`p-2 rounded-xl border ${isLightCard ? 'bg-amber-50/90 border-amber-200 text-slate-800' : 'bg-slate-950/60 border-slate-800/80'}`}>
                            <strong className={isLightCard ? 'text-amber-800' : 'text-amber-300'}>Engagement Fraternel :</strong> La présente carte certifie l'appartenance de son titulaire à la communauté <strong>{config.churchName}</strong>. Elle confère le droit de participation aux cultes, saintes cènes et activités fraternelles de l'assemblée.
                          </p>
                          <div className={`flex items-center justify-between text-[8px] px-1 ${isLightCard ? 'text-slate-600' : 'text-slate-400'}`}>
                            <span>Carte strictement personnelle et incessible.</span>
                            <span>Validité : Année en cours</span>
                          </div>
                        </>
                      ) : baptismCardMode === 'communion' ? (
                        <>
                          {/* GRILLE D'ÉMARGEMENT DE LA SAINTE CÈNE */}
                          <div className="space-y-1">
                            <div className={`flex items-center justify-between px-0.5 text-[8px] font-bold uppercase tracking-wider ${isLightCard ? 'text-amber-800' : 'text-amber-300'}`}>
                              <span className="flex items-center gap-1">
                                <Wine className={`w-3 h-3 ${isLightCard ? 'text-amber-700' : 'text-amber-400'}`} />
                                <span>Registre Sainte Cène — {communionYear}</span>
                              </span>
                              <span className={`text-[7.5px] font-normal ${isLightCard ? 'text-slate-600' : 'text-slate-400'}`}>
                                {communionSlotsCount} séances d'émargement
                              </span>
                            </div>

                            {/* The Slots Grid */}
                            <div
                              className={`grid ${
                                communionSlotsCount > 12 || communionGridLayout === '6x2'
                                  ? 'grid-cols-6 gap-1'
                                  : 'grid-cols-4 gap-1 sm:gap-1.5'
                              }`}
                            >
                              {getCommunionSlotLabels().map((slotLabel, sIdx) => (
                                <div
                                  key={sIdx}
                                  className={`rounded-md border ${activeTheme.accentBorder} overflow-hidden flex flex-col justify-between items-center text-center ${isLightCard ? 'bg-amber-50/70' : 'bg-slate-950/80'} ${
                                    communionSlotsCount > 12 ? 'min-h-[28px] p-0.5' : 'min-h-[34px] sm:min-h-[38px] p-0.5 sm:p-1'
                                  }`}
                                >
                                  {/* Slot Label Bar */}
                                  <div className={`w-full font-black text-[6.5px] sm:text-[7px] py-0.2 px-0.5 rounded-xs truncate tracking-tight ${isLightCard ? 'bg-amber-200/80 text-amber-950' : 'bg-amber-500/20 text-amber-300'}`}>
                                    {slotLabel}
                                  </div>

                                  {/* Signing / Stamp area */}
                                  <div className="w-full flex-1 flex flex-col items-center justify-center py-0.5">
                                    {communionPreSigned ? (
                                      effectiveOfficialSignature ? (
                                        <img src={effectiveOfficialSignature} alt="Visa" className="h-3 sm:h-3.5 object-contain opacity-85 bg-white/90 rounded px-0.5" />
                                      ) : effectiveOfficialStamp ? (
                                        <img src={effectiveOfficialStamp} alt="Visa" className="h-3 sm:h-3.5 object-contain opacity-80 bg-white/90 rounded-full p-0.5" />
                                      ) : (
                                        <span className={`text-[6px] font-bold font-serif ${isLightCard ? 'text-amber-800' : 'text-amber-400'}`}>Pst. {baptismOfficiant.split(' ')[0]}</span>
                                      )
                                    ) : (
                                      <div className="w-full text-center">
                                        <div className={`border-b border-dashed w-3/4 mx-auto my-0.5 ${isLightCard ? 'border-slate-400' : 'border-slate-500/70'}`}></div>
                                        <span className={`text-[5.5px] sm:text-[6px] block tracking-tight ${isLightCard ? 'text-slate-600' : 'text-slate-400'}`}>Visa / Date</span>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className={`p-2 rounded-xl border space-y-0.5 ${isLightCard ? 'bg-sky-50/90 border-sky-200' : 'bg-slate-950/60 border-slate-800/80'}`}>
                            <strong className={`block text-[9px] ${isLightCard ? 'text-sky-800' : 'text-sky-300'}`}>Confession & Engagement Baptismal :</strong>
                            <p className={`italic text-[8px] ${isLightCard ? 'text-slate-700' : 'text-slate-300'}`}>
                              « Je confesse publiquement Jésus-Christ comme mon Sauveur et Seigneur. Je m'engage à marcher en nouveauté de vie, persévérant dans la prière et la fidélité à sa sainte Parole. »
                            </p>
                            <div className={`pt-1 text-[8px] flex items-center justify-between border-t mt-1 gap-2 flex-wrap ${isLightCard ? 'text-slate-700 border-sky-200' : 'text-slate-300 border-slate-800/60'}`}>
                              <span><strong>Pasteur :</strong> {baptismOfficiant || config.leadPastor}</span>
                              {baptismWitnesses && <span><strong>Témoins :</strong> {baptismWitnesses}</span>}
                            </div>
                          </div>
                        </>
                      )}
                    </div>

                    {/* Bottom: Contact Info & Holder Signature */}
                    <div className={`relative z-10 border-t pt-1.5 flex items-center justify-between text-[8px] ${isLightCard ? 'border-amber-500/30 text-slate-700' : 'border-amber-500/20 text-slate-300'}`}>
                      <div>
                        <span className={`font-bold block ${isLightCard ? 'text-amber-800' : 'text-amber-400'}`}>{config.churchName}</span>
                        <span className={`block truncate max-w-[180px] ${isLightCard ? 'text-slate-600' : 'text-slate-400'}`}>{config.address}</span>
                        <span className={`font-mono block ${isLightCard ? 'text-slate-600' : 'text-slate-400'}`}>Tél : {config.phone}</span>
                      </div>

                      {/* Holder signature */}
                      <div className="text-center">
                        {showHolderSignature && customHolderSignatureUrl ? (
                          <button
                            type="button"
                            onClick={() => setIsHolderSigModalOpen(true)}
                            title="Cliquer pour modifier la signature du titulaire"
                            className="group flex flex-col items-center cursor-pointer"
                          >
                            <div className="w-28 h-7 bg-white/95 rounded-md px-1.5 py-0.5 flex items-center justify-center border border-slate-300/70">
                              <img
                                src={customHolderSignatureUrl}
                                alt="Signature du titulaire"
                                className="max-h-full max-w-full object-contain"
                              />
                            </div>
                            <span className={`text-[6.5px] mt-0.5 ${isLightCard ? 'text-slate-600' : 'text-slate-400'}`}>Signature du titulaire</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setIsHolderSigModalOpen(true)}
                            className={`w-24 h-7 border-b border-dashed flex items-end justify-center pb-0.5 cursor-pointer hover:border-amber-400 transition-colors ${isLightCard ? 'border-slate-400' : 'border-slate-500'}`}
                            title="Cliquer pour signer le titulaire"
                          >
                            <span className={`text-[7.5px] italic ${isLightCard ? 'text-slate-600' : 'text-slate-400'}`}>Signature du titulaire</span>
                          </button>
                        )}
                      </div>
                    </div>

                  </div>
                </div>
              )}

            </div>

            {/* Print Guide Note */}
            <div className="max-w-xl text-center text-xs text-slate-500 bg-slate-900/60 p-3 rounded-2xl border border-slate-800/80 no-print space-y-1">
              <p className="font-semibold text-slate-400">
                💡 Conseil d'Impression & Finition Professionnelle
              </p>
              <p className="text-[11px] leading-relaxed">
                Utilisez du papier cartonné 250g à 300g (couché brillant ou mat) pour votre imprimante, puis découpez selon les repères. Vous pouvez également plastifier à chaud (pochettes 125 microns) pour un rendu rigide identique à une véritable carte d'identité.
              </p>
            </div>

          </div>

        </div>

      </div>

      {/* Holder Signature Quick Modal */}
      <SignatureQuickModal
        isOpen={isHolderSigModalOpen}
        onClose={() => setIsHolderSigModalOpen(false)}
        title={`Signature du titulaire — ${customFirstName} ${customLastName}`.trim()}
        subtitle="Signez ou sélectionnez une signature conservée. Elle sera sauvegardée sur la fiche du membre."
        initialSignatureUrl={customHolderSignatureUrl || undefined}
        member={selectedMember || null}
        config={config}
        onUpdateConfig={onUpdateConfig}
        ownerLabel={`${customFirstName} ${customLastName}`.trim() || 'Titulaire de la carte'}
        ownerRole={selectedMember ? `Membre (${selectedMember.matricule})` : 'Titulaire'}
        onApplySignature={(sigUrl) => {
          setCustomHolderSignatureUrl(sigUrl || '');
          if (selectedMember) {
            const updated: Member = {
              ...selectedMember,
              signatureUrl: sigUrl,
              signatureUpdatedAt: sigUrl ? new Date().toISOString() : undefined,
            };
            StorageService.updateMember(updated);
            onUpdateMember?.(updated);
          }
          showToast(
            sigUrl
              ? 'Signature du titulaire appliquée et conservée !'
              : 'Signature du titulaire retirée.'
          );
        }}
      />

      {/* Church Official Signature & Stamp Modal */}
      <DigitalSignatureStampModal
        isOpen={isChurchSigModalOpen}
        onClose={() => setIsChurchSigModalOpen(false)}
        config={config}
        onSaveConfig={(updated) => {
          StorageService.saveConfig(updated);
          onUpdateConfig?.(updated);
          setShowSignature(true);
          setShowStamp(true);
          showToast("Signature et tampon de l'église mis à jour !");
        }}
      />
    </div>
  );
};
