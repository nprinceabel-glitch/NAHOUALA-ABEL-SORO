import React, { useState, useEffect } from 'react';
import {
  X,
  CreditCard,
  Droplets,
  Wine,
  Sparkles,
  Printer,
  Edit3,
  Layers,
  Palette,
  CheckCircle2,
  Cross,
  User,
  ShieldCheck,
  Calendar,
  Phone,
  Eye,
  Download,
  Image as ImageIcon
} from 'lucide-react';
import { Member, ChurchConfig } from '../types';
import { formatDate } from '../lib/formatters';

// Assets
import memberCardMockupImg from '../assets/images/member_card_mockup_1790792670984.jpg';
import baptismCommunionCardImg from '../assets/images/baptism_communion_card_1790792683971.jpg';

interface CardsShowcaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: ChurchConfig;
  members: Member[];
  onOpenDesigner: (member?: Member, type?: 'member_card' | 'baptism_card') => void;
}

type ShowcaseTab = 'member_card' | 'baptism_simple' | 'baptism_communion' | 'mockup_gallery';
type ShowcaseTheme = 'gold' | 'royal_blue' | 'crimson' | 'emerald' | 'pure_white' | 'deep_black';

const THEME_STYLES: Record<ShowcaseTheme, {
  name: string;
  badge: string;
  cardBg: string;
  accentBorder: string;
  textTitle: string;
  sealColor: string;
}> = {
  gold: {
    name: 'Or Impérial Ecclésial',
    badge: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    cardBg: 'bg-gradient-to-br from-slate-900 via-amber-950/40 to-slate-900 text-white',
    accentBorder: 'border-amber-500/80',
    textTitle: 'text-amber-400',
    sealColor: '#d97706',
  },
  royal_blue: {
    name: 'Bleu Majesté Céleste',
    badge: 'bg-blue-500/20 text-blue-300 border-blue-500/40',
    cardBg: 'bg-gradient-to-br from-slate-900 via-blue-950/50 to-slate-950 text-white',
    accentBorder: 'border-blue-500/80',
    textTitle: 'text-blue-400',
    sealColor: '#2563eb',
  },
  crimson: {
    name: 'Pourpre Royale & Alliance',
    badge: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
    cardBg: 'bg-gradient-to-br from-slate-900 via-rose-950/40 to-slate-950 text-white',
    accentBorder: 'border-rose-500/80',
    textTitle: 'text-rose-400',
    sealColor: '#e11d48',
  },
  emerald: {
    name: 'Vert Espérance & Sanctuaire',
    badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    cardBg: 'bg-gradient-to-br from-slate-900 via-emerald-950/40 to-slate-950 text-white',
    accentBorder: 'border-emerald-500/80',
    textTitle: 'text-emerald-400',
    sealColor: '#059669',
  },
  pure_white: {
    name: 'Blanc Épuré & Dorures (Baptême)',
    badge: 'bg-slate-100 text-slate-800 border-slate-300',
    cardBg: 'keep-white bg-gradient-to-br from-white via-slate-50 to-slate-100 text-slate-900 border-2 border-amber-500/80 shadow-2xl',
    accentBorder: 'border-amber-500/80',
    textTitle: 'text-amber-700',
    sealColor: '#b45309',
  },
  deep_black: {
    name: 'Noir Ébène & Or Minimaliste',
    badge: 'bg-slate-800 text-slate-200 border-slate-700',
    cardBg: 'bg-slate-950 text-white border-2 border-amber-500/80 shadow-2xl',
    accentBorder: 'border-amber-500/80',
    textTitle: 'text-amber-400',
    sealColor: '#f59e0b',
  },
};

const COMMUNION_MONTHS = [
  'JANVIER', 'FÉVRIER', 'MARS', 'AVRIL',
  'MAI', 'JUIN', 'JUILLET', 'AOÛT',
  'SEPTEMBRE', 'OCTOBRE', 'NOVEMBRE', 'DÉCEMBRE'
];

export const CardsShowcaseModal: React.FC<CardsShowcaseModalProps> = ({
  isOpen,
  onClose,
  config,
  members,
  onOpenDesigner,
}) => {
  const [activeTab, setActiveTab] = useState<ShowcaseTab>('member_card');
  const [selectedTheme, setSelectedTheme] = useState<ShowcaseTheme>('gold');
  const [selectedMemberIndex, setSelectedMemberIndex] = useState<number>(0);
  const [viewFace, setViewFace] = useState<'both' | 'front' | 'back'>('both');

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

  const sampleMember: Member = members[selectedMemberIndex] || {
    id: 'sample-1',
    matricule: 'GES-2026-001',
    firstName: 'Emmanuel',
    lastName: 'Kouassi',
    gender: 'M',
    phone: '+225 07 08 11 22 34',
    email: 'emmanuel.k@eglise-pro.org',
    address: 'Riviera Palmeraie, Villa 14',
    city: 'Abidjan',
    profession: 'Enseignant & Responsable',
    joinDate: '2020-01-15',
    status: 'actif',
    department: 'Louange & Adoration',
    cellGroup: 'Cellule Béthel - Riviera',
    isBaptized: true,
    baptismDate: '2022-11-06',
    baptismLocation: 'Bassin du Temple Central',
    baptismOfficiant: config.leadPastor || 'Pasteur Principal Abel',
    maritalStatus: 'Marié(e)',
    avatarBg: 'bg-amber-600',
  };

  const theme = THEME_STYLES[selectedTheme];
  const isLightCard = selectedTheme === 'pure_white';

  const handleLaunchDesigner = (type: 'member_card' | 'baptism_card') => {
    onClose();
    onOpenDesigner(sampleMember, type);
  };

  return (
    <div 
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 animate-in fade-in"
      onClick={onClose}
    >
      <div 
        className="relative bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl w-full max-w-6xl max-h-[92vh] my-auto flex flex-col overflow-hidden text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Modal Top Header Bar */}
        <div className="px-5 py-4 bg-slate-950 border-b border-slate-800/80 flex items-center justify-between gap-4 flex-wrap shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center shadow-xs">
              <Eye className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-bold text-white tracking-wide">
                  Visuel & Galerie des Cartes Officielles
                </h2>
                <span className="text-[10px] bg-amber-500/20 text-amber-300 font-bold px-2.5 py-0.5 rounded-full border border-amber-500/30">
                  Cartes de Membre & Baptême
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Aperçu haute fidélité des 3 modèles de cartes d'église : Membre ID, Baptême Simple et Baptême avec Sainte Cène (12 mois)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => handleLaunchDesigner(activeTab === 'member_card' ? 'member_card' : 'baptism_card')}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 text-xs font-bold flex items-center gap-1.5 transition-all shadow-md shadow-amber-500/20 cursor-pointer active:scale-95"
            >
              <Edit3 className="w-4 h-4 stroke-[2.2]" />
              <span>Ouvrir dans le Concepteur</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Navigation Tabs (3 Card Models + Mockup Photos) */}
        <div className="px-5 py-2.5 bg-slate-950/60 border-b border-slate-800 flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
          <button
            onClick={() => {
              setActiveTab('member_card');
              if (selectedTheme === 'pure_white') setSelectedTheme('gold');
            }}
            className={`px-3.5 py-2 rounded-xl font-bold text-xs flex items-center gap-2 transition-all cursor-pointer shrink-0 ${
              activeTab === 'member_card'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            <span>1. Carte de Membre Officielle</span>
          </button>

          <button
            onClick={() => setActiveTab('baptism_simple')}
            className={`px-3.5 py-2 rounded-xl font-bold text-xs flex items-center gap-2 transition-all cursor-pointer shrink-0 ${
              activeTab === 'baptism_simple'
                ? 'bg-sky-500 text-slate-950 shadow-md shadow-sky-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
            }`}
          >
            <Droplets className="w-4 h-4" />
            <span>2. Carte de Baptême Simple</span>
          </button>

          <button
            onClick={() => setActiveTab('baptism_communion')}
            className={`px-3.5 py-2 rounded-xl font-bold text-xs flex items-center gap-2 transition-all cursor-pointer shrink-0 ${
              activeTab === 'baptism_communion'
                ? 'bg-gradient-to-r from-sky-500 to-indigo-500 text-white shadow-md shadow-sky-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
            }`}
          >
            <Wine className="w-4 h-4 text-amber-300" />
            <span>3. Baptême & Sainte Cène (Grille 12 Mois)</span>
          </button>

          <button
            onClick={() => setActiveTab('mockup_gallery')}
            className={`px-3.5 py-2 rounded-xl font-bold text-xs flex items-center gap-2 transition-all cursor-pointer shrink-0 ${
              activeTab === 'mockup_gallery'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
            }`}
          >
            <ImageIcon className="w-4 h-4" />
            <span>4. Galerie Photo & Finitions A4</span>
          </button>
        </div>

        {/* Modal Body / Canvas Area (justify-start prevents top scroll clipping!) */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 flex flex-col items-center justify-start gap-5">
          {/* Toolbar Controls (Themes + Faces) inside scrollable body so previews have maximum space */}
          {activeTab !== 'mockup_gallery' && (
            <div className="w-full max-w-5xl px-4 py-3 bg-slate-900/90 border border-slate-800/80 rounded-2xl flex flex-wrap items-center justify-between gap-3 text-xs">
              {/* Theme selector */}
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-slate-400 font-semibold flex items-center gap-1">
                  <Palette className="w-3.5 h-3.5 text-amber-400" /> Thème :
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {(Object.keys(THEME_STYLES) as ShowcaseTheme[]).map((tKey) => {
                    const th = THEME_STYLES[tKey];
                    const isSel = selectedTheme === tKey;
                    return (
                      <button
                        key={tKey}
                        onClick={() => setSelectedTheme(tKey)}
                        className={`px-2.5 py-1 rounded-lg border font-semibold flex items-center gap-1.5 transition-all cursor-pointer text-[11px] ${
                          isSel
                            ? 'bg-amber-500/20 border-amber-400 text-white shadow-xs'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        <div
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: th.sealColor }}
                        />
                        <span>{th.name.split(' ')[0]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Face Switcher */}
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-slate-400 font-semibold flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5 text-amber-400" /> Faces :
                </span>
                <div className="bg-slate-950 p-0.5 rounded-xl border border-slate-800 flex items-center text-[11px]">
                  <button
                    onClick={() => setViewFace('both')}
                    className={`px-2.5 py-1 rounded-lg font-bold transition-colors cursor-pointer ${
                      viewFace === 'both' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Recto & Verso
                  </button>
                  <button
                    onClick={() => setViewFace('front')}
                    className={`px-2.5 py-1 rounded-lg font-bold transition-colors cursor-pointer ${
                      viewFace === 'front' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Recto Seul
                  </button>
                  <button
                    onClick={() => setViewFace('back')}
                    className={`px-2.5 py-1 rounded-lg font-bold transition-colors cursor-pointer ${
                      viewFace === 'back' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Verso Seul
                  </button>
                </div>
              </div>
            </div>
          )}
          
          {/* TAB 1, 2, 3: CARDS LIVE PREVIEW (RECTO & VERSO) */}
          {activeTab !== 'mockup_gallery' && (
            <div className="space-y-6 w-full max-w-5xl flex flex-col items-center">
              
              {/* Informational banner about this model */}
              <div className="w-full max-w-3xl bg-slate-900/80 border border-slate-800 rounded-2xl p-3.5 text-xs flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-xs">
                      {activeTab === 'member_card' && 'Modèle Officiel : Carte de Membre Plastifiable CR80'}
                      {activeTab === 'baptism_simple' && 'Modèle Officiel : Certificat de Baptême par Immersion (Attestation)'}
                      {activeTab === 'baptism_communion' && 'Modèle Officiel : Carte de Baptême avec Registre de Sainte Cène (12 Mois)'}
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      {activeTab === 'member_card' && 'Format standard 85.6 × 54 mm avec QR Code de pointage, photo haute résolution et engagement fraternel.'}
                      {activeTab === 'baptism_simple' && 'Attestation ecclésiale solennelle avec le Pasteur Officiant, témoins, registre et vœu d\'immersion.'}
                      {activeTab === 'baptism_communion' && 'Grille annuelle complète de Janvier à Décembre au verso avec cases de visas et émargements lors des saintes tables.'}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => handleLaunchDesigner(activeTab === 'member_card' ? 'member_card' : 'baptism_card')}
                  className="px-3 py-1.5 rounded-xl bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 border border-amber-500/40 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Personnaliser & Imprimer</span>
                </button>
              </div>

              {/* CARDS DISPLAY CONTAINER */}
              <div className="flex flex-col lg:flex-row items-center justify-center gap-6 sm:gap-8 w-full">
                
                {/* 1. FRONT FACE (RECTO) */}
                {(viewFace === 'both' || viewFace === 'front') && (
                  <div className="flex flex-col items-center gap-2 animate-in zoom-in-95">
                    <span className="text-[10px] font-bold text-amber-400 uppercase tracking-widest bg-amber-500/10 px-3 py-0.5 rounded-full border border-amber-500/30">
                      Face Avant — Recto
                    </span>

                    {/* PHYSICAL CARD RECTO */}
                    <div
                      className={`relative w-[360px] sm:w-[390px] h-[240px] sm:h-[250px] rounded-2xl overflow-hidden border-2 ${theme.accentBorder} ${theme.cardBg} shadow-2xl flex flex-col justify-between p-3.5`}
                      style={{ boxSizing: 'border-box' }}
                    >
                      {/* Top Header */}
                      <div className={`relative z-10 flex items-center justify-between border-b ${isLightCard ? 'border-amber-500/30' : 'border-amber-500/20'} pb-2`}>
                        <div className="flex items-center gap-2">
                          <div className={`w-8 h-8 rounded-lg ${isLightCard ? 'bg-amber-50 border-amber-400/60' : 'bg-white/10 border-amber-400/40'} border p-0.5 flex items-center justify-center overflow-hidden shrink-0`}>
                            {config.logoUrl ? (
                              <img src={config.logoUrl} alt="Logo" className="w-full h-full object-contain" />
                            ) : (
                              <Cross className={`w-4 h-4 ${isLightCard ? 'text-amber-700' : 'text-amber-400'} stroke-[2.5]`} />
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className={`font-serif font-black text-xs sm:text-sm tracking-wider uppercase ${isLightCard ? 'text-amber-800' : 'text-amber-400'}`}>
                                {config.acronym || 'GES-E-PRO'}
                              </span>
                              <span className={`text-[8px] px-1.5 py-0.2 rounded-full font-bold border ${isLightCard ? 'bg-amber-100 text-amber-900 border-amber-300' : 'bg-amber-500/20 text-amber-300 border-amber-500/30'}`}>
                                {activeTab === 'member_card' ? 'MEMBRE' : activeTab === 'baptism_communion' ? 'BAPTÊME & CÈNE' : 'BAPTÊME'}
                              </span>
                            </div>
                            <p className={`text-[9px] font-medium truncate max-w-[200px] leading-tight ${isLightCard ? 'text-slate-700' : 'text-slate-300'}`}>
                              {config.churchName}
                            </p>
                          </div>
                        </div>

                        <div className="text-right">
                          <span className={`text-[8px] font-mono font-bold uppercase tracking-widest block ${isLightCard ? 'text-amber-800' : 'text-amber-400/90'}`}>
                            {sampleMember.matricule}
                          </span>
                          <span className={`text-[8px] italic font-serif ${isLightCard ? 'text-slate-600' : 'text-slate-400'}`}>
                            « En Christ nous sommes un »
                          </span>
                        </div>
                      </div>

                      {/* Card Body */}
                      <div className="relative z-10 flex items-center gap-3 py-1 flex-1">
                        {/* Photo */}
                        <div className="relative shrink-0">
                          <div className={`w-20 h-24 sm:w-22 sm:h-26 rounded-xl overflow-hidden border-2 ${isLightCard ? 'border-amber-600/70 bg-slate-100' : 'border-amber-400/60 bg-slate-950'} shadow-md flex items-center justify-center`}>
                            {sampleMember.photoUrl ? (
                              <img
                                src={sampleMember.photoUrl}
                                alt="Membre"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className={`w-full h-full flex flex-col items-center justify-center ${isLightCard ? 'bg-slate-200 text-amber-800' : 'bg-slate-800 text-amber-400'}`}>
                                <User className="w-8 h-8 opacity-60" />
                                <span className={`text-[9px] font-bold mt-1 ${isLightCard ? 'text-slate-700' : 'text-slate-300'}`}>
                                  {sampleMember.firstName.charAt(0)}{sampleMember.lastName.charAt(0)}
                                </span>
                              </div>
                            )}
                          </div>
                          {activeTab !== 'member_card' && (
                            <div 
                              title="Baptisé par immersion"
                              className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-teal-500 text-white flex items-center justify-center shadow-md border border-white"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            </div>
                          )}
                        </div>

                        {/* Texts */}
                        <div className="flex-1 min-w-0 space-y-1">
                          <div>
                            <span className={`text-[8px] uppercase tracking-wider font-bold block ${isLightCard ? 'text-amber-800' : 'text-amber-400'}`}>
                              {activeTab === 'member_card' && 'CARTE DE MEMBRE OFFICIELLE'}
                              {activeTab === 'baptism_simple' && 'CERTIFICAT DE BAPTÊME'}
                              {activeTab === 'baptism_communion' && 'CARTE DE BAPTÊME & SAINTE CÈNE'}
                            </span>
                            <h3 className={`text-sm sm:text-base font-bold font-serif tracking-wide truncate ${isLightCard ? 'text-slate-900' : 'text-white'}`}>
                              {sampleMember.firstName} {sampleMember.lastName}
                            </h3>
                          </div>

                          {activeTab === 'member_card' ? (
                            <div className={`grid grid-cols-2 gap-x-2 gap-y-0.5 text-[9px] ${isLightCard ? 'text-slate-700' : 'text-slate-300'}`}>
                              <div>
                                <span className={`text-[8px] block ${isLightCard ? 'text-slate-500' : 'text-slate-400'}`}>Département :</span>
                                <strong className={`font-medium truncate block ${isLightCard ? 'text-slate-900' : 'text-white'}`}>{sampleMember.department}</strong>
                              </div>
                              <div>
                                <span className={`text-[8px] block ${isLightCard ? 'text-slate-500' : 'text-slate-400'}`}>Cellule :</span>
                                <strong className={`font-medium truncate block ${isLightCard ? 'text-slate-900' : 'text-white'}`}>{sampleMember.cellGroup.split(' - ')[0]}</strong>
                              </div>
                              <div>
                                <span className={`text-[8px] block ${isLightCard ? 'text-slate-500' : 'text-slate-400'}`}>Membre depuis :</span>
                                <strong className={`font-medium block ${isLightCard ? 'text-amber-800' : 'text-amber-300'}`}>{formatDate(sampleMember.joinDate)}</strong>
                              </div>
                              <div>
                                <span className={`text-[8px] block ${isLightCard ? 'text-slate-500' : 'text-slate-400'}`}>Téléphone :</span>
                                <strong className={`font-mono block truncate ${isLightCard ? 'text-slate-800' : 'text-slate-200'}`}>{sampleMember.phone}</strong>
                              </div>
                            </div>
                          ) : (
                            <div className={`space-y-0.5 text-[9px] ${isLightCard ? 'text-slate-700' : 'text-slate-300'}`}>
                              <div>
                                <span className={`text-[8px] block ${isLightCard ? 'text-slate-500' : 'text-slate-400'}`}>Baptisé par immersion le :</span>
                                <strong className={`font-bold ${isLightCard ? 'text-sky-800' : 'text-sky-300'}`}>
                                  {formatDate(sampleMember.baptismDate || '2022-11-06')}
                                </strong>
                              </div>
                              <div>
                                <span className={`text-[8px] block ${isLightCard ? 'text-slate-500' : 'text-slate-400'}`}>Lieu :</span>
                                <strong className={`font-medium truncate block ${isLightCard ? 'text-slate-900' : 'text-white'}`}>
                                  {sampleMember.baptismLocation || 'Bassin du Temple Central'}
                                </strong>
                              </div>
                              <div>
                                <span className={`text-[8px] block ${isLightCard ? 'text-slate-500' : 'text-slate-400'}`}>Pasteur Officiant :</span>
                                <strong className={`font-medium truncate block ${isLightCard ? 'text-amber-800' : 'text-amber-300'}`}>
                                  {sampleMember.baptismOfficiant || config.leadPastor || 'Pasteur Principal'}
                                </strong>
                              </div>
                              {activeTab === 'baptism_communion' && (
                                <div className="pt-0.5">
                                  <span className={`text-[7.5px] font-bold uppercase tracking-wider inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm border ${isLightCard ? 'text-amber-900 bg-amber-100 border-amber-300' : 'text-amber-300 bg-amber-500/20 border-amber-500/30'}`}>
                                    <Wine className={`w-2.5 h-2.5 ${isLightCard ? 'text-amber-700' : 'text-amber-400'}`} />
                                    <span>Sainte Cène : Grille 12 Mois (Verso)</span>
                                  </span>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Bottom Bar: QR Code + Seal */}
                      <div className={`relative z-10 flex items-center justify-between border-t ${isLightCard ? 'border-amber-500/30' : 'border-amber-500/20'} pt-1.5 mt-1`}>
                        <div className="flex items-center gap-1.5">
                          <div className="w-10 h-10 bg-white p-0.5 rounded-lg shadow-xs shrink-0 flex items-center justify-center border border-slate-200">
                            <img
                              src={`https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=GES-MEMBER-${sampleMember.matricule}`}
                              alt="QR"
                              className="w-full h-full object-contain"
                            />
                          </div>
                          <div className={`text-[7.5px] leading-tight ${isLightCard ? 'text-slate-600' : 'text-slate-400'}`}>
                            <span className={`font-bold block ${isLightCard ? 'text-amber-800' : 'text-amber-400'}`}>QR SÉCURISÉ</span>
                            <span>Pointage au culte</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="text-center">
                            {config.signatureUrl ? (
                              <div className="h-6 bg-white/95 rounded px-1.5 py-0.5 flex items-center justify-center">
                                <img src={config.signatureUrl} alt="Signature Pasteur" className="max-h-full max-w-[68px] object-contain" />
                              </div>
                            ) : (
                              <div className="w-12 h-6 border-b border-dashed border-amber-500/60 flex items-center justify-center">
                                <span className={`text-[7px] font-serif italic font-bold ${isLightCard ? 'text-amber-800' : 'text-amber-300'}`}>
                                  {config.leadPastor ? config.leadPastor.split(' ')[0] : 'Direction'}
                                </span>
                              </div>
                            )}
                            <span className={`text-[6.5px] uppercase tracking-tighter ${isLightCard ? 'text-slate-600' : 'text-slate-400'}`}>
                              {config.signatoryTitle || 'Direction Pastorale'}
                            </span>
                          </div>

                          {config.stampUrl ? (
                            <img src={config.stampUrl} alt="Sceau" className="w-9 h-9 object-contain opacity-90" />
                          ) : (
                            <div className={`w-9 h-9 rounded-full border flex flex-col items-center justify-center text-center p-0.5 shadow-inner ${isLightCard ? 'border-amber-600/50 bg-amber-50' : 'border-amber-400/40 bg-amber-500/10'}`}>
                              <ShieldCheck className={`w-3.5 h-3.5 ${isLightCard ? 'text-amber-700' : 'text-amber-400'}`} />
                              <span className={`text-[5.5px] font-bold uppercase leading-none mt-0.5 ${isLightCard ? 'text-amber-800' : 'text-amber-300'}`}>Sceau</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. BACK FACE (VERSO) */}
                {(viewFace === 'both' || viewFace === 'back') && (
                  <div className="flex flex-col items-center gap-2 animate-in zoom-in-95">
                    <span className="text-[10px] font-bold text-sky-400 uppercase tracking-widest bg-sky-500/10 px-3 py-0.5 rounded-full border border-sky-500/30">
                      Face Arrière — Verso
                    </span>

                    {/* PHYSICAL CARD VERSO */}
                    <div
                      className={`relative w-[360px] sm:w-[390px] h-[240px] sm:h-[250px] rounded-2xl overflow-hidden border-2 ${theme.accentBorder} ${theme.cardBg} shadow-2xl flex flex-col justify-between p-3.5`}
                      style={{ boxSizing: 'border-box' }}
                    >
                      {/* Top verse quote */}
                      <div className={`relative z-10 border-b ${isLightCard ? 'border-amber-500/30' : 'border-amber-500/20'} pb-1 text-center`}>
                        <span className={`text-[8.5px] font-serif italic leading-tight block ${isLightCard ? 'text-amber-900' : 'text-amber-300'}`}>
                          {activeTab === 'member_card' && '« Car, comme nous avons plusieurs membres dans un seul corps... »'}
                          {activeTab === 'baptism_simple' && '« Nous avons donc été ensevelis avec lui par le baptême en sa mort... »'}
                          {activeTab === 'baptism_communion' && '« Car toutes les fois que vous mangez ce pain et que vous buvez cette coupe... »'}
                        </span>
                        <span className={`text-[7.5px] font-bold block mt-0.5 ${isLightCard ? 'text-amber-700' : 'text-amber-400/90'}`}>
                          — {activeTab === 'member_card' ? 'Romains 12:4-5' : activeTab === 'baptism_simple' ? 'Romains 6:4' : '1 Corinthiens 11:26'}
                        </span>
                      </div>

                      {/* Middle: Content depending on Model */}
                      <div className="relative z-10 py-1 flex-1 flex flex-col justify-center">
                        {activeTab === 'member_card' ? (
                          <div className={`space-y-1.5 text-[8.5px] leading-tight ${isLightCard ? 'text-slate-700' : 'text-slate-300'}`}>
                            <p className={`p-2 rounded-xl border ${isLightCard ? 'bg-amber-50/90 border-amber-200 text-slate-800' : 'bg-slate-950/60 border-slate-800/80'}`}>
                              <strong className={isLightCard ? 'text-amber-800' : 'text-amber-300'}>Engagement Fraternel :</strong> La présente carte certifie l'appartenance de son titulaire à la communauté <strong>{config.churchName}</strong>. Elle confère le droit de participation aux cultes, saintes cènes et activités fraternelles de l'assemblée.
                            </p>
                            <div className={`flex items-center justify-between text-[8px] px-1 ${isLightCard ? 'text-slate-600' : 'text-slate-400'}`}>
                              <span>Carte strictement personnelle et incessible.</span>
                              <span>Validité : Année en cours</span>
                            </div>
                          </div>
                        ) : activeTab === 'baptism_simple' ? (
                          <div className={`p-2 rounded-xl border space-y-1 ${isLightCard ? 'bg-sky-50/90 border-sky-200' : 'bg-slate-950/60 border-slate-800/80'}`}>
                            <strong className={`block text-[9px] ${isLightCard ? 'text-sky-800' : 'text-sky-300'}`}>Confession & Engagement Baptismal :</strong>
                            <p className={`italic text-[8px] leading-relaxed ${isLightCard ? 'text-slate-700' : 'text-slate-300'}`}>
                              « Je confesse publiquement Jésus-Christ comme mon Sauveur et Seigneur. Je m'engage à marcher en nouveauté de vie, persévérant dans la prière et la fidélité à sa sainte Parole. »
                            </p>
                            <div className={`pt-1 text-[8px] flex items-center justify-between border-t gap-2 flex-wrap ${isLightCard ? 'text-slate-700 border-sky-200' : 'text-slate-300 border-slate-800/60'}`}>
                              <span><strong>Pasteur :</strong> {sampleMember.baptismOfficiant || config.leadPastor}</span>
                              <span><strong>Témoins :</strong> Ancien Koffi & Diaconesse Marie</span>
                            </div>
                          </div>
                        ) : (
                          /* MODEL 3 : GRILLE DE SAINTE CÈNE 12 MOIS */
                          <div className="space-y-1">
                            <div className={`flex items-center justify-between px-0.5 text-[8px] font-bold uppercase tracking-wider ${isLightCard ? 'text-amber-800' : 'text-amber-300'}`}>
                              <span className="flex items-center gap-1">
                                <Wine className={`w-3 h-3 ${isLightCard ? 'text-amber-700' : 'text-amber-400'}`} />
                                <span>Registre Sainte Cène — Année 2026</span>
                              </span>
                              <span className={`text-[7.5px] font-normal ${isLightCard ? 'text-slate-600' : 'text-slate-400'}`}>
                                12 séances mensuelles
                              </span>
                            </div>

                            {/* 12 Months Grid (4 columns x 3 rows) */}
                            <div className="grid grid-cols-4 gap-1 sm:gap-1.5">
                              {COMMUNION_MONTHS.map((mName, idx) => (
                                <div
                                  key={idx}
                                  className={`rounded-md border overflow-hidden flex flex-col justify-between items-center text-center p-0.5 min-h-[34px] ${isLightCard ? 'border-amber-400/70 bg-amber-50/70' : 'border-amber-500/40 bg-slate-950/80'}`}
                                >
                                  <div className={`w-full font-black text-[6.5px] py-0.2 px-0.5 rounded-xs truncate tracking-tight ${isLightCard ? 'bg-amber-200/80 text-amber-950' : 'bg-amber-500/20 text-amber-300'}`}>
                                    {mName}
                                  </div>
                                  <div className="w-full flex-1 flex flex-col items-center justify-center py-0.5">
                                    <div className={`border-b border-dashed w-3/4 mx-auto my-0.5 ${isLightCard ? 'border-slate-400' : 'border-slate-500/70'}`}></div>
                                    <span className={`text-[5.5px] block tracking-tight ${isLightCard ? 'text-slate-600' : 'text-slate-400'}`}>Visa / Date</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Bottom Footer & Contacts */}
                      <div className={`relative z-10 border-t pt-1 flex items-center justify-between text-[7.5px] sm:text-[8px] ${isLightCard ? 'border-amber-500/30 text-slate-700' : 'border-amber-500/20 text-slate-300'}`}>
                        <div>
                          <span className={`font-bold block ${isLightCard ? 'text-amber-800' : 'text-amber-400'}`}>{config.churchName}</span>
                          <span className={`block truncate max-w-[170px] ${isLightCard ? 'text-slate-600' : 'text-slate-400'}`}>
                            {activeTab === 'baptism_communion'
                              ? `Pst. ${sampleMember.baptismOfficiant || config.leadPastor} • Tél : ${config.phone}`
                              : config.address}
                          </span>
                        </div>

                        <div className="text-center">
                          {sampleMember.signatureUrl ? (
                            <div className="flex flex-col items-center">
                              <div className="w-24 h-6 bg-white/95 rounded px-1.5 py-0.5 flex items-center justify-center border border-slate-200">
                                <img src={sampleMember.signatureUrl} alt="Signature titulaire" className="max-h-full max-w-full object-contain" />
                              </div>
                              <span className={`text-[6px] mt-0.5 ${isLightCard ? 'text-slate-600' : 'text-slate-400'}`}>Signature du titulaire</span>
                            </div>
                          ) : (
                            <div className={`w-20 sm:w-24 h-5 sm:h-6 border-b border-dashed flex items-end justify-center pb-0.5 ${isLightCard ? 'border-slate-400' : 'border-slate-500'}`}>
                              <span className={`text-[6.5px] sm:text-[7px] italic ${isLightCard ? 'text-slate-600' : 'text-slate-400'}`}>Signature du titulaire</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4 : MOCKUP GALLERY (REALISTIC PHOTOS & SAMPLES) */}
          {activeTab === 'mockup_gallery' && (
            <div className="w-full max-w-5xl space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Photo 1: Member Card Mockup */}
                <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-xl flex flex-col">
                  <div className="relative h-64 overflow-hidden group">
                    <img
                      src={memberCardMockupImg}
                      alt="Rendu Carte de Membre"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent opacity-80" />
                    <span className="absolute top-3 left-3 bg-amber-500 text-slate-950 text-[10px] font-bold px-2.5 py-1 rounded-full shadow-md">
                      Modèle 1 • Carte de Membre CR80
                    </span>
                  </div>
                  <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                    <div>
                      <h4 className="font-bold text-white text-sm">
                        Rendu d'Impression Carte de Membre Plastifiée
                      </h4>
                      <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                        Finition brillante ou mate, dorures à chaud, photo d'identité haute résolution et QR Code dynamique sécurisé pour pointage instantané aux cultes.
                      </p>
                    </div>
                    <button
                      onClick={() => handleLaunchDesigner('member_card')}
                      className="w-full py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <CreditCard className="w-4 h-4" />
                      <span>Concevoir cette Carte de Membre</span>
                    </button>
                  </div>
                </div>

                {/* Photo 2: Baptism Communion Card Mockup */}
                <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-xl flex flex-col">
                  <div className="relative h-64 overflow-hidden group">
                    <img
                      src={baptismCommunionCardImg}
                      alt="Rendu Carte de Baptême et Sainte Cène"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent opacity-80" />
                    <span className="absolute top-3 left-3 bg-sky-500 text-slate-950 text-[10px] font-bold px-2.5 py-1 rounded-full shadow-md">
                      Modèle 2 & 3 • Baptême & Sainte Cène
                    </span>
                  </div>
                  <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                    <div>
                      <h4 className="font-bold text-white text-sm">
                        Certificat de Baptême & Grille de Sainte Cène
                      </h4>
                      <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                        Attestation d'immersion avec mention du Pasteur Officiant au recto, et registre d'émargement 12 mois pour le suivi rigoureux de la fraction du pain au verso.
                      </p>
                    </div>
                    <button
                      onClick={() => handleLaunchDesigner('baptism_card')}
                      className="w-full py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Wine className="w-4 h-4" />
                      <span>Concevoir cette Carte de Baptême</span>
                    </button>
                  </div>
                </div>

              </div>
            </div>
          )}

        </div>

        {/* Modal Bottom Bar */}
        <div className="px-5 py-3 bg-slate-950 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400 flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-300">Format d'exportation :</span>
            <span className="bg-slate-900 px-2 py-0.5 rounded border border-slate-800 text-[11px]">Format CR80 (85.6 × 54 mm)</span>
            <span className="bg-slate-900 px-2 py-0.5 rounded border border-slate-800 text-[11px]">Planche A4 8 cartes</span>
            <span className="bg-slate-900 px-2 py-0.5 rounded border border-slate-800 text-[11px]">Images PNG Retina</span>
          </div>

          <button
            onClick={() => handleLaunchDesigner(activeTab === 'member_card' ? 'member_card' : 'baptism_card')}
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 transition-colors cursor-pointer shadow-md"
          >
            <Sparkles className="w-4 h-4 stroke-[2.5]" />
            <span>Ouvrir dans le Studio Concepteur</span>
          </button>
        </div>

      </div>
    </div>
  );
};
