import React, { useState, useEffect } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { 
  Smartphone, 
  Download, 
  X, 
  CheckCircle2, 
  Copy, 
  Share2, 
  Sparkles, 
  ShieldCheck, 
  WifiOff, 
  Zap, 
  MoreVertical, 
  PlusSquare, 
  QrCode, 
  Globe, 
  Info, 
  Send, 
  Compass, 
  Share as ShareIcon, 
  Check,
  Monitor,
  Laptop,
  FileDown,
  MousePointerClick,
  Layers,
  ArrowRight
} from 'lucide-react';

export type PlatformTab = 'desktop' | 'android' | 'ios' | 'no-chrome';
type UrlMode = 'public' | 'dev';

interface PWAInstallModalProps {
  onClose: () => void;
  initialTab?: PlatformTab;
  onOpenDeviceSetup?: () => void;
  onOpenCollaboratorDomain?: () => void;
}

export const PWAInstallModal: React.FC<PWAInstallModalProps> = ({
  onClose,
  initialTab,
  onOpenDeviceSetup,
  onOpenCollaboratorDomain,
}) => {
  const { 
    isInstallable, 
    isInstalled, 
    isEmbeddedInIframe,
    isIOS, 
    isAndroid, 
    isDesktop,
    isWindows,
    isMac,
    install, 
    downloadDesktopShortcut 
  } = usePWAInstall();

  const [platformTab, setPlatformTab] = useState<PlatformTab>('desktop');
  const [copied, setCopied] = useState(false);
  const [shortcutDownloaded, setShortcutDownloaded] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [urlMode, setUrlMode] = useState<UrlMode>(() => {
    if (typeof window !== 'undefined' && window.location.hostname.includes('ais-dev-')) {
      return 'dev';
    }
    return 'public';
  });

  // Automatically select the platform tab based on detected device on mount
  useEffect(() => {
    if (initialTab) {
      setPlatformTab(initialTab);
    } else if (isDesktop) {
      setPlatformTab('desktop');
    } else if (isIOS) {
      setPlatformTab('ios');
    } else if (isAndroid) {
      setPlatformTab('android');
    }
  }, [initialTab, isDesktop, isIOS, isAndroid]);

  // Exact URLs derived from current location or environment
  const currentDevUrl = typeof window !== 'undefined' ? window.location.href : 'https://ais-dev-qstfdar7dtzerau7p47faa-45880270374.europe-west2.run.app';
  
  const currentPublicUrl = (() => {
    if (typeof window === 'undefined') return 'https://ais-pre-qstfdar7dtzerau7p47faa-45880270374.europe-west2.run.app';
    try {
      const url = new URL(window.location.href);
      if (url.hostname.includes('ais-dev-')) {
        url.hostname = url.hostname.replace('ais-dev-', 'ais-pre-');
      }
      return url.origin + url.pathname;
    } catch {
      return 'https://ais-pre-qstfdar7dtzerau7p47faa-45880270374.europe-west2.run.app';
    }
  })();

  const activeUrl = urlMode === 'public' ? currentPublicUrl : currentDevUrl;

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(activeUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'GES-E-PRO - Gestion Église',
          text: 'Accédez à l\'application de gestion pastorale GES-E-PRO :',
          url: activeUrl,
        });
      } catch {
        handleCopyUrl();
      }
    } else {
      handleCopyUrl();
    }
  };

  const whatsappShareUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(
    `Bonjour, voici l'application GES-E-PRO Gestion Église à ouvrir et ajouter en raccourci : ${activeUrl}`
  )}`;

  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(
    activeUrl
  )}&bgcolor=ffffff&color=0f172a&margin=1`;

  const handleDownloadShortcut = () => {
    downloadDesktopShortcut(activeUrl, 'GES-E-PRO - Gestion Église');
    setShortcutDownloaded(true);
    setTimeout(() => setShortcutDownloaded(false), 4000);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 my-auto"
      >
        {/* Modal Top Header */}
        <div className="bg-slate-900 text-white p-4 sm:p-6 border-b border-slate-800 relative shrink-0">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            title="Fermer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/30 text-amber-400 flex items-center justify-center shadow-inner shrink-0">
              {platformTab === 'desktop' ? (
                <Monitor className="w-6 h-6 stroke-[2.5]" />
              ) : (
                <Smartphone className="w-6 h-6 stroke-[2.5]" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-bold font-serif text-white">Raccourci Bureau & Application</h2>
                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-bold border border-amber-500/30">
                  PC • Mac • Android • iOS
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Créez un raccourci direct sur votre Bureau d'ordinateur ou votre smartphone
              </p>
            </div>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 space-y-5 overflow-y-auto min-h-0 flex-1 text-xs text-slate-600 dark:text-slate-300">
          
          {/* OS Platform Switcher Tabs */}
          <div className="p-1 rounded-2xl bg-slate-100 border border-slate-200 flex items-center gap-1">
            <button
              type="button"
              id="pwa-tab-desktop"
              onClick={() => setPlatformTab('desktop')}
              className={`flex-1 py-2.5 px-2.5 rounded-xl font-bold transition-all flex items-center justify-center gap-1.5 text-xs cursor-pointer ${
                platformTab === 'desktop'
                  ? 'bg-slate-900 text-amber-400 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
              }`}
            >
              <Monitor className="w-4 h-4 shrink-0" />
              <span>🖥️ Bureau (PC & Mac)</span>
            </button>
            <button
              type="button"
              id="pwa-tab-android"
              onClick={() => setPlatformTab('android')}
              className={`flex-1 py-2.5 px-2 rounded-xl font-bold transition-all flex items-center justify-center gap-1.5 text-xs cursor-pointer ${
                platformTab === 'android'
                  ? 'bg-slate-900 text-amber-400 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
              }`}
            >
              <Smartphone className="w-4 h-4 shrink-0" />
              <span>📱 Android</span>
            </button>
            <button
              type="button"
              id="pwa-tab-ios"
              onClick={() => setPlatformTab('ios')}
              className={`flex-1 py-2.5 px-2 rounded-xl font-bold transition-all flex items-center justify-center gap-1.5 text-xs cursor-pointer ${
                platformTab === 'ios'
                  ? 'bg-slate-900 text-amber-400 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
              }`}
            >
              <Compass className="w-4 h-4 shrink-0" />
              <span>🍎 iPhone / iPad</span>
            </button>
            <button
              type="button"
              id="pwa-tab-no-chrome"
              onClick={() => setPlatformTab('no-chrome')}
              className={`flex-1 py-2.5 px-2 rounded-xl font-bold transition-all flex items-center justify-center gap-1.5 text-xs cursor-pointer ${
                platformTab === 'no-chrome'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-amber-800 bg-amber-100/70 hover:bg-amber-100 hover:text-amber-950'
              }`}
            >
              <Zap className="w-4 h-4 shrink-0" />
              <span>⚡ Sans Google Chrome</span>
            </button>
          </div>

          {/* Already installed banner */}
          {isInstalled && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <div>
                <p className="font-bold">L'application GES-E-PRO est déjà installée sur cet appareil !</p>
                <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
                  Elle est disponible sur votre Bureau ou votre écran d'accueil avec vos autres applications.
                </p>
              </div>
            </div>
          )}

          {/* Post-Install Church Activation Info */}
          <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-amber-950 dark:text-amber-100 space-y-2">
            <div className="flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <p className="text-[11px] leading-relaxed">
                <strong>Après installation sur un appareil :</strong> l'application demandera automatiquement le <strong>Code Église</strong>, le <strong>Numéro officiel</strong> ou le <strong>Compte Google</strong> pour lier l'appareil à votre communauté.
              </p>
            </div>
            {(onOpenDeviceSetup || onOpenCollaboratorDomain) && (
              <div className="flex flex-wrap gap-2 pl-6">
                {onOpenDeviceSetup && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenDeviceSetup();
                    }}
                    className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] cursor-pointer"
                  >
                    Lier cet appareil (Code / Tél / Google)
                  </button>
                )}
                {onOpenCollaboratorDomain && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenCollaboratorDomain();
                    }}
                    className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-emerald-300 font-bold text-[11px] cursor-pointer"
                  >
                    Domaine Collaborateurs (Mot de passe)
                  </button>
                )}
              </div>
            )}
          </div>

          {isEmbeddedInIframe && (
            <div className="p-3.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-indigo-950 dark:text-indigo-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <p className="text-[11px] leading-relaxed">
                <strong>Aperçu intégré détecté :</strong> Chrome / Safari ne permettent l'installation d'application que depuis un onglet direct (hors cadre).
              </p>
              <a
                href={activeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[11px] text-center shrink-0"
              >
                Ouvrir directement dans Chrome / Safari
              </a>
            </div>
          )}

          {/* Desktop Content (PC Windows & Apple Mac) */}
          {platformTab === 'desktop' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              {/* Quick Actions Header */}
              <div className="p-4 rounded-2xl bg-slate-900 text-white space-y-3 shadow-md border border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-amber-400 flex items-center gap-1.5 text-xs">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    Actions Rapides Raccourci Ordinateur
                  </span>
                  <span className="text-[10px] text-slate-300 font-semibold px-2 py-0.5 rounded-full bg-slate-800 border border-slate-700">
                    Windows & Mac
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {/* 1-Click native install button if available */}
                  {isInstallable && !isInstalled ? (
                    <button
                      id="pwa-native-desktop-install-button"
                      onClick={async () => {
                        await install();
                      }}
                      className="py-3 px-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md active:scale-98 cursor-pointer"
                    >
                      <Download className="w-4 h-4 stroke-[2.5]" />
                      <span>Installer sur le Bureau (1 clic)</span>
                    </button>
                  ) : (
                    <button
                      id="pwa-download-shortcut-file-button"
                      onClick={handleDownloadShortcut}
                      className="py-3 px-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md active:scale-98 cursor-pointer"
                    >
                      <FileDown className="w-4 h-4 stroke-[2.5]" />
                      <span>Télécharger Raccourci (.url)</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleCopyUrl}
                    className="py-3 px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-xs flex items-center justify-center gap-2 transition-all border border-slate-700 cursor-pointer"
                  >
                    {copied ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-amber-400" />}
                    <span>{copied ? 'Lien Copié !' : 'Copier l\'adresse de l\'app'}</span>
                  </button>
                </div>

                {shortcutDownloaded && (
                  <div className="p-3 rounded-xl bg-emerald-950/80 border border-emerald-500/50 text-emerald-200 text-[11px] flex items-center gap-2 animate-in fade-in">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>
                      Fichier <strong>GES-E-PRO - Gestion Église.url</strong> téléchargé ! Glissez-le simplement sur votre Bureau d'ordinateur pour l'ouvrir en un double-clic.
                    </span>
                  </div>
                )}
              </div>

              {/* Step-by-step Chrome Desktop Guide */}
              <div className="space-y-2.5">
                <h3 className="font-bold text-slate-900 uppercase tracking-wider text-xs flex items-center gap-1.5">
                  <Laptop className="w-4 h-4 text-amber-600" />
                  Guide pour Google Chrome (Windows, Mac & Linux)
                </h3>

                {/* Chrome Step 1 */}
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                  <div className="w-7 h-7 rounded-xl bg-slate-900 text-amber-400 flex items-center justify-center font-bold text-xs shrink-0">
                    1
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 flex items-center gap-1.5">
                      Méthode A : Icône dans la barre d'adresse
                      <span className="inline-flex items-center px-1.5 py-0.5 bg-amber-100 text-amber-900 text-[10px] font-bold rounded">
                        Le plus rapide
                      </span>
                    </div>
                    <p className="text-slate-500 text-[11px] mt-0.5">
                      Dans Google Chrome, regardez tout à droite de la barre d'adresse : cliquez sur la petite icône d'écran avec une flèche vers le bas ou le symbole <strong>« Installer GES-E-PRO Gestion Église »</strong>.
                    </p>
                  </div>
                </div>

                {/* Chrome Step 2 */}
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                  <div className="w-7 h-7 rounded-xl bg-slate-900 text-amber-400 flex items-center justify-center font-bold text-xs shrink-0">
                    2
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 flex items-center gap-1.5">
                      Méthode B : Via le menu de Chrome
                      <span className="inline-flex items-center justify-center p-0.5 bg-slate-200 rounded text-slate-800">
                        <MoreVertical className="w-3.5 h-3.5" />
                      </span>
                    </div>
                    <p className="text-slate-500 text-[11px] mt-0.5">
                      Cliquez sur les <strong>3 points verticaux ⋮</strong> en haut à droite &gt; <strong>« Enregistrer et partager »</strong> (ou « Plus d'outils ») &gt; <strong>« Créer un raccourci... »</strong>.
                    </p>
                  </div>
                </div>

                {/* Chrome Step 3 */}
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                  <div className="w-7 h-7 rounded-xl bg-slate-900 text-amber-400 flex items-center justify-center font-bold text-xs shrink-0">
                    3
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 flex items-center gap-1.5">
                      Cochez « Ouvrir dans une nouvelle fenêtre »
                      <span className="inline-flex items-center px-1.5 py-0.2 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded">
                        Recommandé
                      </span>
                    </div>
                    <p className="text-slate-500 text-[11px] mt-0.5">
                      Cochez impérativement cette case avant de valider : l'application s'ouvrira comme un véritable logiciel de bureau plein écran, sans la barre d'onglets du navigateur !
                    </p>
                  </div>
                </div>

                {/* Chrome Step 4 */}
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                  <div className="w-7 h-7 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
                    <Check className="w-4 h-4 stroke-[3]" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900">Cliquez sur « Créer »</div>
                    <p className="text-slate-500 text-[11px] mt-0.5">
                      L'icône dorée de l'église GES-E-PRO apparaît directement sur votre Bureau Windows ou Mac. Un simple double-clic dessus lance votre gestion pastorale !
                    </p>
                  </div>
                </div>
              </div>

              {/* Edge & Safari Instructions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="p-3.5 rounded-2xl bg-blue-50/70 border border-blue-200 space-y-1.5">
                  <div className="font-bold text-blue-950 flex items-center gap-1.5 text-xs">
                    <span className="text-base">🌐</span>
                    <span>Microsoft Edge (Windows 10/11)</span>
                  </div>
                  <p className="text-[11px] text-blue-900/80 leading-relaxed">
                    Cliquez sur les <strong>3 points ⋯</strong> en haut à droite &gt; <strong>« Applications »</strong> &gt; <strong>« Installer ce site en tant qu'application »</strong>. Cochez <em>« Créer un raccourci sur le bureau »</em> et <em>« Épingler à la barre des tâches »</em>.
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-100 border border-slate-200 space-y-1.5">
                  <div className="font-bold text-slate-900 flex items-center gap-1.5 text-xs">
                    <span className="text-base">🍏</span>
                    <span>Apple Mac (Safari macOS)</span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Dans Safari, cliquez sur le menu <strong>Fichier</strong> tout en haut de l'écran &gt; <strong>« Ajouter au Dock »</strong> (macOS Sonoma+), ou glissez l'adresse URL directement sur votre Bureau.
                  </p>
                </div>
              </div>

              {/* Fast Drag & Drop Trick */}
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5">
                <MousePointerClick className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div className="text-[11px] text-amber-950 leading-relaxed">
                  <strong>Astuce universelle en 2 secondes :</strong> Réduisez légèrement la fenêtre de votre navigateur pour voir un coin de votre Bureau d'ordinateur. Cliquez sur le petit cadenas 🔒 à gauche de l'adresse web et <strong>glissez-le directement avec votre souris sur le Bureau</strong> !
                </div>
              </div>
            </div>
          )}

          {/* Android Content */}
          {platformTab === 'android' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              {/* Native 1-Click Install Button if supported */}
              {isInstallable && !isInstalled && (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300/80 space-y-3 shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-amber-950 flex items-center gap-1.5 text-xs">
                      <Sparkles className="w-4 h-4 text-amber-600" />
                      Installation Rapide 1-Clic Détectée
                    </span>
                    <span className="text-[10px] text-amber-800 font-semibold uppercase tracking-wider">
                      Prêt
                    </span>
                  </div>
                  <button
                    id="pwa-native-install-button"
                    onClick={async () => {
                      await install();
                    }}
                    className="w-full py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-md active:scale-98 cursor-pointer"
                  >
                    <Download className="w-4 h-4 stroke-[2.5]" />
                    <span>Installer Directement sur cet Android</span>
                  </button>
                </div>
              )}

              {/* Step-by-Step Guide for Android */}
              <div className="space-y-2.5">
                <h3 className="font-bold text-slate-900 uppercase tracking-wider text-xs flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4 text-amber-600" />
                  Guide d'installation Android (Chrome & Samsung Internet)
                </h3>

                {/* Step 1 */}
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                  <div className="w-7 h-7 rounded-xl bg-slate-900 text-amber-400 flex items-center justify-center font-bold text-xs shrink-0">
                    1
                  </div>
                  <div>
                    <div className="font-bold text-slate-900">Ouvrez le lien dans Google Chrome</div>
                    <p className="text-slate-500 text-[11px] mt-0.5">
                      Sur votre téléphone Android, ouvrez votre navigateur Chrome avec le lien de l'application.
                    </p>
                  </div>
                </div>

                {/* Step 2 */}
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                  <div className="w-7 h-7 rounded-xl bg-slate-900 text-amber-400 flex items-center justify-center font-bold text-xs shrink-0">
                    2
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 flex items-center gap-1.5">
                      Appuyez sur le menu
                      <span className="inline-flex items-center justify-center p-0.5 bg-slate-200 rounded text-slate-800">
                        <MoreVertical className="w-3.5 h-3.5" />
                      </span>
                      (les 3 points en haut à droite)
                    </div>
                    <p className="text-slate-500 text-[11px] mt-0.5">
                      Ce bouton déroule les options du navigateur Chrome.
                    </p>
                  </div>
                </div>

                {/* Step 3 */}
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                  <div className="w-7 h-7 rounded-xl bg-slate-900 text-amber-400 flex items-center justify-center font-bold text-xs shrink-0">
                    3
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 flex items-center gap-1.5">
                      Touchez « Installer l'application »
                      <span className="inline-flex items-center justify-center p-0.5 bg-slate-200 rounded text-slate-800">
                        <PlusSquare className="w-3.5 h-3.5" />
                      </span>
                    </div>
                    <p className="text-slate-500 text-[11px] mt-0.5">
                      (Ou <strong>« Ajouter à l'écran d'accueil »</strong> selon votre version d'Android).
                    </p>
                  </div>
                </div>

                {/* Step 4 */}
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                  <div className="w-7 h-7 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
                    <Check className="w-4 h-4 stroke-[3]" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900">Validez « Installer »</div>
                    <p className="text-slate-500 text-[11px] mt-0.5">
                      L'icône GES-E-PRO s'installe comme une véritable application Android native !
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* iOS (iPhone & iPad) Content */}
          {platformTab === 'ios' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-[11px] flex items-start gap-2.5">
                <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="block font-semibold">Important pour les utilisateurs d'iPhone / iPad :</strong>
                  Apple exige que l'installation se fasse depuis le navigateur <strong>Safari</strong> (l'icône de boussole bleue). Si vous avez ouvert le lien dans WhatsApp ou Chrome, copiez-le et ouvrez-le dans <strong>Safari</strong>.
                </div>
              </div>

              {/* Step-by-Step Guide for iOS */}
              <div className="space-y-2.5">
                <h3 className="font-bold text-slate-900 uppercase tracking-wider text-xs flex items-center gap-1.5">
                  <Compass className="w-4 h-4 text-blue-600" />
                  Guide d'installation iPhone & iPad (Safari)
                </h3>

                {/* Step 1 */}
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                  <div className="w-7 h-7 rounded-xl bg-slate-900 text-amber-400 flex items-center justify-center font-bold text-xs shrink-0">
                    1
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 flex items-center gap-1.5">
                      Ouvrez le lien dans Safari
                      <Compass className="w-3.5 h-3.5 text-blue-600" />
                    </div>
                    <p className="text-slate-500 text-[11px] mt-0.5">
                      Chargez cette page dans le navigateur Safari officiel de votre iPhone ou iPad.
                    </p>
                  </div>
                </div>

                {/* Step 2 */}
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                  <div className="w-7 h-7 rounded-xl bg-slate-900 text-amber-400 flex items-center justify-center font-bold text-xs shrink-0">
                    2
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 flex items-center gap-1.5">
                      Appuyez sur le bouton Partager
                      <span className="inline-flex items-center justify-center p-1 bg-slate-200 rounded-md text-blue-600">
                        <ShareIcon className="w-3.5 h-3.5" />
                      </span>
                    </div>
                    <p className="text-slate-500 text-[11px] mt-0.5">
                      Situé au bas de l'écran sur iPhone (ou en haut sur iPad), l'icône de carré avec une flèche vers le haut.
                    </p>
                  </div>
                </div>

                {/* Step 3 */}
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                  <div className="w-7 h-7 rounded-xl bg-slate-900 text-amber-400 flex items-center justify-center font-bold text-xs shrink-0">
                    3
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 flex items-center gap-1.5">
                      Touchez « Sur l'écran d'accueil »
                      <span className="inline-flex items-center justify-center p-1 bg-slate-200 rounded-md text-slate-800">
                        <PlusSquare className="w-3.5 h-3.5" />
                      </span>
                    </div>
                    <p className="text-slate-500 text-[11px] mt-0.5">
                      Faites défiler le menu de partage vers le bas jusqu'à trouver cette option.
                    </p>
                  </div>
                </div>

                {/* Step 4 */}
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                  <div className="w-7 h-7 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
                    <Check className="w-4 h-4 stroke-[3]" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900">Touchez « Ajouter » (en haut à droite)</div>
                    <p className="text-slate-500 text-[11px] mt-0.5">
                      L'icône dorée GES-E-PRO s'installe directement sur l'écran d'accueil de votre iPhone et se lance en plein écran !
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Sans Google Chrome (Edge, Safari, Samsung, Firefox, Fichier Raccourci) */}
          {platformTab === 'no-chrome' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              {/* Introduction Banner */}
              <div className="p-4 rounded-2xl bg-amber-50/90 dark:bg-amber-950/35 border border-amber-300 dark:border-amber-600/40 text-slate-800 dark:text-slate-100 space-y-2">
                <div className="flex items-center gap-2 text-amber-900 dark:text-amber-300 font-bold text-sm">
                  <Sparkles className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span>Oui ! Vous n'avez pas besoin de Google Chrome</span>
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  L'application <strong>GES-E-PRO Gestion Église</strong> est compatible avec tous les navigateurs modernes. Voici les <strong>4 solutions directes</strong> pour avoir l'icône de l'application sur votre écran ou Bureau sans passer par Chrome :
                </p>
              </div>

              {/* Solution 1: Fichier Raccourci Bureau Universel */}
              <div className="p-4 rounded-2xl bg-slate-900 text-white space-y-3 shadow-md border border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-amber-400 flex items-center gap-1.5 text-xs">
                    <FileDown className="w-4 h-4 text-amber-400" />
                    Méthode 1 (La plus simple sur PC & Mac) : Raccourci direct en 1 clic
                  </span>
                  <span className="text-[10px] text-emerald-300 font-bold px-2 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-500/30">
                    Sans navigateur particulier
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Téléchargez le fichier de raccourci ci-dessous et déposez-le sur votre Bureau d'ordinateur. Un simple double-clic dessus ouvrira directement votre gestion pastorale dans votre navigateur favori !
                </p>
                <div className="flex flex-col sm:flex-row gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleDownloadShortcut}
                    className="py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md active:scale-98 cursor-pointer"
                  >
                    <FileDown className="w-4 h-4 stroke-[2.5]" />
                    <span>Télécharger le Raccourci Bureau (.url)</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyUrl}
                    className="py-2.5 px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-xs flex items-center justify-center gap-2 transition-all border border-slate-700 cursor-pointer"
                  >
                    {copied ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-amber-400" />}
                    <span>{copied ? 'Lien Copié !' : 'Copier l\'adresse'}</span>
                  </button>
                </div>
                {shortcutDownloaded && (
                  <div className="p-2.5 rounded-xl bg-emerald-950/90 border border-emerald-500/50 text-emerald-200 text-[11px] flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>
                      Raccourci <strong>GES-E-PRO - Gestion Église.url</strong> téléchargé ! Glissez-le sur votre Bureau Windows ou Mac.
                    </span>
                  </div>
                )}
              </div>

              {/* Non-Chrome Browser Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Microsoft Edge */}
                <div className="p-4 rounded-2xl bg-blue-50/80 border border-blue-200 space-y-2.5">
                  <div className="flex items-center gap-2 text-blue-950 font-bold text-xs">
                    <span className="text-lg">🌐</span>
                    <span>Microsoft Edge (Déjà sur votre PC Windows)</span>
                  </div>
                  <p className="text-[11px] text-blue-900/90 leading-relaxed">
                    Edge est déjà installé par défaut sur 100% des ordinateurs Windows 10 et 11. Aucun téléchargement nécessaire !
                  </p>
                  <ol className="text-[11px] text-blue-950 space-y-1.5 pl-4 list-decimal marker:font-bold">
                    <li>Ouvrez cette adresse dans <strong>Microsoft Edge</strong>.</li>
                    <li>Cliquez sur les <strong>3 points horizontaux ⋯</strong> tout en haut à droite.</li>
                    <li>Passez la souris sur <strong>Applications</strong> &gt; cliquez sur <strong>« Installer ce site en tant qu'application »</strong>.</li>
                    <li>Cochez <em>« Créer un raccourci sur le Bureau »</em> et validez !</li>
                  </ol>
                </div>

                {/* Apple Safari (iPhone / iPad) */}
                <div className="p-4 rounded-2xl bg-sky-50/80 border border-sky-200 space-y-2.5">
                  <div className="flex items-center gap-2 text-sky-950 font-bold text-xs">
                    <Compass className="w-4 h-4 text-sky-600" />
                    <span>Apple Safari (iPhone & iPad)</span>
                  </div>
                  <p className="text-[11px] text-sky-900/90 leading-relaxed">
                    Sur iPhone et iPad, Apple <strong>impose Safari</strong> pour créer des icônes d'applications (Chrome ne peut pas le faire).
                  </p>
                  <ol className="text-[11px] text-sky-950 space-y-1.5 pl-4 list-decimal marker:font-bold">
                    <li>Ouvrez le lien dans le navigateur <strong>Safari</strong>.</li>
                    <li>Appuyez sur le bouton <strong>Partager</strong> <ShareIcon className="w-3 h-3 inline text-blue-600" /> (le carré avec flèche).</li>
                    <li>Faites défiler et touchez <strong>« Sur l'écran d'accueil »</strong> <PlusSquare className="w-3 h-3 inline text-slate-800" />.</li>
                    <li>Touchez <strong>« Ajouter »</strong> en haut à droite.</li>
                  </ol>
                </div>

                {/* Samsung Internet */}
                <div className="p-4 rounded-2xl bg-indigo-50/80 border border-indigo-200 space-y-2.5">
                  <div className="flex items-center gap-2 text-indigo-950 font-bold text-xs">
                    <span className="text-lg">🪐</span>
                    <span>Samsung Internet (Smartphones Samsung)</span>
                  </div>
                  <p className="text-[11px] text-indigo-900/90 leading-relaxed">
                    Le navigateur officiel pré-installé sur tous les téléphones Samsung Galaxy.
                  </p>
                  <ol className="text-[11px] text-indigo-950 space-y-1.5 pl-4 list-decimal marker:font-bold">
                    <li>Ouvrez l'application dans <strong>Samsung Internet</strong>.</li>
                    <li>Touchez le menu <strong>☰</strong> (3 barres en bas à droite) ou l'icône de téléchargement dans la barre d'adresse.</li>
                    <li>Touchez <strong>« + Ajouter la page à »</strong>.</li>
                    <li>Sélectionnez <strong>« Écran d'accueil »</strong>.</li>
                  </ol>
                </div>

                {/* Mozilla Firefox */}
                <div className="p-4 rounded-2xl bg-orange-50/80 border border-orange-200 space-y-2.5">
                  <div className="flex items-center gap-2 text-orange-950 font-bold text-xs">
                    <span className="text-lg">🦊</span>
                    <span>Mozilla Firefox (PC, Mac, Mobile)</span>
                  </div>
                  <p className="text-[11px] text-orange-900/90 leading-relaxed">
                    Sur Firefox PC : cliquez sur le petit cadenas 🔒 à gauche de l'adresse web et <strong>glissez-le directement avec votre souris sur votre Bureau d'ordinateur</strong> !
                  </p>
                  <p className="text-[11px] text-orange-900/90 leading-relaxed">
                    Sur Firefox Android : appuyez sur les <strong>3 points ⋮</strong> en haut ou en bas &gt; <strong>« Installer »</strong> ou <strong>« Ajouter à l'écran d'accueil »</strong>.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Transfer to Mobile or Other Device: QR Code or URL */}
          <div className="p-4 rounded-2xl bg-slate-900 text-slate-100 space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <span className="font-bold text-amber-400 text-xs flex items-center gap-1.5">
                <Globe className="w-4 h-4" />
                Partager ou Ouvrir sur un autre Appareil
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowQr(!showQr)}
                  className="text-[11px] text-slate-300 hover:text-white underline flex items-center gap-1 cursor-pointer"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  {showQr ? 'Masquer QR Code' : 'Afficher QR Code'}
                </button>
              </div>
            </div>

            {/* URL Selector Tabs */}
            <div className="flex rounded-xl bg-slate-800/90 p-1 border border-slate-700 text-xs">
              <button
                type="button"
                onClick={() => setUrlMode('public')}
                className={`flex-1 py-1.5 px-2 rounded-lg font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  urlMode === 'public'
                    ? 'bg-amber-500 text-slate-950 shadow-xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Lien Public (Tous Appareils)</span>
              </button>
              <button
                type="button"
                onClick={() => setUrlMode('dev')}
                className={`flex-1 py-1.5 px-2 rounded-lg font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  urlMode === 'dev'
                    ? 'bg-amber-500 text-slate-950 shadow-xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Lien Direct (Votre Session)</span>
              </button>
            </div>

            {/* Contextual instruction card */}
            {urlMode === 'public' ? (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-100 text-[11px] leading-relaxed space-y-2">
                <div className="flex items-start gap-2">
                  <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-amber-300 font-bold block text-xs">
                      Activation du lien public pour tous vos fidèles & collaborateurs :
                    </strong>
                    <span className="text-slate-300">
                      Pour débloquer ce lien pour n'importe quel ordinateur ou téléphone :
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10px] pl-6">
                  <div className="p-2 rounded-lg bg-slate-950/60 border border-slate-800">
                    <strong className="text-white block font-bold">1. Cliquez sur « Share » (Partager)</strong>
                    <span className="text-slate-400">En haut à droite de Google AI Studio sur votre PC.</span>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-950/60 border border-slate-800">
                    <strong className="text-emerald-400 block font-bold">2. Confirmez le partage</strong>
                    <span className="text-slate-400">Google active instantanément l'URL publique.</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-100 text-[11px] leading-relaxed flex items-start gap-2">
                <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-blue-300 font-bold block text-xs">
                    Accès immédiat avec votre compte Google :
                  </strong>
                  <span className="text-slate-300">
                    Ce lien direct fonctionne immédiatement sur votre ordinateur ou téléphone connecté avec votre compte Google.
                  </span>
                </div>
              </div>
            )}

            {showQr ? (
              <div className="bg-white p-3 rounded-xl flex flex-col items-center justify-center text-center space-y-2">
                <img
                  src={qrCodeUrl}
                  alt="QR Code pour accès direct"
                  className="w-44 h-44 rounded-lg shadow-sm border border-slate-200"
                />
                <p className="text-[10px] text-slate-600 font-medium max-w-xs">
                  Scannez ce QR Code avec l'appareil photo de n'importe quel smartphone pour ouvrir l'application.
                </p>
              </div>
            ) : (
              <p className="text-[11px] text-slate-300 leading-relaxed">
                {urlMode === 'public'
                  ? 'Copiez cette adresse pour la mettre en favori ou la partager sur WhatsApp :'
                  : 'Copiez ce lien direct pour l\'ouvrir dans un nouvel onglet ou le glisser sur le Bureau :'}
              </p>
            )}

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <input
                type="text"
                readOnly
                value={activeUrl}
                className="flex-1 bg-slate-800 text-slate-200 px-3 py-2 rounded-xl text-[11px] border border-slate-700 select-all font-mono truncate"
              />

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyUrl}
                  className="flex-1 sm:flex-initial px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                  title="Copier le lien"
                >
                  {copied ? <CheckCircle2 className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copied ? 'Copié !' : 'Copier'}</span>
                </button>

                <a
                  href={whatsappShareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 sm:flex-initial px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center justify-center gap-1 transition-colors shadow-xs"
                  title="Partager par WhatsApp"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>WhatsApp</span>
                </a>

                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold flex items-center justify-center gap-1 transition-colors border border-slate-700 cursor-pointer"
                  title="Partager le lien"
                >
                  <Share2 className="w-4 h-4 text-amber-400" />
                  <span className="hidden sm:inline">Partager</span>
                </button>
              </div>
            </div>
          </div>

          {/* Advantages Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-slate-800">
                <Zap className="w-3.5 h-3.5 text-amber-600" />
                <span>Plein Écran & Fenêtré</span>
              </div>
              <p className="text-[10px] text-slate-500 leading-relaxed">
                Sans barre d'adresse ni boutons de navigateur, fonctionne exactement comme un logiciel de bureau.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-slate-800">
                <WifiOff className="w-3.5 h-3.5 text-blue-600" />
                <span>Mode Hors-Ligne</span>
              </div>
              <p className="text-[10px] text-slate-500 leading-relaxed">
                Consultez les fidèles et enregistrez les dîmes même en cas de coupure de connexion internet.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-slate-800">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Léger & Sans Clé d'Activation</span>
              </div>
              <p className="text-[10px] text-slate-500 leading-relaxed">
                Ne prend que quelques mégaoctets d'espace et se met à jour automatiquement en arrière-plan.
              </p>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="bg-slate-50 px-6 py-3.5 border-t border-slate-200 flex items-center justify-between shrink-0">
          <span className="text-[11px] text-slate-500 italic">
            Compatible avec tous les ordinateurs (Windows 10/11, Mac, Linux) et smartphones
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold transition-colors cursor-pointer"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};

