import React, { useState, useEffect } from 'react';
import { BellRing, Check, ArrowRight, X } from 'lucide-react';

interface NotificationBannerProps {
  onOpenModal: () => void;
}

export const NotificationBanner: React.FC<NotificationBannerProps> = ({ onOpenModal }) => {
  const [isDismissed, setIsDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('ges_notif_banner_dismissed_v1') === 'true';
    } catch {
      return false;
    }
  });
  const [permStatus, setPermStatus] = useState<NotificationPermission | 'unsupported'>('default');

  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setPermStatus(Notification.permission);
    } else {
      setPermStatus('unsupported');
    }

    const handlePermChange = (e: any) => {
      if (e.detail?.status) {
        setPermStatus(e.detail.status);
      }
    };
    window.addEventListener('ges-notification-permission-changed', handlePermChange);
    return () => window.removeEventListener('ges-notification-permission-changed', handlePermChange);
  }, []);

  // Don't show if granted, unsupported, or permanently dismissed
  if (isDismissed || permStatus === 'granted' || permStatus === 'unsupported') {
    return null;
  }

  const handleQuickGrant = async () => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      try {
        const res = await Notification.requestPermission();
        setPermStatus(res);
        if (res !== 'granted') {
          onOpenModal();
        }
      } catch {
        onOpenModal();
      }
    } else {
      onOpenModal();
    }
  };

  const handleDismiss = () => {
    setIsDismissed(true);
    try {
      localStorage.setItem('ges_notif_banner_dismissed_v1', 'true');
    } catch {
      // ignore
    }
  };

  return (
    <div className="bg-gradient-to-r from-amber-600 via-orange-600 to-amber-700 text-white px-3 sm:px-4 py-2.5 shadow-md flex items-center justify-between gap-3 text-xs border-b border-amber-500/40 animate-in slide-in-from-top duration-300">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-7 h-7 rounded-lg bg-white/20 flex items-center justify-center shrink-0">
          <BellRing className="w-4 h-4 text-white animate-bounce" />
        </div>
        <div className="min-w-0">
          <span className="font-black text-amber-100 uppercase tracking-wider text-[10px] block">
            Notifications Pastorales & Événements
          </span>
          <p className="truncate text-white font-semibold text-xs sm:text-[13px]">
            {permStatus === 'denied'
              ? 'Les notifications sont bloquées dans votre navigateur.'
              : 'Activez les notifications pour recevoir les alertes et messages de l\'église sur cet appareil.'}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={permStatus === 'denied' ? onOpenModal : handleQuickGrant}
          className="px-3 py-1.5 rounded-lg bg-white text-slate-900 hover:bg-amber-100 font-extrabold text-xs flex items-center gap-1.5 shadow-sm active:scale-95 transition-all cursor-pointer"
        >
          <span>{permStatus === 'denied' ? 'Débloquer...' : 'Accorder la permission'}</span>
          <ArrowRight className="w-3.5 h-3.5 text-amber-700" />
        </button>

        <button
          type="button"
          onClick={handleDismiss}
          title="Fermer ce rappel"
          className="p-1 rounded-md text-white/80 hover:text-white hover:bg-black/10 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
