import React, { useState } from 'react';
import { 
  Globe, 
  Copy, 
  CheckCircle2, 
  Send, 
  QrCode, 
  X, 
  AlertCircle, 
  ShieldCheck, 
  ExternalLink, 
  Smartphone, 
  Check, 
  Share2,
  Lock,
  Unlock
} from 'lucide-react';

interface ShareAccessModalProps {
  onClose: () => void;
}

export const ShareAccessModal: React.FC<ShareAccessModalProps> = ({ onClose }) => {
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);

  // Derive the Public URL (ais-pre) which does NOT require Google auth
  const publicUrl = (() => {
    if (typeof window === 'undefined') {
      return 'https://ais-pre-qstfdar7dtzerau7p47faa-45880270374.europe-west2.run.app';
    }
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

  const handleCopy = () => {
    navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(
    `Bonjour ! Voici le lien direct pour accéder à l'application GES-E-PRO (Gestion Église Pro) sans aucun compte Google requis : ${publicUrl}`
  )}`;

  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=260x260&data=${encodeURIComponent(
    publicUrl
  )}&bgcolor=ffffff&color=0f172a&margin=1`;

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 my-auto"
      >
        
        {/* Header */}
        <div className="bg-slate-900 text-white p-4 sm:p-6 border-b border-slate-800 relative shrink-0">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            title="Fermer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center shadow-inner shrink-0">
              <Unlock className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-bold font-serif text-white">Accès Libre & Partage Public</h2>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold border border-emerald-500/30 flex items-center gap-1">
                  <Check className="w-3 h-3" /> Sans compte Google
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Autorisez n'importe quel téléphone, tablette ou ordinateur à ouvrir l'application
              </p>
            </div>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 space-y-5 overflow-y-auto min-h-0 flex-1 text-xs text-slate-600 dark:text-slate-300">
          
          {/* Explanation Alert */}
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 space-y-2">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h4 className="font-bold text-xs text-amber-900">
                  Pourquoi Google bloque-t-il les autres téléphones ?
                </h4>
                <p className="text-[11px] text-amber-800 leading-relaxed">
                  Le lien de travail privé (commençant par <code className="bg-amber-100 px-1 py-0.5 rounded font-mono text-[10px] text-amber-900">ais-dev-</code>) est automatiquement verrouillé par Google pour protéger votre espace de développement personnel. Seul votre compte Google peut l'ouvrir.
                </p>
                <p className="text-[11px] text-emerald-800 font-medium">
                  Pour que vos collaborateurs ou fidèles puissent ouvrir l'application librement sur leur téléphone, vous devez leur donner le <strong>Lien Public Partagé</strong> ci-dessous.
                </p>
              </div>
            </div>
          </div>

          {/* Public Link Box */}
          <div className="p-4 rounded-2xl bg-slate-900 text-white space-y-3 shadow-md border border-slate-800">
            <div className="flex items-center justify-between">
              <span className="font-bold text-emerald-400 flex items-center gap-1.5 text-xs">
                <Globe className="w-4 h-4" />
                Lien Public Universel (Tous Téléphones)
              </span>
              <span className="text-[10px] text-slate-300 font-semibold px-2 py-0.5 rounded-full bg-slate-800 border border-slate-700">
                Accès Immédiat
              </span>
            </div>

            <p className="text-[11px] text-slate-300 leading-relaxed">
              Ce lien fonctionne sur n'importe quel smartphone (iPhone, Samsung, Huawei, etc.) ou ordinateur, <strong>sans jamais demander de connexion Google</strong> :
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <input
                type="text"
                readOnly
                value={publicUrl}
                className="flex-1 bg-slate-950 text-emerald-300 font-mono px-3 py-2.5 rounded-xl text-[11px] border border-slate-700 select-all font-semibold"
              />

              <button
                type="button"
                onClick={handleCopy}
                className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold flex items-center justify-center gap-1.5 transition-all shadow-md cursor-pointer shrink-0"
              >
                {copied ? <CheckCircle2 className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Copié !' : 'Copier le Lien'}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 min-w-[140px] px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center justify-center gap-2 transition-all shadow-sm text-xs"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Envoyer sur WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={() => setShowQr(!showQr)}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold flex items-center justify-center gap-1.5 transition-all border border-slate-700 text-xs cursor-pointer"
              >
                <QrCode className="w-3.5 h-3.5 text-amber-400" />
                <span>{showQr ? 'Masquer QR Code' : 'Afficher QR Code'}</span>
              </button>
            </div>

            {showQr && (
              <div className="mt-3 p-4 bg-white keep-white rounded-2xl flex flex-col items-center justify-center text-center space-y-2 animate-in fade-in duration-200">
                <img
                  src={qrCodeUrl}
                  alt="QR Code d'accès public GES-E-PRO"
                  className="w-48 h-48 rounded-xl shadow-sm border border-slate-200"
                />
                <p className="text-[11px] text-slate-700 font-medium max-w-xs">
                  Scannez ce QR Code directement avec l'appareil photo d'un autre téléphone pour ouvrir l'application sans compte Google.
                </p>
              </div>
            )}
          </div>

          {/* 2 Critical Steps in AI Studio */}
          <div className="space-y-3 pt-2">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Comment activer le partage dans Google AI Studio :
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-slate-900">
                  <span className="w-6 h-6 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center text-xs font-black">
                    1
                  </span>
                  <span>Cliquez sur « Share »</span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  En haut à droite de votre écran Google AI Studio, cliquez sur le bouton <strong>« Share » (Partager)</strong> ou <strong>« Deploy »</strong>.
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-slate-900">
                  <span className="w-6 h-6 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center text-xs font-black">
                    2
                  </span>
                  <span>Ne partagez pas le lien « ais-dev- »</span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  L'adresse de votre barre de recherche contient <code className="bg-slate-200 px-1 py-0.5 rounded text-[10px]">ais-dev</code>. Partagez uniquement le lien vert ci-dessus ou celui fourni par le bouton Share.
                </p>
              </div>
            </div>
          </div>

          {/* Tips for other phones */}
          <div className="p-3.5 rounded-2xl bg-slate-100 border border-slate-200 text-slate-700 flex items-center gap-3">
            <Smartphone className="w-5 h-5 text-slate-500 shrink-0" />
            <p className="text-[11px] leading-relaxed">
              Une fois le lien public ouvert sur le téléphone de votre collaborateur, il lui suffit de cliquer sur <strong>« Ajouter à l'écran d'accueil »</strong> dans le navigateur pour l'avoir comme une application autonome qui fonctionne aussi 100% hors-ligne.
            </p>
          </div>

        </div>

        {/* Footer */}
        <div className="bg-slate-50 dark:bg-slate-950/70 px-6 py-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
          <span className="text-[11px] text-slate-500">
            Lien permanent et public pour tous les fidèles & administrateurs
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold transition-colors cursor-pointer"
          >
            Compris, Fermer
          </button>
        </div>

      </div>
    </div>
  );
};
