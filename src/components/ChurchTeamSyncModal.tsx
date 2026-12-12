import React, { useState, useEffect, useRef } from 'react';
import {
  Users,
  KeyRound,
  ShieldCheck,
  Share2,
  Send,
  Smartphone,
  Globe,
  Lock,
  Unlock,
  QrCode,
  Copy,
  Check,
  CheckCircle2,
  Trash2,
  Edit3,
  Plus,
  RefreshCw,
  AlertCircle,
  Calendar,
  HandCoins,
  UserCheck,
  BellRing,
  Sparkles,
  X,
  Eye,
  EyeOff,
  Shield,
  Layers,
  CheckCheck,
  ChevronDown,
  ChevronUp,
  Landmark,
  PenTool,
  Stamp,
} from 'lucide-react';
import {
  CollaboratorAccount,
  ChurchTeamSyncConfig,
  ChurchSharingRules,
  TeamActivityRecord,
  UserRole,
  ChurchConfig,
} from '../types';
import { ChurchTeamSync } from '../services/churchTeamSyncService';
import {
  ROLE_DEFINITIONS,
  getDefaultSupervisorRole,
  getDefaultSupervisorLabel,
  getSupervisorCodePrefix,
  canLeaderGenerateCodeFor,
  SecurityService,
} from '../lib/permissions';
import { cloudSyncService } from '../services/cloudSyncService';
import { SignatureService } from '../services/signatureService';
import { StorageService } from '../services/storage';
import { generateStandardRoleStamp, ROLE_STAMP_DEFAULTS } from '../services/stampGeneratorService';
import { SignatureQuickModal } from './SignatureQuickModal';
import { CollaboratorSignatureStampModal } from './CollaboratorSignatureStampModal';

interface ChurchTeamSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  churchConfig: ChurchConfig;
  onUpdateChurchConfig?: (newConfig: ChurchConfig) => void;
  activeRole: UserRole;
  onSwitchRole?: (role: UserRole) => void;
  onRefreshData?: () => void;
  onOpenCollaboratorDomain?: () => void;
}

export const ChurchTeamSyncModal: React.FC<ChurchTeamSyncModalProps> = ({
  isOpen,
  onClose,
  churchConfig,
  onUpdateChurchConfig,
  activeRole,
  onRefreshData,
  onOpenCollaboratorDomain,
}) => {
  // Tabs: 'collaborators' | 'sharing' | 'inbox' | 'sync'
  const [activeTab, setActiveTab] = useState<'collaborators' | 'sharing' | 'inbox' | 'sync'>('collaborators');
  const [syncConfig, setSyncConfig] = useState<ChurchTeamSyncConfig>(() =>
    ChurchTeamSync.getConnectionConfig(churchConfig)
  );
  const [activities, setActivities] = useState<TeamActivityRecord[]>(() =>
    ChurchTeamSync.getActivityLog()
  );

  // Collaborator form state (Create & Edit)
  const [isAddCollabOpen, setIsAddCollabOpen] = useState(false);
  const [editingCollabId, setEditingCollabId] = useState<string | null>(null);
  const [collabName, setCollabName] = useState('');
  const [collabPhone, setCollabPhone] = useState('');
  const [collabEmail, setCollabEmail] = useState('');
  const [collabMemberId, setCollabMemberId] = useState<string>('');
  const [collabRole, setCollabRole] = useState<UserRole>('secretariat');
  const [collabPassword, setCollabPassword] = useState('');
  const [collabReportsToRole, setCollabReportsToRole] = useState<UserRole | 'none'>('fondateur');
  const [collabReportsToCollaboratorId, setCollabReportsToCollaboratorId] = useState<string>('');
  const [collabLiaisonCode, setCollabLiaisonCode] = useState('');
  const [collabParentLiaisonCode, setCollabParentLiaisonCode] = useState('');
  const [collabLeaderMasterCode, setCollabLeaderMasterCode] = useState('');
  const [linkByCodeInput, setLinkByCodeInput] = useState('');
  const [linkByCodeFeedback, setLinkByCodeFeedback] = useState<string | null>(null);
  const [collabAssignedArea, setCollabAssignedArea] = useState('');
  const [collabIsActive, setCollabIsActive] = useState(true);
  const [collabNotes, setCollabNotes] = useState('');
  const [collabSignatureUrl, setCollabSignatureUrl] = useState<string | undefined>(undefined);
  const [collabSignatureFromMember, setCollabSignatureFromMember] = useState<string | null>(null);
  const [collabStampLabel, setCollabStampLabel] = useState<string>(ROLE_STAMP_DEFAULTS.secretariat.mention);
  const [isNewCollabSigOpen, setIsNewCollabSigOpen] = useState(false);
  const [formError, setFormError] = useState('');

  // Hierarchy filter in Users list
  const [hierarchyFilter, setHierarchyFilter] = useState<'all' | 'fondateur' | 'pasteur_region' | 'pasteur'>('all');

  // Inline Church Connection card toggle & form
  const [showChurchIdDetails, setShowChurchIdDetails] = useState(false);
  const [isEditingChurchId, setIsEditingChurchId] = useState(false);
  const [churchPhoneInput, setChurchPhoneInput] = useState(churchConfig.phone || '+225 07 00 00 00');
  const [churchEmailInput, setChurchEmailInput] = useState(churchConfig.email || 'eglise.gespro@gmail.com');
  const [churchCodeInput, setChurchCodeInput] = useState(syncConfig.churchCommunityCode || 'GES-7749');

  // Inline feedback & confirmations (replaces blocking alert / confirm)
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmClearActivities, setConfirmClearActivities] = useState(false);

  // QR Code & Signature/Stamp preview modals
  const [selectedCollabForQr, setSelectedCollabForQr] = useState<CollaboratorAccount | null>(null);
  const [selectedCollabForSigStamp, setSelectedCollabForSigStamp] = useState<CollaboratorAccount | null>(null);
  const [copiedCollabId, setCopiedCollabId] = useState<string | null>(null);
  const [revealedPasswords, setRevealedPasswords] = useState<Record<string, boolean>>({});

  // Activity filter
  const [activityRoleFilter, setActivityRoleFilter] = useState<string>('all');
  const [unreadCount, setUnreadCount] = useState<number>(() => {
    try {
      const stored = localStorage.getItem('ges_unread_activities_count');
      return stored ? parseInt(stored, 10) : activities.length;
    } catch {
      return 0;
    }
  });

  const addCollabFormRef = useRef<HTMLFormElement | null>(null);
  const collabNameInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage((prev) => (prev === msg ? null : prev)), 3500);
  };

  // Refresh state whenever modal opens or churchConfig changes
  useEffect(() => {
    if (!isOpen) return;
    const latest = ChurchTeamSync.getConnectionConfig(churchConfig);
    setSyncConfig(latest);
    setChurchPhoneInput(latest.churchMasterPhone || churchConfig.phone || '+225 07 00 00 00');
    setChurchEmailInput(latest.churchMasterGoogleEmail || churchConfig.email || 'eglise.gespro@gmail.com');
    setChurchCodeInput(latest.churchCommunityCode || 'GES-7749');
    setActivities(ChurchTeamSync.getActivityLog());
    setConfirmDeleteId(null);
    setConfirmClearActivities(false);
  }, [isOpen, churchConfig]);

  // Reload config and activities on broadcast/local events
  useEffect(() => {
    const handleUpdate = () => {
      setSyncConfig(ChurchTeamSync.getConnectionConfig(churchConfig));
      setActivities(ChurchTeamSync.getActivityLog());
    };

    window.addEventListener('ges-church-collab-updated', handleUpdate);
    window.addEventListener('ges-team-activity-updated', handleUpdate);

    return () => {
      window.removeEventListener('ges-church-collab-updated', handleUpdate);
      window.removeEventListener('ges-team-activity-updated', handleUpdate);
    };
  }, [churchConfig]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (selectedCollabForQr) {
          setSelectedCollabForQr(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, selectedCollabForQr]);

  if (!isOpen) return null;

  const collaboratorsList = Array.isArray(syncConfig.collaborators) ? syncConfig.collaborators : [];
  const publicChurchUrl = ChurchTeamSync.getPublicChurchUrl(churchConfig);
  const collaboratorDomainUrl = ChurchTeamSync.getCollaboratorDomainUrl(churchConfig);

  const hierarchyCodes = syncConfig.hierarchyLiaisonCodes || {
    fondateurCode: 'PRES-7749',
    regionCode: 'REG-7749',
    localCode: 'LOC-7749',
  };

  const getLevelMasterCode = (supRole: UserRole | 'none'): string => {
    if (supRole === 'fondateur') return hierarchyCodes.fondateurCode;
    if (supRole === 'pasteur_region') return hierarchyCodes.regionCode;
    if (supRole === 'pasteur' || supRole === 'pasteur_annexe' || supRole === 'missionnaire') {
      return hierarchyCodes.localCode;
    }
    return hierarchyCodes.fondateurCode;
  };

  const handleGeneratePassword = (role?: UserRole) => {
    const targetR = role || collabRole;
    const supR: UserRole = collabReportsToRole === 'none' ? 'fondateur' : collabReportsToRole;
    const gen = ChurchTeamSync.generateHierarchicalLiaisonCode(
      supR,
      targetR,
      collabParentLiaisonCode || getLevelMasterCode(supR)
    );
    setCollabLiaisonCode(gen.liaisonCode);
    setCollabParentLiaisonCode(gen.parentLiaisonCode);
    setCollabPassword(gen.password);
  };

  const handleOpenAddCollabForLevel = (
    supRole: 'fondateur' | 'pasteur_region' | 'pasteur',
    defaultTargetRole: UserRole
  ) => {
    setActiveTab('collaborators');
    setEditingCollabId(null);
    setIsAddCollabOpen(true);
    setCollabName('');
    setCollabPhone('');
    setCollabEmail('');
    setCollabMemberId('');
    setCollabRole(defaultTargetRole);
    setCollabReportsToRole(supRole);
    const supCollab = collaboratorsList.find((c) => c.role === supRole);
    setCollabReportsToCollaboratorId(supCollab?.id || '');
    const parentCode = supCollab?.leaderMasterCode || getLevelMasterCode(supRole);
    const gen = ChurchTeamSync.generateHierarchicalLiaisonCode(supRole, defaultTargetRole, parentCode);
    setCollabParentLiaisonCode(gen.parentLiaisonCode);
    setCollabLiaisonCode(gen.liaisonCode);
    setCollabPassword(gen.password);
    setCollabLeaderMasterCode(
      SecurityService.isPastorRole(defaultTargetRole)
        ? `${getSupervisorCodePrefix(defaultTargetRole)}-${Math.floor(1000 + Math.random() * 9000)}`
        : ''
    );
    setLinkByCodeInput(parentCode);
    setLinkByCodeFeedback(null);
    setCollabAssignedArea('');
    setCollabIsActive(true);
    setCollabNotes('');
    setCollabSignatureUrl(undefined);
    setCollabSignatureFromMember(null);
    setCollabStampLabel(ROLE_STAMP_DEFAULTS[defaultTargetRole]?.mention || 'SERVICE OFFICIEL');
    setFormError('');
    setTimeout(() => {
      addCollabFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      collabNameInputRef.current?.focus();
    }, 60);
  };

  const handleOpenAddCollab = () => {
    if (activeRole === 'pasteur_region') {
      handleOpenAddCollabForLevel('pasteur_region', 'pasteur_annexe');
      return;
    }
    if (activeRole === 'pasteur' || activeRole === 'pasteur_annexe' || activeRole === 'missionnaire') {
      handleOpenAddCollabForLevel('pasteur', 'protocole');
      return;
    }
    handleOpenAddCollabForLevel('fondateur', 'pasteur_region');
  };

  const handleOpenEditCollab = (collab: CollaboratorAccount) => {
    setActiveTab('collaborators');
    setEditingCollabId(collab.id);
    setIsAddCollabOpen(true);
    setCollabName(collab.name);
    setCollabPhone(collab.phone || '');
    setCollabEmail(collab.email || '');
    setCollabMemberId(collab.memberId || '');
    setCollabRole(collab.role);
    setCollabPassword(collab.password);
    const defaultSup = getDefaultSupervisorRole(collab.role);
    const effectiveSup = collab.reportsToRole || defaultSup || 'none';
    setCollabReportsToRole(effectiveSup);
    setCollabReportsToCollaboratorId(collab.reportsToCollaboratorId || '');
    setCollabParentLiaisonCode(
      collab.parentLiaisonCode || getLevelMasterCode(effectiveSup)
    );
    setCollabLiaisonCode(
      collab.liaisonCode ||
        ChurchTeamSync.generateHierarchicalLiaisonCode(
          effectiveSup === 'none' ? 'fondateur' : effectiveSup,
          collab.role
        ).liaisonCode
    );
    setCollabLeaderMasterCode(collab.leaderMasterCode || '');
    setLinkByCodeInput(collab.parentLiaisonCode || '');
    setLinkByCodeFeedback(null);
    setCollabAssignedArea(collab.assignedRegionOrBranch || '');
    setCollabIsActive(collab.isActive);
    setCollabNotes(collab.notes || '');
    setCollabSignatureUrl(collab.signatureUrl);
    setCollabSignatureFromMember(null);
    setCollabStampLabel(collab.stampLabel || ROLE_STAMP_DEFAULTS[collab.role]?.mention || 'SERVICE OFFICIEL');
    setFormError('');
    setTimeout(() => {
      addCollabFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      collabNameInputRef.current?.focus();
    }, 60);
  };

  const handleApplyLiaisonCodeLookup = () => {
    const res = ChurchTeamSync.resolveSupervisorByLiaisonCode(linkByCodeInput);
    if (!res.matched || !res.supervisorRole) {
      setLinkByCodeFeedback('Code non reconnu. Utilisez par exemple PRES-..., REG-... ou LOC-...');
      return;
    }
    setCollabReportsToRole(res.supervisorRole);
    setCollabReportsToCollaboratorId(res.supervisorCollabId || '');
    const pCode = res.parentLiaisonCode || getLevelMasterCode(res.supervisorRole);
    setCollabParentLiaisonCode(pCode);
    const gen = ChurchTeamSync.generateHierarchicalLiaisonCode(res.supervisorRole, collabRole, pCode);
    setCollabLiaisonCode(gen.liaisonCode);
    if (!editingCollabId) {
      setCollabPassword(gen.password);
    }
    setLinkByCodeFeedback(`✓ Lié automatiquement à : ${res.supervisorName} (${pCode})`);
  };

  const handleRegenerateTierCode = (level: 'fondateur' | 'pasteur_region' | 'pasteur') => {
    const newCode = ChurchTeamSync.regenerateHierarchyLevelCode(level);
    setSyncConfig(ChurchTeamSync.getConnectionConfig(churchConfig));
    showToast(`Nouveau code de liaison généré pour ${getDefaultSupervisorLabel(level)} : ${newCode}`);
  };

  const handleGenerateCodeForCollab = (collab: CollaboratorAccount) => {
    const updated = ChurchTeamSync.generateCodeForCollaborator(
      collab.id,
      activeRole,
      ROLE_DEFINITIONS[activeRole]?.title
    );
    if (updated) {
      setSyncConfig(ChurchTeamSync.getConnectionConfig(churchConfig));
      setRevealedPasswords((prev) => ({ ...prev, [collab.id]: true }));
      showToast(
        `Code généré pour ${updated.name} : Liaison ${updated.liaisonCode} • PIN ${updated.password} (lié à ${updated.parentLiaisonCode})`
      );
    }
  };

  const handleSelectExistingMember = (memberId: string) => {
    setCollabMemberId(memberId);
    if (!memberId) {
      setCollabSignatureFromMember(null);
      return;
    }
    const found = StorageService.getMembers().find((m) => m.id === memberId);
    if (found) {
      setCollabName(`${found.firstName} ${found.lastName}`.trim());
      if (found.phone) setCollabPhone(found.phone);
      if (found.email) setCollabEmail(found.email);
      if (found.signatureUrl) {
        setCollabSignatureUrl(found.signatureUrl);
        setCollabSignatureFromMember(`${found.firstName} ${found.lastName} (${found.matricule})`);
      } else {
        setCollabSignatureFromMember(null);
      }
    }
  };

  const resolveSupervisorDisplayName = (supRole: UserRole | 'none', supCollabId: string): string => {
    if (supCollabId) {
      const target = collaboratorsList.find((c) => c.id === supCollabId);
      if (target) {
        return `${target.name} (${ROLE_DEFINITIONS[target.role]?.title || target.role})`;
      }
    }
    if (supRole === 'none') return 'Présidence / Vision Mondiale';
    return getDefaultSupervisorLabel(supRole);
  };

  const handleSubmitCollab = (e: React.FormEvent) => {
    e.preventDefault();
    if (!collabName.trim()) {
      setFormError('Veuillez entrer le nom complet de l\'utilisateur.');
      return;
    }
    if (!collabPassword.trim()) {
      setFormError('Veuillez générer ou saisir un mot de passe.');
      return;
    }

    const autoMatchedMember = collabMemberId
      ? StorageService.getMembers().find((m) => m.id === collabMemberId) || null
      : SignatureService.findLinkedMemberForCollaborator({ name: collabName.trim(), phone: collabPhone.trim() });
    const resolvedSignatureUrl = collabSignatureUrl || autoMatchedMember?.signatureUrl;
    const resolvedSupRole = collabReportsToRole === 'none' ? undefined : collabReportsToRole;
    const resolvedSupName = resolveSupervisorDisplayName(collabReportsToRole, collabReportsToCollaboratorId);
    const resolvedParentCode =
      collabParentLiaisonCode.trim() ||
      getLevelMasterCode(collabReportsToRole);
    const resolvedLiaisonCode =
      collabLiaisonCode.trim() ||
      ChurchTeamSync.generateHierarchicalLiaisonCode(
        resolvedSupRole || 'fondateur',
        collabRole,
        resolvedParentCode
      ).liaisonCode;

    if (editingCollabId) {
      const existing = collaboratorsList.find((c) => c.id === editingCollabId);
      if (!existing) return;
      const updatedAccount: CollaboratorAccount = {
        ...existing,
        memberId: collabMemberId || autoMatchedMember?.id,
        name: collabName.trim(),
        phone: collabPhone.trim() || churchConfig.phone || '',
        email: collabEmail.trim() || undefined,
        role: collabRole,
        password: collabPassword.trim(),
        isActive: collabIsActive,
        notes: collabNotes.trim(),
        signatureUrl: resolvedSignatureUrl,
        signatureUpdatedAt: resolvedSignatureUrl ? new Date().toISOString() : existing.signatureUpdatedAt,
        stampLabel: collabStampLabel.trim() || ROLE_STAMP_DEFAULTS[collabRole]?.mention,
        stampShape: ROLE_STAMP_DEFAULTS[collabRole]?.shape,
        stampColor: ROLE_STAMP_DEFAULTS[collabRole]?.colorHex,
        reportsToRole: resolvedSupRole,
        reportsToCollaboratorId: collabReportsToCollaboratorId || undefined,
        reportsToName: resolvedSupName,
        assignedRegionOrBranch: collabAssignedArea.trim() || undefined,
        liaisonCode: resolvedLiaisonCode.toUpperCase(),
        parentLiaisonCode: resolvedParentCode.toUpperCase(),
        leaderMasterCode: SecurityService.isPastorRole(collabRole)
          ? collabLeaderMasterCode.trim().toUpperCase() || existing.leaderMasterCode
          : undefined,
        generatedByRole: activeRole,
        generatedByName: ROLE_DEFINITIONS[activeRole]?.title,
      };

      ChurchTeamSync.updateCollaborator(updatedAccount);

      if (resolvedSignatureUrl) {
        SignatureService.saveRoleSignature(collabRole, resolvedSignatureUrl, {
          collaboratorId: updatedAccount.id,
          collaboratorName: updatedAccount.name,
          config: churchConfig,
          onUpdateConfig: onUpdateChurchConfig,
        });
      }

      setSyncConfig(ChurchTeamSync.getConnectionConfig(churchConfig));
      setEditingCollabId(null);
      setIsAddCollabOpen(false);
      showToast(`Utilisateur « ${updatedAccount.name} » mis à jour (Liaison : ${updatedAccount.liaisonCode}) !`);
      return;
    }

    const created = ChurchTeamSync.addCollaborator({
      memberId: collabMemberId || autoMatchedMember?.id,
      name: collabName.trim(),
      phone: collabPhone.trim() || churchConfig.phone || '',
      email: collabEmail.trim() || undefined,
      role: collabRole,
      password: collabPassword.trim(),
      churchIdentifier: syncConfig.churchMasterPhone || syncConfig.churchCommunityCode,
      isActive: collabIsActive,
      notes: collabNotes.trim(),
      signatureUrl: resolvedSignatureUrl,
      signatureUpdatedAt: resolvedSignatureUrl ? new Date().toISOString() : undefined,
      stampLabel: collabStampLabel.trim() || ROLE_STAMP_DEFAULTS[collabRole]?.mention,
      stampShape: ROLE_STAMP_DEFAULTS[collabRole]?.shape,
      stampColor: ROLE_STAMP_DEFAULTS[collabRole]?.colorHex,
      reportsToRole: resolvedSupRole,
      reportsToCollaboratorId: collabReportsToCollaboratorId || undefined,
      reportsToName: resolvedSupName,
      assignedRegionOrBranch: collabAssignedArea.trim() || undefined,
      liaisonCode: resolvedLiaisonCode.toUpperCase(),
      parentLiaisonCode: resolvedParentCode.toUpperCase(),
      leaderMasterCode: SecurityService.isPastorRole(collabRole)
        ? collabLeaderMasterCode.trim().toUpperCase() ||
          `${getSupervisorCodePrefix(collabRole)}-${Math.floor(1000 + Math.random() * 9000)}`
        : undefined,
      generatedByRole: activeRole,
      generatedByName: ROLE_DEFINITIONS[activeRole]?.title,
    });

    if (resolvedSignatureUrl) {
      SignatureService.saveRoleSignature(collabRole, resolvedSignatureUrl, {
        collaboratorId: created.id,
        collaboratorName: created.name,
        config: churchConfig,
        onUpdateConfig: onUpdateChurchConfig,
      });
    }

    setSyncConfig(ChurchTeamSync.getConnectionConfig(churchConfig));
    setRevealedPasswords((prev) => ({ ...prev, [created.id]: true }));
    setIsAddCollabOpen(false);
    showToast(`Utilisateur « ${created.name} » créé et rattaché à « ${resolvedSupName} » !`);
  };

  const handleToggleCollabActive = (collab: CollaboratorAccount) => {
    const updated = { ...collab, isActive: !collab.isActive };
    ChurchTeamSync.updateCollaborator(updated);
    setSyncConfig(ChurchTeamSync.getConnectionConfig(churchConfig));
    showToast(updated.isActive ? `Accès de ${collab.name} réactivé.` : `Accès de ${collab.name} suspendu.`);
  };

  const handleDeleteCollab = (id: string, name: string) => {
    ChurchTeamSync.deleteCollaborator(id);
    setSyncConfig(ChurchTeamSync.getConnectionConfig(churchConfig));
    setConfirmDeleteId(null);
    showToast(`Compte collaborateur « ${name} » supprimé.`);
  };

  const handleSimulateCollaboratorEntry = async () => {
    const samples = [
      {
        name: 'Secrétariat Général',
        role: 'secretariat',
        title: 'Nouveau membre enregistré',
        desc: 'Kouassi Jean-Philippe (GES-2026-4481) a été enregistré au secrétariat avec sa pièce d\'identité.',
        snippet: 'Kouassi Jean-Philippe • +225 07 44 22 11 • Baptisé',
      },
      {
        name: 'Trésorerie de l\'Église',
        role: 'tresorier',
        title: 'Dîme enregistrée (75 000 FCFA)',
        desc: 'Reçu N° REC-2026-8812 émis pour sœur Marie-Ange Koffi.',
        snippet: 'Dîme • 75 000 FCFA • Mobile Money (Wave)',
      },
      {
        name: 'Protocole & Accueil',
        role: 'protocole',
        title: 'Comptage Culte du Dimanche (312 fidèles)',
        desc: 'Présences relevées : 120 hommes, 142 femmes, 50 enfants.',
        snippet: 'Culte de Louange • 312 personnes',
      },
    ];
    const picked = samples[Math.floor(Math.random() * samples.length)];

    await cloudSyncService.pushMutation(
      'simulated_entry',
      {},
      {
        title: picked.title,
        description: picked.desc,
        actionType: 'sync_update',
        dataSnippet: picked.snippet,
      }
    );

    setActivities(ChurchTeamSync.getActivityLog());
    showToast(`Saisie test reçue : ${picked.title}`);
  };

  const handleCopyAccessCard = (collab: CollaboratorAccount) => {
    const roleDef = ROLE_DEFINITIONS[collab.role];
    const text = ChurchTeamSync.generateAccessCardText(collab, churchConfig.churchName, roleDef?.title || collab.role);
    navigator.clipboard.writeText(text);
    setCopiedCollabId(collab.id);
    showToast(`Fiche d'accès de ${collab.name} copiée dans le presse-papier.`);
    setTimeout(() => setCopiedCollabId(null), 3000);
  };

  const handleToggleRule = (key: keyof ChurchSharingRules) => {
    const current = syncConfig.sharingRules[key];
    ChurchTeamSync.updateSharingRules({ [key]: !current });
    setSyncConfig(ChurchTeamSync.getConnectionConfig(churchConfig));
  };

  const handleSaveChurchId = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: ChurchTeamSyncConfig = {
      ...syncConfig,
      churchMasterPhone: churchPhoneInput.trim(),
      churchMasterGoogleEmail: churchEmailInput.trim(),
      churchCommunityCode: churchCodeInput.trim().toUpperCase(),
    };
    ChurchTeamSync.saveConnectionConfig(updated);
    setSyncConfig(updated);

    if (onUpdateChurchConfig) {
      onUpdateChurchConfig({
        ...churchConfig,
        phone: churchPhoneInput.trim(),
        email: churchEmailInput.trim(),
      });
    }
    setIsEditingChurchId(false);
    showToast('Identifiants de l\'église enregistrés avec succès.');
  };

  const handleClearActivities = () => {
    ChurchTeamSync.clearActivityLog();
    setActivities([]);
    setUnreadCount(0);
    setConfirmClearActivities(false);
    localStorage.setItem('ges_unread_activities_count', '0');
    showToast('Historique des activités effacé.');
  };

  const handleMarkActivitiesAsRead = () => {
    setUnreadCount(0);
    localStorage.setItem('ges_unread_activities_count', '0');
  };

  const filteredActivities = activities.filter((act) => {
    if (activityRoleFilter === 'all') return true;
    return act.role === activityRoleFilter;
  });

  return (
    <>
      <div
        className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 animate-in fade-in"
        onClick={onClose}
      >
        <div
          className="relative bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-4xl overflow-hidden flex flex-col max-h-[92vh] my-auto"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Compact Top Header (keeps full height free for collaborators & form) */}
          <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white px-4 pt-4 pb-0 sm:px-6 sm:pt-5 border-b border-slate-800 relative shrink-0">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/30 text-amber-400 flex items-center justify-center shadow-inner shrink-0">
                  <Users className="w-5 h-5 stroke-[2.2]" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-base sm:text-lg font-bold font-serif text-white tracking-tight truncate">
                      Utilisateurs, Hiérarchie & Collaborateurs
                    </h2>
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-bold border border-amber-500/30 inline-flex items-center gap-1 shrink-0">
                      <Sparkles className="w-3 h-3" /> {collaboratorsList.length} utilisateurs
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 hidden sm:block truncate">
                    Créez ou modifiez les utilisateurs et rattachez chacun au responsable auquel il rend compte.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleOpenAddCollab}
                  className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1 shadow-sm transition-colors cursor-pointer"
                  title="Créer un nouvel utilisateur"
                >
                  <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span className="hidden xs:inline">Nouvel utilisateur</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                  title="Fermer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Compact Navigation Tabs */}
            <div className="flex items-center gap-1 sm:gap-2 mt-3 overflow-x-auto text-xs">
              <button
                type="button"
                onClick={() => setActiveTab('collaborators')}
                className={`flex items-center gap-1.5 px-3 py-2 border-b-2 font-bold transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === 'collaborators'
                    ? 'border-amber-400 text-amber-400'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Utilisateurs ({collaboratorsList.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('sharing')}
                className={`flex items-center gap-1.5 px-3 py-2 border-b-2 font-bold transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === 'sharing'
                    ? 'border-amber-400 text-amber-400'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Partage</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('inbox');
                  handleMarkActivitiesAsRead();
                }}
                className={`flex items-center gap-1.5 px-3 py-2 border-b-2 font-bold transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === 'inbox'
                    ? 'border-amber-400 text-amber-400'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <BellRing className="w-3.5 h-3.5" />
                <span>Boîte Pastorale</span>
                {unreadCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-rose-500 text-white font-mono text-[10px] font-bold">
                    {unreadCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('sync')}
                className={`flex items-center gap-1.5 px-3 py-2 border-b-2 font-bold transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === 'sync'
                    ? 'border-amber-400 text-amber-400'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Multi-Appareils</span>
              </button>
            </div>
          </div>

          {/* Non-blocking Inline Toast */}
          {toastMessage && (
            <div className="px-4 py-2 bg-emerald-50 dark:bg-emerald-950/60 border-b border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs font-semibold flex items-center justify-between gap-2 shrink-0 animate-in fade-in">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>{toastMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => setToastMessage(null)}
                className="text-emerald-700 dark:text-emerald-300 hover:opacity-75 p-0.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Body Content — always has min-h-0 flex-1 so full list & form scroll freely */}
          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-5">
            {/* TAB 1: COLLABORATORS & PASSWORDS */}
            {activeTab === 'collaborators' && (
              <div className="space-y-5">
                {/* Action Row: Prominent "Créer un Utilisateur" */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 p-4 rounded-2xl">
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-amber-100 text-sm flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                      <span>Organigramme, Utilisateurs & Mots de Passe</span>
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      <strong>Présidence / Fondateur</strong> supervise Pasteur de Région, Secrétariat Général & Trésorerie Générale • <strong>Pasteur de Région</strong> supervise Pasteurs locaux, Églises Annexes & Missionnaires.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleOpenAddCollab}
                    className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md shadow-amber-500/20 cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4 stroke-[2.5]" />
                    <span>Créer un Utilisateur</span>
                  </button>
                </div>

                {/* Dedicated Collaborator Domain Banner */}
                <div className="p-4 rounded-2xl bg-slate-900 text-white border border-slate-800 space-y-2.5 text-xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Globe className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span className="font-bold text-emerald-300">
                        Domaine des Collaborateurs (Réception du Mot de Passe Attribué)
                      </span>
                    </div>
                    {onOpenCollaboratorDomain && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenCollaboratorDomain();
                        }}
                        className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-[11px] flex items-center gap-1.5 self-start sm:self-auto cursor-pointer shrink-0"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>Ouvrir le Domaine Collaborateurs</span>
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    Partagez cette adresse avec vos collaborateurs : en saisissant le Code Église (
                    <strong className="text-amber-300 font-mono">{syncConfig.churchCommunityCode}</strong>) et leur numéro ou nom, ils reçoivent directement le mot de passe que vous leur avez attribué.
                  </p>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={collaboratorDomainUrl}
                      className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-emerald-300 font-mono text-[11px] select-all"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(collaboratorDomainUrl);
                        showToast('Adresse du Domaine Collaborateurs copiée !');
                      }}
                      className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold text-xs flex items-center justify-center gap-1.5 border border-slate-700 cursor-pointer shrink-0"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copier Domaine</span>
                    </button>
                  </div>
                </div>

                {/* 3-Tier Hierarchical Liaison Code Generator Panel */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-amber-300 flex items-center gap-1.5">
                        <KeyRound className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                        <span>Générateur de Codes de Liaison par Responsable</span>
                      </h4>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                        Chaque palier génère des codes dédiés pour lier directement ses collaborateurs à sa direction.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                    {/* Level 1: Pasteur Fondateur */}
                    <div
                      className={`p-3.5 rounded-2xl border space-y-2.5 transition-all ${
                        activeRole === 'fondateur'
                          ? 'bg-amber-50/90 dark:bg-amber-950/40 border-amber-400 dark:border-amber-600 ring-1 ring-amber-400/50'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900 dark:text-amber-200 text-[11px] uppercase">
                          1. Pasteur Fondateur
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-800 dark:text-amber-300 font-mono font-bold text-[11px] select-all">
                          {hierarchyCodes.fondateurCode}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300">
                        Génère les codes pour : <strong>Pasteur de Région</strong>, <strong>Secrétariat Général</strong>, <strong>Trésorerie Générale</strong>.
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(hierarchyCodes.fondateurCode);
                            showToast(`Code Fondateur copié : ${hierarchyCodes.fondateurCode}`);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-[11px] flex items-center gap-1 cursor-pointer"
                        >
                          <Copy className="w-3 h-3" />
                          <span>Copier</span>
                        </button>
                        {activeRole === 'fondateur' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleRegenerateTierCode('fondateur')}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-amber-300 font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                            >
                              <RefreshCw className="w-3 h-3" />
                              <span>Régénérer</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenAddCollabForLevel('fondateur', 'pasteur_region')}
                              className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                              <span>Créer code collab.</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Level 2: Pasteur Principal de Région */}
                    <div
                      className={`p-3.5 rounded-2xl border space-y-2.5 transition-all ${
                        activeRole === 'pasteur_region'
                          ? 'bg-sky-50/90 dark:bg-sky-950/40 border-sky-400 dark:border-sky-600 ring-1 ring-sky-400/50'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900 dark:text-sky-200 text-[11px] uppercase">
                          2. Pasteur de Région
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-sky-500/20 text-sky-800 dark:text-sky-300 font-mono font-bold text-[11px] select-all">
                          {hierarchyCodes.regionCode}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300">
                        Génère les codes pour : <strong>Pasteur Principal / Local</strong>, <strong>Pasteur Église Annexe</strong>, <strong>Missionnaire</strong>.
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(hierarchyCodes.regionCode);
                            showToast(`Code Pasteur de Région copié : ${hierarchyCodes.regionCode}`);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-[11px] flex items-center gap-1 cursor-pointer"
                        >
                          <Copy className="w-3 h-3" />
                          <span>Copier</span>
                        </button>
                        {(activeRole === 'fondateur' || activeRole === 'pasteur_region') && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleRegenerateTierCode('pasteur_region')}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-sky-300 font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                            >
                              <RefreshCw className="w-3 h-3" />
                              <span>Régénérer</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenAddCollabForLevel('pasteur_region', 'pasteur_annexe')}
                              className="px-2.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                              <span>Créer code collab.</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Level 3: Pasteur Principal & Pasteur Local */}
                    <div
                      className={`p-3.5 rounded-2xl border space-y-2.5 transition-all ${
                        activeRole === 'pasteur' || activeRole === 'pasteur_annexe' || activeRole === 'missionnaire'
                          ? 'bg-emerald-50/90 dark:bg-emerald-950/40 border-emerald-400 dark:border-emerald-600 ring-1 ring-emerald-400/50'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900 dark:text-emerald-200 text-[11px] uppercase">
                          3. Pasteur Principal / Local
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 font-mono font-bold text-[11px] select-all">
                          {hierarchyCodes.localCode}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300">
                        Génère les codes pour : <strong>Protocole</strong>, <strong>Communication</strong>, <strong>Gestion des Biens</strong>.
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(hierarchyCodes.localCode);
                            showToast(`Code Pasteur Local copié : ${hierarchyCodes.localCode}`);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-[11px] flex items-center gap-1 cursor-pointer"
                        >
                          <Copy className="w-3 h-3" />
                          <span>Copier</span>
                        </button>
                        {SecurityService.isPastorRole(activeRole) && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleRegenerateTierCode('pasteur')}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-emerald-300 font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                            >
                              <RefreshCw className="w-3 h-3" />
                              <span>Régénérer</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenAddCollabForLevel('pasteur', 'protocole')}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                              <span>Créer code collab.</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Create / Edit User Form */}
                {isAddCollabOpen && (
                  <form
                    ref={addCollabFormRef}
                    onSubmit={handleSubmitCollab}
                    className="p-4 sm:p-5 rounded-2xl bg-slate-900 dark:bg-slate-950 text-white border-2 border-amber-500/60 space-y-4 shadow-xl animate-in fade-in"
                  >
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                      <h4 className="font-bold text-sm text-amber-400 flex items-center gap-2">
                        <UserCheck className="w-4 h-4 shrink-0" />
                        <span>
                          {editingCollabId
                            ? `Modifier l'utilisateur « ${collabName} » & son Rattachement`
                            : 'Créer un Utilisateur & Rattacher à son Responsable'}
                        </span>
                      </h4>
                      <button
                        type="button"
                        onClick={() => {
                          setIsAddCollabOpen(false);
                          setEditingCollabId(null);
                        }}
                        className="text-slate-400 hover:text-white p-1 rounded-lg cursor-pointer"
                        title="Fermer le formulaire"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {formError && (
                      <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{formError}</span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      <div className="sm:col-span-2">
                        <label className="block font-semibold text-emerald-300 mb-1">
                          Membre de l'église déjà enregistré (reprise automatique de sa signature si existante)
                        </label>
                        <select
                          value={collabMemberId}
                          onChange={(e) => handleSelectExistingMember(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-200 focus:outline-hidden focus:border-emerald-500"
                        >
                          <option value="">-- Saisir manuellement ou sélectionner un membre du registre --</option>
                          {StorageService.getMembers().map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.firstName} {m.lastName} ({m.matricule}){m.signatureUrl ? ' — ✓ Signature enregistrée' : ''}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-200 mb-1">
                          Nom complet de l'utilisateur *
                        </label>
                        <input
                          ref={collabNameInputRef}
                          type="text"
                          required
                          value={collabName}
                          onChange={(e) => {
                            const val = e.target.value;
                            setCollabName(val);
                            if (!collabSignatureUrl || collabSignatureFromMember) {
                              const match = SignatureService.findLinkedMemberForCollaborator({
                                name: val,
                                phone: collabPhone,
                              });
                              if (match?.signatureUrl) {
                                setCollabSignatureUrl(match.signatureUrl);
                                setCollabSignatureFromMember(`${match.firstName} ${match.lastName} (${match.matricule})`);
                                setCollabMemberId(match.id);
                              }
                            }
                          }}
                          placeholder="ex: Pasteur Jean Kouassi, Sœur Grâce"
                          className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-400 focus:outline-hidden focus:border-amber-500"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-200 mb-1">
                          Numéro WhatsApp / Téléphone
                        </label>
                        <input
                          type="text"
                          value={collabPhone}
                          onChange={(e) => {
                            const val = e.target.value;
                            setCollabPhone(val);
                            if (!collabSignatureUrl || collabSignatureFromMember) {
                              const match = SignatureService.findLinkedMemberForCollaborator({
                                name: collabName,
                                phone: val,
                              });
                              if (match?.signatureUrl) {
                                setCollabSignatureUrl(match.signatureUrl);
                                setCollabSignatureFromMember(`${match.firstName} ${match.lastName} (${match.matricule})`);
                                setCollabMemberId(match.id);
                              }
                            }
                          }}
                          placeholder="ex: +225 07 12 34 56 78"
                          className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-400 focus:outline-hidden focus:border-amber-500"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-200 mb-1">
                          Rôle / Profil attribué *
                        </label>
                        <select
                          value={collabRole}
                          onChange={(e) => {
                            const newR = e.target.value as UserRole;
                            setCollabRole(newR);
                            const defaultSup = getDefaultSupervisorRole(newR);
                            const supToUse = defaultSup || 'fondateur';
                            setCollabReportsToRole(defaultSup || 'none');
                            const matchingSup = defaultSup
                              ? collaboratorsList.find((c) => c.role === defaultSup && c.id !== editingCollabId)
                              : undefined;
                            setCollabReportsToCollaboratorId(matchingSup?.id || '');
                            const pCode = matchingSup?.leaderMasterCode || getLevelMasterCode(supToUse);
                            setCollabParentLiaisonCode(pCode);
                            if (!editingCollabId) {
                              const gen = ChurchTeamSync.generateHierarchicalLiaisonCode(supToUse, newR, pCode);
                              setCollabLiaisonCode(gen.liaisonCode);
                              setCollabPassword(gen.password);
                              setCollabStampLabel(ROLE_STAMP_DEFAULTS[newR]?.mention || 'SERVICE OFFICIEL');
                              setCollabLeaderMasterCode(
                                SecurityService.isPastorRole(newR)
                                  ? `${getSupervisorCodePrefix(newR)}-${Math.floor(1000 + Math.random() * 9000)}`
                                  : ''
                              );
                            }
                          }}
                          className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-amber-300 font-bold focus:outline-hidden focus:border-amber-500"
                        >
                          <option value="pasteur_region">Pasteur Principal de Région (Rattaché au Fondateur / Présidence)</option>
                          <option value="secretariat">Secrétariat Général (Rattaché au Fondateur / Présidence)</option>
                          <option value="tresorier">Trésorerie Générale (Rattachée au Fondateur / Présidence)</option>
                          <option value="pasteur">Pasteur Principal / Direction Locale (Rattaché au Pasteur de Région)</option>
                          <option value="pasteur_annexe">Pasteur Église Annexe (Pasteur complet — Rattaché au Pasteur de Région)</option>
                          <option value="missionnaire">Missionnaire (Pasteur complet — Rattaché au Pasteur de Région)</option>
                          <option value="protocole">Protocole & Accueil (Rattaché au Pasteur Principal / Local)</option>
                          <option value="communication">Service Communication & Suivi (Rattaché au Pasteur Principal / Local)</option>
                          <option value="gestionnaire_biens">Responsable Gestion des Biens (Rattaché au Pasteur Principal / Local)</option>
                          <option value="fondateur">Pasteur Fondateur / Présidence</option>
                        </select>
                        <p className="text-[11px] text-slate-400 mt-1">
                          {ROLE_DEFINITIONS[collabRole]?.description}
                        </p>
                      </div>

                      <div>
                        <label className="block font-semibold text-amber-300 mb-1">
                          Responsable auquel il rend compte *
                        </label>
                        <select
                          value={
                            collabReportsToCollaboratorId
                              ? `collab:${collabReportsToCollaboratorId}`
                              : collabReportsToRole === 'none'
                              ? 'none'
                              : `role:${collabReportsToRole}`
                          }
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val === 'none') {
                              setCollabReportsToRole('none');
                              setCollabReportsToCollaboratorId('');
                              setCollabParentLiaisonCode(hierarchyCodes.fondateurCode);
                            } else if (val.startsWith('role:')) {
                              const supR = val.slice(5) as UserRole;
                              setCollabReportsToRole(supR);
                              setCollabReportsToCollaboratorId('');
                              const pCode = getLevelMasterCode(supR);
                              setCollabParentLiaisonCode(pCode);
                              if (!editingCollabId) {
                                const gen = ChurchTeamSync.generateHierarchicalLiaisonCode(supR, collabRole, pCode);
                                setCollabLiaisonCode(gen.liaisonCode);
                              }
                            } else if (val.startsWith('collab:')) {
                              const supId = val.slice(7);
                              const foundSup = collaboratorsList.find((c) => c.id === supId);
                              const supR = foundSup?.role || 'pasteur_region';
                              setCollabReportsToRole(supR);
                              setCollabReportsToCollaboratorId(supId);
                              const pCode = foundSup?.leaderMasterCode || getLevelMasterCode(supR);
                              setCollabParentLiaisonCode(pCode);
                              if (!editingCollabId) {
                                const gen = ChurchTeamSync.generateHierarchicalLiaisonCode(supR, collabRole, pCode);
                                setCollabLiaisonCode(gen.liaisonCode);
                              }
                            }
                          }}
                          className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-amber-500/40 text-sky-300 font-bold focus:outline-hidden focus:border-amber-500"
                        >
                          <optgroup label="Niveaux de direction hiérarchique">
                            <option value="role:fondateur">Pasteur Fondateur / Présidence ({hierarchyCodes.fondateurCode})</option>
                            <option value="role:pasteur_region">Pasteur Principal de Région ({hierarchyCodes.regionCode})</option>
                            <option value="role:pasteur">Pasteur Principal / Direction Locale ({hierarchyCodes.localCode})</option>
                            <option value="role:pasteur_annexe">Pasteur Église Annexe</option>
                            <option value="none">Présidence / Vision Mondiale (Sommet)</option>
                          </optgroup>
                          {collaboratorsList.some(
                            (c) => SecurityService.isPastorRole(c.role) && c.id !== editingCollabId
                          ) && (
                            <optgroup label="Responsables nominatifs enregistrés">
                              {collaboratorsList
                                .filter((c) => SecurityService.isPastorRole(c.role) && c.id !== editingCollabId)
                                .map((sup) => (
                                  <option key={sup.id} value={`collab:${sup.id}`}>
                                    {sup.name} ({sup.leaderMasterCode || getLevelMasterCode(sup.role)})
                                  </option>
                                ))}
                            </optgroup>
                          )}
                        </select>
                        <p className="text-[11px] text-slate-400 mt-1">
                          Code du responsable lié : <strong className="text-sky-300 font-mono">{collabParentLiaisonCode || getLevelMasterCode(collabReportsToRole)}</strong>
                        </p>
                      </div>

                      {/* Lier par Code Responsable */}
                      <div className="sm:col-span-2 p-3 rounded-xl bg-slate-950/70 border border-sky-500/30 space-y-2">
                        <label className="block font-semibold text-sky-300 text-[11px]">
                          Lier rapidement par un Code Responsable (ex: {hierarchyCodes.fondateurCode}, {hierarchyCodes.regionCode}, {hierarchyCodes.localCode})
                        </label>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={linkByCodeInput}
                            onChange={(e) => setLinkByCodeInput(e.target.value.toUpperCase())}
                            placeholder={`Saisir le code du responsable (ex: ${hierarchyCodes.regionCode})`}
                            className="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sky-200 font-mono font-bold text-xs"
                          />
                          <button
                            type="button"
                            onClick={handleApplyLiaisonCodeLookup}
                            className="px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs cursor-pointer shrink-0"
                          >
                            Lier par ce code
                          </button>
                        </div>
                        {linkByCodeFeedback && (
                          <p className="text-[11px] text-emerald-300 font-medium">{linkByCodeFeedback}</p>
                        )}
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="block font-semibold text-slate-200">
                            Code de liaison généré & PIN d'accès *
                          </label>
                          <button
                            type="button"
                            onClick={() => handleGeneratePassword(collabRole)}
                            className="text-[11px] text-amber-400 hover:text-amber-300 font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Sparkles className="w-3 h-3" />
                            <span>Générer nouveaux codes</span>
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={collabLiaisonCode}
                            onChange={(e) => setCollabLiaisonCode(e.target.value.toUpperCase())}
                            placeholder="ex: REG-ANN-1122"
                            className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-sky-500/40 text-sky-300 font-mono font-bold text-xs focus:outline-hidden focus:border-sky-400"
                            title="Code de liaison hiérarchique personnel"
                          />
                          <input
                            type="text"
                            required
                            value={collabPassword}
                            onChange={(e) => setCollabPassword(e.target.value)}
                            placeholder="PIN / Mot de passe"
                            className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-emerald-400 font-mono font-bold tracking-wider text-sm focus:outline-hidden focus:border-amber-500"
                            title="Mot de passe / PIN d'accès"
                          />
                        </div>
                        <p className="text-[10px] text-slate-400 mt-1">
                          À gauche : Code Liaison • À droite : Mot de passe / PIN. Les deux permettent de se connecter.
                        </p>
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-200 mb-1">
                          Région / Église annexe / Champ missionnaire
                        </label>
                        <input
                          type="text"
                          value={collabAssignedArea}
                          onChange={(e) => setCollabAssignedArea(e.target.value)}
                          placeholder="ex: District Lagunes, Annexe Cocody, Champ Nord"
                          className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-400 focus:outline-hidden focus:border-amber-500"
                        />
                        {SecurityService.isPastorRole(collabRole) && (
                          <div className="mt-2 flex items-center gap-2">
                            <span className="text-[10px] text-amber-300 font-semibold whitespace-nowrap">
                              Code pour ses collab. :
                            </span>
                            <input
                              type="text"
                              value={collabLeaderMasterCode}
                              onChange={(e) => setCollabLeaderMasterCode(e.target.value.toUpperCase())}
                              placeholder="ex: REG-7749"
                              className="flex-1 px-2.5 py-1 rounded-lg bg-slate-950 border border-amber-500/40 text-amber-300 font-mono font-bold text-[11px]"
                            />
                          </div>
                        )}
                      </div>

                      <div className="sm:col-span-2 flex flex-col sm:flex-row gap-3">
                        <div className="flex-1">
                          <label className="block font-semibold text-slate-200 mb-1">
                            Notes & mission pastorale / administrative (facultatif)
                          </label>
                          <input
                            type="text"
                            value={collabNotes}
                            onChange={(e) => setCollabNotes(e.target.value)}
                            placeholder="ex: Supervise 4 annexes de la région ou affecté aux champs missionnaires"
                            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-400"
                          />
                        </div>
                        {editingCollabId && (
                          <div className="sm:w-44">
                            <label className="block font-semibold text-slate-200 mb-1">
                              Statut du compte
                            </label>
                            <button
                              type="button"
                              onClick={() => setCollabIsActive((v) => !v)}
                              className={`w-full px-3 py-2 rounded-xl border font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer ${
                                collabIsActive
                                  ? 'bg-emerald-950/70 border-emerald-600 text-emerald-300'
                                  : 'bg-rose-950/70 border-rose-600 text-rose-300'
                              }`}
                            >
                              {collabIsActive ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                              <span>{collabIsActive ? 'Compte Actif' : 'Compte Suspendu'}</span>
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Signature & Tampon Standard Preview inside Add Form */}
                      <div className="sm:col-span-2 p-3.5 rounded-xl bg-slate-950/80 border border-slate-700/80 grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-amber-300 flex items-center gap-1.5">
                              <PenTool className="w-3.5 h-3.5" />
                              Signature personnelle du collaborateur
                            </span>
                            {collabSignatureUrl && (
                              <button
                                type="button"
                                onClick={() => {
                                  setCollabSignatureUrl(undefined);
                                  setCollabSignatureFromMember(null);
                                }}
                                className="text-[10px] text-rose-400 hover:underline cursor-pointer"
                              >
                                Effacer
                              </button>
                            )}
                          </div>
                          {collabSignatureFromMember && collabSignatureUrl && (
                            <div className="text-[10px] text-emerald-300 bg-emerald-950/60 border border-emerald-700/60 rounded-lg px-2 py-1">
                              ✓ Reprise du registre membre ({collabSignatureFromMember}) — aucune nouvelle signature requise.
                            </div>
                          )}
                          <div className="flex items-center gap-2">
                            <div className="h-12 flex-1 rounded-lg bg-white border border-slate-600 flex items-center justify-center p-1 overflow-hidden">
                              {collabSignatureUrl ? (
                                <img src={collabSignatureUrl} alt="Signature" className="max-h-full max-w-full object-contain" />
                              ) : (
                                <span className="text-[10px] text-slate-500 italic">Aucune signature encore tracée</span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => setIsNewCollabSigOpen(true)}
                              className="px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] cursor-pointer shrink-0"
                            >
                              {collabSignatureUrl ? 'Modifier' : 'Signer'}
                            </button>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <label className="font-semibold text-sky-300 flex items-center gap-1.5">
                            <Stamp className="w-3.5 h-3.5" />
                            Mention du Tampon Numérique Standard
                          </label>
                          <div className="flex items-center gap-2">
                            <div className="h-12 w-12 rounded-lg bg-white border border-slate-600 flex items-center justify-center p-0.5 shrink-0">
                              <img
                                src={generateStandardRoleStamp({
                                  role: collabRole,
                                  config: churchConfig,
                                  customMention: collabStampLabel,
                                  collaboratorName: collabName || undefined,
                                })}
                                alt="Aperçu tampon"
                                className="max-h-full max-w-full object-contain"
                              />
                            </div>
                            <input
                              type="text"
                              value={collabStampLabel}
                              onChange={(e) => setCollabStampLabel(e.target.value.toUpperCase())}
                              placeholder={ROLE_STAMP_DEFAULTS[collabRole]?.mention}
                              className="flex-1 px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sky-200 font-bold uppercase text-[11px]"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-slate-800">
                      <button
                        type="button"
                        onClick={() => {
                          setIsAddCollabOpen(false);
                          setEditingCollabId(null);
                        }}
                        className="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 hover:text-white font-medium cursor-pointer text-xs"
                      >
                        Annuler
                      </button>
                      <button
                        type="submit"
                        className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold transition-all shadow-md cursor-pointer flex items-center gap-1.5 text-xs"
                      >
                        <Check className="w-4 h-4 stroke-[2.5]" />
                        <span>
                          {editingCollabId ? 'Enregistrer les modifications' : 'Créer et Valider l\'Accès'}
                        </span>
                      </button>
                    </div>
                  </form>
                )}

                {/* Collaborators List */}
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <h4 className="font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                      <span>Liste des Utilisateurs & Rattachements ({collaboratorsList.length})</span>
                    </h4>
                    <button
                      type="button"
                      onClick={() => setShowChurchIdDetails((v) => !v)}
                      className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 hover:underline flex items-center gap-1 cursor-pointer self-start sm:self-auto"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Code Église : {syncConfig.churchCommunityCode}</span>
                      {showChurchIdDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  {/* Hierarchy Filter Bar */}
                  <div className="flex flex-wrap items-center gap-1.5 pb-1">
                    {([
                      { id: 'all', label: `Tous (${collaboratorsList.length})` },
                      {
                        id: 'fondateur',
                        label: `Rattachés au Fondateur / Présidence (${
                          collaboratorsList.filter(
                            (c) => (c.reportsToRole || getDefaultSupervisorRole(c.role)) === 'fondateur'
                          ).length
                        })`,
                      },
                      {
                        id: 'pasteur_region',
                        label: `Rattachés au Pasteur de Région (${
                          collaboratorsList.filter(
                            (c) => (c.reportsToRole || getDefaultSupervisorRole(c.role)) === 'pasteur_region'
                          ).length
                        })`,
                      },
                      {
                        id: 'pasteur',
                        label: `Rattachés au Pasteur Local (${
                          collaboratorsList.filter(
                            (c) => (c.reportsToRole || getDefaultSupervisorRole(c.role)) === 'pasteur'
                          ).length
                        })`,
                      },
                    ] as const).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setHierarchyFilter(f.id)}
                        className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer border ${
                          hierarchyFilter === f.id
                            ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-xs'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-amber-400'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  {/* Collapsible Church Master ID Card inside body (never crushes header) */}
                  {(showChurchIdDetails || isEditingChurchId) && (
                    <div className="p-4 rounded-2xl bg-slate-900 text-white border border-slate-800 space-y-3 text-xs animate-in fade-in">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-3 flex-wrap">
                          <div className="flex items-center gap-1.5 text-slate-300">
                            <Smartphone className="w-4 h-4 text-emerald-400 shrink-0" />
                            <span className="text-slate-400">Numéro Église :</span>
                            <strong className="text-white font-mono">{syncConfig.churchMasterPhone || churchConfig.phone || 'Non défini'}</strong>
                          </div>
                          <span className="text-slate-600 hidden sm:inline">•</span>
                          <div className="flex items-center gap-1.5 text-slate-300">
                            <Globe className="w-4 h-4 text-amber-400 shrink-0" />
                            <span className="text-slate-400">Email :</span>
                            <strong className="text-white font-mono">{syncConfig.churchMasterGoogleEmail || churchConfig.email || 'Non défini'}</strong>
                          </div>
                          <span className="text-slate-600 hidden sm:inline">•</span>
                          <div className="flex items-center gap-1.5 text-slate-300">
                            <ShieldCheck className="w-4 h-4 text-sky-400 shrink-0" />
                            <span className="text-slate-400">Code :</span>
                            <span className="px-1.5 py-0.5 rounded-md bg-amber-400/20 text-amber-300 font-mono font-bold text-[11px] border border-amber-400/30">
                              {syncConfig.churchCommunityCode}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setIsEditingChurchId(!isEditingChurchId)}
                          className="text-[11px] text-amber-400 hover:text-amber-300 font-medium underline flex items-center gap-1 self-start sm:self-auto cursor-pointer shrink-0"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>{isEditingChurchId ? 'Annuler modification' : 'Modifier les identifiants'}</span>
                        </button>
                      </div>

                      {isEditingChurchId && (
                        <form onSubmit={handleSaveChurchId} className="pt-3 border-t border-slate-800 space-y-3">
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                                Numéro officiel WhatsApp / Mobile
                              </label>
                              <input
                                type="text"
                                value={churchPhoneInput}
                                onChange={(e) => setChurchPhoneInput(e.target.value)}
                                placeholder="+225 07 00 00 00"
                                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs font-mono"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                                Compte Google / Gmail de l'Église
                              </label>
                              <input
                                type="email"
                                value={churchEmailInput}
                                onChange={(e) => setChurchEmailInput(e.target.value)}
                                placeholder="eglise@gmail.com"
                                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs font-mono"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                                Code Communautaire Unique
                              </label>
                              <input
                                type="text"
                                value={churchCodeInput}
                                onChange={(e) => setChurchCodeInput(e.target.value.toUpperCase())}
                                placeholder="GES-7749"
                                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-amber-400 text-xs font-mono font-bold"
                              />
                            </div>
                          </div>
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setIsEditingChurchId(false)}
                              className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white text-xs font-medium cursor-pointer"
                            >
                              Annuler
                            </button>
                            <button
                              type="submit"
                              className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors cursor-pointer"
                            >
                              Enregistrer les identifiants
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  )}

                  {collaboratorsList.length === 0 ? (
                    <div className="text-center py-10 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 space-y-3">
                      <Users className="w-10 h-10 mx-auto text-slate-400" />
                      <div>
                        <p className="font-semibold text-sm text-slate-900 dark:text-white">
                          Aucun utilisateur enregistré pour le moment.
                        </p>
                        <p className="text-xs mt-1 text-slate-500 dark:text-slate-400">
                          Cliquez ci-dessous pour créer votre premier accès utilisateur.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleOpenAddCollab}
                        className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Créer un Utilisateur</span>
                      </button>
                    </div>
                  ) : (
                    collaboratorsList
                      .filter((collab) => {
                        if (hierarchyFilter === 'all') return true;
                        const supRole = collab.reportsToRole || getDefaultSupervisorRole(collab.role);
                        return supRole === hierarchyFilter;
                      })
                      .map((collab) => {
                      const roleDef = ROLE_DEFINITIONS[collab.role] || ROLE_DEFINITIONS.secretariat;
                      const supRole = collab.reportsToRole || getDefaultSupervisorRole(collab.role);
                      const supLabel = collab.reportsToName || getDefaultSupervisorLabel(supRole);
                      const isRevealed = revealedPasswords[collab.id];
                      const isConfirmingDelete = confirmDeleteId === collab.id;
                      const whatsappUrl = ChurchTeamSync.generateWhatsAppInvitation(
                        collab,
                        churchConfig.churchName,
                        roleDef.title
                      );

                      return (
                        <div
                          key={collab.id}
                          className={`p-4 sm:p-5 rounded-2xl border transition-all ${
                            collab.isActive
                              ? 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:border-amber-400 shadow-xs'
                              : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 opacity-70'
                          }`}
                        >
                          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                            {/* Collab Info */}
                            <div className="flex items-start gap-3.5 min-w-0">
                              <div
                                className={`w-11 h-11 rounded-2xl flex items-center justify-center font-bold text-sm shrink-0 shadow-inner ${
                                  collab.role === 'secretariat'
                                    ? 'bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-200 border border-blue-200 dark:border-blue-800'
                                    : collab.role === 'tresorier'
                                    ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800'
                                    : collab.role === 'protocole'
                                    ? 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-800'
                                    : collab.role === 'communication'
                                    ? 'bg-cyan-100 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-200 border border-cyan-200 dark:border-cyan-800'
                                    : collab.role === 'gestionnaire_biens'
                                    ? 'bg-orange-100 dark:bg-orange-950 text-orange-800 dark:text-orange-200 border border-orange-200 dark:border-orange-800'
                                    : collab.role === 'missionnaire'
                                    ? 'bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-200 border border-teal-200 dark:border-teal-800'
                                    : collab.role === 'pasteur_annexe'
                                    ? 'bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-800'
                                    : 'bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-200 border border-purple-200 dark:border-purple-800'
                                }`}
                              >
                                {collab.name.slice(0, 2).toUpperCase()}
                              </div>

                              <div className="space-y-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h4 className="font-bold text-slate-900 dark:text-white text-sm">{collab.name}</h4>
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                      collab.role === 'secretariat'
                                        ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800'
                                        : collab.role === 'tresorier'
                                        ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                                        : collab.role === 'protocole'
                                        ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                                        : collab.role === 'communication'
                                        ? 'bg-cyan-50 dark:bg-cyan-950/60 text-cyan-800 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800'
                                        : collab.role === 'gestionnaire_biens'
                                        ? 'bg-orange-50 dark:bg-orange-950/60 text-orange-800 dark:text-orange-300 border-orange-200 dark:border-orange-800'
                                        : collab.role === 'missionnaire'
                                        ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border-teal-200 dark:border-teal-800'
                                        : collab.role === 'pasteur_annexe'
                                        ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
                                        : 'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800'
                                    }`}
                                  >
                                    {roleDef.title}
                                  </span>

                                  {collab.isActive ? (
                                    <span className="px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-medium flex items-center gap-1">
                                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Actif
                                    </span>
                                  ) : (
                                    <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-[10px] font-medium">
                                      Suspendu
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800 text-[10.5px] font-bold text-sky-800 dark:text-sky-300">
                                    <span>↳ Rend compte à : {supLabel}</span>
                                  </span>
                                  {collab.parentLiaisonCode && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-900 text-sky-300 border border-sky-700/60 font-mono text-[10.5px] font-bold">
                                      <span>Lié par : {collab.parentLiaisonCode}</span>
                                    </span>
                                  )}
                                  {collab.liaisonCode && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 font-mono text-[10.5px] font-bold text-amber-800 dark:text-amber-300 select-all">
                                      <span>Code : {collab.liaisonCode}</span>
                                    </span>
                                  )}
                                  {collab.leaderMasterCode && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 font-mono text-[10.5px] font-bold text-emerald-800 dark:text-emerald-300 select-all">
                                      <span>Code équipe : {collab.leaderMasterCode}</span>
                                    </span>
                                  )}
                                  {collab.assignedRegionOrBranch && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-700/70 border border-slate-200 dark:border-slate-600 text-[10.5px] font-semibold text-slate-700 dark:text-slate-200">
                                      <span>{collab.assignedRegionOrBranch}</span>
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300 flex-wrap">
                                  {collab.phone && (
                                    <span className="flex items-center gap-1 font-mono text-[11px]">
                                      <Smartphone className="w-3.5 h-3.5 text-slate-400" />
                                      {collab.phone}
                                    </span>
                                  )}
                                  {collab.notes && (
                                    <span className="text-slate-600 dark:text-slate-300 italic text-[11px]">
                                      "{collab.notes}"
                                    </span>
                                  )}
                                  {collab.lastLoginAt && (
                                    <span className="text-[10px] text-slate-400">
                                      Dernière connexion :{' '}
                                      {new Date(collab.lastLoginAt).toLocaleDateString('fr-FR', {
                                        day: 'numeric',
                                        month: 'short',
                                        hour: '2-digit',
                                        minute: '2-digit',
                                      })}
                                    </span>
                                  )}
                                </div>

                                {/* Signature & Standard Stamp Strip */}
                                {(() => {
                                  const linkedMem = SignatureService.findLinkedMemberForCollaborator(collab);
                                  const displaySig = collab.signatureUrl || linkedMem?.signatureUrl;
                                  const isFromMemberRegistry = !collab.signatureUrl && Boolean(linkedMem?.signatureUrl);
                                  return (
                                    <div className="flex items-center gap-2.5 pt-1.5 flex-wrap">
                                      <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                                        {displaySig ? (
                                          <>
                                            <div className="h-5 w-14 bg-white rounded border border-slate-200 flex items-center justify-center px-0.5">
                                              <img src={displaySig} alt="Signature" className="max-h-full max-w-full object-contain" />
                                            </div>
                                            <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                                              {isFromMemberRegistry ? 'Signature OK (Registre membre)' : 'Signature OK'}
                                            </span>
                                          </>
                                        ) : (
                                          <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-400 flex items-center gap-1">
                                            <PenTool className="w-3 h-3" />
                                            Signature à enregistrer
                                          </span>
                                        )}
                                      </div>

                                  <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/70">
                                    <div className="h-6 w-6 bg-white rounded border border-indigo-200 flex items-center justify-center p-0.5 shrink-0">
                                      <img
                                        src={SignatureService.resolveRoleStamp(collab.role, churchConfig, {
                                          collaboratorId: collab.id,
                                          collaboratorName: collab.name,
                                        })}
                                        alt="Tampon"
                                        className="max-h-full max-w-full object-contain"
                                      />
                                    </div>
                                    <span className="text-[10px] font-bold text-indigo-800 dark:text-indigo-300 uppercase">
                                      {SignatureService.getRoleStampMention(collab.role, collab)}
                                    </span>
                                  </div>
                                </div>
                                  );
                                })()}
                              </div>
                            </div>

                            {/* Password Box & Actions */}
                            <div className="flex flex-wrap items-center gap-2 self-start lg:self-center">
                              {/* Password Pill */}
                              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 text-white font-mono text-xs border border-slate-700 shadow-inner">
                                <KeyRound className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                                <span className="text-[10px] text-slate-400">Pass :</span>
                                <strong className="text-amber-300 font-bold select-all tracking-wider">
                                  {isRevealed ? collab.password : '••••••••'}
                                </strong>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setRevealedPasswords((prev) => ({ ...prev, [collab.id]: !isRevealed }))
                                  }
                                  className="text-slate-300 hover:text-white p-0.5 cursor-pointer"
                                  title={isRevealed ? 'Masquer' : 'Afficher le mot de passe'}
                                >
                                  {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                </button>
                              </div>

                              {/* Edit User */}
                              <button
                                type="button"
                                onClick={() => handleOpenEditCollab(collab)}
                                title="Modifier cet utilisateur, son rôle ou son responsable"
                                className="px-2.5 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 dark:hover:bg-amber-900 border border-amber-200 dark:border-amber-700 text-amber-800 dark:text-amber-300 font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Modifier</span>
                              </button>

                              {/* Generate Liaison Code by Supervisor */}
                              {canLeaderGenerateCodeFor(activeRole, collab.role, collab.reportsToRole) && (
                                <button
                                  type="button"
                                  onClick={() => handleGenerateCodeForCollab(collab)}
                                  title="Générer un nouveau code de liaison + mot de passe depuis votre direction"
                                  className="px-2.5 py-1.5 rounded-xl bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 dark:hover:bg-sky-900 border border-sky-200 dark:border-sky-700 text-sky-800 dark:text-sky-300 font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer"
                                >
                                  <RefreshCw className="w-3.5 h-3.5" />
                                  <span>Générer code</span>
                                </button>
                              )}

                              {/* Copy Access Card */}
                              <button
                                type="button"
                                onClick={() => handleCopyAccessCard(collab)}
                                title="Copier la fiche d'accès complète"
                                className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-100 font-semibold text-xs flex items-center gap-1 transition-colors cursor-pointer"
                              >
                                {copiedCollabId === collab.id ? (
                                  <>
                                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                    <span className="text-emerald-700 dark:text-emerald-300 font-bold">Copié !</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3.5 h-3.5" />
                                    <span>Fiche</span>
                                  </>
                                )}
                              </button>

                              {/* Share on WhatsApp */}
                              <a
                                href={whatsappUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Transmettre l'accès par WhatsApp en 1 clic"
                                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-sm shadow-emerald-600/20 cursor-pointer"
                              >
                                <Send className="w-3.5 h-3.5" />
                                <span>WhatsApp</span>
                              </a>

                              {/* Configure Collaborator Signature & Standard Stamp */}
                              <button
                                type="button"
                                onClick={() => setSelectedCollabForSigStamp(collab)}
                                title="Enregistrer sa signature manuscrite et personnaliser son tampon numérique"
                                className="px-2.5 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/70 hover:bg-indigo-100 dark:hover:bg-indigo-900 border border-indigo-200 dark:border-indigo-700 text-indigo-800 dark:text-indigo-200 font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer"
                              >
                                <Stamp className="w-3.5 h-3.5" />
                                <span>Signature & Tampon</span>
                              </button>

                              {/* QR Code */}
                              <button
                                type="button"
                                onClick={() => setSelectedCollabForQr(collab)}
                                title="Afficher le QR code d'accès"
                                className="p-2 rounded-xl bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                              >
                                <QrCode className="w-3.5 h-3.5" />
                              </button>

                              {/* Toggle active / suspend */}
                              <button
                                type="button"
                                onClick={() => handleToggleCollabActive(collab)}
                                title={collab.isActive ? 'Suspendre l\'accès' : 'Réactiver l\'accès'}
                                className={`p-2 rounded-xl transition-colors cursor-pointer ${
                                  collab.isActive
                                    ? 'bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-600 dark:text-slate-200'
                                    : 'bg-emerald-100 dark:bg-emerald-900/60 hover:bg-emerald-200 text-emerald-700 dark:text-emerald-300'
                                }`}
                              >
                                {collab.isActive ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                              </button>

                              {/* Delete with inline confirmation */}
                              {isConfirmingDelete ? (
                                <div className="flex items-center gap-1 bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-700 rounded-xl p-1">
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteCollab(collab.id, collab.name)}
                                    className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold cursor-pointer"
                                  >
                                    Confirmer
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="px-2 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10px] font-medium cursor-pointer"
                                  >
                                    Non
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(collab.id)}
                                  title="Supprimer définitivement"
                                  className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/70 text-rose-600 dark:text-rose-400 transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: PASTOR'S SHARING RULES */}
            {activeTab === 'sharing' && (
              <div className="space-y-6">
                <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-amber-950 dark:text-amber-100 space-y-1">
                  <h3 className="font-bold text-sm flex items-center gap-2 text-amber-900 dark:text-amber-200">
                    <Shield className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    Règles de Diffusion & de Partage Automatique du Pasteur
                  </h3>
                  <p className="text-xs text-amber-800 dark:text-amber-200/80 leading-relaxed">
                    « Tout ce que le Pasteur décidera de partager sera automatiquement disponible pour tous les collaborateurs de l'église. » Activez ou désactivez ci-dessous les modules que votre équipe peut consulter et alimenter.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Rule 1: Members */}
                  <div
                    onClick={() => handleToggleRule('shareMembersDirectory')}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer select-none flex items-start gap-3.5 ${
                      syncConfig.sharingRules.shareMembersDirectory
                        ? 'bg-emerald-50/50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-700'
                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 opacity-65'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        syncConfig.sharingRules.shareMembersDirectory
                          ? 'bg-emerald-500 text-white'
                          : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-300'
                      }`}
                    >
                      <Users className="w-5 h-5" />
                    </div>
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between">
                        <h4 className="font-bold text-slate-900 dark:text-white text-xs">
                          Répertoire des Fidèles & Membres
                        </h4>
                        <input
                          type="checkbox"
                          checked={syncConfig.sharingRules.shareMembersDirectory}
                          readOnly
                          className="rounded text-emerald-600 focus:ring-0 w-4 h-4 cursor-pointer"
                        />
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                        Permet au secrétariat et aux collaborateurs d'enregistrer de nouveaux fidèles et de rechercher les coordonnées.
                      </p>
                    </div>
                  </div>

                  {/* Rule 2: Events */}
                  <div
                    onClick={() => handleToggleRule('shareChurchEvents')}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer select-none flex items-start gap-3.5 ${
                      syncConfig.sharingRules.shareChurchEvents
                        ? 'bg-emerald-50/50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-700'
                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 opacity-65'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        syncConfig.sharingRules.shareChurchEvents
                          ? 'bg-emerald-500 text-white'
                          : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-300'
                      }`}
                    >
                      <Calendar className="w-5 h-5" />
                    </div>
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between">
                        <h4 className="font-bold text-slate-900 dark:text-white text-xs">
                          Agenda des Cultes & Événements
                        </h4>
                        <input
                          type="checkbox"
                          checked={syncConfig.sharingRules.shareChurchEvents}
                          readOnly
                          className="rounded text-emerald-600 focus:ring-0 w-4 h-4 cursor-pointer"
                        />
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                        Programme des cultes, veillées et réunions synchronisé en temps réel avec toute l'équipe.
                      </p>
                    </div>
                  </div>

                  {/* Rule 3: Prayers */}
                  <div
                    onClick={() => handleToggleRule('sharePrayerTopics')}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer select-none flex items-start gap-3.5 ${
                      syncConfig.sharingRules.sharePrayerTopics
                        ? 'bg-emerald-50/50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-700'
                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 opacity-65'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        syncConfig.sharingRules.sharePrayerTopics
                          ? 'bg-emerald-500 text-white'
                          : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-300'
                      }`}
                    >
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between">
                        <h4 className="font-bold text-slate-900 dark:text-white text-xs">
                          Heures & Sujets de Prière
                        </h4>
                        <input
                          type="checkbox"
                          checked={syncConfig.sharingRules.sharePrayerTopics}
                          readOnly
                          className="rounded text-emerald-600 focus:ring-0 w-4 h-4 cursor-pointer"
                        />
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                        Calendrier des prières, veilles et intercessions partagés avec la communauté.
                      </p>
                    </div>
                  </div>

                  {/* Rule 4: Home Cells */}
                  <div
                    onClick={() => handleToggleRule('shareHomeCells')}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer select-none flex items-start gap-3.5 ${
                      syncConfig.sharingRules.shareHomeCells
                        ? 'bg-emerald-50/50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-700'
                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 opacity-65'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        syncConfig.sharingRules.shareHomeCells
                          ? 'bg-emerald-500 text-white'
                          : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-300'
                      }`}
                    >
                      <Layers className="w-5 h-5" />
                    </div>
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between">
                        <h4 className="font-bold text-slate-900 dark:text-white text-xs">
                          Cellules de Maison & Quartiers
                        </h4>
                        <input
                          type="checkbox"
                          checked={syncConfig.sharingRules.shareHomeCells}
                          readOnly
                          className="rounded text-emerald-600 focus:ring-0 w-4 h-4 cursor-pointer"
                        />
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                        Localisation des cellules de prière de quartier et contacts des animateurs responsables.
                      </p>
                    </div>
                  </div>

                  {/* Rule 5: Pastoral Private Notes (Protected) */}
                  <div
                    onClick={() => handleToggleRule('protectPastoralPrivateNotes')}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer select-none flex items-start gap-3.5 ${
                      syncConfig.sharingRules.protectPastoralPrivateNotes
                        ? 'bg-amber-50/60 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700'
                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        syncConfig.sharingRules.protectPastoralPrivateNotes
                          ? 'bg-amber-600 text-white'
                          : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-300'
                      }`}
                    >
                      <Lock className="w-5 h-5" />
                    </div>
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h4 className="font-bold text-slate-900 dark:text-white text-xs">
                            Secret Pastoral & Notes Privées
                          </h4>
                          <span className="px-1.5 py-0.2 rounded bg-amber-100 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200 text-[9px] font-bold">
                            100% Confidentiel
                          </span>
                        </div>
                        <input
                          type="checkbox"
                          checked={syncConfig.sharingRules.protectPastoralPrivateNotes}
                          readOnly
                          className="rounded text-amber-600 focus:ring-0 w-4 h-4 cursor-pointer"
                        />
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                        Les notes d'entretiens pastoraux, cure d'âme et confessions restent strictement réservées au Pasteur Principal.
                      </p>
                    </div>
                  </div>

                  {/* Rule 6: Treasury & Tithes */}
                  <div
                    onClick={() => handleToggleRule('receiveTreasuryEntries')}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer select-none flex items-start gap-3.5 ${
                      syncConfig.sharingRules.receiveTreasuryEntries
                        ? 'bg-emerald-50/50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-700'
                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 opacity-65'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        syncConfig.sharingRules.receiveTreasuryEntries
                          ? 'bg-emerald-500 text-white'
                          : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-300'
                      }`}
                    >
                      <HandCoins className="w-5 h-5" />
                    </div>
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between">
                        <h4 className="font-bold text-slate-900 dark:text-white text-xs">
                          Saisie de Trésorerie (Trésorier)
                        </h4>
                        <input
                          type="checkbox"
                          checked={syncConfig.sharingRules.receiveTreasuryEntries}
                          readOnly
                          className="rounded text-emerald-600 focus:ring-0 w-4 h-4 cursor-pointer"
                        />
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                        Le trésorier saisit les dîmes et dépenses ; le pasteur en reçoit instantanément la notification.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Status footer */}
                <div className="p-3.5 rounded-2xl bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2">
                    <CheckCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Règles actives et appliquées immédiatement à tous les postes connectés.</span>
                  </div>
                  <span className="text-[11px] text-slate-400 font-mono">
                    Dernière mise à jour : {new Date().toLocaleTimeString('fr-FR')}
                  </span>
                </div>
              </div>
            )}

            {/* TAB 3: PASTOR'S INBOX & COLLABORATORS ACTIVITIES */}
            {activeTab === 'inbox' && (
              <div className="space-y-5">
                {/* Header Box */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 dark:bg-slate-800/70 p-4 rounded-2xl border border-slate-200 dark:border-slate-700">
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
                      <BellRing className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                      Boîte Pastorale : Activités Récentes Reçues
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      « Le pasteur reçoit automatiquement toutes les informations enregistrées par ses collaborateurs. »
                    </p>
                  </div>

                  <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
                    <button
                      type="button"
                      onClick={handleSimulateCollaboratorEntry}
                      title="Simuler une saisie collaborateur pour tester la réception immédiate sur cet appareil"
                      className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer shadow-xs active:scale-95"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Tester une saisie</span>
                    </button>

                    <select
                      value={activityRoleFilter}
                      onChange={(e) => setActivityRoleFilter(e.target.value)}
                      className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
                    >
                      <option value="all">Tous les rôles ({activities.length})</option>
                      <option value="fondateur">Pasteur Fondateur / Présidence</option>
                      <option value="pasteur_region">Pasteur Principal de Région</option>
                      <option value="secretariat">Secrétariat Général</option>
                      <option value="tresorier">Trésorerie Générale</option>
                      <option value="pasteur">Pasteur Principal Local</option>
                      <option value="pasteur_annexe">Pasteur Église Annexe</option>
                      <option value="missionnaire">Missionnaire</option>
                      <option value="protocole">Protocole</option>
                      <option value="communication">Communication</option>
                      <option value="gestionnaire_biens">Gestion des Biens</option>
                    </select>

                    {activities.length > 0 &&
                      (confirmClearActivities ? (
                        <div className="flex items-center gap-1 bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-700 rounded-xl p-1">
                          <button
                            type="button"
                            onClick={handleClearActivities}
                            className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer"
                          >
                            Confirmer
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmClearActivities(false)}
                            className="px-2 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium cursor-pointer"
                          >
                            Annuler
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmClearActivities(true)}
                          className="px-3 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 text-xs font-medium cursor-pointer"
                        >
                          Vider
                        </button>
                      ))}
                  </div>
                </div>

                {/* Activities Stream */}
                {filteredActivities.length === 0 ? (
                  <div className="text-center py-12 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400 space-y-2">
                    <BellRing className="w-10 h-10 mx-auto text-slate-400" />
                    <p className="font-semibold text-sm text-slate-700 dark:text-slate-200">
                      Aucune activité enregistrée pour le moment.
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                      Dès que votre secrétariat, trésorier ou protocole enregistrera un fidèle, une dîme ou un culte, la notification apparaîtra ici en temps réel.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredActivities.map((act) => {
                      const dateObj = new Date(act.timestamp);
                      const formattedDate = dateObj.toLocaleDateString('fr-FR', {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      });

                      return (
                        <div
                          key={act.id}
                          className="p-4 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 hover:border-amber-300 shadow-xs transition-all space-y-2"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-2.5">
                              <div
                                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                                  act.role === 'secretariat'
                                    ? 'bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-200'
                                    : act.role === 'tresorier'
                                    ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-200'
                                    : act.role === 'protocole'
                                    ? 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-200'
                                    : act.role === 'communication'
                                    ? 'bg-cyan-100 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-200'
                                    : act.role === 'gestionnaire_biens'
                                    ? 'bg-orange-100 dark:bg-orange-950 text-orange-800 dark:text-orange-200'
                                    : act.role === 'missionnaire'
                                    ? 'bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-200'
                                    : act.role === 'pasteur_annexe'
                                    ? 'bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-200'
                                    : 'bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-200'
                                }`}
                              >
                                {act.actionType === 'member_added' ? (
                                  <Users className="w-4 h-4" />
                                ) : act.actionType === 'contribution_added' ? (
                                  <HandCoins className="w-4 h-4" />
                                ) : act.actionType === 'attendance_counted' ? (
                                  <Calendar className="w-4 h-4" />
                                ) : act.actionType === 'asset_added' || act.actionType === 'asset_updated' ? (
                                  <Landmark className="w-4 h-4" />
                                ) : (
                                  <Sparkles className="w-4 h-4" />
                                )}
                              </div>

                              <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h4 className="font-bold text-slate-900 dark:text-white text-xs">{act.title}</h4>
                                  <span
                                    className={`px-2 py-0.2 rounded-full text-[10px] font-bold ${
                                      act.role === 'secretariat'
                                        ? 'bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300'
                                        : act.role === 'tresorier'
                                        ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                                        : act.role === 'protocole'
                                        ? 'bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300'
                                        : act.role === 'communication'
                                        ? 'bg-cyan-50 dark:bg-cyan-950 text-cyan-700 dark:text-cyan-300'
                                        : act.role === 'gestionnaire_biens'
                                        ? 'bg-orange-50 dark:bg-orange-950 text-orange-700 dark:text-orange-300'
                                        : act.role === 'missionnaire'
                                        ? 'bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-300'
                                        : act.role === 'pasteur_annexe'
                                        ? 'bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300'
                                        : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                                    }`}
                                  >
                                    {act.collaboratorName} ({ROLE_DEFINITIONS[act.role]?.badge || act.role})
                                  </span>
                                </div>
                                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{act.description}</p>
                              </div>
                            </div>

                            <span className="text-[10px] font-mono text-slate-400 whitespace-nowrap">
                              {formattedDate}
                            </span>
                          </div>

                          {act.dataSnippet && (
                            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-700 font-mono text-[11px] text-slate-700 dark:text-slate-300">
                              {act.dataSnippet}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: CONNECTION & MULTI-DEVICE GUIDE */}
            {activeTab === 'sync' && (
              <div className="space-y-6">
                {/* How it works banner */}
                <div className="p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white space-y-3">
                  <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
                    <Smartphone className="w-5 h-5" />
                    <span>Principe de Connexion Unique pour Toute l'Église</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    L'ensemble des membres et collaborateurs de votre église n'ont pas besoin de créer des comptes complexes. Ils partagent le même identifiant d'église (le numéro officiel ou le compte Google de l'église), et utilisent le mot de passe personnalisé que vous leur avez remis.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                    <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700 space-y-1">
                      <span className="text-amber-400 font-bold text-xs">1. Identifiant Unique</span>
                      <p className="text-[11px] text-slate-300">
                        Numéro WhatsApp ou compte Gmail officiel de l'église (ex: {syncConfig.churchMasterPhone || 'Téléphone'}).
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700 space-y-1">
                      <span className="text-emerald-400 font-bold text-xs">2. Mots de Passe Pastoraux</span>
                      <p className="text-[11px] text-slate-300">
                        Le pasteur génère les mots de passe et les remet à ses collaborateurs par WhatsApp en 1 clic.
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700 space-y-1">
                      <span className="text-sky-400 font-bold text-xs">3. Partage & Réception</span>
                      <p className="text-[11px] text-slate-300">
                        Ce que le pasteur partage est disponible pour tous, et le pasteur reçoit toutes les saisies.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Direct Access Link Box */}
                <div className="p-5 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-3 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
                      <Globe className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      Lien Universel de l'Église (Accès Libre sur Tout Smartphone)
                    </h4>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold">
                      Sans compte Google requis
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Transmettez ce lien à vos collaborateurs. L'application s'ouvrira directement sur leur téléphone ou tablette en reconnaissant votre église :
                  </p>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={publicChurchUrl}
                      className="flex-1 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 font-mono text-xs select-all font-semibold"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(publicChurchUrl);
                        showToast('Lien direct de l\'église copié avec succès !');
                      }}
                      className="px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-amber-500 hover:bg-slate-800 dark:hover:bg-amber-400 text-white dark:text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
                    >
                      <Copy className="w-4 h-4" />
                      <span>Copier le lien</span>
                    </button>
                  </div>

                  <div className="pt-3 border-t border-slate-200 dark:border-slate-700 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 dark:text-white text-xs flex items-center gap-1.5">
                        <KeyRound className="w-4 h-4 text-amber-500" />
                        Domaine Collaborateurs (Réception des Mots de Passe Attribués)
                      </span>
                      {onOpenCollaboratorDomain && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenCollaboratorDomain();
                          }}
                          className="text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                        >
                          Ouvrir le portail collaborateurs →
                        </button>
                      )}
                    </div>
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        value={collaboratorDomainUrl}
                        className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-emerald-700 dark:text-emerald-300 font-mono text-xs select-all font-semibold"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(collaboratorDomainUrl);
                          showToast('Adresse du Domaine Collaborateurs copiée !');
                        }}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
                      >
                        <Copy className="w-4 h-4" />
                        <span>Copier Domaine</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Manual Backup / Instant Force Sync Button */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div>
                    <h5 className="font-bold text-slate-900 dark:text-white">Synchronisation Instantanée Forcée</h5>
                    <p className="text-slate-600 dark:text-slate-300 text-[11px] mt-0.5">
                      Forcer la réactualisation de toutes les données partagées et l'historique sur cet appareil.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={async () => {
                      await cloudSyncService.pullServerState();
                      if (onRefreshData) onRefreshData();
                      window.dispatchEvent(new CustomEvent('ges-church-data-synced'));
                      showToast('Synchronisation immédiate réussie ! Toutes les saisies sont à jour.');
                    }}
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>Synchroniser maintenant</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="p-3 sm:p-4 bg-slate-50 dark:bg-slate-950/70 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 shrink-0">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>
                Connecté en tant que : <strong className="text-slate-800 dark:text-slate-200">{ROLE_DEFINITIONS[activeRole]?.title || activeRole}</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white font-bold text-xs transition-colors cursor-pointer"
            >
              Fermer
            </button>
          </div>
        </div>
      </div>

      {/* QR Code Modal preview if selected */}
      {selectedCollabForQr && (
        <div
          onClick={() => setSelectedCollabForQr(null)}
          className="fixed inset-0 z-[70] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-3xl p-4 sm:p-6 max-w-sm w-full max-h-[92vh] my-auto flex flex-col overflow-y-auto text-center space-y-4 shadow-2xl border border-slate-200 dark:border-slate-800 animate-in zoom-in-95"
          >
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm">QR Code d'accès collaborateur</h4>
              <button
                type="button"
                onClick={() => setSelectedCollabForQr(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-white keep-white rounded-2xl border-2 border-slate-900 inline-block shadow-inner mx-auto">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(
                  `${publicChurchUrl}&role=${selectedCollabForQr.role}&pass=${selectedCollabForQr.password}`
                )}&bgcolor=ffffff&color=0f172a&margin=1`}
                alt="QR Code d'accès"
                className="w-48 h-48 mx-auto"
              />
            </div>

            <div className="space-y-1">
              <p className="font-bold text-slate-900 dark:text-white text-sm">{selectedCollabForQr.name}</p>
              <p className="text-xs text-amber-600 dark:text-amber-400 font-bold">
                {ROLE_DEFINITIONS[selectedCollabForQr.role]?.title}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-300 font-mono mt-1">
                Mot de passe : <strong>{selectedCollabForQr.password}</strong>
              </p>
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Scannez ce QR Code avec l'appareil photo du smartphone du collaborateur pour le connecter instantanément.
            </p>

            <button
              type="button"
              onClick={() => setSelectedCollabForQr(null)}
              className="w-full py-2.5 rounded-xl bg-slate-900 dark:bg-slate-800 text-white font-bold text-xs cursor-pointer"
            >
              Fermer
            </button>
          </div>
        </div>
      )}

      {/* Quick Signature capture inside New Collaborator form */}
      <SignatureQuickModal
        isOpen={isNewCollabSigOpen}
        onClose={() => setIsNewCollabSigOpen(false)}
        title={`Signature — ${collabName.trim() || ROLE_DEFINITIONS[collabRole]?.title || 'Collaborateur'}`}
        subtitle="Tracez ou importez la signature personnelle de ce collaborateur."
        initialSignatureUrl={collabSignatureUrl}
        config={churchConfig}
        onUpdateConfig={onUpdateChurchConfig}
        ownerLabel={collabName.trim() || ROLE_DEFINITIONS[collabRole]?.title}
        ownerRole={ROLE_STAMP_DEFAULTS[collabRole]?.mention}
        onApplySignature={(url) => setCollabSignatureUrl(url)}
      />

      {/* Collaborator Signature & Standard Stamp Modal */}
      {selectedCollabForSigStamp && (
        <CollaboratorSignatureStampModal
          isOpen={Boolean(selectedCollabForSigStamp)}
          onClose={() => setSelectedCollabForSigStamp(null)}
          config={churchConfig}
          onUpdateConfig={onUpdateChurchConfig}
          collaborator={selectedCollabForSigStamp}
          role={selectedCollabForSigStamp.role}
          onSaved={() => {
            setSyncConfig(ChurchTeamSync.getConnectionConfig(churchConfig));
            showToast(`Signature et tampon de ${selectedCollabForSigStamp.name} enregistrés !`);
          }}
        />
      )}
    </>
  );
};
