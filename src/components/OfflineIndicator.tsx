import React, { useState } from 'react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { WifiOff, Database, CheckCircle, ChevronUp, ChevronDown, X } from 'lucide-react';
import { StorageService } from '../services/storage';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const [expanded, setExpanded] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  if (isOnline) {
    return null;
  }

  if (dismissed) {
    return (
      <button
        onClick={() => setDismissed(false)}
        className="fixed bottom-4 left-4 z-50 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-bold text-xs shadow-lg hover:bg-amber-400 transition-all cursor-pointer"
        title="Voir l'état du mode hors-ligne"
      >
        <WifiOff className="w-3.5 h-3.5" />
        <span>Hors-ligne actif</span>
      </button>
    );
  }

  const membersCount = StorageService.getMembers().length;
  const contributionsCount = StorageService.getContributions().length;

  return (
    <div 
      id="pwa-offline-badge"
      className="fixed bottom-4 left-4 z-50 max-w-sm rounded-xl bg-slate-900/95 text-amber-300 border border-amber-500/50 shadow-2xl backdrop-blur-md animate-in slide-in-from-bottom-5 overflow-hidden transition-all"
    >
      <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500"></span>
          </span>
          <WifiOff className="w-4 h-4 text-amber-400 shrink-0" />
          <div className="leading-tight">
            <span className="font-semibold text-white text-xs block">Mode 100% Hors-Ligne Actif</span>
            <span className="text-[11px] text-amber-200/90">Toutes vos actions sont enregistrées localement</span>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setExpanded(!expanded)}
            className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800 transition"
            title={expanded ? 'Réduire' : 'Détails du stockage'}
          >
            {expanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={() => setDismissed(true)}
            className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800 transition"
            title="Masquer la notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {expanded && (
        <div className="px-3.5 pb-3 pt-1 border-t border-slate-800/80 text-xs text-slate-300 space-y-2 bg-slate-950/50">
          <p className="text-[11px] text-slate-300">
            Vous travaillez sans connexion internet. Aucune coupure de service : vos formulaires, présences, dons et fiches membres restent parfaitement opérationnels.
          </p>
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="bg-slate-900 p-2 rounded border border-slate-800 flex items-center gap-2">
              <Database className="w-3.5 h-3.5 text-amber-400" />
              <span><strong>{membersCount}</strong> membres stockés</span>
            </div>
            <div className="bg-slate-900 p-2 rounded border border-slate-800 flex items-center gap-2">
              <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
              <span><strong>{contributionsCount}</strong> dons enregistrés</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
