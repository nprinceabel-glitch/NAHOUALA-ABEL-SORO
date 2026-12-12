import React from 'react';
import { UserRole } from '../types';
import { ROLE_DEFINITIONS } from '../lib/permissions';
import { ShieldAlert, Lock, ArrowRight, UserCheck } from 'lucide-react';

interface RestrictedAccessViewProps {
  moduleName: string;
  moduleDescription: string;
  currentRole: UserRole;
  onUnlockOrSwitchRole: () => void;
  accessBadge?: string;
  securityNote?: string;
  actionLabel?: string;
}

export const RestrictedAccessView: React.FC<RestrictedAccessViewProps> = ({
  moduleName,
  moduleDescription,
  currentRole,
  onUnlockOrSwitchRole,
  accessBadge = 'Rubrique Non Autorisée pour ce Collaborateur',
  securityNote = 'Conformément aux règles de sécurité de GES-E-PRO, chaque collaborateur accède uniquement aux rubriques et informations qui concernent son service. L\'accès complet est réservé au Pasteur Fondateur, Pasteur de Région et Pasteur Principal.',
  actionLabel = 'Changer de Profil / S\'authentifier',
}) => {
  const currentRoleDef = ROLE_DEFINITIONS[currentRole] || ROLE_DEFINITIONS.secretariat;

  return (
    <div className="min-h-[500px] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-slate-200 shadow-xl text-center space-y-6 animate-in fade-in zoom-in-95">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 uppercase tracking-wider inline-flex items-center gap-1.5">
            <Lock className="w-3 h-3" />
            {accessBadge}
          </span>
          <h2 className="text-xl font-bold font-serif text-slate-900">
            Module {moduleName} Protégé
          </h2>
          <p className="text-xs text-slate-500">
            {moduleDescription}
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-left text-xs space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span>Votre profil actuel :</span>
            <span className="font-semibold text-slate-800">{currentRoleDef.title.split('/')[0]}</span>
          </div>
          <div className="flex items-center justify-between text-slate-500">
            <span>Niveau d'habilitation :</span>
            <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-700 font-mono text-[10px] font-bold">
              {currentRoleDef.badge}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 pt-1 border-t border-slate-200/60">
            {securityNote}
          </p>
        </div>

        <button
          type="button"
          onClick={onUnlockOrSwitchRole}
          className="w-full py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md cursor-pointer"
        >
          <UserCheck className="w-4 h-4 stroke-[2.5]" />
          <span>{actionLabel}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
