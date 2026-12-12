import React, { useState, useEffect } from 'react';
import { ChurchConfig } from '../types';
import { ChurchTeamSync } from '../services/churchTeamSyncService';
import { cloudSyncService } from '../services/cloudSyncService';
import {
  Cross,
  ShieldCheck,
  Smartphone,
  Globe,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  ArrowRight,
  Users,
  Building2,
  Mail,
  Hash,
} from 'lucide-react';

type VerificationMethod = 'code' | 'phone' | 'google';

interface DeviceChurchSetupModalProps {
  isOpen: boolean;
  isMandatory?: boolean;
  config: ChurchConfig;
  onLinked: (churchMeta: {
    churchName?: string;
    acronym?: string;
    churchCommunityCode?: string;
    churchMasterPhone?: string;
    churchMasterGoogleEmail?: string;
  }) => void;
  onOpenCollaboratorDomain: (prefillIdentifier?: string) => void;
  onConfigureNewChurch: (newChurch: {
    churchName: string;
    phone: string;
    email: string;
    code: string;
  }) => void;
  onClose?: () => void;
}

export const DeviceChurchSetupModal: React.FC<DeviceChurchSetupModalProps> = ({
  isOpen,
  isMandatory = false,
  config,
  onLinked,
  onOpenCollaboratorDomain,
  onConfigureNewChurch,
  onClose,
}) => {
  const [method, setMethod] = useState<VerificationMethod>('code');
  const [identifier, setIdentifier] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [verifiedChurch, setVerifiedChurch] = useState<{
    churchName: string;
    acronym: string;
    churchCommunityCode: string;
    churchMasterPhone: string;
    churchMasterGoogleEmail: string;
    leadPastor?: string;
    logoUrl?: string;
  } | null>(null);

  // Pastor initial setup view toggle
  const [viewMode, setViewMode] = useState<'link' | 'new_church'>('link');
  const [newChurchName, setNewChurchName] = useState(config.churchName || '');
  const [newChurchPhone, setNewChurchPhone] = useState(config.phone || '');
  const [newChurchEmail, setNewChurchEmail] = useState(config.email || '');
  const [newChurchCode, setNewChurchCode] = useState(() => {
    const syncCfg = ChurchTeamSync.getConnectionConfig(config);
    return syncCfg.churchCommunityCode || 'GES-7749';
  });

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setVerifiedChurch(null);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || isMandatory || !onClose) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isMandatory, onClose]);

  if (!isOpen) return null;

  const placeholderByMethod: Record<VerificationMethod, string> = {
    code: 'Ex : GES-3456 ou GES-7749',
    phone: 'Ex : +225 07 00 12 34 56',
    google: 'Ex : eglise.gespro@gmail.com',
  };

  const labelByMethod: Record<VerificationMethod, string> = {
    code: "Code d'identification de l'Église *",
    phone: "Numéro de téléphone officiel de l'Église *",
    google: "Adresse / Compte Google de l'Église *",
  };

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = identifier.trim();
    if (!trimmed) {
      setError('Veuillez saisir votre Code Église, Numéro de téléphone ou Compte Google.');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      let matchedData: any = null;
      let matchedBy: VerificationMethod = method;

      // 1. Try server verification first
      try {
        const res = await fetch('/api/church/verify-device', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ identifier: trimmed }),
        });
        const json = await res.json().catch(() => ({}));
        if (res.ok && json.success && json.church) {
          matchedData = json.church;
          matchedBy = json.matchedBy || method;
        }
      } catch {
        // Offline / network fallback handled below
      }

      // 2. Always check local installed account/code cache if server didn't match (supports legacy/custom codes)
      if (!matchedData) {
        const localRes = ChurchTeamSync.verifyChurchLocally(trimmed, config);
        if (localRes.matched && localRes.church) {
          matchedData = localRes.church;
          matchedBy = localRes.matchedBy || method;
        }
      }

      if (!matchedData) {
        setError(
          "Impossible de reconnaître cette église avec l'identifiant saisi. Vérifiez le code, le numéro ou l'e-mail Google."
        );
        setIsLoading(false);
        return;
      }

      // Link device locally & sync team config without wiping existing account codes/collaborators
      const currentTeamCfg = ChurchTeamSync.getConnectionConfig(config);
      const hasExistingData = ChurchTeamSync.hasExistingAccountOrSavedData();
      ChurchTeamSync.saveConnectionConfig(
        {
          ...currentTeamCfg,
          churchMasterPhone:
            (hasExistingData ? currentTeamCfg.churchMasterPhone : '') ||
            matchedData.churchMasterPhone ||
            currentTeamCfg.churchMasterPhone,
          churchMasterGoogleEmail:
            (hasExistingData ? currentTeamCfg.churchMasterGoogleEmail : '') ||
            matchedData.churchMasterGoogleEmail ||
            currentTeamCfg.churchMasterGoogleEmail,
          churchCommunityCode:
            (hasExistingData ? currentTeamCfg.churchCommunityCode : '') ||
            matchedData.churchCommunityCode ||
            currentTeamCfg.churchCommunityCode,
        },
        true
      );

      ChurchTeamSync.markDeviceChurchLinked({
        identifier: trimmed,
        matchedBy,
        churchCode: matchedData.churchCommunityCode,
        churchName: matchedData.churchName,
      });

      setVerifiedChurch(matchedData);
      await cloudSyncService.pullServerState(true);
    } finally {
      setIsLoading(false);
    }
  };

  const hasExistingLocalAccount = ChurchTeamSync.hasExistingAccountOrSavedData();

  const handleContinuePreservingExistingAccount = () => {
    const existingLink = ChurchTeamSync.getDeviceChurchLink();
    const teamCfg = ChurchTeamSync.getConnectionConfig(config);
    onLinked({
      churchName: config.churchName || existingLink.churchName,
      acronym: config.acronym,
      churchCommunityCode: teamCfg.churchCommunityCode || existingLink.churchCode,
      churchMasterPhone: config.phone || teamCfg.churchMasterPhone,
      churchMasterGoogleEmail: config.email || teamCfg.churchMasterGoogleEmail,
    });
  };

  const handleConfirmEnter = () => {
    if (!verifiedChurch) return;
    onLinked(verifiedChurch);
  };

  const handleCreateNewChurch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChurchName.trim()) {
      setError("Veuillez saisir le nom de votre église.");
      return;
    }
    if (!newChurchPhone.trim() && !newChurchEmail.trim() && !newChurchCode.trim()) {
      setError("Veuillez renseigner au moins un identifiant (Code Église, Numéro ou Compte Google).");
      return;
    }

    const cleanCode =
      newChurchCode.trim().toUpperCase() ||
      `GES-${newChurchPhone.replace(/[^\d]/g, '').slice(-4) || '7749'}`;

    onConfigureNewChurch({
      churchName: newChurchName.trim(),
      phone: newChurchPhone.trim(),
      email: newChurchEmail.trim(),
      code: cleanCode,
    });
  };

  return (
    <div
      onClick={!isMandatory && onClose ? onClose : undefined}
      className="fixed inset-0 z-[75] overflow-y-auto bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 animate-in fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-xl max-h-[92vh] flex flex-col overflow-hidden my-auto"
      >
        {/* Top Header */}
        <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-slate-800 text-white p-4 sm:p-6 border-b border-slate-800 relative shrink-0">
          {!isMandatory && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              title="Fermer"
            >
              <X className="w-5 h-5" />
            </button>
          )}

          <div className="flex items-center gap-3.5 pr-8">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center shadow-inner shrink-0">
              {config.logoUrl ? (
                <img
                  src={config.logoUrl}
                  alt={config.acronym}
                  className="w-9 h-9 object-contain"
                />
              ) : (
                <Cross className="w-6 h-6 stroke-[2.5]" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-bold font-serif text-white">
                  Activation de l'Appareil Installé
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold border border-emerald-500/30">
                  Liaison Église Requise
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5 leading-snug">
                Reliez cet appareil à votre église avec votre <strong>Code Église</strong>,{' '}
                <strong>Numéro officiel</strong> ou <strong>Compte Google</strong>.
              </p>
            </div>
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-2 mt-4 bg-slate-950/60 p-1 rounded-2xl border border-slate-800 text-xs">
            <button
              type="button"
              onClick={() => {
                setViewMode('link');
                setError('');
              }}
              className={`py-2 px-3 rounded-xl font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                viewMode === 'link'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>Rejoindre mon Église</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode('new_church');
                setError('');
              }}
              className={`py-2 px-3 rounded-xl font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                viewMode === 'new_church'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Building2 className="w-3.5 h-3.5 shrink-0" />
              <span>Nouvelle Église (Pasteur)</span>
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-6 space-y-5 overflow-y-auto min-h-0 flex-1">
          {hasExistingLocalAccount && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 text-emerald-950 dark:text-emerald-100 text-xs space-y-2.5">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Compte et données existants détectés sur cet appareil</p>
                  <p className="text-[11px] opacity-90 mt-0.5">
                    Toutes vos informations enregistrées (membres, finances, formations, codes et signatures) sont déjà conservées.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleContinuePreservingExistingAccount}
                className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
                <span>Conserver mes informations enregistrées et continuer</span>
              </button>
            </div>
          )}

          {error && (
            <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex items-start gap-2.5 animate-in fade-in">
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {viewMode === 'link' ? (
            verifiedChurch ? (
              /* Verified Confirmation View */
              <div className="space-y-4 animate-in fade-in">
                <div className="p-5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border-2 border-emerald-400 dark:border-emerald-700 text-center space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-white flex items-center justify-center mx-auto shadow-md">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                      Église Reconnue & Synchronisée
                    </span>
                    <h3 className="text-lg font-black text-slate-900 dark:text-white mt-0.5">
                      {verifiedChurch.churchName} ({verifiedChurch.acronym})
                    </h3>
                    {verifiedChurch.leadPastor && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                        {verifiedChurch.leadPastor}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 text-[11px] text-left">
                    <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800">
                      <span className="text-slate-500 dark:text-slate-400 block">Code Église</span>
                      <strong className="font-mono text-amber-700 dark:text-amber-400">
                        {verifiedChurch.churchCommunityCode}
                      </strong>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800">
                      <span className="text-slate-500 dark:text-slate-400 block">Numéro officiel</span>
                      <strong className="font-mono text-slate-800 dark:text-slate-200">
                        {verifiedChurch.churchMasterPhone}
                      </strong>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800">
                      <span className="text-slate-500 dark:text-slate-400 block">Compte Google</span>
                      <strong className="font-mono text-slate-800 dark:text-slate-200 break-all">
                        {verifiedChurch.churchMasterGoogleEmail}
                      </strong>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <button
                    type="button"
                    onClick={handleConfirmEnter}
                    className="flex-1 py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer"
                  >
                    <span>Continuer vers l'Application</span>
                    <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenCollaboratorDomain(verifiedChurch.churchCommunityCode)}
                    className="py-3 px-4 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-amber-300 font-bold text-xs flex items-center justify-center gap-2 border border-slate-700 transition-all cursor-pointer"
                  >
                    <KeyRound className="w-4 h-4" />
                    <span>Je suis Collaborateur (Recevoir mon mot de passe)</span>
                  </button>
                </div>
              </div>
            ) : (
              /* Church Identifier Entry Form */
              <div className="space-y-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2">
                    Choisissez votre méthode d'identification :
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setMethod('code');
                        setError('');
                      }}
                      className={`p-3 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1.5 ${
                        method === 'code'
                          ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 ring-1 ring-amber-500'
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Hash className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                      <span className="font-bold text-xs">Code Église</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setMethod('phone');
                        setError('');
                      }}
                      className={`p-3 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1.5 ${
                        method === 'phone'
                          ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 ring-1 ring-amber-500'
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Smartphone className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <span className="font-bold text-xs">Numéro Tél</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setMethod('google');
                        setError('');
                      }}
                      className={`p-3 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1.5 ${
                        method === 'google'
                          ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 ring-1 ring-amber-500'
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Mail className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                      <span className="font-bold text-xs">Compte Google</span>
                    </button>
                  </div>
                </div>

                <form onSubmit={handleVerifySubmit} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                      {labelByMethod[method]}
                    </label>
                    <input
                      type={method === 'google' ? 'email' : 'text'}
                      value={identifier}
                      onChange={(e) => {
                        setIdentifier(e.target.value);
                        setError('');
                      }}
                      placeholder={placeholderByMethod[method]}
                      className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 text-sm font-mono font-semibold focus:outline-hidden focus:ring-2 focus:ring-amber-500"
                      autoFocus
                    />
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
                      Demandez ce code, ce numéro officiel ou ce compte Google au Pasteur Principal de votre église.
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Vérification de l'église en cours...</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-4 h-4 stroke-[2.5]" />
                        <span>Valider et Lier cet Appareil à l'Église</span>
                      </>
                    )}
                  </button>
                </form>

                {/* Direct Collaborator Portal Bridge */}
                <div className="p-4 rounded-2xl bg-slate-900 text-white border border-slate-800 space-y-2.5">
                  <div className="flex items-start gap-2.5">
                    <Users className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                    <div className="text-xs">
                      <h4 className="font-bold text-amber-300">
                        Vous êtes Collaborateur du Pasteur ?
                      </h4>
                      <p className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">
                        Accédez au <strong>Domaine des Collaborateurs</strong> pour recevoir automatiquement le mot de passe d'accès attribué par votre Pasteur.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenCollaboratorDomain(identifier.trim())}
                    className="w-full py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-amber-500/40 text-amber-300 font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Globe className="w-4 h-4" />
                    <span>Ouvrir le Domaine Collaborateurs (Recevoir mon mot de passe)</span>
                  </button>
                </div>
              </div>
            )
          ) : (
            /* Pastor Initial New Church Setup Form */
            <form onSubmit={handleCreateNewChurch} className="space-y-3.5 text-xs">
              <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-950 dark:text-amber-100">
                <p className="text-[11px] leading-relaxed">
                  <strong>Pasteur Principal :</strong> définissez ci-dessous les identifiants officiels de votre église. Vos collaborateurs et nouveaux appareils utiliseront ce Code Église, ce Numéro ou ce Compte Google pour se connecter.
                </p>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                  Nom officiel de l'Église *
                </label>
                <input
                  type="text"
                  required
                  value={newChurchName}
                  onChange={(e) => setNewChurchName(e.target.value)}
                  placeholder="Ex : Grande Mission Évangélique"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                    Numéro officiel / WhatsApp *
                  </label>
                  <input
                    type="text"
                    value={newChurchPhone}
                    onChange={(e) => setNewChurchPhone(e.target.value)}
                    placeholder="+225 07 00 12 34 56"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                    Code Église Unique *
                  </label>
                  <input
                    type="text"
                    value={newChurchCode}
                    onChange={(e) => setNewChurchCode(e.target.value.toUpperCase())}
                    placeholder="GES-7749"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-amber-700 dark:text-amber-400 font-mono font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                  Compte Google / Gmail officiel de l'Église
                </label>
                <input
                  type="email"
                  value={newChurchEmail}
                  onChange={(e) => setNewChurchEmail(e.target.value)}
                  placeholder="eglise.officiel@gmail.com"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-slate-900 dark:bg-amber-500 hover:bg-slate-800 dark:hover:bg-amber-400 text-white dark:text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Enregistrer mon Église et Activer cet Appareil</span>
              </button>
            </form>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 bg-slate-50 dark:bg-slate-950/70 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            <span>Protection multi-églises & synchronisation temps réel</span>
          </span>
          {!isMandatory && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="font-bold text-slate-700 dark:text-slate-200 hover:underline cursor-pointer"
            >
              Fermer
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
