import React, { useEffect, useState } from 'react';
import { Download, ExternalLink, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface FloatingPWAInstallPromptProps {
  onOpenInstallGuide: () => void;
  onInstallSuccess?: () => void;
}

const SESSION_DISMISS_KEY = 'ges_floating_install_dismissed_v1';

export const FloatingPWAInstallPrompt: React.FC<FloatingPWAInstallPromptProps> = ({
  onOpenInstallGuide,
  onInstallSuccess,
}) => {
  const {
    isInstallable,
    isInstalled,
    isEmbeddedInIframe,
    isIOS,
    install,
  } = usePWAInstall();

  const [isDismissed, setIsDismissed] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(SESSION_DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [isInstalling, setIsInstalling] = useState(false);

  // If browser just fired `beforeinstallprompt`, make sure the 1-click floating card appears
  useEffect(() => {
    if (isInstallable && !isInstalled) {
      setIsDismissed(false);
    }
  }, [isInstallable, isInstalled]);

  if (isInstalled || isDismissed) {
    return null;
  }

  const directAppUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/` : '/';

  const handleDismiss = () => {
    setIsDismissed(true);
    try {
      sessionStorage.setItem(SESSION_DISMISS_KEY, '1');
    } catch {
      // ignore storage errors
    }
  };

  const handleOneClickInstall = async () => {
    if (isInstallable) {
      setIsInstalling(true);
      try {
        const accepted = await install();
        if (accepted) {
          onInstallSuccess?.();
        }
      } finally {
        setIsInstalling(false);
      }
      return;
    }
    onOpenInstallGuide();
  };

  return (
    <div
      role="dialog"
      aria-label="Installer GES-E-PRO sur cet appareil"
      className="fixed bottom-4 right-4 z-[65] max-w-xs sm:max-w-sm w-[calc(100%-2rem)] bg-slate-900/95 backdrop-blur-md text-white rounded-2xl shadow-2xl border border-amber-500/40 p-3.5 animate-in fade-in slide-in-from-bottom-4"
    >
      <div className="flex items-start gap-3">
        <img
          src="/pwa-192x192.png"
          alt="GES-E-PRO"
          className="w-11 h-11 rounded-xl border border-amber-400/40 bg-slate-950 object-cover shrink-0 shadow-md"
        />

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[10px] font-black uppercase tracking-wider text-amber-400">
                Application prête
              </p>
              <h4 className="text-xs font-bold text-white leading-tight mt-0.5">
                Installer GES-E-PRO
              </h4>
            </div>
            <button
              type="button"
              onClick={handleDismiss}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
              title="Masquer"
              aria-label="Masquer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-[11px] text-slate-300 mt-1 leading-snug">
            {isInstallable
              ? 'Installez l’application en un clic sur votre écran d’accueil.'
              : isEmbeddedInIframe
              ? 'Ouvrez en plein écran pour installer l’icône sur cet appareil.'
              : isIOS
              ? 'Ajoutez GES-E-PRO sur votre écran d’accueil iPhone / iPad.'
              : 'Installez l’icône directe et utilisez GES-E-PRO hors connexion.'}
          </p>

          <div className="flex items-center gap-2 mt-2.5">
            {isInstallable ? (
              <button
                type="button"
                disabled={isInstalling}
                onClick={handleOneClickInstall}
                className="flex-1 py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-md transition-all cursor-pointer disabled:opacity-60"
              >
                <Download className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>{isInstalling ? 'Installation...' : 'Installer en 1 clic'}</span>
              </button>
            ) : isEmbeddedInIframe ? (
              <a
                href={directAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-md transition-all"
              >
                <ExternalLink className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Installer en 1 clic</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={handleOneClickInstall}
                className="flex-1 py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-md transition-all cursor-pointer"
              >
                <Smartphone className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Installer en 1 clic</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenInstallGuide}
              className="py-2 px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold text-[11px] cursor-pointer shrink-0"
            >
              Guide
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
