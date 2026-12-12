import React, { useState, useEffect, useRef } from 'react';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  Volume2, 
  VolumeX, 
  Maximize, 
  Minimize, 
  Subtitles, 
  Sparkles, 
  Video, 
  FastForward, 
  Rewind, 
  Users, 
  HandCoins, 
  Calendar, 
  ShieldCheck, 
  CheckCircle2, 
  Church, 
  Crown, 
  ExternalLink,
  Mic,
  QrCode,
  FileText,
  Printer,
  Stamp,
  FolderOpen,
  ArrowRight,
  Settings
} from 'lucide-react';
import { ChurchConfig } from '../types';
import videoPosterImg from '../assets/images/ges_video_presentation_poster_1790158994023.jpg';
import { appUpdateService, AppUpdateState } from '../services/appUpdateService';
import {
  getVideoPresentationChapters,
  getLiveDocumentationVersion,
  VideoChapterDefinition,
} from '../data/appDocumentationRegistry';

interface VideoPresentationPlayerProps {
  config?: ChurchConfig;
  onNavigateToTab?: (tab: 'dashboard' | 'members' | 'contributions' | 'trainings' | 'events' | 'report') => void;
  onOpenTrialModal?: () => void;
  onOpenCreatorAdmin?: () => void;
  onClose?: () => void;
}

interface Chapter extends VideoChapterDefinition {
  icon: any;
}

const CHAPTER_ICONS: Record<VideoChapterDefinition['iconKey'], any> = {
  church: Church,
  users: Users,
  coins: HandCoins,
  calendar: Calendar,
  shield: ShieldCheck,
  crown: Crown,
};

const buildChapters = (updateState?: AppUpdateState): Chapter[] =>
  getVideoPresentationChapters(updateState).map((ch) => ({
    ...ch,
    icon: CHAPTER_ICONS[ch.iconKey] || Church,
  }));

const INITIAL_CHAPTERS = buildChapters();
const TOTAL_VIDEO_DURATION = INITIAL_CHAPTERS.reduce((acc, c) => acc + c.duration, 0); // 180 seconds = 3:00

export const VideoPresentationPlayer: React.FC<VideoPresentationPlayerProps> = ({
  config,
  onNavigateToTab,
  onOpenTrialModal,
  onOpenCreatorAdmin,
  onClose,
}) => {
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [showSubtitles, setShowSubtitles] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [customVideoUrl, setCustomVideoUrl] = useState<string>(() => {
    return localStorage.getItem('ges_custom_video_presentation_url') || '';
  });
  const [activeMode, setActiveMode] = useState<'interactive' | 'custom'>(() => {
    return localStorage.getItem('ges_custom_video_presentation_url') ? 'custom' : 'interactive';
  });
  const [isEditingCustomUrl, setIsEditingCustomUrl] = useState<boolean>(false);
  const [tempUrlInput, setTempUrlInput] = useState<string>('');
  const [updateState, setUpdateState] = useState<AppUpdateState>(() => appUpdateService.getState());

  useEffect(() => {
    const onUpdateStatus = (e: Event) => {
      const detail = (e as CustomEvent<AppUpdateState>).detail;
      if (detail) setUpdateState(detail);
    };
    window.addEventListener('ges-app-update-status', onUpdateStatus);
    return () => window.removeEventListener('ges-app-update-status', onUpdateStatus);
  }, []);

  const CHAPTERS = React.useMemo(() => buildChapters(updateState), [updateState]);
  const liveVersion = getLiveDocumentationVersion(updateState);

  const containerRef = useRef<HTMLDivElement>(null);
  const animationFrameRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number | null>(null);

  // Compute current chapter based on currentTime
  let accumulatedTime = 0;
  let activeChapterIndex = 0;
  for (let i = 0; i < CHAPTERS.length; i++) {
    if (currentTime >= accumulatedTime && currentTime < accumulatedTime + CHAPTERS[i].duration) {
      activeChapterIndex = i;
      break;
    }
    accumulatedTime += CHAPTERS[i].duration;
    if (i === CHAPTERS.length - 1 && currentTime >= accumulatedTime) {
      activeChapterIndex = CHAPTERS.length - 1;
    }
  }

  const currentChapter = CHAPTERS[activeChapterIndex];
  const chapterStartTime = CHAPTERS.slice(0, activeChapterIndex).reduce((sum, c) => sum + c.duration, 0);
  const chapterProgressSeconds = Math.max(0, currentTime - chapterStartTime);
  const chapterSubtitlesCount = currentChapter.subtitles.length;
  const currentSubtitleIndex = Math.min(
    chapterSubtitlesCount - 1,
    Math.floor((chapterProgressSeconds / currentChapter.duration) * chapterSubtitlesCount)
  );
  const activeSubtitle = currentChapter.subtitles[currentSubtitleIndex] || currentChapter.subtitle;

  // Audio Speech Synthesis Narration
  const speakChapterNarration = (chapterIndex: number) => {
    if (isMuted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const textToSpeak = CHAPTERS[chapterIndex]?.narration;
      if (!textToSpeak) return;

      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      utterance.lang = 'fr-FR';
      utterance.rate = playbackRate;
      utterance.pitch = 1.0;
      utterance.volume = isMuted ? 0 : 1;

      const voices = window.speechSynthesis.getVoices();
      const frVoice = voices.find(v => v.lang.startsWith('fr') && (v.name.includes('French') || v.name.includes('Thomas') || v.name.includes('Julie') || v.name.includes('Denise')));
      if (frVoice) {
        utterance.voice = frVoice;
      }
      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.warn('Speech synthesis narration error', e);
    }
  };

  const stopNarration = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }
  };

  // Play / Pause loop using requestAnimationFrame
  useEffect(() => {
    if (!isPlaying || activeMode !== 'interactive') {
      stopNarration();
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      lastTimeRef.current = null;
      return;
    }

    // Trigger voice narration for the current chapter
    speakChapterNarration(activeChapterIndex);

    let prevSec = Math.floor(currentTime);

    const step = (timestamp: number) => {
      if (!lastTimeRef.current) lastTimeRef.current = timestamp;
      const delta = (timestamp - lastTimeRef.current) / 1000;
      lastTimeRef.current = timestamp;

      setCurrentTime((prev) => {
        const next = prev + delta * playbackRate;
        if (next >= TOTAL_VIDEO_DURATION) {
          setIsPlaying(false);
          stopNarration();
          return TOTAL_VIDEO_DURATION;
        }

        // Check if entered a new chapter
        const prevChapterIdx = CHAPTERS.findIndex((c, idx) => {
          const cStart = CHAPTERS.slice(0, idx).reduce((acc, item) => acc + item.duration, 0);
          return prev >= cStart && prev < cStart + c.duration;
        });
        const nextChapterIdx = CHAPTERS.findIndex((c, idx) => {
          const cStart = CHAPTERS.slice(0, idx).reduce((acc, item) => acc + item.duration, 0);
          return next >= cStart && next < cStart + c.duration;
        });

        if (nextChapterIdx !== prevChapterIdx && nextChapterIdx !== -1) {
          speakChapterNarration(nextChapterIdx);
        }

        return next;
      });

      animationFrameRef.current = requestAnimationFrame(step);
    };

    animationFrameRef.current = requestAnimationFrame(step);

    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      stopNarration();
    };
  }, [isPlaying, playbackRate, isMuted, activeMode]);

  // Clean up speech synthesis when unmounted
  useEffect(() => {
    return () => {
      stopNarration();
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, []);

  const togglePlay = () => {
    if (currentTime >= TOTAL_VIDEO_DURATION) {
      setCurrentTime(0);
      setIsPlaying(true);
      return;
    }
    setIsPlaying(!isPlaying);
  };

  const handleSeek = (newTime: number) => {
    const clamped = Math.max(0, Math.min(TOTAL_VIDEO_DURATION, newTime));
    setCurrentTime(clamped);
    if (isPlaying) {
      // Find chapter and speak
      let acc = 0;
      for (let i = 0; i < CHAPTERS.length; i++) {
        if (clamped >= acc && clamped < acc + CHAPTERS[i].duration) {
          speakChapterNarration(i);
          break;
        }
        acc += CHAPTERS[i].duration;
      }
    }
  };

  const jumpChapter = (index: number) => {
    const targetStart = CHAPTERS.slice(0, index).reduce((acc, c) => acc + c.duration, 0);
    handleSeek(targetStart);
  };

  const formatSeconds = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  // Detect YouTube video embed ID
  const getYouTubeEmbedUrl = (url: string): string | null => {
    try {
      const trimmed = url.trim();
      if (!trimmed) return null;
      const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
      const match = trimmed.match(regExp);
      if (match && match[2].length === 11) {
        return `https://www.youtube.com/embed/${match[2]}?autoplay=1&rel=0&modestbranding=1`;
      }
      // If direct embed URL
      if (trimmed.includes('youtube.com/embed/')) {
        return trimmed;
      }
      return null;
    } catch {
      return null;
    }
  };

  const handleSaveCustomUrl = () => {
    const trimmed = tempUrlInput.trim();
    setCustomVideoUrl(trimmed);
    localStorage.setItem('ges_custom_video_presentation_url', trimmed);
    setIsEditingCustomUrl(false);
    if (trimmed) {
      setActiveMode('custom');
    }
  };

  const youtubeEmbedUrl = getYouTubeEmbedUrl(customVideoUrl);

  return (
    <div className="flex flex-col h-full w-full bg-slate-950 text-slate-100 select-none">
      
      {/* Top Video Header & Mode Tabs */}
      <div className="px-4 sm:px-6 py-3 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-red-600/20 text-red-500 border border-red-500/30 flex items-center justify-center">
            <Video className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                Présentation Vidéo Officielle
                <span className="px-2 py-0.5 rounded-full bg-red-500/20 text-red-300 text-[10px] font-bold border border-red-500/30">
                  v{liveVersion} • Démo Vocale
                </span>
              </h2>
            </div>
            <p className="text-[11px] text-slate-400">
              Découvrez toutes les fonctionnalités v{liveVersion} de GES-E-PRO en 3 minutes (Prince Abel)
            </p>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="flex items-center gap-2">
          <div className="bg-slate-800 p-1 rounded-xl border border-slate-700 flex items-center text-xs">
            <button
              type="button"
              onClick={() => setActiveMode('interactive')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeMode === 'interactive'
                  ? 'bg-amber-500 text-slate-950 shadow-xs'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Vidéo Interactive Intégrée</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveMode('custom')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeMode === 'custom'
                  ? 'bg-amber-500 text-slate-950 shadow-xs'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Lien YouTube / Web</span>
            </button>
          </div>

          {activeMode === 'custom' && (
            <button
              type="button"
              onClick={() => {
                setTempUrlInput(customVideoUrl);
                setIsEditingCustomUrl(true);
              }}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 cursor-pointer text-xs"
              title="Modifier le lien vidéo"
            >
              <Settings className="w-4 h-4 text-amber-400" />
            </button>
          )}
        </div>
      </div>

      {/* Edit custom video modal / popover banner */}
      {isEditingCustomUrl && (
        <div className="px-6 py-3 bg-slate-900/90 border-b border-amber-500/30 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 flex-1">
            <span className="text-amber-400 font-bold whitespace-nowrap">URL Vidéo (YouTube / MP4) :</span>
            <input
              type="text"
              value={tempUrlInput}
              onChange={(e) => setTempUrlInput(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=... ou https://monsite.com/demo.mp4"
              className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSaveCustomUrl}
              className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg cursor-pointer"
            >
              Enregistrer
            </button>
            <button
              type="button"
              onClick={() => setIsEditingCustomUrl(false)}
              className="px-3 py-1.5 bg-slate-800 text-slate-300 hover:text-white rounded-lg cursor-pointer"
            >
              Annuler
            </button>
          </div>
        </div>
      )}

      {/* Main Video Frame & Player Area */}
      <div 
        ref={containerRef}
        className="relative flex-1 flex flex-col items-center justify-center bg-black overflow-hidden group min-h-[380px]"
      >
        {/* MODE 1: CUSTOM YOUTUBE / EXTERNAL VIDEO EMBED */}
        {activeMode === 'custom' ? (
          <div className="w-full h-full flex flex-col items-center justify-center relative">
            {customVideoUrl && youtubeEmbedUrl ? (
              <iframe
                src={youtubeEmbedUrl}
                title="Présentation Vidéo GES-E-PRO"
                className="w-full h-full min-h-[400px] border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            ) : customVideoUrl && customVideoUrl.endsWith('.mp4') ? (
              <video
                src={customVideoUrl}
                controls
                autoPlay
                className="w-full h-full max-h-[500px] object-contain"
              >
                Votre navigateur ne prend pas en charge la balise vidéo.
              </video>
            ) : (
              <div className="text-center p-8 max-w-md space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center mx-auto">
                  <Video className="w-8 h-8" />
                </div>
                <h3 className="text-base font-bold text-white">Insérez le lien de votre vidéo de présentation</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Vous pouvez intégrer une vidéo YouTube officielle de votre église ou hébergée sur votre serveur (format MP4).
                </p>
                <button
                  type="button"
                  onClick={() => setIsEditingCustomUrl(true)}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs inline-flex items-center gap-2 cursor-pointer shadow-lg"
                >
                  <Settings className="w-4 h-4" />
                  <span>Configurer le lien vidéo maintenant</span>
                </button>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveMode('interactive')}
                    className="text-xs text-amber-400 hover:underline cursor-pointer"
                  >
                    Ou regarder la Démo Animée & Vocale intégrée (hors-ligne) →
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* MODE 2: HIGH DEFINITION INTERACTIVE ANIMATED VIDEO SHOWCASE WITH SYNCHRONIZED VOICE & SCREENCASTS */
          <div 
            onClick={togglePlay}
            className="w-full h-full flex flex-col items-center justify-between relative cursor-pointer p-4 sm:p-6 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950"
            style={{
              backgroundImage: !isPlaying && currentTime === 0 ? `linear-gradient(rgba(15, 23, 42, 0.75), rgba(15, 23, 42, 0.88)), url(${videoPosterImg})` : undefined,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          >
            {/* Top Bar of the Video Display */}
            <div className="w-full flex items-center justify-between z-10">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/80 backdrop-blur-md border border-slate-800 text-xs">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse"></span>
                <span className="font-mono text-red-400 font-bold uppercase tracking-wider text-[10px]">LIVE DEMO</span>
                <span className="text-slate-500">•</span>
                <span className="font-bold text-amber-400">Chapitre {currentChapter.number}/{CHAPTERS.length} :</span>
                <span className="text-slate-200 font-semibold">{currentChapter.badge}</span>
              </div>

              <div className="flex items-center gap-2">
                <div className="px-2.5 py-1 rounded-lg bg-slate-900/80 backdrop-blur-md border border-slate-800 text-xs font-mono text-slate-300">
                  {formatSeconds(currentTime)} / {formatSeconds(TOTAL_VIDEO_DURATION)}
                </div>
              </div>
            </div>

            {/* Central Animated Scene / Screencast Display */}
            <div className="w-full max-w-4xl my-auto py-2 z-10 flex flex-col items-center justify-center">
              
              {/* Scene Content Based on Current Chapter */}
              <div className="w-full bg-slate-900/90 backdrop-blur-md border border-slate-800 rounded-2xl p-4 sm:p-6 shadow-2xl relative overflow-hidden">
                {/* Background ambient glow */}
                <div className="absolute -right-20 -top-20 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"></div>
                <div className="absolute -left-20 -bottom-20 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl pointer-events-none"></div>

                {/* Chapter Title Badge */}
                <div className="flex items-center justify-between mb-4 border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center font-bold">
                      <currentChapter.icon className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-400">
                        {currentChapter.badge}
                      </span>
                      <h3 className="text-base sm:text-lg font-bold text-white">
                        {currentChapter.title}
                      </h3>
                    </div>
                  </div>
                  <div className="text-right hidden sm:block">
                    <span className="text-[11px] text-slate-400">
                      {config?.churchName || 'Église Évangélique & Missionnaire'}
                    </span>
                    <div className="text-[10px] font-bold text-amber-300">
                      Concepteur : Prince Abel (+225 07 47 15 82 45)
                    </div>
                  </div>
                </div>

                {/* SCENE 1: VISION & ARCHITECTURE */}
                {currentChapter.id === 'chap-intro' && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 animate-in fade-in zoom-in-95 duration-500">
                    <div className="p-3.5 rounded-xl bg-slate-800/80 border border-slate-700/60 flex flex-col justify-between">
                      <div>
                        <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center mb-2 font-bold text-xs">
                          100%
                        </div>
                        <div className="text-xs font-bold text-white mb-1">Totalement Hors-Ligne</div>
                        <p className="text-[11px] text-slate-400">
                          Fonctionne partout, sans connexion Internet requise le dimanche matin.
                        </p>
                      </div>
                      <div className="mt-3 pt-2 border-t border-slate-700/50 flex items-center gap-1.5 text-[10px] text-emerald-400">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Autonomie complète</span>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-800/80 border border-slate-700/60 flex flex-col justify-between">
                      <div>
                        <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center mb-2 font-bold text-xs">
                          35€
                        </div>
                        <div className="text-xs font-bold text-white mb-1">Zéro Abonnement Récurrent</div>
                        <p className="text-[11px] text-slate-400">
                          90 jours d'essai gratuit, puis paiement unique à vie. Aucun frais caché.
                        </p>
                      </div>
                      <div className="mt-3 pt-2 border-t border-slate-700/50 flex items-center gap-1.5 text-[10px] text-amber-400">
                        <Crown className="w-3.5 h-3.5" />
                        <span>Licence permanente</span>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-800/80 border border-slate-700/60 flex flex-col justify-between">
                      <div>
                        <div className="w-8 h-8 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center mb-2 font-bold text-xs">
                          RBAC
                        </div>
                        <div className="text-xs font-bold text-white mb-1">Sécurité Multi-Rôles</div>
                        <p className="text-[11px] text-slate-400">
                          Accès cloisonnés : Pasteur Fondateur, Pasteur Local, Trésorier, Secrétaire.
                        </p>
                      </div>
                      <div className="mt-3 pt-2 border-t border-slate-700/50 flex items-center gap-1.5 text-[10px] text-blue-400">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Secrets protégés</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* SCENE 2: MEMBERS, AGE GROUPS & NEIGHBORHOODS */}
                {currentChapter.id === 'chap-members' && (
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 animate-in fade-in zoom-in-95 duration-500">
                    <div className="md:col-span-7 space-y-3">
                      <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700">
                        <div className="flex items-center gap-2 text-xs font-bold text-amber-400 mb-1.5">
                          <Mic className="w-4 h-4 text-rose-400 animate-pulse" />
                          <span>Dictée Vocale & Classement Âge / Sexe Automatique</span>
                        </div>
                        <p className="text-[11px] text-slate-300 leading-relaxed italic bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
                          « Sœur Awa Koné, 29 ans, quartier Angré 8e Tranche → Tranche : Jeune • Département : Jeunesse / Femmes »
                        </p>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-center text-xs">
                        <div className="p-2 rounded-lg bg-slate-800/50 border border-slate-700">
                          <span className="text-[10px] text-slate-400 block">Tranche d'Âge</span>
                          <strong className="text-sky-300 text-xs">Enfant → Aîné</strong>
                        </div>
                        <div className="p-2 rounded-lg bg-slate-800/50 border border-slate-700">
                          <span className="text-[10px] text-slate-400 block">Département Auto</span>
                          <strong className="text-emerald-400 text-xs">Jeunesse / Femmes</strong>
                        </div>
                        <div className="p-2 rounded-lg bg-slate-800/50 border border-slate-700">
                          <span className="text-[10px] text-slate-400 block">Noyau Quartier</span>
                          <strong className="text-amber-400 text-xs">Cellule Ciblée</strong>
                        </div>
                      </div>
                    </div>

                    <div className="md:col-span-5 flex flex-col items-center justify-center p-3 rounded-xl bg-gradient-to-b from-slate-800 to-slate-900 border border-amber-500/30">
                      <div className="w-full bg-amber-500 text-slate-950 font-bold text-[9px] px-2 py-0.5 rounded-t text-center uppercase tracking-wider">
                        Carte Officielle & Baptême QR
                      </div>
                      <div className="p-2.5 w-full flex items-center justify-between gap-2 bg-slate-950/80 rounded-b">
                        <div className="text-left">
                          <div className="text-[11px] font-extrabold text-white">KOUASSI JEAN-BAPTISTE</div>
                          <div className="text-[9px] text-amber-300 font-mono">MATRICULE : MBR-2026-0042</div>
                          <div className="text-[8px] text-slate-400">Adulte • Grille Sainte Cène 12M</div>
                        </div>
                        <div className="w-12 h-12 bg-white rounded p-1 flex items-center justify-center shrink-0">
                          <QrCode className="w-10 h-10 text-slate-950" />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* SCENE 3: TREASURY, STAMPS & ASSETS */}
                {currentChapter.id === 'chap-treasury' && (
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 animate-in fade-in zoom-in-95 duration-500">
                    <div className="md:col-span-6 space-y-3">
                      <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700">
                        <span className="text-[10px] text-slate-400 uppercase font-semibold">Solde de Trésorerie Actuel</span>
                        <div className="text-2xl font-black text-emerald-400 font-mono">
                          + 3 850 000 <span className="text-sm text-emerald-300 font-normal">FCFA</span>
                        </div>
                        <div className="flex items-center gap-3 mt-2 text-[10px] text-slate-300">
                          <span>Dîmes : <strong className="text-emerald-300">2 400 000</strong></span>
                          <span>Offrandes : <strong className="text-amber-300">950 000</strong></span>
                          <span>Dépenses : <strong className="text-rose-400">- 500 000</strong></span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 text-xs">
                        <div className="flex-1 p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-center font-bold">
                          ✓ Signature Membre Réutilisée
                        </div>
                        <div className="flex-1 p-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 text-center font-bold">
                          ✓ Biens & Prêts Signés
                        </div>
                      </div>
                    </div>

                    <div className="md:col-span-6 p-3 rounded-xl bg-slate-800/80 border border-slate-700 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between text-xs font-bold text-white pb-2 border-b border-slate-700">
                          <span>Reçu Officiel • TRÉSORERIE GÉNÉRALE</span>
                          <span className="text-amber-400 font-mono text-[10px]">N° REC-2026-089</span>
                        </div>
                        <div className="py-2 space-y-1 text-[11px] text-slate-300">
                          <div>Fidèle : <strong>Sœur Marie-Claire N'DRI</strong></div>
                          <div>Motif : <strong>Dîme pastorale du mois & Action de grâce</strong></div>
                          <div>Montant : <strong className="text-emerald-400 font-mono">150 000 FCFA</strong></div>
                        </div>
                      </div>
                      <div className="pt-2 border-t border-slate-700 flex items-center justify-between text-[10px] text-slate-400">
                        <div className="flex items-center gap-1 text-amber-400">
                          <Stamp className="w-3.5 h-3.5" />
                          <span>Tampon Trésorerie + Nom d'Église</span>
                        </div>
                        <span className="text-emerald-400 font-bold">Séparé du Pasteur</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* SCENE 4: PASTORAL VISITS & SOULS */}
                {currentChapter.id === 'chap-visits' && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 animate-in fade-in zoom-in-95 duration-500">
                    <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700">
                      <div className="flex items-center gap-2 text-xs font-bold text-rose-400 mb-2">
                        <Calendar className="w-4 h-4" />
                        <span>Agenda des Visites</span>
                      </div>
                      <div className="space-y-1.5 text-[11px]">
                        <div className="p-1.5 rounded bg-slate-900 border border-slate-800 text-slate-200">
                          <span className="text-[9px] text-amber-400 font-bold block">Aujourd'hui 15h30</span>
                          Famille Gnahoré (Visite de réconfort)
                        </div>
                        <div className="p-1.5 rounded bg-slate-900 border border-slate-800 text-slate-200">
                          <span className="text-[9px] text-blue-400 font-bold block">Demain 10h00</span>
                          Hôpital Militaire (Prière de guérison)
                        </div>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700">
                      <div className="flex items-center gap-2 text-xs font-bold text-amber-400 mb-2">
                        <Sparkles className="w-4 h-4" />
                        <span>Requêtes d'Intercession</span>
                      </div>
                      <p className="text-[11px] text-slate-300 leading-relaxed italic bg-slate-900 p-2 rounded border border-slate-800">
                        Notes pastorales cryptées et confidentielles pour l'équipe des pasteurs et intercesseurs.
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700">
                      <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 mb-2">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Croissance Spirituelle</span>
                      </div>
                      <div className="space-y-1 text-[11px] text-slate-300">
                        <div>• Baptême du Saint-Esprit</div>
                        <div>• Écoles du Dimanche & Jeunesse</div>
                        <div>• Formation des Nouveaux Disciples</div>
                      </div>
                    </div>
                  </div>
                )}

                {/* SCENE 5: OFFLINE & MULTI-CHURCH */}
                {currentChapter.id === 'chap-storage' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in zoom-in-95 duration-500">
                    <div className="p-3.5 rounded-xl bg-slate-800/80 border border-slate-700 space-y-2.5">
                      <div className="flex items-center gap-2 text-xs font-bold text-indigo-400">
                        <FolderOpen className="w-4 h-4" />
                        <span>Dossier de Stockage & Sauvegardes Sécurisées</span>
                      </div>
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        Exportez toute la base de données en un clic sur votre ordinateur ou clé USB sous forme d'archive sécurisée (.json ou .xlsx).
                      </p>
                      <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 font-mono text-[10px] text-emerald-400">
                        ges_backup_eglise_2026-09-23.json (1.4 Mo) - Crypté
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-800/80 border border-slate-700 space-y-2.5">
                      <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
                        <Church className="w-4 h-4" />
                        <span>Fédération & Multi-Églises</span>
                      </div>
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        Passez d'une église annexe à une autre instantanément sans déconnexion. Idéal pour les pasteurs de district et superviseurs régionaux.
                      </p>
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-300">
                        <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">Siège Central</span>
                        <span className="px-2 py-0.5 rounded bg-slate-700 text-slate-300">Annexe Cocody</span>
                        <span className="px-2 py-0.5 rounded bg-slate-700 text-slate-300">Mission Bouaké</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* SCENE 6: LICENSE & CREATOR */}
                {currentChapter.id === 'chap-license' && (
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 animate-in fade-in zoom-in-95 duration-500">
                    <div className="md:col-span-7 p-3.5 rounded-xl bg-slate-800/80 border border-amber-500/40 space-y-2.5">
                      <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                        <Crown className="w-4 h-4 text-amber-400" />
                        <span>Licences Essai / Perpétuelle & Contrôle des Comptes</span>
                      </div>
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        90 jours d'essai gratuit. Licence permanente à vie pour <strong className="text-amber-400">35 euros (23 000 FCFA)</strong>. Suivez tous les comptes actifs, changez ou retirez une licence et supprimez un compte à distance.
                      </p>
                      <div className="p-2.5 rounded-lg bg-slate-900 border border-amber-500/30 text-xs space-y-1 text-slate-200">
                        <div><strong>Orange Money :</strong> <span className="font-mono text-amber-400 font-bold">+225 07 47 15 82 45</span></div>
                        <div><strong>Carte de crédit :</strong> <span className="font-mono text-slate-300">4312 5900 6025 7248</span></div>
                      </div>
                    </div>

                    <div className="md:col-span-5 p-3.5 rounded-xl bg-gradient-to-br from-amber-950/40 to-slate-900 border border-amber-500/30 flex flex-col justify-between text-center">
                      <div>
                        <span className="text-[10px] text-amber-400 font-bold uppercase tracking-wider block">Concepteur & Développeur</span>
                        <div className="text-sm font-black text-white mt-1">PRINCE ABEL</div>
                        <div className="text-[10px] text-slate-400 mt-1">Assistance Technique & Génération de Clés</div>
                      </div>
                      <div className="mt-3 flex items-center justify-center gap-2">
                        {onOpenCreatorAdmin && (
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); onOpenCreatorAdmin(); }}
                            className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer shadow-md"
                          >
                            Espace Concepteur
                          </button>
                        )}
                        {onOpenTrialModal && (
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); onOpenTrialModal(); }}
                            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs cursor-pointer border border-slate-700"
                          >
                            Activer Licence
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}

              </div>

              {/* Subtitles Bar (Closed Captions) */}
              {showSubtitles && (
                <div className="mt-3 px-4 py-2 rounded-xl bg-slate-950/90 border border-slate-800 text-center max-w-2xl shadow-xl animate-in fade-in">
                  <p className="text-xs sm:text-sm font-medium text-amber-200 leading-snug">
                    {activeSubtitle}
                  </p>
                </div>
              )}

            </div>

            {/* Big Play / Pause Overlay Icon when paused */}
            {!isPlaying && (
              <div className="absolute inset-0 flex items-center justify-center z-20 bg-slate-950/40 backdrop-blur-[2px]">
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); togglePlay(); }}
                  className="w-18 h-18 rounded-full bg-amber-500 hover:bg-amber-400 text-slate-950 flex items-center justify-center shadow-2xl shadow-amber-500/40 hover:scale-110 active:scale-95 transition-all cursor-pointer group"
                  title="Lancer la lecture"
                >
                  <Play className="w-8 h-8 ml-1 fill-current stroke-[2.5]" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Video Control Scrub Bar (interactive mode only) */}
        {activeMode === 'interactive' && (
          <div 
            onClick={(e) => e.stopPropagation()}
            className="w-full bg-slate-900 border-t border-slate-800 px-4 py-3 z-30 flex flex-col gap-2"
          >
            {/* Timeline Scrub Slider */}
            <div className="relative w-full flex items-center group/scrub">
              <input
                type="range"
                min={0}
                max={TOTAL_VIDEO_DURATION}
                step={0.1}
                value={currentTime}
                onChange={(e) => handleSeek(parseFloat(e.target.value))}
                className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500 hover:h-2.5 transition-all"
              />

              {/* Chapter markers on scrubber */}
              <div className="absolute inset-0 pointer-events-none flex justify-between px-0.5">
                {CHAPTERS.map((c, i) => {
                  const percent = (CHAPTERS.slice(0, i).reduce((sum, item) => sum + item.duration, 0) / TOTAL_VIDEO_DURATION) * 100;
                  return (
                    <div
                      key={c.id}
                      style={{ left: `${percent}%` }}
                      className="absolute top-0 bottom-0 w-0.5 bg-slate-600/70"
                      title={c.title}
                    />
                  );
                })}
              </div>
            </div>

            {/* Bottom Controls Row */}
            <div className="flex items-center justify-between flex-wrap gap-2 text-xs">
              
              {/* Left: Play/Pause, Rewind, Fast Forward, Time */}
              <div className="flex items-center gap-2 sm:gap-3">
                <button
                  type="button"
                  onClick={togglePlay}
                  className="p-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold transition-all cursor-pointer shadow-xs"
                  title={isPlaying ? "Mettre en pause (Espace)" : "Lire la vidéo"}
                >
                  {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
                </button>

                <button
                  type="button"
                  onClick={() => handleSeek(currentTime - 10)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                  title="Reculer de 10 secondes"
                >
                  <Rewind className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => handleSeek(currentTime + 10)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                  title="Avancer de 10 secondes"
                >
                  <FastForward className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => handleSeek(0)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                  title="Recommencer depuis le début"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>

                <div className="font-mono text-xs text-slate-400">
                  <span className="text-white font-bold">{formatSeconds(currentTime)}</span>
                  <span> / {formatSeconds(TOTAL_VIDEO_DURATION)}</span>
                </div>
              </div>

              {/* Center: Chapter Quick Selector */}
              <div className="hidden lg:flex items-center gap-1">
                {CHAPTERS.map((ch, idx) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => jumpChapter(idx)}
                    className={`px-2 py-1 rounded-md text-[10px] font-bold transition-all cursor-pointer ${
                      idx === activeChapterIndex
                        ? 'bg-amber-500 text-slate-950 shadow-xs'
                        : 'bg-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    Ch.{ch.number}
                  </button>
                ))}
              </div>

              {/* Right: Subtitles, Mute Narration, Speed, Fullscreen */}
              <div className="flex items-center gap-1.5 sm:gap-2">
                {/* Voice Narration Audio Mute */}
                <button
                  type="button"
                  onClick={() => setIsMuted(!isMuted)}
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                    isMuted ? 'text-red-400 bg-red-950/40 border border-red-500/30' : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
                  title={isMuted ? "Activer la voix-off française" : "Couper la voix-off"}
                >
                  {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>

                {/* Subtitles CC Toggle */}
                <button
                  type="button"
                  onClick={() => setShowSubtitles(!showSubtitles)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer ${
                    showSubtitles
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                      : 'text-slate-400 border-slate-700 hover:text-white'
                  }`}
                  title="Activer ou masquer les sous-titres (CC)"
                >
                  CC
                </button>

                {/* Playback Rate */}
                <button
                  type="button"
                  onClick={() => {
                    const nextRate = playbackRate === 1 ? 1.25 : playbackRate === 1.25 ? 1.5 : 1;
                    setPlaybackRate(nextRate);
                  }}
                  className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-[10px] font-mono font-bold cursor-pointer border border-slate-700"
                  title="Changer la vitesse de lecture"
                >
                  {playbackRate}x
                </button>

                {/* Fullscreen */}
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                  title="Plein écran"
                >
                  {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
                </button>
              </div>

            </div>
          </div>
        )}
      </div>

      {/* Chapter Selection Grid below video */}
      <div className="px-4 sm:px-6 py-3 bg-slate-900/70 border-t border-slate-800 shrink-0">
        <div className="text-[11px] font-bold text-slate-400 mb-2 flex items-center justify-between">
          <span>Chapitres de la démonstration vidéo (cliquez pour sauter directement au sujet) :</span>
          <span className="text-amber-400 text-[10px]">Durée totale : 3 min</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
          {CHAPTERS.map((chap, i) => (
            <button
              key={chap.id}
              type="button"
              onClick={() => {
                setActiveMode('interactive');
                jumpChapter(i);
                setIsPlaying(true);
              }}
              className={`p-2 rounded-xl text-left transition-all cursor-pointer border flex flex-col justify-between ${
                i === activeChapterIndex && activeMode === 'interactive'
                  ? 'bg-amber-500/20 border-amber-500/50 text-white shadow-xs'
                  : 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-[9px] font-mono text-amber-400 font-bold">0{chap.number}</span>
                <chap.icon className="w-3.5 h-3.5 text-slate-400" />
              </div>
              <div className="text-[10px] font-bold truncate leading-tight">
                {chap.badge}
              </div>
            </button>
          ))}
        </div>
      </div>

    </div>
  );
};
