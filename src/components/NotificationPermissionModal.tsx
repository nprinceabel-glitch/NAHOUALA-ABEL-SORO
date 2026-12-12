import React, { useState, useEffect } from 'react';
import {
  Bell,
  BellRing,
  BellOff,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Smartphone,
  Laptop,
  ArrowRight,
  Volume2,
  X,
  Sparkles,
  RefreshCw,
  Info
} from 'lucide-react';
import { AlarmSound } from '../services/alarmSound';

interface NotificationPermissionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPermissionGranted?: () => void;
}

export const NotificationPermissionModal: React.FC<NotificationPermissionModalProps> = ({
  isOpen,
  onClose,
  onPermissionGranted,
}) => {
  const [permStatus, setPermStatus] = useState<NotificationPermission | 'unsupported'>('default');
  const [isRequesting, setIsRequesting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

  const checkStatus = () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPermStatus('unsupported');
    } else {
      setPermStatus(Notification.permission);
    }
  };

  useEffect(() => {
    if (isOpen) {
      checkStatus();
      setFeedback(null);
    }
  }, [isOpen]);

  useEffect(() => {
    const handlePermChange = (e: any) => {
      if (e.detail?.status) {
        setPermStatus(e.detail.status);
      } else {
        checkStatus();
      }
    };
    window.addEventListener('ges-notification-permission-changed', handlePermChange);
    return () => window.removeEventListener('ges-notification-permission-changed', handlePermChange);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleGrantPermission = async () => {
    setIsRequesting(true);
    setFeedback(null);

    try {
      const res = await AlarmSound.requestNotificationPermission();
      setPermStatus(res.status);

      if (res.granted) {
        setFeedback({
          type: 'success',
          text: 'Permission accordée avec succès ! Les alertes pastorales et sonneries retentiront désormais sur cet appareil.'
        });
        if (onPermissionGranted) onPermissionGranted();
      } else if (res.status === 'denied') {
        setFeedback({
          type: 'error',
          text: 'Les notifications sont actuellement bloquées dans votre navigateur. Suivez les étapes de déblocage ci-dessous.'
        });
      } else {
        setFeedback({
          type: 'info',
          text: 'La demande d\'autorisation a été fermée sans être acceptée. Cliquez à nouveau sur « Accorder la permission ».'
        });
      }
    } catch {
      setFeedback({
        type: 'error',
        text: 'Une erreur est survenue lors de la demande d\'autorisation.'
      });
    } finally {
      setIsRequesting(false);
    }
  };

  const handleTestNotification = async () => {
    await AlarmSound.sendNotification(
      '🔔 Test de Notification • GES-E-PRO',
      'Félicitations ! Les notifications système fonctionnent parfaitement sur cet appareil.'
    );
    setFeedback({
      type: 'success',
      text: 'Notification de test envoyée avec succès ! Regardez en haut de votre écran ou dans votre barre de notifications.'
    });
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[70] flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200 dark:border-slate-800 animate-in zoom-in-95 duration-200 flex flex-col max-h-[92vh] my-auto"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 px-5 sm:px-6 py-4 sm:py-5 text-white flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/40 flex items-center justify-center shadow-inner">
              <BellRing className="w-5 h-5 animate-bounce" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black tracking-tight text-white flex items-center gap-2">
                Permission des Notifications
              </h2>
              <p className="text-xs text-amber-300/90 font-medium">
                Alertes & carillons sonores des visites pastorales
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 min-h-0 space-y-5">
          {/* Feedback banner */}
          {feedback && (
            <div
              className={`p-3.5 rounded-2xl text-xs font-semibold flex items-start gap-2.5 animate-in fade-in duration-150 ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 text-emerald-900 border border-emerald-300'
                  : feedback.type === 'error'
                  ? 'bg-rose-50 text-rose-900 border border-rose-300'
                  : 'bg-blue-50 text-blue-900 border border-blue-300'
              }`}
            >
              {feedback.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />}
              {feedback.type === 'error' && <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />}
              {feedback.type === 'info' && <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />}
              <span className="flex-1">{feedback.text}</span>
            </div>
          )}

          {/* Current Status Box */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  permStatus === 'granted'
                    ? 'bg-emerald-100 text-emerald-700'
                    : permStatus === 'denied'
                    ? 'bg-rose-100 text-rose-700'
                    : 'bg-amber-100 text-amber-700'
                }`}
              >
                {permStatus === 'granted' && <CheckCircle2 className="w-5 h-5" />}
                {permStatus === 'denied' && <BellOff className="w-5 h-5" />}
                {permStatus === 'default' && <Bell className="w-5 h-5" />}
                {permStatus === 'unsupported' && <AlertTriangle className="w-5 h-5" />}
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">
                  État sur cet appareil
                </span>
                <p className="text-sm font-black text-slate-900 truncate">
                  {permStatus === 'granted' && '✅ Notifications Autorisées'}
                  {permStatus === 'denied' && '🚫 Notifications Bloquées'}
                  {permStatus === 'default' && '⏳ En attente de votre accord'}
                  {permStatus === 'unsupported' && '⚠️ Navigateur non compatible'}
                </p>
              </div>
            </div>

            {permStatus === 'granted' ? (
              <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-black shrink-0 border border-emerald-300">
                Actif
              </span>
            ) : (
              <button
                type="button"
                onClick={checkStatus}
                title="Actualiser l'état"
                className="p-1.5 rounded-lg bg-white hover:bg-slate-200 border border-slate-300 text-slate-600 text-xs transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Action Trigger Area */}
          {permStatus !== 'granted' && permStatus !== 'unsupported' && (
            <div className="space-y-3">
              <div className="p-4 rounded-2xl bg-amber-50/90 dark:bg-amber-950/35 border border-amber-300/80 dark:border-amber-600/40">
                <h3 className="text-xs font-black text-amber-950 dark:text-amber-200 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  Pourquoi activer les notifications ?
                </h3>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  L'accord des notifications permet à <strong>GES-E-PRO</strong> de vous transmettre
                  les rappels de <strong>visite pastorale</strong> et les communications importantes de l'église, même lorsque
                  vous naviguez sur un autre onglet.
                </p>
              </div>

              <button
                type="button"
                onClick={handleGrantPermission}
                disabled={isRequesting}
                className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:from-emerald-500 hover:to-teal-500 text-white text-sm font-black flex items-center justify-center gap-2 shadow-lg shadow-emerald-700/20 active:scale-98 transition-all cursor-pointer disabled:opacity-50"
              >
                {isRequesting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Demande en cours...</span>
                  </>
                ) : (
                  <>
                    <BellRing className="w-4 h-4" />
                    <span>Accorder la Permission Maintenant</span>
                    <ArrowRight className="w-4 h-4 ml-1" />
                  </>
                )}
              </button>

              <p className="text-[11px] text-center text-slate-500">
                Une boîte de dialogue de votre navigateur va apparaître : cliquez sur <strong>« Autoriser »</strong> (ou <strong>« Allow »</strong>).
              </p>
            </div>
          )}

          {/* If already granted */}
          {permStatus === 'granted' && (
            <div className="space-y-3">
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2">
                <p className="text-xs text-emerald-900 font-medium">
                  Les notifications sont pleinement opérationnelles sur cet appareil.
                </p>
                <div className="pt-2 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleTestNotification}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-2 shadow-xs cursor-pointer transition-colors"
                  >
                    <BellRing className="w-4 h-4" />
                    <span>Tester la notification</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* If Denied: Step-by-step unblock instructions */}
          {permStatus === 'denied' && (
            <div className="space-y-3.5 pt-2 border-t border-slate-200">
              <div className="flex items-center gap-2 text-rose-800">
                <Lock className="w-4 h-4" />
                <h4 className="text-xs font-black uppercase tracking-wider">
                  Comment débloquer les notifications dans votre navigateur :
                </h4>
              </div>

              <div className="space-y-2.5 text-xs text-slate-700">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-2.5">
                  <Laptop className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-slate-900 block font-bold">Sur Ordinateur (Chrome, Edge, Brave, Firefox) :</strong>
                    <ol className="list-decimal list-inside space-y-1 mt-1 text-[11px] text-slate-600">
                      <li>Cliquez sur l'icône de <strong>cadenas 🔒</strong> ou de <strong>réglages</strong> à gauche de l'adresse web tout en haut.</li>
                      <li>Trouvez la ligne <strong>« Notifications »</strong> et passez-la sur <strong>« Autoriser »</strong>.</li>
                      <li>Rechargez la page.</li>
                    </ol>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-2.5">
                  <Smartphone className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-slate-900 block font-bold">Sur Smartphone Android :</strong>
                    <ol className="list-decimal list-inside space-y-1 mt-1 text-[11px] text-slate-600">
                      <li>Dans Chrome, touchez les <strong>trois points verticaux (⋮)</strong> en haut à droite.</li>
                      <li>Allez dans <strong>Paramètres &gt; Paramètres des sites &gt; Notifications</strong>.</li>
                      <li>Trouvez ce site et appuyez sur <strong>« Autoriser »</strong>.</li>
                    </ol>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-2.5">
                  <Smartphone className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-slate-900 block font-bold">Sur iPhone / iPad (iOS) :</strong>
                    <p className="mt-1 text-[11px] text-slate-600 leading-relaxed">
                      Depuis iOS 16.4, ajoutez d'abord l'application à votre écran d'accueil via le menu <em>Partager &gt; Sur l'écran d'accueil</em>, puis ouvrez-la depuis l'icône pour autoriser les notifications.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-slate-50 px-6 py-3.5 border-t border-slate-200 flex items-center justify-between shrink-0">
          <span className="text-[11px] text-slate-500 font-medium">
            Confidentialité garantie : aucune donnée personnelle n'est transmise.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold cursor-pointer transition-colors"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};
