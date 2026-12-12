import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  RefreshCw,
  CheckCircle2,
  X,
  ShieldCheck,
  Zap,
  Clock,
  Smartphone,
  AlertTriangle,
  Wifi,
  WifiOff,
  Copy,
  Check,
  Wrench,
} from 'lucide-react';
import { appUpdateService, AppUpdateState } from '../services/appUpdateService';
import { buildAppVersionInfo } from '../data/appDocumentationRegistry';

interface AppUpdateNotificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyUpdate?: () => void;
}

export const APP_VERSION_INFO = buildAppVersionInfo();

export const AppUpdateNotificationModal: React.FC<AppUpdateNotificationModalProps> = ({
  isOpen,
  onClose,
  onApplyUpdate,
}) => {
  const [updateState, setUpdateState] = useState<AppUpdateState>(() => appUpdateService.getState());
  const liveVersionInfo = buildAppVersionInfo(updateState);
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateSuccess, setUpdateSuccess] = useState(false);
  const [copiedRepairLink, setCopiedRepairLink] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const handleStatus = (e: Event) => {
      const detail = (e as CustomEvent<AppUpdateState>).detail;
      if (detail) {
        setUpdateState(detail);
        if (!detail.isApplying) {
          setIsUpdating(false);
        }
      }
    };

    window.addEventListener('ges-app-update-status', handleStatus);
    appUpdateService.checkForUpdates(true, false).then((latest) => {
      setUpdateState(latest);
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('ges-app-update-status', handleStatus);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleCheckOnly = async () => {
    const latest = await appUpdateService.checkForUpdates(true, false);
    setUpdateState(latest);
  };

  const handleTriggerUpdate = async () => {
    setIsUpdating(true);
    setUpdateSuccess(true);
    if (onApplyUpdate) {
      onApplyUpdate();
    }
    await appUpdateService.applyUpdateAndReload(false);
  };

  const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-lg max-h-[92vh] flex flex-col my-auto overflow-hidden animate-in fade-in zoom-in-95"
      >
        {/* Banner Header */}
        <div className="bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white p-5 sm:p-6 relative overflow-hidden shrink-0">
          <div className="flex items-center justify-between relative z-10">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/30 text-amber-400 flex items-center justify-center">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-amber-400 uppercase tracking-wider">
                  {updateState.updateAvailable
                    ? 'Nouvelle Mise à Jour Prête'
                    : 'Synchronisation & Version'}
                </p>
                <h2 className="text-lg font-bold font-serif mt-0.5">
                  GES-E-PRO v{updateState.latestVersion || liveVersionInfo.currentVersion}
                </h2>
                <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
                  <Clock className="w-3.5 h-3.5" />
                  <span>
                    Installée : v{updateState.currentVersion} • {liveVersionInfo.releaseDate}
                  </span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors cursor-pointer"
              title="Fermer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6 space-y-4 text-xs overflow-y-auto flex-1 min-h-0">
          {/* Status Box */}
          <div
            className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
              updateState.updateAvailable
                ? 'bg-amber-50 border-amber-300 text-amber-950 dark:bg-amber-950/40 dark:border-amber-700 dark:text-amber-100'
                : 'bg-slate-50 border-slate-200 text-slate-800 dark:bg-slate-800/60 dark:border-slate-700 dark:text-slate-200'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Smartphone className="w-5 h-5 text-amber-600 shrink-0" />
              <div>
                <p className="font-bold">
                  {updateState.updateAvailable
                    ? `Version v${updateState.latestVersion} disponible pour cet appareil`
                    : `Cet appareil utilise la dernière version connue (v${updateState.currentVersion})`}
                </p>
                <p className="text-[11px] opacity-80">
                  {updateState.isChecking
                    ? 'Vérification du serveur en cours...'
                    : updateState.lastCheckedAt
                    ? `Dernière vérification : ${updateState.lastCheckedAt.toLocaleTimeString('fr-FR')}`
                    : 'Vérification automatique active à chaque ouverture'}
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={updateState.isChecking}
              onClick={handleCheckOnly}
              className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer shrink-0 disabled:opacity-50"
            >
              {updateState.isChecking ? 'Vérification...' : 'Vérifier'}
            </button>
          </div>

          {/* Device Health / Diagnostics */}
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border font-semibold ${
                isOnline
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-300'
                  : 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-300'
              }`}
            >
              {isOnline ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
              <span>{isOnline ? 'Connexion prête' : 'Hors-ligne'}</span>
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold">
              <span>
                Moteur PWA :{' '}
                {updateState.swStatus === 'active'
                  ? 'Actif'
                  : updateState.swStatus === 'waiting'
                  ? 'Mise à jour en attente'
                  : updateState.swStatus === 'installing'
                  ? 'Installation...'
                  : updateState.swStatus === 'unsupported'
                  ? 'Mode direct'
                  : 'Prêt'}
              </span>
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-mono">
              {updateState.currentBuildId}
            </span>
          </div>

          {updateState.lastError && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 flex items-start gap-2 text-[11.5px]">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{updateState.lastError}</span>
            </div>
          )}

          <div>
            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-xs uppercase tracking-wider flex items-center gap-2 mb-3">
              <Zap className="w-4 h-4 text-amber-600" />
              <span>Nouveautés & Améliorations Incluses :</span>
            </h3>

            <div className="space-y-2">
              {liveVersionInfo.changes.map((item, idx) => (
                <div
                  key={idx}
                  className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70 text-slate-700 dark:text-slate-300 flex items-start gap-2.5 leading-relaxed"
                >
                  <CheckCircle2 className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <p className="text-[11px] leading-tight">
              <strong>Zéro perte de données :</strong> Vos fiches membres, signatures conservées, cultes, reçus et paramètres restent 100% intacts. La mise à jour vide uniquement le cache système pour installer la version la plus récente sans aucun blocage.
            </p>
          </div>

          {/* Emergency Direct Repair URL for Old Installed Devices */}
          <div className="p-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-2.5">
            <div className="flex items-start gap-2.5">
              <Wrench className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="text-[11px] text-slate-700 dark:text-slate-200 leading-relaxed">
                <strong className="block text-slate-900 dark:text-white">
                  Un appareil reste bloqué sur une ancienne version installée ?
                </strong>
                <span>
                  Ouvrez directement l'adresse de déblocage ci-dessous sur cet appareil (ou envoyez-la via WhatsApp au collaborateur). Elle contourne l'ancien cache bloqué sans effacer vos données :
                </span>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <code className="flex-1 px-2.5 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10.5px] font-mono text-slate-700 dark:text-slate-300 truncate">
                {appUpdateService.getRepairUrl()}
              </code>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(appUpdateService.getRepairUrl()).catch(() => {});
                    setCopiedRepairLink(true);
                    setTimeout(() => setCopiedRepairLink(false), 2500);
                  }}
                  className="px-2.5 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 font-semibold text-[11px] flex items-center gap-1 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
                >
                  {copiedRepairLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedRepairLink ? 'Copié' : 'Copier'}</span>
                </button>
                <a
                  href="/api/app/update-repair"
                  className="px-2.5 py-2 rounded-lg bg-slate-900 dark:bg-amber-500 text-amber-400 dark:text-slate-950 font-bold text-[11px] flex items-center gap-1 hover:opacity-90"
                >
                  <span>Débloquer ici</span>
                </a>
              </div>
            </div>
          </div>

          {updateSuccess && (
            <div className="p-3 rounded-xl bg-emerald-100 text-emerald-900 font-semibold flex items-center justify-center gap-2 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Nettoyage du cache et rechargement de l'application en cours...</span>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="bg-slate-50 dark:bg-slate-950/60 p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 text-xs shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-semibold transition-colors cursor-pointer"
          >
            Plus tard
          </button>

          <button
            type="button"
            disabled={isUpdating}
            onClick={handleTriggerUpdate}
            className="flex-1 py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold flex items-center justify-center gap-2 transition-all shadow-md cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isUpdating ? 'animate-spin' : ''}`} />
            <span>
              {isUpdating
                ? 'Actualisation du cache...'
                : updateState.updateAvailable
                ? 'Installer la mise à jour maintenant'
                : 'Réparer le cache & Recharger'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
