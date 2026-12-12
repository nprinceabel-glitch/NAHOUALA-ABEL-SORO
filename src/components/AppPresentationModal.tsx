import React, { useState, useEffect } from 'react';
import { 
  X, 
  ChevronLeft, 
  ChevronRight, 
  Presentation, 
  ShieldCheck, 
  Users, 
  HandCoins, 
  Calendar, 
  GraduationCap, 
  Printer, 
  Download, 
  Sparkles, 
  Mic, 
  QrCode, 
  Lock, 
  FolderOpen, 
  Smartphone, 
  CheckCircle2, 
  Church, 
  Award, 
  HeartHandshake,
  BellRing,
  ArrowRight,
  Video,
  Play,
  Copy,
  Check,
  FileText,
  FileCode,
  Share2,
  ExternalLink,
  Layers
} from 'lucide-react';
import { ChurchConfig } from '../types';
import { VideoPresentationPlayer } from './VideoPresentationPlayer';
import { PresentationExporter } from '../utils/presentationExporter';
import { appUpdateService, AppUpdateState } from '../services/appUpdateService';
import {
  getOfficialPresentationSlides,
  getLiveDocumentationVersion,
} from '../data/appDocumentationRegistry';

interface AppPresentationModalProps {
  isOpen: boolean;
  onClose: () => void;
  config?: ChurchConfig;
  initialTab?: 'video' | 'slides';
  onBackToHelp?: () => void;
  onNavigateToTab?: (tab: 'dashboard' | 'members' | 'contributions' | 'assets' | 'trainings' | 'events' | 'report') => void;
  onOpenUniversalImport?: () => void;
  onOpenVisitsAgenda?: () => void;
  onOpenStorageFolder?: () => void;
  onOpenTrialModal?: () => void;
  onOpenCreatorAdmin?: () => void;
}

const SLIDE_ICONS: Record<string, any> = {
  vision: Church,
  church_team: Users,
  members: Users,
  treasury: HandCoins,
  demographics: Sparkles,
  visits: Calendar,
  prayers_cells: BellRing,
  trainings: GraduationCap,
  storage_exports: FolderOpen,
  licensing: Smartphone,
};

const SLIDE_COLORS: Record<string, { color: string; bgLight: string; borderLight: string }> = {
  vision: { color: 'text-amber-500', bgLight: 'from-amber-900/40 to-slate-900', borderLight: 'border-amber-500/30' },
  church_team: { color: 'text-sky-400', bgLight: 'from-sky-900/40 to-slate-900', borderLight: 'border-sky-500/30' },
  members: { color: 'text-blue-400', bgLight: 'from-blue-900/40 to-slate-900', borderLight: 'border-blue-500/30' },
  treasury: { color: 'text-emerald-400', bgLight: 'from-emerald-900/40 to-slate-900', borderLight: 'border-emerald-500/30' },
  demographics: { color: 'text-amber-400', bgLight: 'from-amber-950/40 to-slate-900', borderLight: 'border-amber-500/30' },
  visits: { color: 'text-rose-400', bgLight: 'from-rose-900/40 to-slate-900', borderLight: 'border-rose-500/30' },
  prayers_cells: { color: 'text-orange-400', bgLight: 'from-orange-900/40 to-slate-900', borderLight: 'border-orange-500/30' },
  trainings: { color: 'text-purple-400', bgLight: 'from-purple-900/40 to-slate-900', borderLight: 'border-purple-500/30' },
  storage_exports: { color: 'text-amber-400', bgLight: 'from-amber-950/40 to-slate-900', borderLight: 'border-amber-500/30' },
  licensing: { color: 'text-teal-400', bgLight: 'from-teal-900/40 to-slate-900', borderLight: 'border-teal-500/30' },
};

export const AppPresentationModal: React.FC<AppPresentationModalProps> = ({
  isOpen,
  onClose,
  config,
  initialTab = 'slides',
  onBackToHelp,
  onNavigateToTab,
  onOpenUniversalImport,
  onOpenVisitsAgenda,
  onOpenStorageFolder,
  onOpenTrialModal,
  onOpenCreatorAdmin,
}) => {
  const [activeTab, setActiveTab] = useState<'video' | 'slides'>(initialTab);
  const [currentSlideIndex, setCurrentSlideIndex] = useState<number>(0);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [updateState, setUpdateState] = useState<AppUpdateState>(() => appUpdateService.getState());

  // Export action loading & feedback states
  const [copied, setCopied] = useState<boolean>(false);
  const [isExportingWord, setIsExportingWord] = useState<boolean>(false);
  const [isExportingPptx, setIsExportingPptx] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setUpdateState(appUpdateService.getState());
    const handleUpdateStatus = (e: Event) => {
      const detail = (e as CustomEvent<AppUpdateState>).detail;
      if (detail) setUpdateState(detail);
    };
    window.addEventListener('ges-app-update-status', handleUpdateStatus);
    return () => window.removeEventListener('ges-app-update-status', handleUpdateStatus);
  }, [isOpen]);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab, isOpen]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const slides = React.useMemo(() => getOfficialPresentationSlides(updateState), [updateState]);
  const liveVersion = getLiveDocumentationVersion(updateState);
  const currentSlide = slides[currentSlideIndex] || slides[0];
  const CurrentIcon = SLIDE_ICONS[currentSlide.id] || Church;
  const currentTheme = SLIDE_COLORS[currentSlide.id] || SLIDE_COLORS.vision;

  // Keyboard navigation (arrows)
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        setCurrentSlideIndex((prev) => (prev < slides.length - 1 ? prev + 1 : 0));
      } else if (e.key === 'ArrowLeft') {
        setCurrentSlideIndex((prev) => (prev > 0 ? prev - 1 : slides.length - 1));
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, slides.length]);

  if (!isOpen) return null;

  const nextSlide = () => {
    setCurrentSlideIndex((prev) => (prev < slides.length - 1 ? prev + 1 : 0));
  };

  const prevSlide = () => {
    setCurrentSlideIndex((prev) => (prev > 0 ? prev - 1 : slides.length - 1));
  };

  // 1. Copy Presentation Text
  const handleCopyPresentationText = () => {
    const text = PresentationExporter.generatePlainText(config);
    navigator.clipboard.writeText(text);
    setCopied(true);
    showToast('Présentation complète copiée dans le presse-papier !');
    setTimeout(() => setCopied(false), 3000);
  };

  // 2. Download in Word format (.doc)
  const handleDownloadWord = async () => {
    try {
      setIsExportingWord(true);
      await PresentationExporter.exportToWord(config);
      showToast('Document Word (.doc) généré et téléchargé avec succès !');
    } catch (err) {
      console.error(err);
      showToast('Erreur lors de la génération Word.');
    } finally {
      setIsExportingWord(false);
    }
  };

  // 3. Download in PowerPoint format (.pptx)
  const handleDownloadPowerPoint = async () => {
    try {
      setIsExportingPptx(true);
      await PresentationExporter.exportToPowerPoint(config);
      showToast('Diaporama PowerPoint (.pptx) généré et téléchargé avec succès !');
    } catch (err) {
      console.error(err);
      showToast('Erreur lors de la génération PowerPoint.');
    } finally {
      setIsExportingPptx(false);
    }
  };

  // 4. Download / Print PDF
  const handleDownloadPdf = () => {
    PresentationExporter.exportToPdf(config);
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-2 sm:p-4 overflow-y-auto animate-in fade-in"
      onClick={onClose}
    >
      <div 
        className={`bg-slate-950 text-white rounded-3xl border border-slate-800 shadow-2xl flex flex-col overflow-hidden transition-all duration-300 ${
          isFullscreen ? 'w-full h-full max-w-none rounded-none' : 'w-full max-w-5xl max-h-[92vh] my-auto'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Toast Feedback */}
        {toastMessage && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 bg-amber-500 text-slate-950 px-4 py-2 rounded-2xl shadow-xl font-bold text-xs flex items-center gap-2 border border-amber-300 animate-in fade-in slide-in-from-top-3">
            <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* Top Header Bar */}
        <div className="px-5 sm:px-6 py-3.5 bg-slate-900/90 border-b border-slate-800/80 flex items-center justify-between flex-wrap gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center shrink-0 shadow-xs">
              <Presentation className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-bold text-white tracking-wide">
                  Présentation Officielle de GES-E-PRO
                </h2>
                <span className="text-[10px] bg-amber-500/20 text-amber-300 font-bold px-2 py-0.5 rounded-full border border-amber-500/30">
                  Version v{liveVersion} • Synchronisée
                </span>
              </div>
              <p className="text-xs text-slate-400">
                {config?.churchName ? `${config.churchName} • Concepteur : Prince Abel (+225 07 47 15 82 45)` : 'Solution Complète pour Églises Locales & Missions Évangéliques'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onBackToHelp && (
              <button
                type="button"
                onClick={onBackToHelp}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 hover:text-white border border-slate-700 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Revenir au Centre d'Aide"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Retour à l'Aide</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsFullscreen(!isFullscreen)}
              title={isFullscreen ? "Réduire l'affichage" : "Plein écran"}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 text-xs transition-colors cursor-pointer"
            >
              {isFullscreen ? 'Réduire' : 'Plein écran'}
            </button>

            <button
              id="close-presentation-btn"
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              title="Fermer la présentation"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab & Export Action Toolbar */}
        <div className="px-4 sm:px-6 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between flex-wrap gap-2 shrink-0">
          {/* Tab Navigation: Slides vs Video */}
          <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-2xl border border-slate-800 text-xs">
            <button
              type="button"
              onClick={() => setActiveTab('slides')}
              className={`px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'slides'
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Presentation className="w-3.5 h-3.5" />
              <span>Diaporama ({slides.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('video')}
              className={`px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'video'
                  ? 'bg-red-600 text-white shadow-md shadow-red-600/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Video className="w-3.5 h-3.5" />
              <span>Démo Vidéo</span>
            </button>
          </div>

          {/* Copy, Word, PDF, PowerPoint Buttons */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {/* 1. COPY PRESENTATION TEXT */}
            <button
              id="copy-presentation-btn"
              type="button"
              onClick={handleCopyPresentationText}
              title="Copier le texte intégral de la présentation au presse-papier"
              className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-all border border-slate-700 cursor-pointer shadow-xs active:scale-95"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-amber-400" />}
              <span>{copied ? 'Copié !' : 'Copier'}</span>
            </button>

            {/* 2. DOWNLOAD WORD (.doc) */}
            <button
              id="download-word-presentation-btn"
              type="button"
              onClick={handleDownloadWord}
              disabled={isExportingWord}
              title="Télécharger la présentation en format Word (.doc) complet"
              className="px-2.5 py-1.5 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 hover:text-white border border-blue-500/30 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs active:scale-95"
            >
              <FileText className="w-3.5 h-3.5 text-blue-400" />
              <span>{isExportingWord ? 'Génération...' : 'Word'}</span>
            </button>

            {/* 3. DOWNLOAD / PRINT PDF */}
            <button
              id="download-pdf-presentation-btn"
              type="button"
              onClick={handleDownloadPdf}
              title="Télécharger ou imprimer la plaquette au format PDF A4"
              className="px-2.5 py-1.5 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 hover:text-white border border-rose-500/30 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs active:scale-95"
            >
              <Printer className="w-3.5 h-3.5 text-rose-400" />
              <span>PDF</span>
            </button>

            {/* 4. DOWNLOAD POWERPOINT (.pptx) */}
            <button
              id="download-pptx-presentation-btn"
              type="button"
              onClick={handleDownloadPowerPoint}
              disabled={isExportingPptx}
              title="Télécharger la présentation au format PowerPoint (.pptx) 16:9"
              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer shadow-md shadow-amber-500/20 active:scale-95"
            >
              <Download className="w-3.5 h-3.5 text-slate-950 stroke-[2.5]" />
              <span>{isExportingPptx ? 'Export...' : 'PPTX'}</span>
            </button>
          </div>
        </div>

        {/* TAB 1: VIDEO PRESENTATION PLAYER */}
        {activeTab === 'video' ? (
          <div className="flex-1 min-h-0 overflow-y-auto">
            <VideoPresentationPlayer
              config={config}
              onNavigateToTab={onNavigateToTab}
              onOpenTrialModal={onOpenTrialModal}
              onOpenCreatorAdmin={onOpenCreatorAdmin}
              onClose={onClose}
            />
          </div>
        ) : (
          <>
          {/* TAB 2: INTERACTIVE SLIDES DECK */}
          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-7 space-y-5">
            {/* Slide Selection Navigation Tabs */}
            <div className="pb-2 border-b border-slate-800 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
              {slides.map((slide, idx) => {
                const Icon = SLIDE_ICONS[slide.id] || Church;
                const theme = SLIDE_COLORS[slide.id] || SLIDE_COLORS.vision;
                const isActive = idx === currentSlideIndex;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => setCurrentSlideIndex(idx)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-all cursor-pointer ${
                      isActive
                        ? 'bg-amber-500 text-slate-950 font-bold shadow-md shadow-amber-500/20'
                        : 'bg-slate-800/60 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/50'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-slate-950' : theme.color}`} />
                    <span>{slide.badge.split('.')[1]?.trim() || slide.badge}</span>
                  </button>
                );
              })}
            </div>

            {/* Slide Main Content Area */}
            <div className="space-y-5">
              <div className={`p-6 sm:p-7 rounded-3xl bg-linear-to-br ${currentTheme.bgLight} border ${currentTheme.borderLight} relative overflow-hidden shadow-xl`}>
                {/* Ambient Watermark Icon */}
                <div className="absolute right-4 -bottom-6 opacity-5 pointer-events-none text-white">
                  <CurrentIcon className="w-64 h-64" />
                </div>

                <div className="relative z-10 space-y-3.5">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-slate-900/80 text-amber-300 border border-amber-400/30">
                      {currentSlide.badge}
                    </span>
                    <span className="text-xs font-mono text-slate-400">
                      Diapositive {currentSlideIndex + 1} sur {slides.length}
                    </span>
                  </div>

                  <div>
                    <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-white tracking-tight">
                      {currentSlide.title}
                    </h1>
                    <p className="text-sm sm:text-base text-slate-300 mt-1 max-w-3xl leading-relaxed">
                      {currentSlide.subtitle}
                    </p>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-300/90 leading-relaxed bg-slate-900/60 p-4 rounded-2xl border border-slate-800/80">
                    {currentSlide.summary}
                  </p>
                </div>
              </div>

              {/* 4 Highlights Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {currentSlide.highlights.map((h, i) => (
                  <div 
                    key={i} 
                    className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-amber-500/40 transition-all hover:bg-slate-900 flex items-start gap-3.5 group shadow-xs"
                  >
                    <div className="w-9 h-9 rounded-xl bg-amber-500/10 group-hover:bg-amber-500/20 text-amber-400 border border-amber-500/20 flex items-center justify-center shrink-0 transition-colors font-bold text-xs">
                      {i + 1}
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-xs sm:text-sm font-bold text-white group-hover:text-amber-300 transition-colors">
                        {h.title}
                      </h3>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        {h.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Biblical Scripture Quote Banner */}
              {currentSlide.quote && (
                <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-center text-xs text-amber-200/90 italic font-medium">
                  {currentSlide.quote}
                </div>
              )}

              {/* Quick Actions based on module */}
              <div className="pt-2 flex items-center justify-between flex-wrap gap-3 border-t border-slate-800/80">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs text-slate-400">Accès rapide au module :</span>
                  {currentSlide.id === 'members' && onNavigateToTab && (
                    <button
                      type="button"
                      onClick={() => { onClose(); onNavigateToTab('members'); }}
                      className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Users className="w-3.5 h-3.5" />
                      <span>Ouvrir les Membres</span>
                    </button>
                  )}
                  {currentSlide.id === 'treasury' && onNavigateToTab && (
                    <button
                      type="button"
                      onClick={() => { onClose(); onNavigateToTab('contributions'); }}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <HandCoins className="w-3.5 h-3.5" />
                      <span>Ouvrir la Trésorerie</span>
                    </button>
                  )}
                  {currentSlide.id === 'visits' && onOpenVisitsAgenda && (
                    <button
                      type="button"
                      onClick={() => { onClose(); onOpenVisitsAgenda(); }}
                      className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Ouvrir l'Agenda des Visites</span>
                    </button>
                  )}
                  {currentSlide.id === 'storage_exports' && onOpenStorageFolder && (
                    <button
                      type="button"
                      onClick={() => { onClose(); onOpenStorageFolder(); }}
                      className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      <span>Ouvrir le Dossier Stockage</span>
                    </button>
                  )}
                  {currentSlide.id === 'trainings' && onNavigateToTab && (
                    <button
                      type="button"
                      onClick={() => { onClose(); onNavigateToTab('trainings'); }}
                      className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <GraduationCap className="w-3.5 h-3.5" />
                      <span>Ouvrir les Formations</span>
                    </button>
                  )}
                </div>

                <div className="text-xs text-slate-500 hidden sm:block">
                  Flèches du clavier ◀ ▶ pour faire défiler
                </div>
              </div>
            </div>
            </div>

            {/* Footer Navigation Bar */}
            <div className="px-4 sm:px-6 py-3 bg-slate-900 border-t border-slate-800 flex items-center justify-between flex-wrap gap-2 shrink-0">
              <div className="flex items-center gap-2">
                <button
                  id="prev-slide-btn"
                  type="button"
                  onClick={prevSlide}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Précédent</span>
                </button>
                <button
                  id="next-slide-btn"
                  type="button"
                  onClick={nextSlide}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 transition-all shadow-md shadow-amber-500/20 cursor-pointer"
                >
                  <span>{currentSlideIndex === slides.length - 1 ? 'Recommencer' : 'Suivant'}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Dots Indicator */}
              <div className="flex items-center gap-1.5">
                {slides.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setCurrentSlideIndex(i)}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      i === currentSlideIndex ? 'w-6 bg-amber-400' : 'w-2 bg-slate-700 hover:bg-slate-500'
                    }`}
                    title={`Aller à la diapositive ${i + 1}`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  Fermer
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
