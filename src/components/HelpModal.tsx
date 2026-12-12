import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  HelpCircle,
  Search,
  Users,
  HandCoins,
  Calendar,
  ShieldCheck,
  FolderOpen,
  ChevronRight,
  CheckCircle2,
  Sparkles,
  Presentation,
  Church,
  MessageSquare,
  Video,
  Play,
  Stamp,
  MapPin,
  RefreshCw,
  Clock,
} from 'lucide-react';
import { ChurchConfig } from '../types';
import { appUpdateService, AppUpdateState } from '../services/appUpdateService';
import {
  APP_RELEASE_HISTORY,
  getDynamicHelpTopics,
  getLiveDocumentationVersion,
  HelpTopicDefinition,
} from '../data/appDocumentationRegistry';

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
  config?: ChurchConfig;
  onOpenPresentation?: () => void;
  onOpenUpdatesModal?: () => void;
}

const TOPIC_ICONS: Record<HelpTopicDefinition['iconKey'], any> = {
  sparkles: Sparkles,
  church: Church,
  stamp: Stamp,
  users: Users,
  map: MapPin,
  coins: HandCoins,
  calendar: Calendar,
  folder: FolderOpen,
  shield: ShieldCheck,
  help: HelpCircle,
};

export const HelpModal: React.FC<HelpModalProps> = ({
  isOpen,
  onClose,
  config,
  onOpenPresentation,
  onOpenUpdatesModal,
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedTopicId, setSelectedTopicId] = useState<string>('whats-new');
  const [activeSection, setActiveSection] = useState<'guide' | 'changelog'>('guide');
  const [updateState, setUpdateState] = useState<AppUpdateState>(() => appUpdateService.getState());

  useEffect(() => {
    if (!isOpen) return;
    setUpdateState(appUpdateService.getState());

    const handleUpdateStatus = (e: Event) => {
      const detail = (e as CustomEvent<AppUpdateState>).detail;
      if (detail) setUpdateState(detail);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('ges-app-update-status', handleUpdateStatus);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('ges-app-update-status', handleUpdateStatus);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const liveVersion = getLiveDocumentationVersion(updateState);
  const topics = useMemo(() => getDynamicHelpTopics(updateState, config), [updateState, config]);

  if (!isOpen) return null;

  const filteredTopics = topics.filter((t) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      t.title.toLowerCase().includes(q) ||
      t.summary.toLowerCase().includes(q) ||
      t.badge.toLowerCase().includes(q) ||
      t.steps?.some((s) => s.toLowerCase().includes(q)) ||
      t.tips?.some((tip) => tip.toLowerCase().includes(q)) ||
      t.qa?.some((qa) => qa.q.toLowerCase().includes(q) || qa.a.toLowerCase().includes(q))
    );
  });

  const selectedTopic =
    topics.find((t) => t.id === selectedTopicId) || filteredTopics[0] || topics[0];
  const SelectedIcon = TOPIC_ICONS[selectedTopic.iconKey] || HelpCircle;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto animate-in fade-in"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-4xl max-h-[92vh] my-auto flex flex-col overflow-hidden text-slate-900 dark:text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 bg-slate-900 text-white flex items-center justify-between flex-wrap gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center shrink-0">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-bold text-white">
                  Aide & Documentation Officielle
                </h2>
                <span className="text-[11px] bg-amber-500 text-slate-950 font-extrabold px-2.5 py-0.5 rounded-full">
                  v{liveVersion} PRO
                </span>
                <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-semibold px-2 py-0.5 rounded-full">
                  Synchronisé automatiquement
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Guide pratique, nouveautés des mises à jour et présentation complète de GES-E-PRO
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              id="close-help-modal-btn"
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              title="Fermer l'aide"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Sub-navigation bar inside Help: Guide | Historique des Versions | Présentation Officielle */}
        <div className="px-4 sm:px-6 py-2.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between flex-wrap gap-2 shrink-0">
          <div className="flex items-center gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs">
            <button
              type="button"
              onClick={() => setActiveSection('guide')}
              className={`px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                activeSection === 'guide'
                  ? 'bg-amber-500 text-slate-950 shadow-xs'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Guide & Thématiques</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('changelog')}
              className={`px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                activeSection === 'changelog'
                  ? 'bg-amber-500 text-slate-950 shadow-xs'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Évolutions v{liveVersion}</span>
            </button>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {onOpenUpdatesModal && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenUpdatesModal();
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer border ${
                  updateState.updateAvailable
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-400 animate-pulse'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                }`}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>
                  {updateState.updateAvailable ? 'Mettre à jour maintenant' : 'Vérifier mises à jour'}
                </span>
              </button>
            )}

            {onOpenPresentation && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPresentation();
                }}
                className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                title="Ouvrir la présentation complète (Diaporama, Vidéo, Word, PDF, PPTX)"
              >
                <Presentation className="w-3.5 h-3.5" />
                <span>Présentation & Démo Vidéo</span>
              </button>
            )}
          </div>
        </div>

        {/* Presentation Banner inside Help */}
        {activeSection === 'guide' && onOpenPresentation && (
          <div className="px-4 sm:px-6 py-2.5 bg-linear-to-r from-amber-50 via-orange-50 to-rose-50 dark:from-amber-950/35 dark:via-slate-900 dark:to-rose-950/30 border-b border-amber-200/70 dark:border-amber-800/40 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 flex items-center justify-center font-bold shrink-0">
                <Video className="w-4 h-4" />
              </div>
              <div className="text-xs">
                <span className="font-bold text-slate-900 dark:text-amber-200 block sm:inline">
                  Présentation Officielle v{liveVersion} & Démo Vidéo
                </span>
                <span className="text-slate-600 dark:text-slate-300 sm:ml-1.5 text-[11px] block sm:inline">
                  • Diaporama actualisé, voix-off française et export Word / PDF / PowerPoint
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenPresentation();
              }}
              className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all shadow-xs shrink-0 active:scale-95"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Ouvrir la Présentation</span>
            </button>
          </div>
        )}

        {activeSection === 'changelog' ? (
          /* CHANGELOG / RELEASE HISTORY VIEW */
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-slate-50 dark:bg-slate-900">
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 flex items-center justify-between flex-wrap gap-3">
              <div className="space-y-0.5 text-xs">
                <div className="font-bold text-emerald-950 dark:text-emerald-200 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Documentation automatiquement reliée à la version active</span>
                </div>
                <p className="text-emerald-800 dark:text-emerald-300/90">
                  Version installée : <strong>v{updateState.currentVersion}</strong> • Version serveur :{' '}
                  <strong>v{updateState.latestVersion}</strong>
                </p>
              </div>
              {onOpenUpdatesModal && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenUpdatesModal();
                  }}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Gérer la mise à jour</span>
                </button>
              )}
            </div>

            <div className="space-y-4">
              {APP_RELEASE_HISTORY.map((release) => (
                <div
                  key={release.version}
                  className={`p-5 rounded-2xl border bg-white dark:bg-slate-950 space-y-3 ${
                    release.isCurrent
                      ? 'border-amber-400 dark:border-amber-500/60 shadow-sm'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${
                          release.isCurrent
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        v{release.version} PRO
                      </span>
                      <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                        {release.title}
                      </h3>
                    </div>
                    <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {release.releaseDate}
                    </span>
                  </div>

                  <ul className="space-y-2">
                    {release.highlights.map((item, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-900/70 p-3 rounded-xl border border-slate-100 dark:border-slate-800"
                      >
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        ) : (
          /* GUIDE & TOPICS VIEW */
          <>
            {/* Search Bar */}
            <div className="px-4 sm:px-6 py-3 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 shrink-0">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Rechercher dans l'aide : tampon, signature, tranche d'âge, quartier, cellule, licence, mise à jour..."
                  className="w-full pl-10 pr-16 py-2 bg-white dark:bg-slate-900 rounded-xl border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    Effacer
                  </button>
                )}
              </div>
            </div>

            {/* Content Body: Sidebar + Main Topic Content */}
            <div className="flex-1 flex flex-col md:flex-row overflow-y-auto md:overflow-hidden min-h-0">
              {/* Sidebar topics list */}
              <div className="w-full md:w-72 bg-slate-50/80 dark:bg-slate-950/50 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 p-3 md:overflow-y-auto md:min-h-0 space-y-1 shrink-0">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 py-1 block">
                  Thématiques ({filteredTopics.length})
                </span>
                {filteredTopics.map((topic) => {
                  const TIcon = TOPIC_ICONS[topic.iconKey] || HelpCircle;
                  const isSelected = topic.id === selectedTopic.id;
                  return (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => setSelectedTopicId(topic.id)}
                      className={`w-full text-left px-3 py-2 rounded-xl text-xs flex items-center gap-2.5 transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/80'
                      }`}
                    >
                      <TIcon
                        className={`w-4 h-4 shrink-0 ${
                          isSelected ? 'text-slate-950' : 'text-amber-600 dark:text-amber-400'
                        }`}
                      />
                      <span className="truncate flex-1">{topic.title}</span>
                      <ChevronRight
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isSelected ? 'text-slate-950' : 'text-slate-400'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              {/* Main Selected Topic Detail */}
              <div className="flex-1 p-4 sm:p-6 md:overflow-y-auto md:min-h-0 shrink-0 md:shrink space-y-5 bg-white dark:bg-slate-900">
                <div className="space-y-2 border-b pb-4 border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-500/20 text-amber-900 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30">
                      {selectedTopic.badge}
                    </span>
                    {selectedTopic.updatedInVersion && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30">
                        Actualisé v{selectedTopic.updatedInVersion}
                      </span>
                    )}
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <SelectedIcon className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                    <span>{selectedTopic.title}</span>
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {selectedTopic.summary}
                  </p>
                </div>

                {/* Steps if available */}
                {selectedTopic.steps && selectedTopic.steps.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <span>Points clés & procédure :</span>
                    </h4>
                    <div className="space-y-2.5">
                      {selectedTopic.steps.map((step, idx) => (
                        <div
                          key={idx}
                          className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/70 text-xs"
                        >
                          <span className="w-5 h-5 rounded-full bg-amber-500 text-slate-950 font-bold flex items-center justify-center shrink-0 text-[11px] shadow-xs">
                            {idx + 1}
                          </span>
                          <p className="text-slate-700 dark:text-slate-200 leading-relaxed pt-0.5">
                            {step}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Q&A Section if present */}
                {selectedTopic.qa && selectedTopic.qa.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                      <MessageSquare className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                      <span>Questions & Réponses Fréquentes :</span>
                    </h4>
                    <div className="space-y-3">
                      {selectedTopic.qa.map((item, idx) => (
                        <div
                          key={idx}
                          className="p-3.5 rounded-xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-700/40 space-y-1.5 text-xs"
                        >
                          <p className="font-bold text-amber-950 dark:text-amber-200 flex items-start gap-2">
                            <span className="text-amber-600 dark:text-amber-400 font-extrabold">Q :</span>
                            <span>{item.q}</span>
                          </p>
                          <p className="text-slate-700 dark:text-slate-300 leading-relaxed pl-5">
                            {item.a}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Practical Tips */}
                {selectedTopic.tips && selectedTopic.tips.length > 0 && (
                  <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 space-y-2 text-xs">
                    <h4 className="font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <span>Conseils pratiques :</span>
                    </h4>
                    <ul className="list-disc list-inside space-y-1 text-emerald-800 dark:text-emerald-300 leading-relaxed">
                      {selectedTopic.tips.map((tip, idx) => (
                        <li key={idx}>{tip}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3.5 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between flex-wrap gap-2 text-xs text-slate-500 dark:text-slate-400 shrink-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-medium text-slate-700 dark:text-slate-300">Support & Assistance :</span>
            <span>Prince Abel • +225 07 47 15 82 45 • NPRINCEABEL@gmail.com</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold transition-colors cursor-pointer"
            >
              Fermer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
