import React, { useState, useEffect } from 'react';
import { ChurchConfig, CollaboratorAccount, UserRole } from '../types';
import { ChurchTeamSync } from '../services/churchTeamSyncService';
import { SecurityService, ROLE_DEFINITIONS } from '../lib/permissions';
import { cloudSyncService } from '../services/cloudSyncService';
import {
  Globe,
  KeyRound,
  ShieldCheck,
  Smartphone,
  UserCheck,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Copy,
  Check,
  Eye,
  EyeOff,
  Unlock,
  ArrowRight,
  X,
  Cross,
  Sparkles,
  Inbox,
  Lock,
} from 'lucide-react';

interface CollaboratorDomainModalProps {
  isOpen: boolean;
  isStandaloneDomain?: boolean;
  initialChurchIdentifier?: string;
  config: ChurchConfig;
  onClose?: () => void;
  onExitDomainToApp?: () => void;
  onAuthenticated: (role: UserRole, collaborator?: CollaboratorAccount) => void;
}

export const CollaboratorDomainModal: React.FC<CollaboratorDomainModalProps> = ({
  isOpen,
  isStandaloneDomain = false,
  initialChurchIdentifier,
  config,
  onClose,
  onExitDomainToApp,
  onAuthenticated,
}) => {
  const [domainTab, setDomainTab] = useState<'receive' | 'direct_login'>('receive');

  const defaultChurchId = (() => {
    if (initialChurchIdentifier) return initialChurchIdentifier;
    const link = ChurchTeamSync.getDeviceChurchLink();
    if (link.linked && (link.churchCode || link.identifier)) {
      return link.churchCode || link.identifier || '';
    }
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const urlChurch = params.get('church');
      if (urlChurch) return urlChurch;
    }
    return ChurchTeamSync.getConnectionConfig(config).churchCommunityCode || '';
  })();

  const [churchIdentifier, setChurchIdentifier] = useState<string>(defaultChurchId);
  const [collaboratorQuery, setCollaboratorQuery] = useState<string>('');
  const [directPassword, setDirectPassword] = useState<string>('');

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(true);
  const [copiedPass, setCopiedPass] = useState<boolean>(false);
  const [copiedDomain, setCopiedDomain] = useState<boolean>(false);

  const [receivedAccess, setReceivedAccess] = useState<{
    church: {
      churchName: string;
      acronym: string;
      churchCommunityCode: string;
      churchMasterPhone?: string;
      churchMasterGoogleEmail?: string;
    };
    collaborator: CollaboratorAccount;
  } | null>(null);

  useEffect(() => {
    if (initialChurchIdentifier) {
      setChurchIdentifier(initialChurchIdentifier);
    }
  }, [initialChurchIdentifier]);

  useEffect(() => {
    if (!isOpen || isStandaloneDomain || !onClose) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isStandaloneDomain, onClose]);

  if (!isOpen) return null;

  const collaboratorDomainUrl = ChurchTeamSync.getCollaboratorDomainUrl(config);

  const handleCopyDomainUrl = () => {
    navigator.clipboard.writeText(collaboratorDomainUrl);
    setCopiedDomain(true);
    setTimeout(() => setCopiedDomain(false), 2500);
  };

  const handleCopyAttributedPassword = (pwd: string) => {
    navigator.clipboard.writeText(pwd);
    setCopiedPass(true);
    setTimeout(() => setCopiedPass(false), 2500);
  };

  const handleReceiveAttributedPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setReceivedAccess(null);

    const cleanChurch = churchIdentifier.trim();
    const cleanQuery = collaboratorQuery.trim();

    if (!cleanChurch) {
      setError("Veuillez saisir le Code Église, un Code Responsable (PRES-..., REG-..., LOC-...) ou le Compte Google de l'église.");
      return;
    }
    if (!cleanQuery) {
      setError('Veuillez saisir votre Code de Liaison (ex : REG-ANN-1122), téléphone ou nom complet.');
      return;
    }

    setIsLoading(true);
    try {
      let foundChurch: any = null;
      let foundCollab: CollaboratorAccount | null = null;
      let serverError = '';

      // 1. Query server endpoint first so collaborator gets latest Pastor-created account across devices
      try {
        const res = await fetch('/api/collaborators/retrieve-access', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            churchIdentifier: cleanChurch,
            collaboratorQuery: cleanQuery,
          }),
        });
        const json = await res.json();
        if (res.ok && json.success && json.collaborator) {
          foundChurch = json.church;
          foundCollab = json.collaborator;
        } else {
          serverError = json.error || '';
        }
      } catch {
        // Offline / network fallback handled below
      }

      // 2. Fallback to local synchronized ChurchTeamSync store (offline resilience or unsynced local creation)
      if (!foundCollab) {
        const localRes = ChurchTeamSync.retrieveCollaboratorLocally(cleanChurch, cleanQuery, config);
        if (localRes.success && localRes.collaborator) {
          const localChurch = ChurchTeamSync.verifyChurchLocally(cleanChurch, config).church;
          foundChurch = localChurch || {
            churchName: config.churchName,
            acronym: config.acronym,
            churchCommunityCode: cleanChurch.toUpperCase(),
          };
          foundCollab = localRes.collaborator;
        } else {
          setError(
            serverError ||
              localRes.error ||
              "Aucun accès trouvé pour ces informations. Vérifiez votre numéro/nom ou demandez au Pasteur."
          );
          setIsLoading(false);
          return;
        }
      }

      if (foundCollab) {
        // Sync received collaborator into local ChurchTeamSync & SecurityService
        const teamCfg = ChurchTeamSync.getConnectionConfig(config);
        const existingIndex = (teamCfg.collaborators || []).findIndex((c) => c.id === foundCollab!.id);
        const updatedCollabs = [...(teamCfg.collaborators || [])];
        if (existingIndex >= 0) {
          updatedCollabs[existingIndex] = foundCollab;
        } else {
          updatedCollabs.unshift(foundCollab);
        }
        ChurchTeamSync.saveConnectionConfig(
          {
            ...teamCfg,
            churchCommunityCode: foundChurch?.churchCommunityCode || teamCfg.churchCommunityCode,
            churchMasterPhone: foundChurch?.churchMasterPhone || teamCfg.churchMasterPhone,
            churchMasterGoogleEmail:
              foundChurch?.churchMasterGoogleEmail || teamCfg.churchMasterGoogleEmail,
            collaborators: updatedCollabs,
          },
          true
        );
        SecurityService.updatePassword(foundCollab.role, foundCollab.password);

        setReceivedAccess({
          church: foundChurch,
          collaborator: foundCollab,
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleActivateAndConnect = async (collab: CollaboratorAccount, churchMeta?: any) => {
    setIsLoading(true);
    try {
      const updatedCollab: CollaboratorAccount = {
        ...collab,
        lastLoginAt: new Date().toISOString(),
      };
      ChurchTeamSync.updateCollaborator(updatedCollab);
      ChurchTeamSync.setActiveCollaboratorSession(updatedCollab);
      SecurityService.setActiveRole(collab.role);

      ChurchTeamSync.markDeviceChurchLinked({
        identifier: churchMeta?.churchCommunityCode || churchIdentifier.trim(),
        matchedBy: 'code',
        churchCode: churchMeta?.churchCommunityCode || collab.churchIdentifier,
        churchName: churchMeta?.churchName || config.churchName,
      });

      ChurchTeamSync.logActivity({
        collaboratorId: collab.id,
        collaboratorName: collab.name,
        role: collab.role,
        actionType: 'sync_update',
        title: 'Accès récupéré depuis le Domaine Collaborateurs',
        description: `${collab.name} a reçu son mot de passe attribué et s'est connecté(e) sur le Domaine Collaborateurs.`,
      });

      await cloudSyncService.pullServerState(true);
      onAuthenticated(collab.role, updatedCollab);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDirectPasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanChurch = churchIdentifier.trim();
    const cleanPass = directPassword.trim();
    if (!cleanChurch || !cleanPass) {
      setError("Veuillez indiquer l'identifiant de l'église ET votre mot de passe attribué.");
      return;
    }

    setIsLoading(true);
    try {
      // Pull latest state from server first so freshly attributed passwords work immediately
      await cloudSyncService.pullServerState(true);

      const authRes = ChurchTeamSync.authenticate(cleanChurch, cleanPass);
      if (!authRes.success || !authRes.role) {
        setError(authRes.error || 'Identifiant église ou mot de passe incorrect.');
        setIsLoading(false);
        return;
      }

      const verified = ChurchTeamSync.verifyChurchLocally(cleanChurch, config);
      ChurchTeamSync.markDeviceChurchLinked({
        identifier: cleanChurch,
        matchedBy: verified.matchedBy || 'code',
        churchCode: verified.church?.churchCommunityCode || cleanChurch.toUpperCase(),
        churchName: verified.church?.churchName || config.churchName,
      });

      onAuthenticated(authRes.role, authRes.collaborator);
    } finally {
      setIsLoading(false);
    }
  };

  const innerContent = (
    <div
      onClick={(e) => e.stopPropagation()}
      className={
        isStandaloneDomain
          ? 'w-full max-w-2xl mx-auto bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden my-4 sm:my-8'
          : 'relative bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden my-auto'
      }
    >
      {/* Top Header */}
      <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-amber-950/60 text-white p-4 sm:p-6 border-b border-slate-800 relative shrink-0">
        {!isStandaloneDomain && onClose && (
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
          <div className="w-12 h-12 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center shadow-lg shadow-amber-500/20 shrink-0 font-bold">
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
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base sm:text-lg font-bold font-serif text-white">
                Domaine des Collaborateurs du Pasteur
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold border border-emerald-500/30">
                Portail Officiel d'Accès
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5 leading-snug">
              Recevez directement le mot de passe d'accès attribué par le Pasteur Principal et connectez-vous.
            </p>
          </div>
        </div>

        {/* Shareable Domain Address Bar */}
        <div className="mt-4 p-2.5 rounded-2xl bg-slate-950/75 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-2 min-w-0">
            <Globe className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="text-slate-400 shrink-0">Domaine :</span>
            <code className="text-emerald-300 font-mono truncate select-all">
              {collaboratorDomainUrl}
            </code>
          </div>
          <button
            type="button"
            onClick={handleCopyDomainUrl}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold flex items-center gap-1 self-end sm:self-auto shrink-0 cursor-pointer"
          >
            {copiedDomain ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedDomain ? 'Copié !' : 'Copier l’adresse'}</span>
          </button>
        </div>

        {/* Portal Tabs */}
        <div className="grid grid-cols-2 gap-2 mt-4 bg-slate-950/60 p-1 rounded-2xl border border-slate-800 text-xs">
          <button
            type="button"
            onClick={() => {
              setDomainTab('receive');
              setError('');
            }}
            className={`py-2 px-3 rounded-xl font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              domainTab === 'receive'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Inbox className="w-3.5 h-3.5 shrink-0" />
            <span>Recevoir mon Mot de Passe</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setDomainTab('direct_login');
              setError('');
            }}
            className={`py-2 px-3 rounded-xl font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              domainTab === 'direct_login'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5 shrink-0" />
            <span>J'ai déjà mon Mot de Passe</span>
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="p-4 sm:p-6 space-y-5 overflow-y-auto min-h-0 flex-1">
        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex items-start gap-2.5 animate-in fade-in">
            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {domainTab === 'receive' ? (
          <div className="space-y-5">
            {/* Explanation Card */}
            <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-950 dark:text-amber-100 flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <p className="text-[11px] leading-relaxed">
                Renseignez le <strong>Code Église ou Code Responsable</strong> (ex : <code>PRES-7749</code>, <code>REG-7749</code>, <code>LOC-7749</code>) puis votre <strong>Code de Liaison personnel</strong>, numéro WhatsApp ou nom complet pour récupérer vos accès.
              </p>
            </div>

            <form onSubmit={handleReceiveAttributedPassword} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                  1. Code Église, Code Responsable (PRES / REG / LOC) ou Numéro Officiel *
                </label>
                <div className="relative">
                  <ShieldCheck className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    required
                    value={churchIdentifier}
                    onChange={(e) => {
                      setChurchIdentifier(e.target.value);
                      setError('');
                    }}
                    placeholder="Ex : GES-3456, PRES-7749, REG-7749, LOC-7749 ou +225 07..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono font-semibold focus:outline-hidden focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                  2. Votre Code de Liaison, Numéro WhatsApp OU Nom Complet *
                </label>
                <div className="relative">
                  <Smartphone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    required
                    value={collaboratorQuery}
                    onChange={(e) => {
                      setCollaboratorQuery(e.target.value);
                      setError('');
                    }}
                    placeholder="Ex : REG-ANN-1122, PRES-SEC-2345, +225 07 00 00 01 ou Secrétariat"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Recherche de votre mot de passe attribué...</span>
                  </>
                ) : (
                  <>
                    <Inbox className="w-4 h-4 stroke-[2.5]" />
                    <span>Recevoir mon Mot de Passe Attribué</span>
                  </>
                )}
              </button>
            </form>

            {/* Received Credential Result Card */}
            {receivedAccess && (
              <div className="p-5 rounded-2xl bg-slate-900 text-white border-2 border-emerald-500/70 space-y-4 shadow-xl animate-in fade-in">
                <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500 text-slate-950 flex items-center justify-center shrink-0">
                      <UserCheck className="w-5 h-5 stroke-[2.5]" />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 block">
                        Mot de Passe Attribué par le Pasteur
                      </span>
                      <h3 className="text-sm sm:text-base font-black text-white">
                        {receivedAccess.collaborator.name}
                      </h3>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold shrink-0">
                    Accès Actif
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
                    <span className="text-[10px] text-slate-400 block">Église rattachée</span>
                    <strong className="text-white block mt-0.5">
                      {receivedAccess.church?.churchName || config.churchName}
                    </strong>
                    <span className="text-[11px] font-mono text-amber-400">
                      Code : {receivedAccess.church?.churchCommunityCode || churchIdentifier}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
                    <span className="text-[10px] text-slate-400 block">Rôle / Ministère attribué</span>
                    <strong className="text-amber-300 block mt-0.5">
                      {ROLE_DEFINITIONS[receivedAccess.collaborator.role]?.title ||
                        receivedAccess.collaborator.role}
                    </strong>
                    {receivedAccess.collaborator.reportsToName && (
                      <span className="text-[11px] text-sky-300 block mt-0.5">
                        Rend compte à : {receivedAccess.collaborator.reportsToName}
                      </span>
                    )}
                    {receivedAccess.collaborator.parentLiaisonCode && (
                      <span className="text-[11px] font-mono text-indigo-300 block mt-0.5">
                        Code Responsable : {receivedAccess.collaborator.parentLiaisonCode}
                      </span>
                    )}
                    {receivedAccess.collaborator.phone && (
                      <span className="text-[11px] font-mono text-slate-300 block">
                        Tél : {receivedAccess.collaborator.phone}
                      </span>
                    )}
                  </div>
                </div>

                {/* Attributed Password & Liaison Code Box */}
                <div className="p-4 rounded-2xl bg-slate-950 border border-amber-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 block">
                      Code de Liaison & Mot de Passe Personnel :
                    </span>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <KeyRound className="w-5 h-5 text-amber-400 shrink-0" />
                      <span className="text-xl font-mono font-black tracking-widest text-amber-300 select-all">
                        {showPassword ? receivedAccess.collaborator.password : '••••••••'}
                      </span>
                      {receivedAccess.collaborator.liaisonCode && (
                        <span className="px-2 py-0.5 rounded-lg bg-indigo-500/20 border border-indigo-400/40 text-indigo-200 font-mono font-bold text-xs select-all">
                          {receivedAccess.collaborator.liaisonCode}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                      title={showPassword ? 'Masquer' : 'Afficher'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyAttributedPassword(
                          receivedAccess.collaborator.liaisonCode || receivedAccess.collaborator.password
                        )
                      }
                      className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedPass ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Copié !</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copier le code</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {receivedAccess.collaborator.notes && (
                  <p className="text-[11px] text-slate-300 italic bg-slate-950/60 px-3 py-2 rounded-xl border border-slate-800">
                    Note du Pasteur : « {receivedAccess.collaborator.notes} »
                  </p>
                )}

                <button
                  type="button"
                  onClick={() =>
                    handleActivateAndConnect(receivedAccess.collaborator, receivedAccess.church)
                  }
                  disabled={isLoading}
                  className="w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer"
                >
                  <Unlock className="w-4 h-4 stroke-[2.5]" />
                  <span>Me Connecter Maintenant avec ce Mot de Passe</span>
                  <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                </button>
              </div>
            )}
          </div>
        ) : (
          /* Direct Password Login Tab */
          <form onSubmit={handleDirectPasswordLogin} className="space-y-4 text-xs">
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 flex items-start gap-2.5">
              <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <p className="text-[11px] leading-relaxed">
                Si le Pasteur vous a déjà remis votre mot de passe par WhatsApp ou QR Code, saisissez l'identifiant de votre église et votre mot de passe ci-dessous.
              </p>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                Code Église, Code Responsable (PRES / REG / LOC) ou Numéro Officiel *
              </label>
              <input
                type="text"
                required
                value={churchIdentifier}
                onChange={(e) => {
                  setChurchIdentifier(e.target.value);
                  setError('');
                }}
                placeholder="Ex : GES-3456, PRES-7749, REG-7749 ou LOC-7749"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono font-semibold focus:outline-hidden focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                Code de Liaison ou Mot de passe attribué *
              </label>
              <input
                type="text"
                required
                value={directPassword}
                onChange={(e) => {
                  setDirectPassword(e.target.value);
                  setError('');
                }}
                placeholder="Ex : REG-ANN-1122, PRES-SEC-2345 ou 2345"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-emerald-700 dark:text-emerald-400 font-mono font-bold tracking-wider focus:outline-hidden focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Connexion en cours...</span>
                </>
              ) : (
                <>
                  <Unlock className="w-4 h-4 stroke-[2.5]" />
                  <span>Accéder à mon Espace Collaborateur</span>
                </>
              )}
            </button>
          </form>
        )}
      </div>

      {/* Footer */}
      <div className="px-4 py-3 bg-slate-50 dark:bg-slate-950/70 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
        <div className="flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
          <span>Domaine sécurisé — Synchronisation directe avec le Pasteur</span>
        </div>

        <div className="flex items-center gap-2">
          {isStandaloneDomain && onExitDomainToApp && (
            <button
              type="button"
              onClick={onExitDomainToApp}
              className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 text-white font-bold hover:bg-slate-800 cursor-pointer"
            >
              Ouvrir l'application principale
            </button>
          )}
          {!isStandaloneDomain && onClose && (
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

  if (isStandaloneDomain) {
    return (
      <div className="min-h-screen bg-slate-100 dark:bg-slate-950 p-2 sm:p-4 flex flex-col justify-center overflow-y-auto">
        {innerContent}
      </div>
    );
  }

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[75] overflow-y-auto bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 animate-in fade-in"
    >
      {innerContent}
    </div>
  );
};
