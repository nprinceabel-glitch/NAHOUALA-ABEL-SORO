import React, { useState } from 'react';
import { ChurchConfig } from '../types';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { 
  X, 
  Download, 
  Smartphone, 
  Laptop, 
  Apple, 
  Play, 
  CheckCircle2, 
  Sparkles, 
  ExternalLink,
  ShieldCheck,
  Share2,
  HardDrive
} from 'lucide-react';

interface MultiPlatformDownloadModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: ChurchConfig;
}

export const MultiPlatformDownloadModal: React.FC<MultiPlatformDownloadModalProps> = ({
  isOpen,
  onClose,
  config,
}) => {
  const {
    isInstallable,
    isInstalled,
    isEmbeddedInIframe,
    isAndroid,
    isIOS,
    install,
    downloadDesktopShortcut,
  } = usePWAInstall();
  const [activePlatform, setActivePlatform] = useState<'playstore' | 'appstore' | 'windows' | 'mac'>('playstore');
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);

  React.useEffect(() => {
    if (!isOpen) return;
    if (isIOS) setActivePlatform('appstore');
    else if (isAndroid) setActivePlatform('playstore');
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, isIOS, isAndroid]);

  if (!isOpen) return null;

  const directAppUrl =
    typeof window !== 'undefined' ? window.location.origin + '/' : '';

  const handleInstallClick = async () => {
    if (isInstalled) {
      setDownloadNotice("L'application GES-E-PRO est déjà installée sur cet appareil.");
      return;
    }
    if (isInstallable) {
      const res = await install();
      if (res) {
        setDownloadNotice('Application installée avec succès sur votre appareil !');
      } else {
        setDownloadNotice("Installation annulée. Vous pouvez aussi utiliser le menu du navigateur (⋮ → Installer l'application).");
      }
      return;
    }
    if (isEmbeddedInIframe) {
      setDownloadNotice("Vous consultez l'aperçu intégré : ouvrez d'abord l'application dans un onglet Chrome ou Safari normal via le bouton « Ouvrir en plein écran » ci-dessous pour pouvoir l'installer.");
      return;
    }
    if (isIOS) {
      setActivePlatform('appstore');
      setDownloadNotice("Sur iPhone / iPad : dans Safari, appuyez sur Partager puis « Sur l'écran d'accueil ».");
      return;
    }
    if (isAndroid) {
      setActivePlatform('playstore');
      setDownloadNotice("Sur Android Chrome : appuyez sur le menu (⋮) en haut à droite puis « Installer l'application » ou « Ajouter à l'écran d'accueil ». Si une ancienne icône existe déjà, supprimez d'abord l'ancienne icône sur votre écran d'accueil.");
      return;
    }
    downloadDesktopShortcut(directAppUrl || window.location.href, `${config?.churchName || 'GES-E-PRO'} Église`);
    setDownloadNotice("Sur ordinateur, si l'icône d'installation de la barre d'adresse n'est pas visible, un raccourci de lancement a été téléchargé.");
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-xs animate-in fade-in overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[92vh] my-auto"
      >
        {/* Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/30 text-amber-400 flex items-center justify-center">
              <Download className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white font-serif">
                Télécharger l'Application Multiplateforme
              </h2>
              <p className="text-xs text-amber-300/80">
                Compatible Play Store (Android), App Store (iOS), Windows, Mac & Web PWA
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-white/10 text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Platform Selector */}
        <div className="grid grid-cols-4 border-b border-slate-200 bg-slate-50/80 p-2 gap-2 text-center shrink-0">
          <button
            type="button"
            onClick={() => setActivePlatform('playstore')}
            className={`p-2.5 rounded-xl text-xs font-bold transition-all flex flex-col items-center gap-1 cursor-pointer ${
              activePlatform === 'playstore'
                ? 'bg-white shadow-xs text-emerald-700 border border-emerald-300 ring-2 ring-emerald-500/10'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
            }`}
          >
            <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <Play className="w-3.5 h-3.5 fill-current" />
            </div>
            <span>Google Play</span>
          </button>

          <button
            type="button"
            onClick={() => setActivePlatform('appstore')}
            className={`p-2.5 rounded-xl text-xs font-bold transition-all flex flex-col items-center gap-1 cursor-pointer ${
              activePlatform === 'appstore'
                ? 'bg-white shadow-xs text-slate-900 border border-slate-300 ring-2 ring-slate-900/10'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
            }`}
          >
            <div className="w-7 h-7 rounded-lg bg-slate-100 text-slate-800 flex items-center justify-center">
              <Apple className="w-4 h-4 fill-current" />
            </div>
            <span>App Store (iOS)</span>
          </button>

          <button
            type="button"
            onClick={() => setActivePlatform('windows')}
            className={`p-2.5 rounded-xl text-xs font-bold transition-all flex flex-col items-center gap-1 cursor-pointer ${
              activePlatform === 'windows'
                ? 'bg-white shadow-xs text-blue-700 border border-blue-300 ring-2 ring-blue-500/10'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
            }`}
          >
            <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
              <Laptop className="w-3.5 h-3.5" />
            </div>
            <span>PC Windows</span>
          </button>

          <button
            type="button"
            onClick={() => setActivePlatform('mac')}
            className={`p-2.5 rounded-xl text-xs font-bold transition-all flex flex-col items-center gap-1 cursor-pointer ${
              activePlatform === 'mac'
                ? 'bg-white shadow-xs text-amber-700 border border-amber-300 ring-2 ring-amber-500/10'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
            }`}
          >
            <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
              <HardDrive className="w-3.5 h-3.5" />
            </div>
            <span>Mac & Linux</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-4 overflow-y-auto flex-1 min-h-0 text-slate-700 text-xs">
          {/* Play Store Tab */}
          {activePlatform === 'playstore' && (
            <div className="space-y-3 animate-in fade-in">
              <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200">
                <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                  <Play className="w-5 h-5 fill-current" />
                </div>
                <div>
                  <h3 className="font-bold text-emerald-950 text-sm">
                    Installation Android & Google Play Store (PWA / APK)
                  </h3>
                  <p className="text-[11px] text-emerald-800 mt-0.5">
                    L'application est certifiée PWA (Progressive Web App) et prête pour publication TWA sur Google Play Store.
                  </p>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <h4 className="font-bold text-slate-900">Procédure d'installation directe sur Android :</h4>
                <ol className="list-decimal list-inside space-y-1.5 text-slate-600">
                  <li>Ouvrez cette application dans le navigateur Google Chrome de votre smartphone.</li>
                  <li>Cliquez sur le bouton <strong>« Installer l'application »</strong> ci-dessous ou sur le menu (⋮) de Chrome.</li>
                  <li>Sélectionnez <strong>« Ajouter à l'écran d'accueil »</strong> ou <strong>« Installer »</strong>.</li>
                  <li>L'icône personnalisée apparaîtra avec vos autres applications et s'exécutera en plein écran 100% hors-ligne !</li>
                </ol>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-slate-600">
                <span className="font-semibold text-slate-800 block">Export pour les développeurs :</span>
                Le fichier <code>manifest.webmanifest</code> est validé et prêt à être converti en bundle <code>.aab</code> avec Bubblewrap pour le Play Store.
              </div>
            </div>
          )}

          {/* App Store Tab */}
          {activePlatform === 'appstore' && (
            <div className="space-y-3 animate-in fade-in">
              <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-100 border border-slate-300">
                <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
                  <Apple className="w-5 h-5 fill-current" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-950 text-sm">
                    Installation Apple iOS (iPhone & iPad)
                  </h3>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    Fonctionne nativement sur iOS sans passer par les délais de validation de l'App Store.
                  </p>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <h4 className="font-bold text-slate-900">Procédure d'installation sur iPhone / iPad :</h4>
                <ol className="list-decimal list-inside space-y-1.5 text-slate-600">
                  <li>Ouvrez le lien de l'application dans <strong>Safari</strong> sur votre iPhone ou iPad.</li>
                  <li>Appuyez sur le bouton <strong>Partager</strong> <Share2 className="w-3.5 h-3.5 inline text-blue-600" /> en bas de l'écran.</li>
                  <li>Faites défiler vers le bas et sélectionnez <strong>« Sur l'écran d'accueil »</strong> (icône avec un carré et un plus).</li>
                  <li>Validez en appuyant sur <strong>« Ajouter »</strong> en haut à droite.</li>
                  <li>L'application s'ouvre comme une vraie application iOS native avec son icône dédiée.</li>
                </ol>
              </div>
            </div>
          )}

          {/* Windows Tab */}
          {activePlatform === 'windows' && (
            <div className="space-y-3 animate-in fade-in">
              <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-blue-50 border border-blue-200">
                <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
                  <Laptop className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-blue-950 text-sm">
                    Installation PC Windows 10 & 11
                  </h3>
                  <p className="text-[11px] text-blue-800 mt-0.5">
                    Installez GES-E-PRO directement sur le bureau Windows avec raccourci barre des tâches.
                  </p>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <h4 className="font-bold text-slate-900">Installation en 1 clic :</h4>
                <p className="text-slate-600">
                  Sous Google Chrome, Microsoft Edge ou Brave, cliquez sur l'icône d'ordinateur avec flèche dans la barre d'adresse ou sur le bouton ci-dessous.
                </p>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  ✓ Fenêtre indépendante sans barre de navigation<br />
                  ✓ Fonctionnement 100% hors connexion internet garanti
                </div>
              </div>
            </div>
          )}

          {/* Mac & Linux Tab */}
          {activePlatform === 'mac' && (
            <div className="space-y-3 animate-in fade-in">
              <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-amber-50 border border-amber-200">
                <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0">
                  <HardDrive className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-amber-950 text-sm">
                    Installation Apple macOS & Linux
                  </h3>
                  <p className="text-[11px] text-amber-800 mt-0.5">
                    Intégration directe dans le dossier Applications et le Dock macOS.
                  </p>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <p className="text-slate-600">
                  Ouvrez l'application dans Chrome ou Safari, puis sélectionnez <strong>Fichier &gt; Ajouter au Dock</strong> (sur macOS Sonoma+) ou <strong>Installer l'application</strong> dans Chrome.
                </p>
              </div>
            </div>
          )}

          {isEmbeddedInIframe && directAppUrl && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <span>
                <strong>Mode aperçu détecté :</strong> Chrome et Safari autorisent l'installation uniquement depuis un onglet direct (hors cadre d'aperçu).
              </span>
              <a
                href={directAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-2 rounded-lg bg-slate-900 text-amber-400 font-bold text-[11px] inline-flex items-center justify-center gap-1.5 shrink-0"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Ouvrir en plein écran</span>
              </a>
            </div>
          )}

          {downloadNotice && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{downloadNotice}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-1.5 text-slate-500 text-[11px]">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Application signée et certifiée PWA</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-semibold text-xs transition-colors cursor-pointer"
            >
              Fermer
            </button>

            <button
              type="button"
              onClick={handleInstallClick}
              className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-2 transition-all shadow-md cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>
                {isInstalled
                  ? 'Déjà Installée'
                  : isInstallable
                  ? 'Installer en 1 Clic'
                  : 'Installer sur cet Appareil'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
