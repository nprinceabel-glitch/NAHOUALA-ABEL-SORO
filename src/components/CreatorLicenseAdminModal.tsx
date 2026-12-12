import React, { useState, useEffect } from 'react';
import {
  CreatorLicenseService,
  CreatorCredentialsStatus,
  CreatorPaymentConfig,
  GeneratedLicenseKey,
  CreatorPaymentSubmission,
} from '../services/creatorLicenseService';
import { LicenseService } from '../services/licenseService';
import { ChurchTeamSync } from '../services/churchTeamSyncService';
import { StorageService } from '../services/storage';
import { isDeveloperAppOrigin } from '../utils/appEnvironment';
import {
  AccountLicenseMode,
  AccountLicenseType,
  AppAccountRecord,
  ChurchBranch,
  ChurchConfig,
  CollaboratorAccount,
  InstalledDeviceRecord,
} from '../types';
import {
  X,
  Key,
  Crown,
  Sparkles,
  CreditCard,
  Send,
  Copy,
  Check,
  ShieldCheck,
  Users,
  Laptop,
  Smartphone,
  Tablet,
  Globe,
  Plus,
  Save,
  Printer,
  Ban,
  RotateCcw,
  Mail,
  Trash2,
  RefreshCw,
  Edit3,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Building2,
  UserX,
  Lock,
  Unlock,
  Wifi,
  WifiOff,
  Sliders,
  ShieldAlert,
  Calendar,
  Eye,
  EyeOff,
} from 'lucide-react';

interface CreatorLicenseAdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  churchConfig: ChurchConfig;
  onKeyActivatedLocally?: () => void;
}

const LICENSE_TYPE_LABELS: Record<AccountLicenseType, string> = {
  full_lifetime: 'Complète Payée (35 €)',
  vip_free: 'VIP Offerte',
  partner_church: 'Église Partenaire',
  trial_extension: 'Prolongation Essai',
};

function computeTrialDaysLeft(item: { trialStartDate: string; trialDurationDays?: number }): number {
  const start = new Date(item.trialStartDate).getTime();
  if (Number.isNaN(start)) return item.trialDurationDays || 90;
  const elapsed = Math.floor((Date.now() - start) / (1000 * 60 * 60 * 24));
  return Math.max(0, (item.trialDurationDays || 90) - elapsed);
}

function isKeyExpired(k: GeneratedLicenseKey): boolean {
  if (!k.expiresAt) return false;
  const t = new Date(k.expiresAt).getTime();
  return !Number.isNaN(t) && t < Date.now();
}

export const CreatorLicenseAdminModal: React.FC<CreatorLicenseAdminModalProps> = ({
  isOpen,
  onClose,
  churchConfig,
  onKeyActivatedLocally,
}) => {
  const isDevApp = isDeveloperAppOrigin();
  const [activeTab, setActiveTab] = useState<
    'registry' | 'generator' | 'submissions' | 'accounts' | 'devices' | 'security'
  >('devices');

  // Creator Session Authentication Gate
  const [isCreatorUnlocked, setIsCreatorUnlocked] = useState<boolean>(() =>
    CreatorLicenseService.hasValidCreatorSession()
  );
  const [creatorSecretInput, setCreatorSecretInput] = useState('');
  const [showLoginSecret, setShowLoginSecret] = useState(false);
  const [creatorAuthError, setCreatorAuthError] = useState<string | null>(null);
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  // Creator-Only Master Key & Creator Code Management
  const [creatorCredentials, setCreatorCredentials] = useState<CreatorCredentialsStatus | null>(null);
  const [isLoadingCredentials, setIsLoadingCredentials] = useState(false);
  const [showActiveMasterKey, setShowActiveMasterKey] = useState(true);
  const [copiedMasterKey, setCopiedMasterKey] = useState(false);
  const [secCurrentSecret, setSecCurrentSecret] = useState('');
  const [secMasterKeyAction, setSecMasterKeyAction] = useState<
    'keep' | 'custom' | 'regenerate' | 'reset_default'
  >('keep');
  const [secNewMasterKey, setSecNewMasterKey] = useState('');
  const [secCreatorCodeAction, setSecCreatorCodeAction] = useState<'keep' | 'set' | 'clear'>('keep');
  const [secNewCreatorCode, setSecNewCreatorCode] = useState('');
  const [secShowSecrets, setSecShowSecrets] = useState(false);
  const [secPropagateMaster, setSecPropagateMaster] = useState(true);
  const [isSavingCredentials, setIsSavingCredentials] = useState(false);

  // Payment accounts config
  const [paymentConfig, setPaymentConfig] = useState<CreatorPaymentConfig>(() =>
    CreatorLicenseService.getCreatorConfig()
  );
  const [saveSuccessToast, setSaveSuccessToast] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [submissions, setSubmissions] = useState<CreatorPaymentSubmission[]>(() =>
    CreatorLicenseService.getPaymentSubmissions()
  );

  // Unified accounts & global devices state
  const [appAccounts, setAppAccounts] = useState<AppAccountRecord[]>(() =>
    CreatorLicenseService.getAppAccounts(churchConfig)
  );
  const [devicesFleet, setDevicesFleet] = useState<InstalledDeviceRecord[]>(() =>
    CreatorLicenseService.getInstalledDevicesFleet(churchConfig)
  );
  const [deletedDeviceIds, setDeletedDeviceIds] = useState<string[]>(() =>
    CreatorLicenseService.getDeletedDeviceIds()
  );
  const [accountFilter, setAccountFilter] = useState<'all' | 'trial' | 'perpetual' | 'revoked'>('all');
  const [accountSearch, setAccountSearch] = useState('');
  const [isRefreshingServer, setIsRefreshingServer] = useState(false);

  // Devices Fleet filters & remote control state
  const [deviceFilter, setDeviceFilter] = useState<
    'all' | 'online' | 'pwa' | 'trial' | 'perpetual' | 'revoked'
  >('all');
  const [deviceSearch, setDeviceSearch] = useState('');
  const [managingDeviceId, setManagingDeviceId] = useState<string | null>(null);
  const [deletingDeviceId, setDeletingDeviceId] = useState<string | null>(null);
  const [devEditAlias, setDevEditAlias] = useState('');
  const [devEditMode, setDevEditMode] = useState<AccountLicenseMode>('perpetual');
  const [devEditLicenseType, setDevEditLicenseType] = useState<AccountLicenseType>('full_lifetime');
  const [devEditTrialDays, setDevEditTrialDays] = useState<number>(30);
  const [devEditExtendOnly, setDevEditExtendOnly] = useState<boolean>(false);
  const [devEditCustomKey, setDevEditCustomKey] = useState('');
  const [devEditExpiresAt, setDevEditExpiresAt] = useState('');
  const [devEditReason, setDevEditReason] = useState('');
  const [devEditNotes, setDevEditNotes] = useState('');
  const [isApplyingDeviceCmd, setIsApplyingDeviceCmd] = useState(false);

  // Inline Edit / Change Account License state
  const [editingAccountId, setEditingAccountId] = useState<string | null>(null);
  const [editAccChurch, setEditAccChurch] = useState('');
  const [editAccOwner, setEditAccOwner] = useState('');
  const [editAccEmail, setEditAccEmail] = useState('');
  const [editAccPhone, setEditAccPhone] = useState('');
  const [editMode, setEditMode] = useState<AccountLicenseMode>('perpetual');
  const [editLicenseType, setEditLicenseType] = useState<AccountLicenseType>('full_lifetime');
  const [editTrialDays, setEditTrialDays] = useState<number>(90);
  const [editCustomKey, setEditCustomKey] = useState<string>('');
  const [editAccExpiresAt, setEditAccExpiresAt] = useState<string>('');
  const [editNotes, setEditNotes] = useState<string>('');

  // Inline Confirmations (no window.confirm/alert)
  const [revokingAccountId, setRevokingAccountId] = useState<string | null>(null);
  const [deletingAccountId, setDeletingAccountId] = useState<string | null>(null);
  const [deletingKeyId, setDeletingKeyId] = useState<string | null>(null);

  // Add manual account form
  const [showAddAccountForm, setShowAddAccountForm] = useState(false);
  const [newAccChurch, setNewAccChurch] = useState('');
  const [newAccOwner, setNewAccOwner] = useState('');
  const [newAccContact, setNewAccContact] = useState('');
  const [newAccMode, setNewAccMode] = useState<AccountLicenseMode>('trial');
  const [newAccType, setNewAccType] = useState<AccountLicenseType>('full_lifetime');
  const [newAccTrialDays, setNewAccTrialDays] = useState<number>(90);

  // Church collaborators & branches inside accounts tab
  const [collaborators, setCollaborators] = useState<CollaboratorAccount[]>(() =>
    ChurchTeamSync.getCollaborators()
  );
  const [branches, setBranches] = useState<ChurchBranch[]>(() => StorageService.getBranches());
  const [deletingCollabId, setDeletingCollabId] = useState<string | null>(null);
  const [deletingBranchId, setDeletingBranchId] = useState<string | null>(null);

  // Key generator form (Full control)
  const [beneficiaryName, setBeneficiaryName] = useState('');
  const [beneficiaryContact, setBeneficiaryContact] = useState('');
  const [contactType, setContactType] = useState<'email' | 'phone' | 'google' | 'vip' | 'pastor'>('email');
  const [licenseType, setLicenseType] = useState<AccountLicenseType>('full_lifetime');
  const [targetChurchName, setTargetChurchName] = useState(churchConfig.churchName || '');
  const [customNewKeyInput, setCustomNewKeyInput] = useState('');
  const [newKeyMaxDevices, setNewKeyMaxDevices] = useState<number>(0);
  const [newKeyExpiresAt, setNewKeyExpiresAt] = useState('');
  const [newKeyPaidConfirmed, setNewKeyPaidConfirmed] = useState(true);
  const [newKeyTransactionRef, setNewKeyTransactionRef] = useState('');
  const [adminNotes, setAdminNotes] = useState('');
  const [generatedKeyResult, setGeneratedKeyResult] = useState<GeneratedLicenseKey | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);

  // Key full inline editor state
  const [editingKeyId, setEditingKeyId] = useState<string | null>(null);
  const [editKeyString, setEditKeyString] = useState('');
  const [editKeyBeneficiary, setEditKeyBeneficiary] = useState('');
  const [editKeyContact, setEditKeyContact] = useState('');
  const [editKeyContactType, setEditKeyContactType] = useState<
    'email' | 'phone' | 'google' | 'vip' | 'pastor'
  >('email');
  const [editKeyChurch, setEditKeyChurch] = useState('');
  const [editKeyType, setEditKeyType] = useState<AccountLicenseType>('full_lifetime');
  const [editKeyMaxDevices, setEditKeyMaxDevices] = useState<number>(0);
  const [editKeyExpiresAt, setEditKeyExpiresAt] = useState('');
  const [editKeyPaid, setEditKeyPaid] = useState<boolean>(true);
  const [editKeyTxRef, setEditKeyTxRef] = useState('');
  const [editKeyNotes, setEditKeyNotes] = useState('');
  const [editKeyRevokedReason, setEditKeyRevokedReason] = useState('');

  // Key list
  const [authorizedKeys, setAuthorizedKeys] = useState<GeneratedLicenseKey[]>(() =>
    CreatorLicenseService.getAuthorizedKeys()
  );
  const [searchKeyFilter, setSearchKeyFilter] = useState('');

  const showFeedback = (msg: string) => {
    setActionError(null);
    setActionFeedback(msg);
    setTimeout(() => setActionFeedback(null), 4500);
  };

  const showError = (msg: string) => {
    setActionFeedback(null);
    setActionError(msg);
    setTimeout(() => setActionError(null), 5000);
  };

  const reloadLocalLists = () => {
    setAppAccounts(CreatorLicenseService.getAppAccounts(churchConfig));
    setDevicesFleet(CreatorLicenseService.getInstalledDevicesFleet(churchConfig));
    setDeletedDeviceIds(CreatorLicenseService.getDeletedDeviceIds());
    setAuthorizedKeys(CreatorLicenseService.getAuthorizedKeys());
    setSubmissions(CreatorLicenseService.getPaymentSubmissions());
    setCollaborators(ChurchTeamSync.getCollaborators());
    setBranches(StorageService.getBranches());
  };

  useEffect(() => {
    if (!isDevApp && activeTab === 'security') {
      setActiveTab('devices');
    }
  }, [isDevApp, activeTab]);

  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    const initCreatorPortal = async () => {
      reloadLocalLists();
      const hasSession = CreatorLicenseService.hasValidCreatorSession();
      if (hasSession) {
        setIsCreatorUnlocked(true);
        const [reg, credRes] = await Promise.all([
          CreatorLicenseService.fetchServerRegistry(),
          isDevApp
            ? CreatorLicenseService.getCreatorCredentialsStatus()
            : Promise.resolve({ success: false as const }),
        ]);
        if (!cancelled && reg) reloadLocalLists();
        if (!cancelled && isDevApp && credRes.success && credRes.credentials) {
          setCreatorCredentials(credRes.credentials);
        }
      } else {
        const autoOk = await CreatorLicenseService.tryAutoAuthenticateLocalMasterKey();
        if (!cancelled && autoOk) {
          setIsCreatorUnlocked(true);
          const [reg, credRes] = await Promise.all([
            CreatorLicenseService.fetchServerRegistry(),
            isDevApp
              ? CreatorLicenseService.getCreatorCredentialsStatus()
              : Promise.resolve({ success: false as const }),
          ]);
          if (!cancelled && reg) reloadLocalLists();
          if (!cancelled && isDevApp && credRes.success && credRes.credentials) {
            setCreatorCredentials(credRes.credentials);
          }
        } else if (!cancelled) {
          setIsCreatorUnlocked(false);
        }
      }
    };

    initCreatorPortal();

    const onRegistryUpdated = () => reloadLocalLists();
    const onAuthRequired = () => setIsCreatorUnlocked(false);

    window.addEventListener('ges-license-registry-updated', onRegistryUpdated);
    window.addEventListener('ges-payment-submissions-updated', onRegistryUpdated);
    window.addEventListener('ges-creator-auth-required', onAuthRequired);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      cancelled = true;
      window.removeEventListener('ges-license-registry-updated', onRegistryUpdated);
      window.removeEventListener('ges-payment-submissions-updated', onRegistryUpdated);
      window.removeEventListener('ges-creator-auth-required', onAuthRequired);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const currentDeviceAccountId = LicenseService.getOrCreateAccountId();
  const currentDeviceId = LicenseService.getOrCreateDeviceId();

  const fetchCreatorCredentials = async () => {
    if (!isDevApp) return;
    setIsLoadingCredentials(true);
    const res = await CreatorLicenseService.getCreatorCredentialsStatus();
    setIsLoadingCredentials(false);
    if (res.success && res.credentials) {
      setCreatorCredentials(res.credentials);
    }
  };

  const handleCreatorLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatorAuthError(null);
    setIsAuthenticating(true);
    const res = await CreatorLicenseService.authenticateCreator(creatorSecretInput);
    setIsAuthenticating(false);
    if (!res.success) {
      setCreatorAuthError(
        res.error || (isDevApp ? 'Code Concepteur incorrect.' : 'Mot de passe administrateur incorrect.')
      );
      return;
    }
    setCreatorSecretInput('');
    setIsCreatorUnlocked(true);
    await CreatorLicenseService.syncCurrentAccountHeartbeat(churchConfig);
    await Promise.all([
      CreatorLicenseService.fetchServerRegistry(),
      isDevApp ? fetchCreatorCredentials() : Promise.resolve(),
    ]);
    reloadLocalLists();
    showFeedback('Portail Concepteur déverrouillé avec session sécurisée.');
  };

  const handleLockCreatorPortal = () => {
    CreatorLicenseService.setCreatorToken(null);
    setIsCreatorUnlocked(false);
    setCreatorCredentials(null);
    setSecCurrentSecret('');
    setSecNewMasterKey('');
    setSecNewCreatorCode('');
    setShowActiveMasterKey(false);
  };

  const handleSaveCreatorCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!secCurrentSecret.trim()) {
      showError('Veuillez confirmer votre Clé Maître ou Code Concepteur actuel.');
      return;
    }
    if (secMasterKeyAction === 'keep' && secCreatorCodeAction === 'keep') {
      showError('Veuillez sélectionner une modification à appliquer (Clé Maître ou Code Concepteur).');
      return;
    }
    if (secMasterKeyAction === 'custom' && secNewMasterKey.trim().length < 8) {
      showError('La nouvelle Clé Maître doit contenir au moins 8 caractères.');
      return;
    }
    if (secCreatorCodeAction === 'set' && secNewCreatorCode.trim().length < 6) {
      showError('Le nouveau Code Concepteur doit contenir au moins 6 caractères.');
      return;
    }

    setIsSavingCredentials(true);
    const res = await CreatorLicenseService.updateCreatorCredentials({
      currentSecret: secCurrentSecret.trim(),
      masterKeyAction: secMasterKeyAction,
      newMasterKey: secMasterKeyAction === 'custom' ? secNewMasterKey.trim().toUpperCase() : undefined,
      creatorCodeAction: secCreatorCodeAction,
      newCreatorCode: secCreatorCodeAction === 'set' ? secNewCreatorCode.trim() : undefined,
      propagateToMasterDevices: secPropagateMaster,
    });
    setIsSavingCredentials(false);

    if (!res.success) {
      showError(res.error || 'Impossible de modifier les codes concepteur.');
      return;
    }

    if (res.credentials) {
      setCreatorCredentials(res.credentials);
    }
    setSecCurrentSecret('');
    setSecNewMasterKey('');
    setSecNewCreatorCode('');
    setSecMasterKeyAction('keep');
    setSecCreatorCodeAction('keep');
    reloadLocalLists();
    if (onKeyActivatedLocally) onKeyActivatedLocally();
    showFeedback(
      `Codes Concepteur mis à jour avec succès.${
        res.propagatedCount && secPropagateMaster
          ? ` ${res.propagatedCount} appareil(s) Maître synchronisé(s).`
          : ''
      }`
    );
  };

  const handleRefreshFromServer = async () => {
    setIsRefreshingServer(true);
    await CreatorLicenseService.syncCurrentAccountHeartbeat(churchConfig);
    await CreatorLicenseService.fetchServerRegistry();
    reloadLocalLists();
    setIsRefreshingServer(false);
    showFeedback('Flotte des appareils, comptes et licences synchronisés en direct.');
  };

  // --- Remote Device Management Handlers ---
  const openDeviceRemoteManager = (dev: InstalledDeviceRecord) => {
    setDeletingDeviceId(null);
    if (managingDeviceId === dev.id) {
      setManagingDeviceId(null);
      return;
    }
    setManagingDeviceId(dev.id);
    setDevEditAlias(dev.deviceAlias || '');
    setDevEditMode(dev.licenseMode);
    setDevEditLicenseType(dev.licenseType || 'full_lifetime');
    setDevEditTrialDays(dev.trialDurationDays || 30);
    setDevEditExtendOnly(false);
    setDevEditCustomKey(dev.licenseKey || '');
    setDevEditExpiresAt(dev.expiresAt ? dev.expiresAt.slice(0, 10) : '');
    setDevEditReason(dev.revokedReason || '');
    setDevEditNotes(dev.notes || '');
  };

  const handleApplyDeviceRemoteCommand = async (dev: InstalledDeviceRecord) => {
    setIsApplyingDeviceCmd(true);
    const parsedExpires = devEditExpiresAt ? new Date(`${devEditExpiresAt}T23:59:59.000Z`) : null;
    const res = await CreatorLicenseService.changeDeviceLicenseRemote(dev.id, {
      mode: devEditMode,
      licenseType: devEditLicenseType,
      trialDurationDays: devEditExtendOnly ? undefined : devEditTrialDays,
      extendTrialDays: devEditExtendOnly ? devEditTrialDays : undefined,
      customKey: devEditCustomKey.trim() || undefined,
      expiresAt: parsedExpires && !Number.isNaN(parsedExpires.getTime()) ? parsedExpires.toISOString() : undefined,
      deviceAlias: devEditAlias.trim() || undefined,
      reason: devEditReason.trim() || undefined,
      notes: devEditNotes.trim() || undefined,
    });
    setIsApplyingDeviceCmd(false);

    if (!res.success) {
      showError(res.error || 'Échec de la mise à jour à distance.');
      return;
    }
    setManagingDeviceId(null);
    reloadLocalLists();
    if (onKeyActivatedLocally && dev.id === currentDeviceId) onKeyActivatedLocally();
    showFeedback(
      `Commande envoyée à distance sur « ${devEditAlias.trim() || dev.deviceType} » (${dev.churchName}).`
    );
  };

  const handleQuickDeviceAction = async (
    dev: InstalledDeviceRecord,
    opts: Parameters<typeof CreatorLicenseService.changeDeviceLicenseRemote>[1],
    label: string
  ) => {
    const res = await CreatorLicenseService.changeDeviceLicenseRemote(dev.id, opts);
    if (!res.success) {
      showError(res.error || 'Erreur commande à distance.');
      return;
    }
    reloadLocalLists();
    if (onKeyActivatedLocally && dev.id === currentDeviceId) onKeyActivatedLocally();
    showFeedback(`${label} appliquée à distance sur « ${dev.deviceAlias || dev.deviceType} ».`);
  };

  const handleDeleteDeviceRemote = async (dev: InstalledDeviceRecord) => {
    const res = await CreatorLicenseService.deleteDeviceRemote(dev.id);
    setDeletingDeviceId(null);
    if (!res.success) {
      showError(res.error || 'Impossible de supprimer cet appareil.');
      return;
    }
    reloadLocalLists();
    showFeedback(`Appareil « ${dev.deviceAlias || dev.deviceType} » supprimé et bloqué à distance.`);
  };

  const handleRestoreDevice = async (deviceId: string) => {
    const res = await CreatorLicenseService.restoreDeletedDeviceRemote(deviceId);
    if (!res.success) {
      showError(res.error || 'Impossible de réautoriser cet appareil.');
      return;
    }
    reloadLocalLists();
    showFeedback(`Appareil ${deviceId} réautorisé.`);
  };

  // --- Account Management Handlers ---
  const startEditAccountLicense = (acc: AppAccountRecord) => {
    setRevokingAccountId(null);
    setDeletingAccountId(null);
    setEditingAccountId(acc.id);
    setEditAccChurch(acc.churchName || '');
    setEditAccOwner(acc.ownerName || '');
    setEditAccEmail(acc.contactEmail || '');
    setEditAccPhone(acc.contactPhone || '');
    setEditMode(acc.licenseMode);
    setEditLicenseType(acc.licenseType || 'full_lifetime');
    setEditTrialDays(acc.trialDurationDays || 90);
    setEditCustomKey(acc.licenseKey || '');
    setEditAccExpiresAt(acc.expiresAt ? acc.expiresAt.slice(0, 10) : '');
    setEditNotes(acc.notes || '');
  };

  const handleSaveAccountLicense = async (acc: AppAccountRecord) => {
    const parsedAccExpires = editAccExpiresAt ? new Date(`${editAccExpiresAt}T23:59:59.000Z`) : null;
    await CreatorLicenseService.changeAccountLicense(acc.id, {
      mode: editMode,
      licenseType: editLicenseType,
      trialDurationDays: editTrialDays,
      customKey: editCustomKey.trim() || undefined,
      expiresAt: parsedAccExpires && !Number.isNaN(parsedAccExpires.getTime()) ? parsedAccExpires.toISOString() : undefined,
      notes: editNotes.trim() || undefined,
      churchName: editAccChurch.trim() || acc.churchName,
      ownerName: editAccOwner.trim() || acc.ownerName,
      contactEmail: editAccEmail.trim() || undefined,
      contactPhone: editAccPhone.trim() || undefined,
    });
    setEditingAccountId(null);
    reloadLocalLists();
    if (onKeyActivatedLocally) onKeyActivatedLocally();
    showFeedback(
      `Licence de « ${editAccChurch.trim() || acc.churchName} » mise à jour (${
        editMode === 'perpetual'
          ? 'Mode Perpétuel'
          : editMode === 'trial'
          ? `Mode Essai ${editTrialDays}j`
          : 'Licence Retirée'
      }).`
    );
  };

  const handleRevokeAccount = async (
    acc: AppAccountRecord,
    targetMode: 'trial' | 'revoked',
    trialDays = 30
  ) => {
    await CreatorLicenseService.revokeAccountLicense(acc.id, {
      targetMode,
      trialDays,
      reason:
        targetMode === 'trial'
          ? `Licence perpétuelle retirée — basculé en essai ${trialDays} jours`
          : "Licence retirée par l'administrateur",
    });
    setRevokingAccountId(null);
    reloadLocalLists();
    if (onKeyActivatedLocally) onKeyActivatedLocally();
    showFeedback(
      targetMode === 'trial'
        ? `Licence retirée : « ${acc.churchName} » est repassé en mode essai (${trialDays}j).`
        : `Licence retirée et suspendue pour « ${acc.churchName} ».`
    );
  };

  const handleDeleteAccount = async (acc: AppAccountRecord) => {
    await CreatorLicenseService.deleteAppAccount(acc.id);
    setDeletingAccountId(null);
    reloadLocalLists();
    showFeedback(`Le compte « ${acc.churchName} » a été supprimé et ne pourra plus utiliser l'application.`);
  };

  const handleCreateManualAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAccChurch.trim()) return;
    const newId = `acc-manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const contact = newAccContact.trim();
    const isEmail = contact.includes('@');

    await CreatorLicenseService.changeAccountLicense(newId, {
      mode: newAccMode,
      licenseType: newAccType,
      trialDurationDays: newAccTrialDays,
      churchName: newAccChurch.trim(),
      ownerName: newAccOwner.trim() || newAccChurch.trim(),
      contactEmail: isEmail ? contact : undefined,
      contactPhone: !isEmail && contact ? contact : undefined,
      notes: 'Compte créé manuellement par le concepteur',
    });

    setShowAddAccountForm(false);
    setNewAccChurch('');
    setNewAccOwner('');
    setNewAccContact('');
    reloadLocalLists();
    showFeedback('Nouveau compte utilisateur enregistré avec sa licence.');
  };

  const handleDeleteCollaborator = (collabId: string) => {
    ChurchTeamSync.deleteCollaborator(collabId);
    setDeletingCollabId(null);
    setCollaborators(ChurchTeamSync.getCollaborators());
    showFeedback('Compte collaborateur supprimé et révoqué.');
  };

  const handleDeleteBranch = (branchId: string) => {
    StorageService.deleteBranch(branchId);
    setDeletingBranchId(null);
    setBranches(StorageService.getBranches());
    showFeedback('Compte antenne / paroisse supprimé.');
  };

  // Handle Save payment accounts
  const handleSaveAccounts = (e: React.FormEvent) => {
    e.preventDefault();
    CreatorLicenseService.saveCreatorConfig(paymentConfig);
    setSaveSuccessToast(true);
    setTimeout(() => setSaveSuccessToast(false), 3000);
  };

  // --- Key Management Handlers ---
  const handleGenerateKey = (e: React.FormEvent) => {
    e.preventDefault();
    if (!beneficiaryName.trim()) return;

    const contactVal =
      beneficiaryContact.trim() || `${beneficiaryName.toLowerCase().replace(/\s+/g, '-')}`;
    const cleanKey =
      customNewKeyInput.trim().toUpperCase() ||
      CreatorLicenseService.generateKeyForIdentifier(contactVal, contactType);

    const parsedNewExpires = newKeyExpiresAt ? new Date(`${newKeyExpiresAt}T23:59:59.000Z`) : null;
    const newRecord = CreatorLicenseService.addAuthorizedKey({
      key: cleanKey,
      beneficiaryName: beneficiaryName.trim(),
      beneficiaryContact: contactVal,
      contactType,
      licenseType,
      churchName: targetChurchName.trim() || churchConfig.churchName,
      maxDevices: newKeyMaxDevices > 0 ? newKeyMaxDevices : undefined,
      expiresAt:
        parsedNewExpires && !Number.isNaN(parsedNewExpires.getTime())
          ? parsedNewExpires.toISOString()
          : undefined,
      isPaidConfirmed: newKeyPaidConfirmed,
      transactionRef: newKeyTransactionRef.trim() || undefined,
      createdBy: 'Prince Abel (Concepteur)',
      notes: adminNotes.trim(),
    });

    setGeneratedKeyResult(newRecord);
    setCustomNewKeyInput('');
    setNewKeyTransactionRef('');
    setNewKeyExpiresAt('');
    reloadLocalLists();
    setCopiedKey(false);
    showFeedback(`Clé officielle ${newRecord.key} créée et synchronisée.`);
  };

  const startEditKey = (k: GeneratedLicenseKey) => {
    setDeletingKeyId(null);
    if (editingKeyId === k.id) {
      setEditingKeyId(null);
      return;
    }
    setEditingKeyId(k.id);
    setEditKeyString(k.key);
    setEditKeyBeneficiary(k.beneficiaryName);
    setEditKeyContact(k.beneficiaryContact);
    setEditKeyContactType(k.contactType || 'email');
    setEditKeyChurch(k.churchName || '');
    setEditKeyType(k.licenseType || 'full_lifetime');
    setEditKeyMaxDevices(k.maxDevices || 0);
    setEditKeyExpiresAt(k.expiresAt ? k.expiresAt.slice(0, 10) : '');
    setEditKeyPaid(Boolean(k.isPaidConfirmed));
    setEditKeyTxRef(k.transactionRef || '');
    setEditKeyNotes(k.notes || '');
    setEditKeyRevokedReason(k.revokedReason || '');
  };

  const handleSaveKeyEdit = (k: GeneratedLicenseKey) => {
    const isMaster = k.id === 'key-creator-master';
    const parsedEditExpires = editKeyExpiresAt ? new Date(`${editKeyExpiresAt}T23:59:59.000Z`) : null;
    CreatorLicenseService.updateAuthorizedKey(k.id, {
      ...(isMaster ? {} : { key: editKeyString.trim().toUpperCase() || k.key }),
      beneficiaryName: editKeyBeneficiary.trim() || k.beneficiaryName,
      beneficiaryContact: editKeyContact.trim() || k.beneficiaryContact,
      contactType: editKeyContactType,
      churchName: editKeyChurch.trim(),
      licenseType: editKeyType,
      maxDevices: editKeyMaxDevices > 0 ? editKeyMaxDevices : 0,
      expiresAt:
        parsedEditExpires && !Number.isNaN(parsedEditExpires.getTime())
          ? parsedEditExpires.toISOString()
          : '',
      isPaidConfirmed: editKeyPaid,
      transactionRef: editKeyTxRef.trim(),
      notes: editKeyNotes.trim(),
      revokedReason: editKeyRevokedReason.trim(),
    });
    setEditingKeyId(null);
    reloadLocalLists();
    if (onKeyActivatedLocally) onKeyActivatedLocally();
    showFeedback(`Clé ${editKeyString.trim().toUpperCase() || k.key} modifiée avec effet immédiat.`);
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2500);
  };

  const handleRevokeKey = (keyString: string) => {
    CreatorLicenseService.revokeKey(keyString);
    reloadLocalLists();
    if (onKeyActivatedLocally) onKeyActivatedLocally();
    showFeedback(`La clé ${keyString} a été retirée / révoquée sur tous les appareils associés.`);
  };

  const handleReactivateKey = (keyRecord: GeneratedLicenseKey) => {
    CreatorLicenseService.reactivateKey(keyRecord.id);
    reloadLocalLists();
    if (onKeyActivatedLocally) onKeyActivatedLocally();
    showFeedback(`La clé ${keyRecord.key} a été réactivée.`);
  };

  const handleChangeKeyType = (keyRecord: GeneratedLicenseKey, nextType: AccountLicenseType) => {
    CreatorLicenseService.updateAuthorizedKey(keyRecord.id, { licenseType: nextType });
    reloadLocalLists();
    if (onKeyActivatedLocally) onKeyActivatedLocally();
    showFeedback(`Type de licence modifié pour ${keyRecord.key}.`);
  };

  const handleDeleteKey = (keyRecord: GeneratedLicenseKey) => {
    CreatorLicenseService.deleteAuthorizedKey(keyRecord.id);
    setDeletingKeyId(null);
    reloadLocalLists();
    if (onKeyActivatedLocally) onKeyActivatedLocally();
    showFeedback(`La clé ${keyRecord.key} a été supprimée définitivement.`);
  };

  const handleApproveCredit = (subId: string) => {
    const key = CreatorLicenseService.approveAndCreditPayment(subId, 'Confirmé reçu par Prince Abel');
    if (key) {
      reloadLocalLists();
      setGeneratedKeyResult(key);
      showFeedback(`Crédit validé ! Clé officielle ${key.key} générée pour ${key.beneficiaryName}.`);
    }
  };

  const handlePrintCertificate = (keyRecord: GeneratedLicenseKey) => {
    const html = CreatorLicenseService.generateCertificateHtml(keyRecord, churchConfig);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.click();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
  };

  // Filtered lists & KPIs
  const filteredAccounts = appAccounts.filter((acc) => {
    if (accountFilter !== 'all' && acc.licenseMode !== accountFilter) return false;
    if (!accountSearch.trim()) return true;
    const q = accountSearch.toLowerCase();
    return (
      acc.churchName.toLowerCase().includes(q) ||
      acc.ownerName.toLowerCase().includes(q) ||
      (acc.contactEmail || '').toLowerCase().includes(q) ||
      (acc.contactPhone || '').toLowerCase().includes(q) ||
      (acc.licenseKey || '').toLowerCase().includes(q)
    );
  });

  const filteredDevices = devicesFleet.filter((d) => {
    if (deviceFilter === 'online' && !d.isOnline) return false;
    if (deviceFilter === 'pwa' && d.installMode !== 'pwa_standalone') return false;
    if (deviceFilter === 'trial' && d.licenseMode !== 'trial') return false;
    if (deviceFilter === 'perpetual' && d.licenseMode !== 'perpetual') return false;
    if (deviceFilter === 'revoked' && d.licenseMode !== 'revoked') return false;

    if (!deviceSearch.trim()) return true;
    const q = deviceSearch.toLowerCase();
    return (
      (d.deviceAlias || '').toLowerCase().includes(q) ||
      d.deviceType.toLowerCase().includes(q) ||
      d.osName.toLowerCase().includes(q) ||
      d.browserName.toLowerCase().includes(q) ||
      d.churchName.toLowerCase().includes(q) ||
      d.ownerName.toLowerCase().includes(q) ||
      (d.contactPhone || '').toLowerCase().includes(q) ||
      (d.contactEmail || '').toLowerCase().includes(q) ||
      (d.licenseKey || '').toLowerCase().includes(q) ||
      d.id.toLowerCase().includes(q)
    );
  });

  const trialCount = appAccounts.filter((a) => a.licenseMode === 'trial').length;
  const perpetualCount = appAccounts.filter((a) => a.licenseMode === 'perpetual').length;
  const revokedCount = appAccounts.filter((a) => a.licenseMode === 'revoked').length;

  const onlineDevicesCount = devicesFleet.filter((d) => d.isOnline).length;
  const pwaInstalledCount = devicesFleet.filter((d) => d.installMode === 'pwa_standalone').length;
  const devTrialCount = devicesFleet.filter((d) => d.licenseMode === 'trial').length;
  const devPerpetualCount = devicesFleet.filter((d) => d.licenseMode === 'perpetual').length;
  const devRevokedCount = devicesFleet.filter((d) => d.licenseMode === 'revoked').length;

  const visibleAuthorizedKeys = isDevApp
    ? authorizedKeys
    : authorizedKeys.filter((k) => k.id !== 'key-creator-master');

  const filteredKeys = visibleAuthorizedKeys.filter(
    (k) =>
      k.key.toLowerCase().includes(searchKeyFilter.toLowerCase()) ||
      k.beneficiaryName.toLowerCase().includes(searchKeyFilter.toLowerCase()) ||
      k.beneficiaryContact.toLowerCase().includes(searchKeyFilter.toLowerCase()) ||
      (k.churchName || '').toLowerCase().includes(searchKeyFilter.toLowerCase())
  );

  const activeKeysCount = visibleAuthorizedKeys.filter((k) => !k.isRevoked && !isKeyExpired(k)).length;
  const revokedKeysCount = visibleAuthorizedKeys.filter((k) => k.isRevoked || isKeyExpired(k)).length;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[70] flex items-center justify-center p-2 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-6xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[94vh] my-auto"
      >
        {/* Header */}
        <div className="p-4 sm:p-6 bg-gradient-to-r from-slate-950 via-slate-900 to-amber-950 text-white flex items-center justify-between border-b border-amber-500/30 shrink-0 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center shadow-lg shadow-amber-500/20 font-black shrink-0">
              <Crown className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-xl font-black tracking-tight text-white">
                  Espace Concepteur — Contrôle Total des Licences & Appareils
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black uppercase tracking-wider">
                  {isCreatorUnlocked ? 'Session Concepteur Active' : 'Verrouillé'}
                </span>
              </div>
              <p className="text-xs text-amber-200/80 mt-0.5 truncate">
                Prince Abel (NPRINCEABEL@gmail.com) • Orange Money : +225 07 47 15 82 45
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isCreatorUnlocked && (
              <button
                type="button"
                onClick={handleLockCreatorPortal}
                title="Verrouiller la session concepteur"
                className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-amber-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Verrouiller</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Creator Security Lock View */}
        {!isCreatorUnlocked ? (
          <div className="p-6 sm:p-10 flex-1 flex items-center justify-center bg-slate-50 dark:bg-slate-950">
            <form
              onSubmit={handleCreatorLogin}
              className="max-w-md w-full bg-white dark:bg-slate-900 border-2 border-amber-400/60 rounded-3xl p-6 sm:p-8 shadow-xl space-y-5 text-center"
            >
              <div className="w-16 h-16 rounded-2xl bg-amber-100 dark:bg-amber-950/60 border border-amber-300 text-amber-600 flex items-center justify-center mx-auto">
                <Lock className="w-8 h-8" />
              </div>

              <div className="space-y-1.5">
                <h3 className="text-lg font-black text-slate-900 dark:text-white">
                  Authentification Concepteur Requise
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {isDevApp
                    ? 'Pour protéger le registre mondial des licences et le contrôle à distance des appareils, veuillez saisir votre Clé Maître Concepteur ou mot de passe administrateur.'
                    : 'Pour protéger le registre mondial des licences et le contrôle à distance des appareils, veuillez saisir votre mot de passe administrateur.'}
                </p>
              </div>

              {creatorAuthError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 text-rose-800 dark:text-rose-200 text-xs font-bold flex items-center gap-2 text-left">
                  <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{creatorAuthError}</span>
                </div>
              )}

              <div className="text-left space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  {isDevApp ? 'Clé Maître ou Code Concepteur *' : 'Mot de passe administrateur *'}
                </label>
                <div className="relative">
                  <input
                    type={showLoginSecret ? 'text' : 'password'}
                    required
                    autoFocus
                    value={creatorSecretInput}
                    onChange={(e) => setCreatorSecretInput(e.target.value)}
                    placeholder={
                      isDevApp
                        ? 'Saisissez votre clé maître ou code...'
                        : 'Saisissez votre mot de passe administrateur...'
                    }
                    className="w-full pl-3.5 pr-10 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 focus:ring-2 focus:ring-amber-500 outline-none text-sm font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginSecret((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                    title={showLoginSecret ? 'Masquer' : 'Afficher'}
                  >
                    {showLoginSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 font-bold text-xs cursor-pointer"
                >
                  Fermer
                </button>
                <button
                  type="submit"
                  disabled={isAuthenticating}
                  className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-60"
                >
                  <Unlock className="w-4 h-4" />
                  <span>{isAuthenticating ? 'Vérification...' : 'Déverrouiller'}</span>
                </button>
              </div>
            </form>
          </div>
        ) : (
          <>
            {/* Tab Navigation */}
            <div className="flex flex-wrap items-center gap-1.5 px-4 sm:px-6 pt-3 bg-slate-100 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab('devices')}
                className={`px-4 py-2.5 rounded-t-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === 'devices'
                    ? 'bg-white dark:bg-slate-900 text-amber-900 dark:text-amber-400 border-t-2 border-x border-slate-200 dark:border-slate-800 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800/60'
                }`}
              >
                <Laptop className="w-4 h-4 text-amber-600" />
                <span>Appareils & Contrôle à Distance ({devicesFleet.length})</span>
                {onlineDevicesCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black">
                    {onlineDevicesCount} en ligne
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('generator')}
                className={`px-4 py-2.5 rounded-t-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === 'generator'
                    ? 'bg-white dark:bg-slate-900 text-amber-900 dark:text-amber-400 border-t-2 border-x border-slate-200 dark:border-slate-800 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800/60'
                }`}
              >
                <Key className="w-4 h-4 text-amber-600" />
                <span>Clés d'Activation ({visibleAuthorizedKeys.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('registry')}
                className={`px-4 py-2.5 rounded-t-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === 'registry'
                    ? 'bg-white dark:bg-slate-900 text-amber-900 dark:text-amber-400 border-t-2 border-x border-slate-200 dark:border-slate-800 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800/60'
                }`}
              >
                <Users className="w-4 h-4 text-amber-600" />
                <span>Comptes Églises ({appAccounts.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('submissions')}
                className={`px-4 py-2.5 rounded-t-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === 'submissions'
                    ? 'bg-white dark:bg-slate-900 text-amber-900 dark:text-amber-400 border-t-2 border-x border-slate-200 dark:border-slate-800 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800/60'
                }`}
              >
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>
                  Paiements ({submissions.filter((s) => s.status === 'pending_verification').length})
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('accounts')}
                className={`px-4 py-2.5 rounded-t-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === 'accounts'
                    ? 'bg-white dark:bg-slate-900 text-amber-900 dark:text-amber-400 border-t-2 border-x border-slate-200 dark:border-slate-800 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800/60'
                }`}
              >
                <CreditCard className="w-4 h-4 text-amber-600" />
                <span>Perception</span>
              </button>

              {isDevApp && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('security');
                    fetchCreatorCredentials();
                  }}
                  className={`px-4 py-2.5 rounded-t-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                    activeTab === 'security'
                      ? 'bg-white dark:bg-slate-900 text-amber-900 dark:text-amber-400 border-t-2 border-x border-slate-200 dark:border-slate-800 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <Lock className="w-4 h-4 text-amber-600" />
                  <span>Clé Maître & Code</span>
                </button>
              )}
            </div>

            {/* Inline Action Feedback / Error Toast */}
            {actionFeedback && (
              <div className="mx-5 mt-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 text-xs font-bold flex items-center justify-between gap-2 shrink-0 animate-in fade-in">
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{actionFeedback}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setActionFeedback(null)}
                  className="text-emerald-700 dark:text-emerald-300 hover:underline text-[11px] cursor-pointer"
                >
                  OK
                </button>
              </div>
            )}

            {actionError && (
              <div className="mx-5 mt-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-700 text-rose-900 dark:text-rose-200 text-xs font-bold flex items-center justify-between gap-2 shrink-0 animate-in fade-in">
                <span className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{actionError}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setActionError(null)}
                  className="text-rose-700 dark:text-rose-300 hover:underline text-[11px] cursor-pointer"
                >
                  Fermer
                </button>
              </div>
            )}

            {/* Modal Body */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1 min-h-0">
              {/* TAB 5 (PRIMARY): FLOTTE MONDIALE DES APPAREILS INSTALLES & GESTION A DISTANCE */}
              {activeTab === 'devices' && (
                <div className="space-y-5">
                  {/* Fleet KPIs */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                    <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                      <div className="text-[10px] font-bold uppercase text-slate-500">Total Appareils</div>
                      <div className="text-xl font-black text-slate-900 dark:text-white mt-0.5">
                        {devicesFleet.length}
                      </div>
                    </div>
                    <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
                      <div className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                        <Wifi className="w-3 h-3" /> En ligne
                      </div>
                      <div className="text-xl font-black text-emerald-900 dark:text-emerald-200 mt-0.5">
                        {onlineDevicesCount}
                      </div>
                    </div>
                    <div className="p-3 rounded-2xl bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800">
                      <div className="text-[10px] font-bold uppercase text-indigo-700 dark:text-indigo-400">
                        PWA Installées
                      </div>
                      <div className="text-xl font-black text-indigo-900 dark:text-indigo-200 mt-0.5">
                        {pwaInstalledCount}
                      </div>
                    </div>
                    <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
                      <div className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-400">
                        En Essai
                      </div>
                      <div className="text-xl font-black text-amber-900 dark:text-amber-200 mt-0.5">
                        {devTrialCount}
                      </div>
                    </div>
                    <div className="p-3 rounded-2xl bg-teal-50 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800">
                      <div className="text-[10px] font-bold uppercase text-teal-700 dark:text-teal-400">
                        Perpétuelles
                      </div>
                      <div className="text-xl font-black text-teal-900 dark:text-teal-200 mt-0.5">
                        {devPerpetualCount}
                      </div>
                    </div>
                    <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800">
                      <div className="text-[10px] font-bold uppercase text-rose-700 dark:text-rose-400">
                        Suspendus
                      </div>
                      <div className="text-xl font-black text-rose-900 dark:text-rose-200 mt-0.5">
                        {devRevokedCount}
                      </div>
                    </div>
                  </div>

                  {/* Filter & Refresh Toolbar */}
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          { id: 'all', label: `Tous (${devicesFleet.length})` },
                          { id: 'online', label: `En ligne (${onlineDevicesCount})` },
                          { id: 'pwa', label: `PWA (${pwaInstalledCount})` },
                          { id: 'trial', label: `Essai (${devTrialCount})` },
                          { id: 'perpetual', label: `Perpétuels (${devPerpetualCount})` },
                          { id: 'revoked', label: `Suspendus (${devRevokedCount})` },
                        ] as const
                      ).map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setDeviceFilter(f.id)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                            deviceFilter === f.id
                              ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        placeholder="Filtrer église, appareil, OS, clé, contact..."
                        value={deviceSearch}
                        onChange={(e) => setDeviceSearch(e.target.value)}
                        className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs outline-none focus:ring-2 focus:ring-amber-500 w-full sm:w-64"
                      />
                      <button
                        type="button"
                        onClick={handleRefreshFromServer}
                        disabled={isRefreshingServer}
                        className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingServer ? 'animate-spin' : ''}`} />
                        <span>Actualiser en direct</span>
                      </button>
                    </div>
                  </div>

                  {/* Devices Fleet List */}
                  {filteredDevices.length === 0 ? (
                    <div className="p-8 text-center rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 text-xs text-slate-500">
                      Aucun appareil installé correspondant à ce filtre.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredDevices.map((dev) => {
                        const isSelf = dev.id === currentDeviceId;
                        const daysLeft = computeTrialDaysLeft(dev);
                        const isManaging = managingDeviceId === dev.id;
                        const isDeleting = deletingDeviceId === dev.id;
                        const HardwareIcon = /smartphone|iphone/i.test(dev.deviceType)
                          ? Smartphone
                          : /tablette|ipad/i.test(dev.deviceType)
                          ? Tablet
                          : Laptop;

                        return (
                          <div
                            key={dev.id}
                            className={`p-4 rounded-2xl border transition-all space-y-3 ${
                              dev.licenseMode === 'revoked'
                                ? 'bg-rose-50/60 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800'
                                : dev.licenseMode === 'perpetual'
                                ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800'
                                : 'bg-white dark:bg-slate-800/40 border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                              <div className="flex items-start gap-3 min-w-0">
                                <div
                                  className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border ${
                                    dev.isOnline
                                      ? 'bg-emerald-100 dark:bg-emerald-900/40 border-emerald-300 text-emerald-700 dark:text-emerald-300'
                                      : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                                  }`}
                                >
                                  <HardwareIcon className="w-5 h-5" />
                                </div>

                                <div className="space-y-1 min-w-0">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="font-black text-sm text-slate-900 dark:text-white">
                                      {dev.deviceAlias || dev.deviceType}
                                    </span>

                                    {isSelf && (
                                      <span className="px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-900/60 text-indigo-800 dark:text-indigo-200 text-[10px] font-bold">
                                        Cet appareil
                                      </span>
                                    )}

                                    {dev.isOnline ? (
                                      <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black flex items-center gap-1">
                                        <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                                        En ligne
                                      </span>
                                    ) : (
                                      <span className="px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 text-[10px] font-bold flex items-center gap-1">
                                        <WifiOff className="w-2.5 h-2.5" />
                                        Hors ligne
                                      </span>
                                    )}

                                    <span
                                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 ${
                                        dev.installMode === 'pwa_standalone'
                                          ? 'bg-indigo-600 text-white'
                                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                                      }`}
                                    >
                                      <Globe className="w-2.5 h-2.5" />
                                      {dev.installMode === 'pwa_standalone'
                                        ? 'App Installée (PWA)'
                                        : 'Navigateur Web'}
                                    </span>

                                    {dev.licenseMode === 'perpetual' && (
                                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-700 text-white text-[10px] font-black uppercase">
                                        Perpétuelle •{' '}
                                        {dev.licenseType
                                          ? LICENSE_TYPE_LABELS[dev.licenseType]
                                          : 'À vie'}
                                      </span>
                                    )}
                                    {dev.licenseMode === 'trial' && (
                                      <span className="px-2.5 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black uppercase flex items-center gap-1">
                                        <Clock className="w-3 h-3" />
                                        Essai : {daysLeft}j / {dev.trialDurationDays}j
                                      </span>
                                    )}
                                    {dev.licenseMode === 'revoked' && (
                                      <span className="px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-black uppercase">
                                        Accès Suspendu
                                      </span>
                                    )}
                                  </div>

                                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                                    <span>
                                      Église : <strong className="text-slate-900 dark:text-white">{dev.churchName}</strong>
                                      {dev.churchCode ? ` (${dev.churchCode})` : ''}
                                    </span>
                                    <span>
                                      Responsable : <strong>{dev.ownerName}</strong>
                                    </span>
                                    {dev.activeRole && (
                                      <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-semibold">
                                        Rôle : {dev.activeRole}
                                      </span>
                                    )}
                                    <span>
                                      Système : <strong>{dev.osName}</strong> • {dev.browserName} •{' '}
                                      {dev.screenResolution}
                                    </span>
                                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                                      v{dev.appVersion}
                                    </span>
                                  </div>

                                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                                    <span>
                                      ID : <code className="font-mono text-[10px]">{dev.id}</code>
                                    </span>
                                    {dev.contactPhone && <span>Tél : {dev.contactPhone}</span>}
                                    {dev.contactEmail && <span>Email : {dev.contactEmail}</span>}
                                    {dev.licenseKey && (
                                      <span>
                                        Clé :{' '}
                                        <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono font-bold text-slate-900 dark:text-amber-300 select-all">
                                          {dev.licenseKey}
                                        </code>
                                      </span>
                                    )}
                                    {dev.expiresAt && (
                                      <span className="text-amber-700 dark:text-amber-400 font-semibold">
                                        Expire le : {new Date(dev.expiresAt).toLocaleDateString('fr-FR')}
                                      </span>
                                    )}
                                  </div>

                                  <div className="text-[10.5px] text-slate-400">
                                    Installé le : {new Date(dev.firstInstalledAt).toLocaleString('fr-FR')} •
                                    Dernière activité : {new Date(dev.lastSeenAt).toLocaleString('fr-FR')}
                                    {dev.notes ? ` • Note : ${dev.notes}` : ''}
                                  </div>
                                </div>
                              </div>

                              {/* Remote Device Controls */}
                              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => openDeviceRemoteManager(dev)}
                                  className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer shadow-2xs"
                                >
                                  <Sliders className="w-3.5 h-3.5" />
                                  <span>Gérer à distance</span>
                                </button>

                                {dev.licenseMode === 'revoked' ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleQuickDeviceAction(
                                        dev,
                                        { mode: 'trial', trialDurationDays: 30, notes: 'Réactivé à distance (Essai 30j)' },
                                        'Réactivation Essai 30j'
                                      )
                                    }
                                    className="px-2.5 py-1.5 rounded-xl bg-emerald-100 hover:bg-emerald-200 text-emerald-900 font-bold text-xs flex items-center gap-1 cursor-pointer"
                                  >
                                    <RotateCcw className="w-3.5 h-3.5" />
                                    <span>Réactiver</span>
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleQuickDeviceAction(
                                        dev,
                                        {
                                          mode: 'revoked',
                                          reason: 'Accès suspendu à distance par le concepteur.',
                                        },
                                        'Suspension à distance'
                                      )
                                    }
                                    className="px-2.5 py-1.5 rounded-xl bg-orange-100 hover:bg-orange-200 text-orange-900 font-bold text-xs flex items-center gap-1 cursor-pointer"
                                  >
                                    <Ban className="w-3.5 h-3.5" />
                                    <span>Suspendre</span>
                                  </button>
                                )}

                                <a
                                  href={CreatorLicenseService.getDeviceWhatsAppUrl(dev)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Contacter / Envoyer statut par WhatsApp"
                                  className="p-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 cursor-pointer"
                                >
                                  <Send className="w-3.5 h-3.5" />
                                </a>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setManagingDeviceId(null);
                                    setDeletingDeviceId(isDeleting ? null : dev.id);
                                  }}
                                  title="Supprimer et bloquer cet appareil"
                                  className="p-2 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-700 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {/* Remote Device License Panel */}
                            {isManaging && (
                              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border-2 border-amber-400/70 space-y-4 text-xs animate-in fade-in">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="font-black text-slate-900 dark:text-white flex items-center gap-2">
                                    <Sliders className="w-4 h-4 text-amber-600" />
                                    <span>
                                      Contrôle de Licence à Distance — {dev.deviceAlias || dev.deviceType}
                                    </span>
                                  </div>

                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleQuickDeviceAction(
                                          dev,
                                          { mode: 'trial', extendTrialDays: 15, notes: 'Prolongation +15j à distance' },
                                          'Prolongation +15 jours'
                                        )
                                      }
                                      className="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-950 font-bold cursor-pointer"
                                    >
                                      +15j Essai
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleQuickDeviceAction(
                                          dev,
                                          { mode: 'trial', extendTrialDays: 30, notes: 'Prolongation +30j à distance' },
                                          'Prolongation +30 jours'
                                        )
                                      }
                                      className="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-950 font-bold cursor-pointer"
                                    >
                                      +30j Essai
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleQuickDeviceAction(
                                          dev,
                                          { mode: 'perpetual', licenseType: 'vip_free', notes: 'Licence VIP activée à distance' },
                                          'Licence VIP Perpétuelle'
                                        )
                                      }
                                      className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
                                    >
                                      Activer VIP À Vie
                                    </button>
                                  </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                  <div>
                                    <label className="block text-[11px] font-bold mb-1">
                                      Nom personnalisé (Alias appareil)
                                    </label>
                                    <input
                                      type="text"
                                      value={devEditAlias}
                                      onChange={(e) => setDevEditAlias(e.target.value)}
                                      placeholder="Ex: Téléphone Secrétariat Abidjan"
                                      className="w-full px-2.5 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                                    />
                                  </div>

                                  <div>
                                    <label className="block text-[11px] font-bold mb-1">
                                      Décision de licence à distance
                                    </label>
                                    <select
                                      value={devEditMode}
                                      onChange={(e) => setDevEditMode(e.target.value as AccountLicenseMode)}
                                      className="w-full px-2.5 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-bold"
                                    >
                                      <option value="perpetual">Licence Perpétuelle (Complète / VIP)</option>
                                      <option value="trial">Mode Essai (Temporaire / Prolongé)</option>
                                      <option value="revoked">Suspendre / Retirer la licence</option>
                                    </select>
                                  </div>

                                  {devEditMode === 'perpetual' && (
                                    <div>
                                      <label className="block text-[11px] font-bold mb-1">
                                        Type de licence
                                      </label>
                                      <select
                                        value={devEditLicenseType}
                                        onChange={(e) =>
                                          setDevEditLicenseType(e.target.value as AccountLicenseType)
                                        }
                                        className="w-full px-2.5 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                                      >
                                        <option value="full_lifetime">Complète Payée (35 €)</option>
                                        <option value="vip_free">VIP Gratuite</option>
                                        <option value="partner_church">Église Partenaire</option>
                                      </select>
                                    </div>
                                  )}

                                  {devEditMode === 'perpetual' && (
                                    <>
                                      <div>
                                        <label className="block text-[11px] font-bold mb-1">
                                          Clé attribuée (auto si vide)
                                        </label>
                                        <input
                                          type="text"
                                          value={devEditCustomKey}
                                          onChange={(e) => setDevEditCustomKey(e.target.value)}
                                          placeholder="Auto-générée & poussée à distance"
                                          className="w-full px-2.5 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-mono"
                                        />
                                      </div>
                                      <div>
                                        <label className="block text-[11px] font-bold mb-1">
                                          Expiration optionnelle (à vie si vide)
                                        </label>
                                        <input
                                          type="date"
                                          value={devEditExpiresAt}
                                          onChange={(e) => setDevEditExpiresAt(e.target.value)}
                                          className="w-full px-2.5 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                                        />
                                      </div>
                                    </>
                                  )}

                                  {devEditMode === 'trial' && (
                                    <>
                                      <div>
                                        <label className="block text-[11px] font-bold mb-1">
                                          Nombre de jours d'essai
                                        </label>
                                        <input
                                          type="number"
                                          min={1}
                                          max={3650}
                                          value={devEditTrialDays}
                                          onChange={(e) =>
                                            setDevEditTrialDays(Math.max(1, Number(e.target.value) || 30))
                                          }
                                          className="w-full px-2.5 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                                        />
                                      </div>
                                      <div className="flex items-end pb-1.5">
                                        <label className="flex items-center gap-2 cursor-pointer font-semibold">
                                          <input
                                            type="checkbox"
                                            checked={devEditExtendOnly}
                                            onChange={(e) => setDevEditExtendOnly(e.target.checked)}
                                            className="w-4 h-4 rounded text-amber-600"
                                          />
                                          <span>Ajouter au solde de jours restant</span>
                                        </label>
                                      </div>
                                    </>
                                  )}

                                  {devEditMode === 'revoked' && (
                                    <div className="sm:col-span-2">
                                      <label className="block text-[11px] font-bold mb-1">
                                        Message de suspension affiché sur l'appareil
                                      </label>
                                      <input
                                        type="text"
                                        value={devEditReason}
                                        onChange={(e) => setDevEditReason(e.target.value)}
                                        placeholder="Ex: Licence suspendue en attente de régularisation..."
                                        className="w-full px-2.5 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                                      />
                                    </div>
                                  )}

                                  <div className={devEditMode === 'revoked' ? 'sm:col-span-3' : ''}>
                                    <label className="block text-[11px] font-bold mb-1">
                                      Note administrative Concepteur
                                    </label>
                                    <input
                                      type="text"
                                      value={devEditNotes}
                                      onChange={(e) => setDevEditNotes(e.target.value)}
                                      placeholder="Suivi interne concepteur..."
                                      className="w-full px-2.5 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                                    />
                                  </div>
                                </div>

                                <div className="flex justify-end gap-2 pt-1">
                                  <button
                                    type="button"
                                    onClick={() => setManagingDeviceId(null)}
                                    className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-semibold cursor-pointer"
                                  >
                                    Annuler
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isApplyingDeviceCmd}
                                    onClick={() => handleApplyDeviceRemoteCommand(dev)}
                                    className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-black cursor-pointer flex items-center gap-1.5 disabled:opacity-60"
                                  >
                                    <Save className="w-3.5 h-3.5" />
                                    <span>
                                      {isApplyingDeviceCmd
                                        ? 'Envoi en cours...'
                                        : 'Envoyer & Appliquer à distance'}
                                    </span>
                                  </button>
                                </div>
                              </div>
                            )}

                            {/* Inline Delete / Block Device Confirmation */}
                            {isDeleting && (
                              <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs animate-in fade-in">
                                <div className="flex items-start gap-2 text-rose-950 dark:text-rose-200">
                                  <UserX className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                                  <div>
                                    <p className="font-bold">
                                      Supprimer et bloquer l'appareil « {dev.deviceAlias || dev.deviceType} » à distance ?
                                    </p>
                                    <p className="text-[11px] opacity-80">
                                      L'application sera immédiatement bloquée sur cet appareil lors de sa connexion.
                                    </p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => setDeletingDeviceId(null)}
                                    className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 font-semibold cursor-pointer"
                                  >
                                    Annuler
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteDeviceRemote(dev)}
                                    className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
                                  >
                                    Confirmer le blocage
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Blocked / Deleted Devices Restore Box */}
                  {deletedDeviceIds.length > 0 && (
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2.5 text-xs">
                      <div className="font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
                        <Ban className="w-4 h-4 text-rose-600" />
                        <span>Appareils Bloqués / Supprimés ({deletedDeviceIds.length})</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {deletedDeviceIds.map((blockedId) => (
                          <div
                            key={blockedId}
                            className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center gap-2"
                          >
                            <code className="font-mono text-[11px]">{blockedId}</code>
                            <button
                              type="button"
                              onClick={() => handleRestoreDevice(blockedId)}
                              className="px-2 py-0.5 rounded bg-emerald-100 hover:bg-emerald-200 text-emerald-800 font-bold text-[10.5px] cursor-pointer"
                            >
                              Réautoriser
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: GENERATEUR & CONTROLE TOTAL DES CLES */}
              {activeTab === 'generator' && (
                <div className="space-y-6">
                  {/* Keys KPI */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                      <div className="text-[10px] font-bold uppercase text-slate-500">Total Clés</div>
                      <div className="text-xl font-black text-slate-900 dark:text-white mt-0.5">
                        {authorizedKeys.length}
                      </div>
                    </div>
                    <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
                      <div className="text-[10px] font-bold uppercase text-emerald-700">Actives</div>
                      <div className="text-xl font-black text-emerald-900 dark:text-emerald-200 mt-0.5">
                        {activeKeysCount}
                      </div>
                    </div>
                    <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
                      <div className="text-[10px] font-bold uppercase text-amber-700">Payées Confirmées</div>
                      <div className="text-xl font-black text-amber-900 dark:text-amber-200 mt-0.5">
                        {authorizedKeys.filter((k) => k.isPaidConfirmed).length}
                      </div>
                    </div>
                    <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800">
                      <div className="text-[10px] font-bold uppercase text-rose-700">Révoquées / Expirées</div>
                      <div className="text-xl font-black text-rose-900 dark:text-rose-200 mt-0.5">
                        {revokedKeysCount}
                      </div>
                    </div>
                  </div>

                  {/* Key Generator Form */}
                  <form
                    onSubmit={handleGenerateKey}
                    className="bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 space-y-4"
                  >
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-2">
                      <Plus className="w-4 h-4 text-amber-600" />
                      Créer et Configurer une Nouvelle Clé de Licence
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 text-xs">
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          Nom du Bénéficiaire *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="Ex: Pasteur Jean-Marc N'Guessan"
                          value={beneficiaryName}
                          onChange={(e) => setBeneficiaryName(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 focus:ring-2 focus:ring-amber-500 outline-none"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          Nom de l'Église / Assemblée
                        </label>
                        <input
                          type="text"
                          placeholder="Ex: Église Évangélique Béthel"
                          value={targetChurchName}
                          onChange={(e) => setTargetChurchName(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 focus:ring-2 focus:ring-amber-500 outline-none"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          Type d'Identifiant
                        </label>
                        <select
                          value={contactType}
                          onChange={(e) => setContactType(e.target.value as any)}
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 outline-none"
                        >
                          <option value="email">Adresse Email</option>
                          <option value="phone">Numéro de Téléphone</option>
                          <option value="google">Compte Google (Gmail)</option>
                          <option value="pastor">Titre Pastoral / Responsable</option>
                          <option value="vip">Licence VIP Concepteur</option>
                        </select>
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          Coordonnée (Email, Tél ou Compte) *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="+225 07 ... ou email@..."
                          value={beneficiaryContact}
                          onChange={(e) => setBeneficiaryContact(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 outline-none font-mono"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          Type de Licence
                        </label>
                        <select
                          value={licenseType}
                          onChange={(e) => setLicenseType(e.target.value as AccountLicenseType)}
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-medium"
                        >
                          <option value="full_lifetime">Complète Payée (35 €)</option>
                          <option value="vip_free">VIP Gratuite</option>
                          <option value="partner_church">Église Partenaire</option>
                          <option value="trial_extension">Essai Prolongé</option>
                        </select>
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          Clé Personnalisée (auto si vide)
                        </label>
                        <input
                          type="text"
                          placeholder="Auto-générée sinon GES-..."
                          value={customNewKeyInput}
                          onChange={(e) => setCustomNewKeyInput(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-mono"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          Limite d'appareils (0 = illimité)
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={500}
                          value={newKeyMaxDevices}
                          onChange={(e) => setNewKeyMaxDevices(Math.max(0, Number(e.target.value) || 0))}
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          Date d'expiration (optionnelle)
                        </label>
                        <input
                          type="date"
                          value={newKeyExpiresAt}
                          onChange={(e) => setNewKeyExpiresAt(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          Référence Paiement / Note
                        </label>
                        <input
                          type="text"
                          placeholder="Ex: Réf OM-4512 / Don"
                          value={adminNotes}
                          onChange={(e) => setAdminNotes(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={newKeyPaidConfirmed}
                          onChange={(e) => setNewKeyPaidConfirmed(e.target.checked)}
                          className="w-4 h-4 rounded text-emerald-600"
                        />
                        <span>Paiement / Validation confirmée</span>
                      </label>

                      <button
                        type="submit"
                        className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-md cursor-pointer"
                      >
                        <Sparkles className="w-4 h-4 stroke-[2.5]" />
                        <span>Générer & Enregistrer la Clé</span>
                      </button>
                    </div>
                  </form>

                  {generatedKeyResult && (
                    <div className="bg-emerald-50 border-2 border-emerald-300 rounded-2xl p-5 space-y-4 animate-in fade-in duration-300">
                      <div className="flex items-center justify-between">
                        <span className="px-3 py-1 rounded-full bg-emerald-600 text-white font-black text-[11px] uppercase tracking-wider flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5" /> Clé Générée avec Succès
                        </span>
                        <span className="text-xs font-semibold text-emerald-800">
                          Bénéficiaire : {generatedKeyResult.beneficiaryName}
                        </span>
                      </div>

                      <div className="bg-white border border-emerald-200 rounded-xl p-4 text-center">
                        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-widest block mb-1">
                          Clé d'Activation Officielle
                        </span>
                        <div className="text-xl sm:text-2xl font-black font-mono text-emerald-950 tracking-wider select-all">
                          {generatedKeyResult.key}
                        </div>
                        <div className="text-xs text-slate-600 mt-1">
                          Liée à : <strong>{generatedKeyResult.beneficiaryContact}</strong> (
                          {generatedKeyResult.contactType.toUpperCase()})
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => handleCopy(generatedKeyResult.key)}
                          className="p-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          {copiedKey ? (
                            <Check className="w-4 h-4 text-emerald-600" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                          <span>{copiedKey ? 'Copié !' : 'Copier'}</span>
                        </button>

                        <a
                          href={CreatorLicenseService.getBeneficiaryWhatsAppUrl(generatedKeyResult)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Send className="w-4 h-4" />
                          <span>WhatsApp</span>
                        </a>

                        <a
                          href={`mailto:${generatedKeyResult.beneficiaryContact}?subject=${encodeURIComponent('Votre Clé de Licence GES-E-PRO')}&body=${encodeURIComponent(`Bonjour ${generatedKeyResult.beneficiaryName},\n\nVotre clé d'activation officielle GES-E-PRO est :\n\n${generatedKeyResult.key}\n\nCordialement,\nPrince Abel`)}`}
                          className="p-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Mail className="w-4 h-4" />
                          <span>Email</span>
                        </a>

                        <button
                          type="button"
                          onClick={() => handlePrintCertificate(generatedKeyResult)}
                          className="p-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Printer className="w-4 h-4" />
                          <span>Certificat A4</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Full-Control Key Registry List */}
                  <div className="space-y-3 pt-2">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-2">
                        <Key className="w-4 h-4 text-amber-600" />
                        Registre Complet des Clés ({visibleAuthorizedKeys.length})
                      </h3>

                      <input
                        type="text"
                        placeholder="Rechercher clé, église, bénéficiaire..."
                        value={searchKeyFilter}
                        onChange={(e) => setSearchKeyFilter(e.target.value)}
                        className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs outline-none focus:ring-2 focus:ring-amber-500 w-full sm:w-64"
                      />
                    </div>

                    <div className="space-y-2.5">
                      {filteredKeys.map((k) => {
                        const isMaster = k.id === 'key-creator-master';
                        const expired = isKeyExpired(k);
                        const linkedDevicesCount = devicesFleet.filter(
                          (d) =>
                            d.licenseMode === 'perpetual' &&
                            d.licenseKey?.toUpperCase() === k.key.toUpperCase()
                        ).length;
                        const isEditingThisKey = editingKeyId === k.id;

                        return (
                          <div
                            key={k.id}
                            className={`p-4 rounded-2xl border space-y-3 transition-all ${
                              k.isRevoked || expired
                                ? 'bg-rose-50/50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800'
                                : 'bg-white dark:bg-slate-800/40 border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                              <div className="space-y-1 min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <code className="bg-slate-100 dark:bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 font-mono font-black text-xs text-slate-900 dark:text-amber-300 select-all">
                                    {k.key}
                                  </code>

                                  {isMaster && (
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-amber-500 text-slate-950">
                                      Maître Concepteur
                                    </span>
                                  )}

                                  {k.isRevoked ? (
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-rose-600 text-white">
                                      Révoquée
                                    </span>
                                  ) : expired ? (
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-orange-600 text-white">
                                      Expirée
                                    </span>
                                  ) : (
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-600 text-white">
                                      Active
                                    </span>
                                  )}

                                  {k.isPaidConfirmed && (
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                                      Payée ✓
                                    </span>
                                  )}

                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                                    {linkedDevicesCount} appareil(s)
                                    {k.maxDevices ? ` / max ${k.maxDevices}` : ' • Illimité'}
                                  </span>
                                </div>

                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                                  <span>
                                    Bénéficiaire : <strong className="text-slate-900 dark:text-white">{k.beneficiaryName}</strong>
                                  </span>
                                  {k.churchName && (
                                    <span>
                                      Église : <strong>{k.churchName}</strong>
                                    </span>
                                  )}
                                  <span className="font-mono text-[11px]">{k.beneficiaryContact}</span>
                                </div>

                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-slate-400">
                                  <span>Créée le {new Date(k.createdAt).toLocaleDateString('fr-FR')}</span>
                                  {k.expiresAt && (
                                    <span className="flex items-center gap-1 text-amber-700 dark:text-amber-400 font-semibold">
                                      <Calendar className="w-3 h-3" />
                                      Expire le {new Date(k.expiresAt).toLocaleDateString('fr-FR')}
                                    </span>
                                  )}
                                  {k.transactionRef && <span>Réf : {k.transactionRef}</span>}
                                  {k.notes && <span>Note : {k.notes}</span>}
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                                {!isMaster && (
                                  <select
                                    value={k.licenseType}
                                    onChange={(e) =>
                                      handleChangeKeyType(k, e.target.value as AccountLicenseType)
                                    }
                                    className="px-2 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-bold cursor-pointer"
                                  >
                                    <option value="full_lifetime">Complète (35€)</option>
                                    <option value="vip_free">VIP Offerte</option>
                                    <option value="partner_church">Partenaire</option>
                                    <option value="trial_extension">Essai Prolongé</option>
                                  </select>
                                )}

                                <button
                                  type="button"
                                  onClick={() => startEditKey(k)}
                                  className="px-2.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1 cursor-pointer"
                                  title="Modifier tous les paramètres de la clé"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  <span>Modifier</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleCopy(k.key)}
                                  title="Copier la clé"
                                  className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>

                                <a
                                  href={CreatorLicenseService.getBeneficiaryWhatsAppUrl(k)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Envoyer par WhatsApp"
                                  className="p-2 rounded-xl bg-emerald-100 hover:bg-emerald-200 text-emerald-800 cursor-pointer"
                                >
                                  <Send className="w-3.5 h-3.5" />
                                </a>

                                <button
                                  type="button"
                                  onClick={() => handlePrintCertificate(k)}
                                  title="Imprimer le certificat A4"
                                  className="p-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 cursor-pointer"
                                >
                                  <Printer className="w-3.5 h-3.5" />
                                </button>

                                {!isMaster && !k.isRevoked && (
                                  <button
                                    type="button"
                                    onClick={() => handleRevokeKey(k.key)}
                                    title="Retirer / Révoquer cette clé"
                                    className="p-2 rounded-xl bg-orange-100 hover:bg-orange-200 text-orange-800 cursor-pointer"
                                  >
                                    <Ban className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                {!isMaster && k.isRevoked && (
                                  <button
                                    type="button"
                                    onClick={() => handleReactivateKey(k)}
                                    title="Réactiver cette clé"
                                    className="p-2 rounded-xl bg-emerald-100 hover:bg-emerald-200 text-emerald-800 cursor-pointer"
                                  >
                                    <RotateCcw className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                {!isMaster &&
                                  (deletingKeyId === k.id ? (
                                    <div className="flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteKey(k)}
                                        className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white font-bold text-[11px] cursor-pointer"
                                      >
                                        Supprimer
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setDeletingKeyId(null)}
                                        className="px-2 py-1.5 rounded-lg bg-slate-200 text-slate-700 text-[11px] cursor-pointer"
                                      >
                                        Non
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setDeletingKeyId(k.id)}
                                      title="Supprimer cette clé"
                                      className="p-2 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-700 cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  ))}
                              </div>
                            </div>

                            {/* Full Key Inline Editor */}
                            {isEditingThisKey && (
                              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border-2 border-amber-400/70 space-y-3 text-xs animate-in fade-in">
                                <div className="font-black text-slate-900 dark:text-white flex items-center justify-between">
                                  <span>Édition Complète de la Clé : {k.key}</span>
                                  <button
                                    type="button"
                                    onClick={() => setEditingKeyId(null)}
                                    className="text-slate-400 hover:text-slate-700 cursor-pointer"
                                  >
                                    <X className="w-4 h-4" />
                                  </button>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                  <div>
                                    <label className="block text-[11px] font-bold mb-1">
                                      Code Clé{' '}
                                      {isDevApp && isMaster && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setEditingKeyId(null);
                                            setActiveTab('security');
                                            fetchCreatorCredentials();
                                          }}
                                          className="ml-1 text-amber-700 dark:text-amber-400 underline cursor-pointer"
                                        >
                                          (Modifier dans Clé Maître & Code)
                                        </button>
                                      )}
                                    </label>
                                    <input
                                      type="text"
                                      disabled={isMaster}
                                      value={editKeyString}
                                      onChange={(e) => setEditKeyString(e.target.value)}
                                      className="w-full px-2.5 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-mono disabled:opacity-60"
                                    />
                                  </div>

                                  <div>
                                    <label className="block text-[11px] font-bold mb-1">Bénéficiaire</label>
                                    <input
                                      type="text"
                                      value={editKeyBeneficiary}
                                      onChange={(e) => setEditKeyBeneficiary(e.target.value)}
                                      className="w-full px-2.5 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                                    />
                                  </div>

                                  <div>
                                    <label className="block text-[11px] font-bold mb-1">Église / Organisation</label>
                                    <input
                                      type="text"
                                      value={editKeyChurch}
                                      onChange={(e) => setEditKeyChurch(e.target.value)}
                                      className="w-full px-2.5 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                                    />
                                  </div>

                                  <div>
                                    <label className="block text-[11px] font-bold mb-1">Type de Contact</label>
                                    <select
                                      value={editKeyContactType}
                                      onChange={(e) => setEditKeyContactType(e.target.value as any)}
                                      className="w-full px-2.5 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                                    >
                                      <option value="email">Email</option>
                                      <option value="phone">Téléphone</option>
                                      <option value="google">Google</option>
                                      <option value="pastor">Pasteur</option>
                                      <option value="vip">VIP</option>
                                    </select>
                                  </div>

                                  <div>
                                    <label className="block text-[11px] font-bold mb-1">Contact</label>
                                    <input
                                      type="text"
                                      value={editKeyContact}
                                      onChange={(e) => setEditKeyContact(e.target.value)}
                                      className="w-full px-2.5 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-mono"
                                    />
                                  </div>

                                  <div>
                                    <label className="block text-[11px] font-bold mb-1">Type de Licence</label>
                                    <select
                                      value={editKeyType}
                                      onChange={(e) => setEditKeyType(e.target.value as AccountLicenseType)}
                                      className="w-full px-2.5 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                                    >
                                      <option value="full_lifetime">Complète Payée (35 €)</option>
                                      <option value="vip_free">VIP Offerte</option>
                                      <option value="partner_church">Église Partenaire</option>
                                      <option value="trial_extension">Essai Prolongé</option>
                                    </select>
                                  </div>

                                  <div>
                                    <label className="block text-[11px] font-bold mb-1">
                                      Max Appareils (0 = illimité)
                                    </label>
                                    <input
                                      type="number"
                                      min={0}
                                      max={500}
                                      value={editKeyMaxDevices}
                                      onChange={(e) =>
                                        setEditKeyMaxDevices(Math.max(0, Number(e.target.value) || 0))
                                      }
                                      className="w-full px-2.5 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                                    />
                                  </div>

                                  <div>
                                    <label className="block text-[11px] font-bold mb-1">
                                      Date d'Expiration (à vie si vide)
                                    </label>
                                    <input
                                      type="date"
                                      value={editKeyExpiresAt}
                                      onChange={(e) => setEditKeyExpiresAt(e.target.value)}
                                      className="w-full px-2.5 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                                    />
                                  </div>

                                  <div>
                                    <label className="block text-[11px] font-bold mb-1">Référence Paiement</label>
                                    <input
                                      type="text"
                                      value={editKeyTxRef}
                                      onChange={(e) => setEditKeyTxRef(e.target.value)}
                                      className="w-full px-2.5 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-mono"
                                    />
                                  </div>

                                  <div className="sm:col-span-2">
                                    <label className="block text-[11px] font-bold mb-1">Notes</label>
                                    <input
                                      type="text"
                                      value={editKeyNotes}
                                      onChange={(e) => setEditKeyNotes(e.target.value)}
                                      className="w-full px-2.5 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                                    />
                                  </div>

                                  <div className="flex items-end pb-2">
                                    <label className="flex items-center gap-2 font-bold cursor-pointer">
                                      <input
                                        type="checkbox"
                                        checked={editKeyPaid}
                                        onChange={(e) => setEditKeyPaid(e.target.checked)}
                                        className="w-4 h-4 rounded text-emerald-600"
                                      />
                                      <span>Paiement confirmé</span>
                                    </label>
                                  </div>
                                </div>

                                <div className="flex justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setEditingKeyId(null)}
                                    className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-semibold cursor-pointer"
                                  >
                                    Annuler
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleSaveKeyEdit(k)}
                                    className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-black flex items-center gap-1.5 cursor-pointer"
                                  >
                                    <Save className="w-3.5 h-3.5" />
                                    <span>Enregistrer les modifications</span>
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 1: COMPTES EGLISES (ESSAI & PERPETUEL) */}
              {activeTab === 'registry' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                      <div className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                        Total Comptes
                      </div>
                      <div className="text-2xl font-black text-slate-900 dark:text-white mt-0.5">
                        {appAccounts.length}
                      </div>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
                      <div className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-400">
                        Mode Essai
                      </div>
                      <div className="text-2xl font-black text-amber-900 dark:text-amber-200 mt-0.5">
                        {trialCount}
                      </div>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
                      <div className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400">
                        Mode Perpétuel
                      </div>
                      <div className="text-2xl font-black text-emerald-900 dark:text-emerald-200 mt-0.5">
                        {perpetualCount}
                      </div>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800">
                      <div className="text-[10px] font-bold uppercase text-rose-700 dark:text-rose-400">
                        Licences Retirées
                      </div>
                      <div className="text-2xl font-black text-rose-900 dark:text-rose-200 mt-0.5">
                        {revokedCount}
                      </div>
                    </div>
                  </div>

                  {/* Filter & Controls Toolbar */}
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          { id: 'all', label: `Tous (${appAccounts.length})` },
                          { id: 'trial', label: `Essai (${trialCount})` },
                          { id: 'perpetual', label: `Perpétuel (${perpetualCount})` },
                          { id: 'revoked', label: `Retirées (${revokedCount})` },
                        ] as const
                      ).map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setAccountFilter(f.id)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                            accountFilter === f.id
                              ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        placeholder="Rechercher église, nom, contact, clé..."
                        value={accountSearch}
                        onChange={(e) => setAccountSearch(e.target.value)}
                        className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs outline-none focus:ring-2 focus:ring-amber-500 w-full sm:w-56"
                      />
                      <button
                        type="button"
                        onClick={handleRefreshFromServer}
                        disabled={isRefreshingServer}
                        className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingServer ? 'animate-spin' : ''}`} />
                        <span>Actualiser</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowAddAccountForm((v) => !v)}
                        className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Nouveau compte</span>
                      </button>
                    </div>
                  </div>

                  {/* Manual Account Creation Form */}
                  {showAddAccountForm && (
                    <form
                      onSubmit={handleCreateManualAccount}
                      className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 space-y-3 text-xs animate-in fade-in"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-black text-amber-950 dark:text-amber-200 uppercase">
                          Enregistrer un Compte & Attribuer sa Licence
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowAddAccountForm(false)}
                          className="text-slate-500 hover:text-slate-800 cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <input
                          type="text"
                          required
                          placeholder="Nom de l'Église *"
                          value={newAccChurch}
                          onChange={(e) => setNewAccChurch(e.target.value)}
                          className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
                        />
                        <input
                          type="text"
                          placeholder="Responsable / Pasteur"
                          value={newAccOwner}
                          onChange={(e) => setNewAccOwner(e.target.value)}
                          className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
                        />
                        <input
                          type="text"
                          placeholder="Email ou Téléphone"
                          value={newAccContact}
                          onChange={(e) => setNewAccContact(e.target.value)}
                          className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
                        />
                        <select
                          value={newAccMode}
                          onChange={(e) => setNewAccMode(e.target.value as AccountLicenseMode)}
                          className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-semibold"
                        >
                          <option value="trial">Mode Essai</option>
                          <option value="perpetual">Mode Perpétuel (À vie)</option>
                        </select>
                        {newAccMode === 'perpetual' ? (
                          <select
                            value={newAccType}
                            onChange={(e) => setNewAccType(e.target.value as AccountLicenseType)}
                            className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
                          >
                            <option value="full_lifetime">Complète Payée (35 €)</option>
                            <option value="vip_free">VIP Offerte</option>
                            <option value="partner_church">Église Partenaire</option>
                          </select>
                        ) : (
                          <input
                            type="number"
                            min={1}
                            max={3650}
                            value={newAccTrialDays}
                            onChange={(e) => setNewAccTrialDays(Number(e.target.value) || 90)}
                            placeholder="Durée essai (jours)"
                            className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
                          />
                        )}
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-400 font-black cursor-pointer"
                        >
                          Créer & Activer
                        </button>
                      </div>
                    </form>
                  )}

                  {/* App Accounts List */}
                  {filteredAccounts.length === 0 ? (
                    <div className="p-8 text-center rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 text-xs text-slate-500">
                      Aucun compte correspondant à ce filtre.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredAccounts.map((acc) => {
                        const daysLeft = computeTrialDaysLeft(acc);
                        const isSelf = acc.id === currentDeviceAccountId;
                        const isEditing = editingAccountId === acc.id;
                        const isRevoking = revokingAccountId === acc.id;
                        const isDeleting = deletingAccountId === acc.id;
                        const linkedDevs = devicesFleet.filter((d) => d.accountId === acc.id).length;

                        return (
                          <div
                            key={acc.id}
                            className={`p-4 rounded-2xl border transition-all space-y-3 ${
                              acc.licenseMode === 'revoked'
                                ? 'bg-rose-50/50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800'
                                : acc.licenseMode === 'perpetual'
                                ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800'
                                : 'bg-white dark:bg-slate-800/40 border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                              <div className="space-y-1 min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-black text-sm text-slate-900 dark:text-white">
                                    {acc.churchName}
                                  </span>
                                  {isSelf && (
                                    <span className="px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-900/60 text-indigo-800 dark:text-indigo-200 text-[10px] font-bold">
                                      Ce compte
                                    </span>
                                  )}
                                  {linkedDevs > 0 && (
                                    <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px] font-bold">
                                      {linkedDevs} appareil(s)
                                    </span>
                                  )}
                                  {acc.licenseMode === 'perpetual' && (
                                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black uppercase">
                                      Perpétuel •{' '}
                                      {acc.licenseType
                                        ? LICENSE_TYPE_LABELS[acc.licenseType]
                                        : 'À vie'}
                                    </span>
                                  )}
                                  {acc.licenseMode === 'trial' && (
                                    <span className="px-2.5 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black uppercase flex items-center gap-1">
                                      <Clock className="w-3 h-3" />
                                      Essai : {daysLeft}j / {acc.trialDurationDays || 90}j
                                    </span>
                                  )}
                                  {acc.licenseMode === 'revoked' && (
                                    <span className="px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-black uppercase">
                                      Licence Retirée
                                    </span>
                                  )}
                                </div>

                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                                  <span>
                                    Responsable : <strong>{acc.ownerName}</strong>
                                  </span>
                                  {acc.contactPhone && (
                                    <span>
                                      Tél : <strong className="font-mono">{acc.contactPhone}</strong>
                                    </span>
                                  )}
                                  {acc.contactEmail && (
                                    <span>
                                      Email : <strong>{acc.contactEmail}</strong>
                                    </span>
                                  )}
                                  {acc.deviceType && (
                                    <span className="text-slate-500">
                                      {acc.deviceType} ({acc.platform || 'Web'})
                                    </span>
                                  )}
                                  {acc.appVersion && (
                                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                                      v{acc.appVersion}
                                    </span>
                                  )}
                                </div>

                                {acc.licenseKey && (
                                  <div className="text-[11px] text-slate-700 dark:text-slate-300 flex items-center gap-2 pt-0.5">
                                    <span>Clé active :</span>
                                    <code className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono font-bold select-all">
                                      {acc.licenseKey}
                                    </code>
                                  </div>
                                )}

                                <div className="text-[10.5px] text-slate-400">
                                  Dernière activité :{' '}
                                  {new Date(acc.lastSeenAt || acc.firstSeenAt).toLocaleString('fr-FR')}
                                  {acc.notes ? ` • Note : ${acc.notes}` : ''}
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    isEditing ? setEditingAccountId(null) : startEditAccountLicense(acc)
                                  }
                                  className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  <span>Modifier compte / licence</span>
                                </button>

                                {acc.licenseMode !== 'revoked' && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingAccountId(null);
                                      setDeletingAccountId(null);
                                      setRevokingAccountId(isRevoking ? null : acc.id);
                                    }}
                                    className="px-3 py-1.5 rounded-xl bg-orange-100 hover:bg-orange-200 text-orange-900 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                                  >
                                    <Ban className="w-3.5 h-3.5" />
                                    <span>Retirer licence</span>
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingAccountId(null);
                                    setRevokingAccountId(null);
                                    setDeletingAccountId(isDeleting ? null : acc.id);
                                  }}
                                  className="px-3 py-1.5 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-800 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Supprimer compte</span>
                                </button>
                              </div>
                            </div>

                            {isEditing && (
                              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-amber-300 dark:border-amber-700 space-y-3 text-xs animate-in fade-in">
                                <div className="font-bold text-slate-900 dark:text-white flex items-center justify-between">
                                  <span>Modifier le compte et sa licence</span>
                                  <button
                                    type="button"
                                    onClick={() => setEditingAccountId(null)}
                                    className="text-slate-400 hover:text-slate-700 cursor-pointer"
                                  >
                                    <X className="w-4 h-4" />
                                  </button>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                  <div>
                                    <label className="block text-[11px] font-semibold mb-1">Nom Église</label>
                                    <input
                                      type="text"
                                      value={editAccChurch}
                                      onChange={(e) => setEditAccChurch(e.target.value)}
                                      className="w-full px-2.5 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[11px] font-semibold mb-1">Responsable</label>
                                    <input
                                      type="text"
                                      value={editAccOwner}
                                      onChange={(e) => setEditAccOwner(e.target.value)}
                                      className="w-full px-2.5 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[11px] font-semibold mb-1">Email / Tél</label>
                                    <input
                                      type="text"
                                      value={editAccPhone || editAccEmail}
                                      onChange={(e) => {
                                        const v = e.target.value;
                                        if (v.includes('@')) {
                                          setEditAccEmail(v);
                                          setEditAccPhone('');
                                        } else {
                                          setEditAccPhone(v);
                                        }
                                      }}
                                      className="w-full px-2.5 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                                    />
                                  </div>

                                  <div>
                                    <label className="block text-[11px] font-semibold mb-1">
                                      Mode de licence
                                    </label>
                                    <select
                                      value={editMode}
                                      onChange={(e) => setEditMode(e.target.value as AccountLicenseMode)}
                                      className="w-full px-2.5 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-semibold"
                                    >
                                      <option value="perpetual">Mode Perpétuel (À vie)</option>
                                      <option value="trial">Mode Essai (Temporaire)</option>
                                      <option value="revoked">Licence Retirée (Bloquée)</option>
                                    </select>
                                  </div>

                                  {editMode === 'perpetual' && (
                                    <>
                                      <div>
                                        <label className="block text-[11px] font-semibold mb-1">
                                          Type de licence
                                        </label>
                                        <select
                                          value={editLicenseType}
                                          onChange={(e) =>
                                            setEditLicenseType(e.target.value as AccountLicenseType)
                                          }
                                          className="w-full px-2.5 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                                        >
                                          <option value="full_lifetime">Complète Payée (35 €)</option>
                                          <option value="vip_free">VIP Gratuite</option>
                                          <option value="partner_church">Église Partenaire</option>
                                        </select>
                                      </div>
                                      <div>
                                        <label className="block text-[11px] font-semibold mb-1">
                                          Clé attribuée (auto si vide)
                                        </label>
                                        <input
                                          type="text"
                                          placeholder="Auto-générée"
                                          value={editCustomKey}
                                          onChange={(e) => setEditCustomKey(e.target.value)}
                                          className="w-full px-2.5 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-mono"
                                        />
                                      </div>
                                      <div>
                                        <label className="block text-[11px] font-semibold mb-1">
                                          Expiration optionnelle
                                        </label>
                                        <input
                                          type="date"
                                          value={editAccExpiresAt}
                                          onChange={(e) => setEditAccExpiresAt(e.target.value)}
                                          className="w-full px-2.5 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                                        />
                                      </div>
                                    </>
                                  )}

                                  {editMode === 'trial' && (
                                    <div>
                                      <label className="block text-[11px] font-semibold mb-1">
                                        Durée d'essai (jours)
                                      </label>
                                      <div className="flex items-center gap-1.5">
                                        <input
                                          type="number"
                                          min={1}
                                          max={3650}
                                          value={editTrialDays}
                                          onChange={(e) =>
                                            setEditTrialDays(Math.max(1, Number(e.target.value) || 30))
                                          }
                                          className="w-full px-2.5 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                                        />
                                        {[14, 30, 90].map((d) => (
                                          <button
                                            key={d}
                                            type="button"
                                            onClick={() => setEditTrialDays(d)}
                                            className="px-2 py-2 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold cursor-pointer"
                                          >
                                            {d}j
                                          </button>
                                        ))}
                                      </div>
                                    </div>
                                  )}

                                  <div className="sm:col-span-2">
                                    <label className="block text-[11px] font-semibold mb-1">
                                      Motif / Note administrative
                                    </label>
                                    <input
                                      type="text"
                                      placeholder="Ex: Changement vers licence VIP / Prolongation..."
                                      value={editNotes}
                                      onChange={(e) => setEditNotes(e.target.value)}
                                      className="w-full px-2.5 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                                    />
                                  </div>
                                </div>

                                <div className="flex justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setEditingAccountId(null)}
                                    className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-semibold cursor-pointer"
                                  >
                                    Annuler
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleSaveAccountLicense(acc)}
                                    className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer flex items-center gap-1.5"
                                  >
                                    <Save className="w-3.5 h-3.5" />
                                    <span>Appliquer</span>
                                  </button>
                                </div>
                              </div>
                            )}

                            {isRevoking && (
                              <div className="p-3.5 rounded-xl bg-orange-50 dark:bg-orange-950/40 border border-orange-300 dark:border-orange-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs animate-in fade-in">
                                <div className="flex items-start gap-2 text-orange-950 dark:text-orange-200">
                                  <AlertTriangle className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                                  <div>
                                    <p className="font-bold">Retirer la licence de « {acc.churchName} »</p>
                                    <p className="text-[11px] opacity-80">
                                      Le compte peut repasser en essai ou être suspendu sur ses appareils liés.
                                    </p>
                                  </div>
                                </div>
                                <div className="flex flex-wrap items-center gap-2 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => handleRevokeAccount(acc, 'trial', 30)}
                                    className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold cursor-pointer"
                                  >
                                    Repasser en Essai (30j)
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleRevokeAccount(acc, 'revoked')}
                                    className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
                                  >
                                    Suspendre l'accès
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setRevokingAccountId(null)}
                                    className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 font-semibold cursor-pointer"
                                  >
                                    Annuler
                                  </button>
                                </div>
                              </div>
                            )}

                            {isDeleting && (
                              <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs animate-in fade-in">
                                <div className="flex items-start gap-2 text-rose-950 dark:text-rose-200">
                                  <UserX className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                                  <div>
                                    <p className="font-bold">
                                      Supprimer définitivement le compte « {acc.churchName} » ?
                                    </p>
                                    <p className="text-[11px] opacity-80">
                                      Sa licence sera révoquée et ses appareils associés seront bloqués.
                                    </p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => setDeletingAccountId(null)}
                                    className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 font-semibold cursor-pointer"
                                  >
                                    Annuler
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteAccount(acc)}
                                    className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
                                  >
                                    Confirmer la suppression
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Collaborators & Branches */}
                  <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-amber-600" />
                      <span>
                        Comptes Collaborateurs & Antennes ({collaborators.length + branches.length})
                      </span>
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {collaborators.map((col) => (
                        <div
                          key={col.id}
                          className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 dark:text-white truncate">
                              {col.name}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              Rôle : {col.role} • {col.phone || col.email || 'Sans contact'}
                            </div>
                          </div>
                          {deletingCollabId === col.id ? (
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleDeleteCollaborator(col.id)}
                                className="px-2 py-1 rounded bg-rose-600 text-white font-bold text-[11px] cursor-pointer"
                              >
                                Supprimer
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeletingCollabId(null)}
                                className="px-2 py-1 rounded bg-white border border-slate-300 text-slate-700 text-[11px] cursor-pointer"
                              >
                                Non
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setDeletingCollabId(col.id)}
                              className="p-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 cursor-pointer shrink-0"
                              title="Supprimer ce compte collaborateur"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ))}

                      {branches.map((br) => (
                        <div
                          key={br.id}
                          className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 dark:text-white truncate">
                              Antenne : {br.name}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              {br.pastorName || 'Pasteur'} • {br.city || br.pastorPhone || ''}
                            </div>
                          </div>
                          {deletingBranchId === br.id ? (
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleDeleteBranch(br.id)}
                                className="px-2 py-1 rounded bg-rose-600 text-white font-bold text-[11px] cursor-pointer"
                              >
                                Supprimer
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeletingBranchId(null)}
                                className="px-2 py-1 rounded bg-white border border-slate-300 text-slate-700 text-[11px] cursor-pointer"
                              >
                                Non
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setDeletingBranchId(br.id)}
                              className="p-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 cursor-pointer shrink-0"
                              title="Supprimer cette antenne"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: PREUVES DE PAIEMENT & CONFIRMATION */}
              {activeTab === 'submissions' && (
                <div className="space-y-6">
                  <div className="bg-emerald-50/80 border border-emerald-200 rounded-2xl p-4 text-xs text-emerald-950 flex items-start gap-3">
                    <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-bold text-sm text-emerald-950">
                        Contrôle des Crédits Reçus & Délivrance des Clés Officielles
                      </h4>
                      <p className="text-[11.5px] text-emerald-900 mt-0.5">
                        Validez les règlements confirmés sur Orange Money (+225 07 47 15 82 45) ou carte bancaire pour délivrer automatiquement la clé officielle au client.
                      </p>
                    </div>
                  </div>

                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xs">
                    <div className="p-4 bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                      <h3 className="font-black text-xs uppercase tracking-wider text-slate-800 dark:text-slate-200">
                        Demandes & Transactions Déclarées ({submissions.length})
                      </h3>
                      <span className="text-[11px] font-bold text-amber-700 bg-amber-100 px-2.5 py-0.5 rounded-full">
                        {submissions.filter((s) => s.status === 'pending_verification').length} en attente
                      </span>
                    </div>

                    {submissions.length === 0 ? (
                      <div className="p-8 text-center text-slate-500 text-xs">
                        Aucune transaction déclarée pour le moment.
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-100 dark:divide-slate-800">
                        {submissions.map((sub) => (
                          <div
                            key={sub.id}
                            className="p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                          >
                            <div className="space-y-1 text-xs">
                              <div className="flex items-center gap-2">
                                <span className="font-black text-slate-900 dark:text-white text-sm">
                                  {sub.clientName}
                                </span>
                                <span className="text-slate-500 font-medium">({sub.churchName})</span>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                                    sub.status === 'approved_credited'
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : 'bg-amber-100 text-amber-800'
                                  }`}
                                >
                                  {sub.status === 'approved_credited'
                                    ? '✓ Crédit Reçu & Activé'
                                    : 'En attente vérification'}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-3 text-slate-600 dark:text-slate-300 text-[11px]">
                                <span>
                                  Méthode : <strong>{sub.method}</strong>
                                </span>
                                <span>•</span>
                                <span>
                                  Montant :{' '}
                                  <strong className="text-emerald-700">
                                    {sub.amount.toLocaleString('fr-FR')} {sub.currency}
                                  </strong>
                                </span>
                                <span>•</span>
                                <span>
                                  Réf Reçu :{' '}
                                  <strong className="font-mono text-slate-900 bg-slate-100 px-1.5 py-0.5 rounded">
                                    {sub.transactionRef}
                                  </strong>
                                </span>
                                <span>•</span>
                                <span>
                                  Contact : <strong className="font-mono">{sub.clientPhone}</strong>
                                </span>
                              </div>
                              {sub.assignedKey && (
                                <div className="pt-1 text-[11px] text-slate-700 dark:text-slate-300">
                                  Clé officielle délivrée :{' '}
                                  <strong className="font-mono text-amber-700 select-all bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                                    {sub.assignedKey}
                                  </strong>
                                </div>
                              )}
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              {sub.status === 'pending_verification' ? (
                                <button
                                  type="button"
                                  onClick={() => handleApproveCredit(sub.id)}
                                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center gap-1.5 shadow-xs cursor-pointer"
                                >
                                  <Check className="w-4 h-4 stroke-[3]" />
                                  <span>Confirmer Crédit Reçu & Émettre Clé</span>
                                </button>
                              ) : (
                                <a
                                  href={`https://wa.me/${(sub.clientPhone || '').replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Bonjour ${sub.clientName},\nVotre paiement pour la licence GES-E-PRO a été vérifié et crédité avec succès.\nVoici votre clé d'activation officielle à vie : ${sub.assignedKey}\nMerci pour votre confiance !`)}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-3 py-1.5 rounded-xl bg-emerald-100 hover:bg-emerald-200 text-emerald-900 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                                >
                                  <Send className="w-3.5 h-3.5" />
                                  <span>Envoyer clé par WhatsApp</span>
                                </a>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 4: PERCEPTION DES PAIEMENTS */}
              {activeTab === 'accounts' && (
                <form onSubmit={handleSaveAccounts} className="space-y-6">
                  <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 text-xs text-amber-950 flex items-start gap-3">
                    <CreditCard className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-bold text-sm text-amber-950">
                        Paramètres de Perception des Paiements
                      </h4>
                      <p className="text-[11.5px] text-amber-900 mt-0.5">
                        Ces coordonnées sont synchronisées sur l'écran de licence de tous les appareils.
                      </p>
                    </div>
                  </div>

                  {/* Orange Money Card */}
                  <div className="bg-white dark:bg-slate-900 border-2 border-orange-300 rounded-2xl p-5 space-y-4">
                    <div className="flex items-center justify-between border-b border-orange-100 pb-3">
                      <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full bg-orange-500 animate-pulse" />
                        <h3 className="font-black text-sm text-slate-900 dark:text-white">
                          1. Orange Money (Réception Principale)
                        </h3>
                      </div>
                      <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={paymentConfig.orangeMoney.isActive}
                          onChange={(e) =>
                            setPaymentConfig({
                              ...paymentConfig,
                              orangeMoney: {
                                ...paymentConfig.orangeMoney,
                                isActive: e.target.checked,
                              },
                            })
                          }
                          className="w-4 h-4 rounded text-orange-600"
                        />
                        <span>Activé pour les utilisateurs</span>
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      <div>
                        <label className="block font-semibold mb-1">
                          Numéro Orange Money de Réception *
                        </label>
                        <input
                          type="text"
                          required
                          value={paymentConfig.orangeMoney.phone}
                          onChange={(e) =>
                            setPaymentConfig({
                              ...paymentConfig,
                              orangeMoney: { ...paymentConfig.orangeMoney, phone: e.target.value },
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl bg-orange-50/50 border border-orange-300 font-mono font-bold text-slate-900 outline-none"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold mb-1">Nom du Compte / Titulaire</label>
                        <input
                          type="text"
                          value={paymentConfig.orangeMoney.accountHolder}
                          onChange={(e) =>
                            setPaymentConfig({
                              ...paymentConfig,
                              orangeMoney: {
                                ...paymentConfig.orangeMoney,
                                accountHolder: e.target.value,
                              },
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 outline-none"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block font-semibold mb-1">
                          Instructions de Paiement Affichées aux Églises
                        </label>
                        <input
                          type="text"
                          value={paymentConfig.orangeMoney.instructions}
                          onChange={(e) =>
                            setPaymentConfig({
                              ...paymentConfig,
                              orangeMoney: {
                                ...paymentConfig.orangeMoney,
                                instructions: e.target.value,
                              },
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Carte de Crédit */}
                  <div className="bg-white dark:bg-slate-900 border-2 border-blue-200 rounded-2xl p-5 space-y-4">
                    <div className="flex items-center justify-between border-b border-blue-100 pb-3">
                      <div className="flex items-center gap-2">
                        <CreditCard className="w-5 h-5 text-blue-600" />
                        <h3 className="font-black text-sm text-slate-900 dark:text-white">
                          2. Carte de Crédit / Débit
                        </h3>
                      </div>
                      <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={paymentConfig.creditCard.isActive}
                          onChange={(e) =>
                            setPaymentConfig({
                              ...paymentConfig,
                              creditCard: {
                                ...paymentConfig.creditCard,
                                isActive: e.target.checked,
                              },
                            })
                          }
                          className="w-4 h-4 rounded text-blue-600"
                        />
                        <span>Activé</span>
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      <div>
                        <label className="block font-semibold mb-1">Numéro de Carte de Réception</label>
                        <input
                          type="text"
                          value={paymentConfig.creditCard.cardNumber}
                          onChange={(e) =>
                            setPaymentConfig({
                              ...paymentConfig,
                              creditCard: {
                                ...paymentConfig.creditCard,
                                cardNumber: e.target.value,
                              },
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl bg-blue-50/50 border border-blue-300 font-mono font-bold text-slate-900 outline-none"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold mb-1">Titulaire de la Carte</label>
                        <input
                          type="text"
                          value={paymentConfig.creditCard.cardHolder}
                          onChange={(e) =>
                            setPaymentConfig({
                              ...paymentConfig,
                              creditCard: {
                                ...paymentConfig.creditCard,
                                cardHolder: e.target.value,
                              },
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 outline-none font-bold"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-2 text-xs">
                      <span className="font-bold block">MTN Mobile Money</span>
                      <input
                        type="text"
                        placeholder="Numéro MTN"
                        value={paymentConfig.mtnMoney.phone}
                        onChange={(e) =>
                          setPaymentConfig({
                            ...paymentConfig,
                            mtnMoney: {
                              ...paymentConfig.mtnMoney,
                              phone: e.target.value,
                              isActive: Boolean(e.target.value),
                            },
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-mono"
                      />
                    </div>

                    <div className="bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-2 text-xs">
                      <span className="font-bold block">Moov Money</span>
                      <input
                        type="text"
                        placeholder="Numéro Moov"
                        value={paymentConfig.moovMoney.phone}
                        onChange={(e) =>
                          setPaymentConfig({
                            ...paymentConfig,
                            moovMoney: {
                              ...paymentConfig.moovMoney,
                              phone: e.target.value,
                              isActive: Boolean(e.target.value),
                            },
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-mono"
                      />
                    </div>

                    <div className="bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-2 text-xs">
                      <span className="font-bold block">Compte Bancaire / RIB</span>
                      <input
                        type="text"
                        placeholder="RIB / IBAN"
                        value={paymentConfig.bankAccount.iban}
                        onChange={(e) =>
                          setPaymentConfig({
                            ...paymentConfig,
                            bankAccount: {
                              ...paymentConfig.bankAccount,
                              iban: e.target.value,
                              isActive: Boolean(e.target.value),
                            },
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-mono"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-800">
                    {saveSuccessToast ? (
                      <span className="text-xs font-bold text-emerald-600 flex items-center gap-1.5">
                        <Check className="w-4 h-4" /> Coordonnées enregistrées et synchronisées !
                      </span>
                    ) : (
                      <span className="text-[11px] text-slate-500">
                        Synchronisation automatique vers tous les écrans de paiement.
                      </span>
                    )}

                    <button
                      type="submit"
                      className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center gap-2 shadow-md cursor-pointer"
                    >
                      <Save className="w-4 h-4" />
                      <span>Enregistrer les Coordonnées</span>
                    </button>
                  </div>
                </form>
              )}

              {/* TAB 6: CLÉ MAÎTRE & CODE CONCEPTEUR (APPLICATION DÉVELOPPEUR UNIQUEMENT) */}
              {isDevApp && activeTab === 'security' && (
                <div className="space-y-6">
                  <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 flex items-start gap-3 text-xs text-amber-950 dark:text-amber-100">
                    <Crown className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <h4 className="font-black text-sm">
                        Clé Maître & Code Concepteur à Défaut — Accès Réservé au Concepteur
                      </h4>
                      <p className="opacity-90 leading-relaxed">
                        Ces identifiants sont protégés sur le serveur et modifiables{' '}
                        <strong>uniquement par le concepteur</strong> depuis cet espace verrouillé.
                        Aucun autre utilisateur ou rôle d'église n'y a accès.
                      </p>
                    </div>
                  </div>

                  {/* Current Security Overview */}
                  <div className="bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 space-y-4">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-2">
                        <Key className="w-4 h-4 text-amber-600" />
                        État Actuel de Sécurité Concepteur
                      </h3>
                      <button
                        type="button"
                        onClick={fetchCreatorCredentials}
                        disabled={isLoadingCredentials}
                        className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 ${isLoadingCredentials ? 'animate-spin' : ''}`}
                        />
                        <span>Actualiser</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-600 dark:text-slate-400">
                            Clé Maître Concepteur Active
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                              creatorCredentials?.isDefaultMasterKey
                                ? 'bg-amber-100 text-amber-900'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {creatorCredentials?.isDefaultMasterKey ? 'Par défaut' : 'Personnalisée'}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2 bg-slate-100 dark:bg-slate-800 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700">
                          <code className="font-mono font-black text-slate-900 dark:text-amber-300 tracking-wider select-all">
                            {isLoadingCredentials
                              ? 'Chargement...'
                              : showActiveMasterKey
                              ? creatorCredentials?.activeMasterKey || 'Indisponible'
                              : creatorCredentials?.activeMasterKey
                              ? `${creatorCredentials.activeMasterKey.slice(0, 4)}-••••-••••-${creatorCredentials.activeMasterKey.slice(-3)}`
                              : '••••-••••-••••'}
                          </code>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => setShowActiveMasterKey((v) => !v)}
                              className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer"
                              title={showActiveMasterKey ? 'Masquer' : 'Afficher la Clé Maître'}
                            >
                              {showActiveMasterKey ? (
                                <EyeOff className="w-4 h-4" />
                              ) : (
                                <Eye className="w-4 h-4" />
                              )}
                            </button>
                            {creatorCredentials?.activeMasterKey && (
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard.writeText(creatorCredentials.activeMasterKey);
                                  setCopiedMasterKey(true);
                                  setTimeout(() => setCopiedMasterKey(false), 2500);
                                }}
                                className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer"
                                title="Copier la Clé Maître"
                              >
                                {copiedMasterKey ? (
                                  <Check className="w-4 h-4 text-emerald-600" />
                                ) : (
                                  <Copy className="w-4 h-4" />
                                )}
                              </button>
                            )}
                          </div>
                        </div>

                        <p className="text-[11px] text-slate-500">
                          {creatorCredentials?.masterKeyUpdatedAt
                            ? `Dernière modification : ${new Date(
                                creatorCredentials.masterKeyUpdatedAt
                              ).toLocaleString('fr-FR')}`
                            : 'Clé maître par défaut active (recommandé : personnalisez-la ou ajoutez un Code Concepteur).'}
                        </p>
                      </div>

                      <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-600 dark:text-slate-400">
                            Code Concepteur Personnel
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                              creatorCredentials?.hasCustomCreatorCode
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {creatorCredentials?.hasCustomCreatorCode
                              ? 'Activé (Chiffré)'
                              : 'Non défini'}
                          </span>
                        </div>

                        <p className="text-[11.5px] text-slate-700 dark:text-slate-300 leading-relaxed">
                          {creatorCredentials?.hasCustomCreatorCode
                            ? 'Votre Code Concepteur dédié est actif pour déverrouiller cet espace sans exposer votre clé d’activation appareil.'
                            : 'Aucun Code Concepteur personnel défini : la Clé Maître active ci-contre sert aussi de code d’accès par défaut.'}
                        </p>

                        {!creatorCredentials?.hasCustomCreatorCode && creatorCredentials?.activeMasterKey && (
                          <div className="bg-slate-100 dark:bg-slate-800 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                              Code par défaut :
                            </span>
                            <code className="font-mono font-black text-slate-900 dark:text-amber-300 select-all">
                              {showActiveMasterKey
                                ? creatorCredentials.activeMasterKey
                                : `${creatorCredentials.activeMasterKey.slice(0, 4)}-••••-••••-${creatorCredentials.activeMasterKey.slice(-3)}`}
                            </code>
                          </div>
                        )}

                        {creatorCredentials?.creatorCodeUpdatedAt && (
                          <p className="text-[11px] text-slate-500">
                            Mis à jour le{' '}
                            {new Date(creatorCredentials.creatorCodeUpdatedAt).toLocaleString(
                              'fr-FR'
                            )}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Modification Form */}
                  <form
                    onSubmit={handleSaveCreatorCredentials}
                    className="bg-white dark:bg-slate-900 border-2 border-amber-400/60 rounded-2xl p-5 space-y-5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <h3 className="font-black text-sm text-slate-900 dark:text-white flex items-center gap-2">
                        <Sliders className="w-4 h-4 text-amber-600" />
                        <span>Modifier la Clé Maître et/ou le Code Concepteur</span>
                      </h3>
                      <button
                        type="button"
                        onClick={() => setSecShowSecrets((v) => !v)}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        {secShowSecrets ? (
                          <EyeOff className="w-3.5 h-3.5" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                        <span>{secShowSecrets ? 'Masquer la saisie' : 'Afficher la saisie'}</span>
                      </button>
                    </div>

                    {/* Step 1: Confirm Current Credential */}
                    <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 space-y-1.5">
                      <label className="block font-bold text-slate-800 dark:text-amber-100">
                        1. Confirmation requise : Clé Maître ou Code Concepteur actuel *
                      </label>
                      <input
                        type={secShowSecrets ? 'text' : 'password'}
                        required
                        value={secCurrentSecret}
                        onChange={(e) => setSecCurrentSecret(e.target.value)}
                        placeholder="Saisissez votre code concepteur ou clé maître actuelle..."
                        className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-amber-300 dark:border-amber-700 font-mono outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>

                    {/* Step 2: Master Key Action */}
                    <div className="space-y-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
                      <div className="font-bold text-slate-800 dark:text-white">
                        2. Clé Maître Concepteur (activation illimitée + accès concepteur)
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {(
                          [
                            { id: 'keep', label: "Conserver l'actuelle" },
                            { id: 'custom', label: 'Personnaliser' },
                            { id: 'regenerate', label: 'Générer aléatoire' },
                            { id: 'reset_default', label: 'Rétablir par défaut' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setSecMasterKeyAction(opt.id)}
                            className={`px-3 py-2 rounded-xl border font-bold text-center cursor-pointer transition ${
                              secMasterKeyAction === opt.id
                                ? 'bg-amber-500 text-slate-950 border-amber-600'
                                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>

                      {secMasterKeyAction === 'custom' && (
                        <div className="space-y-1">
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                            Nouvelle Clé Maître (min. 8 caractères, lettres/chiffres/tirets)
                          </label>
                          <input
                            type={secShowSecrets ? 'text' : 'password'}
                            value={secNewMasterKey}
                            onChange={(e) => setSecNewMasterKey(e.target.value.toUpperCase())}
                            placeholder="Ex: GES-MAST-ABEL-2026-PRO"
                            className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-mono uppercase outline-none focus:ring-2 focus:ring-amber-500"
                          />
                        </div>
                      )}

                      {secMasterKeyAction === 'regenerate' && (
                        <p className="text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold">
                          Une nouvelle Clé Maître sécurisée (GES-MAST-XXXX-XXXX-PRO) sera générée par le serveur lors de l'enregistrement.
                        </p>
                      )}

                      {secMasterKeyAction === 'reset_default' && (
                        <p className="text-[11px] text-amber-700 dark:text-amber-300 font-semibold">
                          Rétablira la Clé Maître d'origine par défaut de GES-E-PRO.
                        </p>
                      )}

                      {secMasterKeyAction !== 'keep' && (
                        <label className="flex items-center gap-2 pt-1 font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={secPropagateMaster}
                            onChange={(e) => setSecPropagateMaster(e.target.checked)}
                            className="w-4 h-4 rounded text-amber-600"
                          />
                          <span>
                            Mettre à jour automatiquement la Clé Maître sur mes appareils Concepteur déjà enregistrés (décochez pour invalider les anciens appareils)
                          </span>
                        </label>
                      )}
                    </div>

                    {/* Step 3: Dedicated Creator Code Action */}
                    <div className="space-y-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
                      <div className="font-bold text-slate-800 dark:text-white">
                        3. Code Concepteur Personnel (mot de passe dédié du portail)
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {(
                          [
                            { id: 'keep', label: 'Conserver tel quel' },
                            { id: 'set', label: 'Définir / Modifier le Code' },
                            { id: 'clear', label: 'Supprimer le Code dédié' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setSecCreatorCodeAction(opt.id)}
                            className={`px-3 py-2 rounded-xl border font-bold text-center cursor-pointer transition ${
                              secCreatorCodeAction === opt.id
                                ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 border-slate-900 dark:border-amber-600'
                                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>

                      {secCreatorCodeAction === 'set' && (
                        <div className="space-y-1">
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                            Nouveau Code Concepteur (min. 6 caractères, sensible aux majuscules/minuscules)
                          </label>
                          <input
                            type={secShowSecrets ? 'text' : 'password'}
                            value={secNewCreatorCode}
                            onChange={(e) => setSecNewCreatorCode(e.target.value)}
                            placeholder="Saisissez un code secret personnel robuste..."
                            className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-mono outline-none focus:ring-2 focus:ring-amber-500"
                          />
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="submit"
                        disabled={isSavingCredentials}
                        className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center gap-2 shadow-md cursor-pointer disabled:opacity-50"
                      >
                        <Save className="w-4 h-4" />
                        <span>
                          {isSavingCredentials
                            ? 'Enregistrement sécurisé...'
                            : 'Enregistrer les Codes Concepteur'}
                        </span>
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          </>
        )}

        {/* Footer */}
        <div className="p-4 bg-slate-100 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 shrink-0">
          <span className="flex items-center gap-1.5 font-medium">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            Module Concepteur GES-E-PRO • Contrôle Licences & Appareils à Distance
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold transition-colors cursor-pointer"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};
