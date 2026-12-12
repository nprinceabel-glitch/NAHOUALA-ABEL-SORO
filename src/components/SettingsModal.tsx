import React, { useState, useEffect, useRef } from 'react';
import { ChurchConfig, MobileMoneyAccount, HomeCell } from '../types';
import { StorageService } from '../services/storage';
import { SecurityService } from '../lib/permissions';
import { ChurchLogoUpload } from './ChurchLogoUpload';
import { DigitalSignatureStampModal } from './DigitalSignatureStampModal';
import { WORLD_CURRENCIES } from '../lib/currencies';
import { 
  X, 
  Settings, 
  Save, 
  Download, 
  Upload, 
  RotateCcw, 
  CheckCircle2, 
  AlertTriangle, 
  Building, 
  ShieldCheck, 
  Smartphone, 
  Plus, 
  Trash2, 
  CreditCard,
  WifiOff,
  Database,
  HardDrive,
  Home,
  UserCheck,
  MapPin,
  ExternalLink,
  Stamp,
  PenTool,
  Sparkles,
  Lock,
  Crown,
  KeyRound,
  Play,
  Apple,
  Laptop,
  Sun,
  Moon,
  Monitor,
  Palette,
  Wallet,
  Bell,
  BellRing,
  Music,
  FolderOpen,
  Globe,
  Layers,
  Tag,
  FileCheck,
  FileText,
  Calendar,
  Award,
  Users,
  Send,
  Square,
  Radio
} from 'lucide-react';
import { useTranslation, SUPPORTED_LANGUAGES, AppLanguage } from '../lib/i18n';
import { ThemeService, AppTheme } from '../services/themeService';
import { CreatorLicenseService, CreatorPaymentConfig } from '../services/creatorLicenseService';
import { CreatorLicenseAdminModal } from './CreatorLicenseAdminModal';
import { NotificationPermissionModal } from './NotificationPermissionModal';
import { ChurchTeamSync } from '../services/churchTeamSyncService';

interface SettingsModalProps {
  config: ChurchConfig;
  onSaveConfig: (config: ChurchConfig) => void;
  onDataReloaded: () => void;
  onClose: () => void;
  onOpenChurchTeamSync?: () => void;
  onOpenCollaboratorDomain?: () => void;
  onOpenDeviceSetup?: () => void;
  onOpenCardDesigner?: () => void;
  onOpenHomeCells?: () => void;
  onOpenChurches?: () => void;
  onOpenVisitsAgenda?: () => void;
  onOpenStorageFolder?: () => void;
  onOpenPastoralCard?: () => void;
  onOpenTrialModal?: () => void;
  onOpenMultiPlatform?: () => void;
  onOpenCategories?: (tab?: any) => void;
  onOpenDevicePermissions?: (focus?: 'all' | 'camera' | 'microphone' | 'notifications') => void;
  onOpenThemeCustomizer?: () => void;
}

const PROVIDER_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  'Orange Money': { bg: 'bg-orange-50', text: 'text-orange-600', border: 'border-orange-200' },
  'MTN MoMo': { bg: 'bg-yellow-50', text: 'text-yellow-700', border: 'border-yellow-300' },
  'Wave': { bg: 'bg-sky-50', text: 'text-sky-600', border: 'border-sky-200' },
  'Moov Money': { bg: 'bg-blue-50', text: 'text-blue-600', border: 'border-blue-200' },
  'Autre': { bg: 'bg-slate-50', text: 'text-slate-700', border: 'border-slate-200' },
};

export const SettingsModal: React.FC<SettingsModalProps> = ({
  config,
  onSaveConfig,
  onDataReloaded,
  onClose,
  onOpenChurchTeamSync,
  onOpenCollaboratorDomain,
  onOpenDeviceSetup,
  onOpenCardDesigner,
  onOpenHomeCells,
  onOpenChurches,
  onOpenVisitsAgenda,
  onOpenStorageFolder,
  onOpenPastoralCard,
  onOpenTrialModal,
  onOpenMultiPlatform,
  onOpenCategories,
  onOpenDevicePermissions,
  onOpenThemeCustomizer,
}) => {
  const [formData, setFormData] = useState<ChurchConfig>({ 
    ...config,
    mobileMoneyAccounts: config.mobileMoneyAccounts || [],
    bankDetails: config.bankDetails || '',
  });
  const [homeCells, setHomeCells] = useState<HomeCell[]>(() => StorageService.getHomeCells());
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // App startup password state
  const [currentAppPassword, setCurrentAppPassword] = useState(() => StorageService.getAppPassword());
  const [isLockEnabled, setIsLockEnabled] = useState(() => StorageService.isSecurityLockEnabled());
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [passwordSavedMsg, setPasswordSavedMsg] = useState(false);

  // New account draft
  const [newProvider, setNewProvider] = useState<MobileMoneyAccount['provider']>('Orange Money');
  const [newPhone, setNewPhone] = useState('');
  const [newHolder, setNewHolder] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [showAddAccount, setShowAddAccount] = useState(false);

  const [isSigModalOpen, setIsSigModalOpen] = useState(false);

  // App Theme state (Clair / Sombre / Auto)
  const [currentTheme, setCurrentTheme] = useState<AppTheme>(() => ThemeService.getTheme());

  // Notification state
  const [isNotifModalOpen, setIsNotifModalOpen] = useState(false);
  const [notifStatus, setNotifStatus] = useState<NotificationPermission | 'unsupported'>(() => {
    return typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported';
  });

  useEffect(() => {
    const handlePerm = (e: any) => {
      if (e.detail?.status) setNotifStatus(e.detail.status);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    const handleThemeEvt = () => {
      setCurrentTheme(ThemeService.getTheme());
    };
    window.addEventListener('ges-notification-permission-changed', handlePerm);
    window.addEventListener('ges-theme-changed', handleThemeEvt);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('ges-notification-permission-changed', handlePerm);
      window.removeEventListener('ges-theme-changed', handleThemeEvt);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  // Creator License Admin state
  const [isCreatorAdminOpen, setIsCreatorAdminOpen] = useState(false);
  const [creatorConfig, setCreatorConfig] = useState<CreatorPaymentConfig>(() => 
    CreatorLicenseService.getCreatorConfig()
  );

  // Application Translation & Language
  const { t, language: currentLanguage, setLanguage: setAppLanguage } = useTranslation();

  const handleLanguageChange = (lang: AppLanguage) => {
    setAppLanguage(lang);
    setFeedback({
      type: 'success',
      message: `${t('language_changed')} : ${SUPPORTED_LANGUAGES.find(l => l.code === lang)?.label || lang}`,
    });
    setTimeout(() => setFeedback(null), 3000);
  };

  const handleThemeChange = (theme: AppTheme) => {
    ThemeService.setTheme(theme);
    setCurrentTheme(theme);
    setFeedback({
      type: 'success',
      message: `Thème mis à jour : ${theme === 'dark' ? 'Mode Sombre' : theme === 'light' ? 'Mode Clair' : 'Automatique (Système)'}`,
    });
    setTimeout(() => setFeedback(null), 3000);
  };

  const handleChange = (field: keyof ChurchConfig, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleLogoChange = (newLogoUrl: string | undefined) => {
    const updated = { ...formData, logoUrl: newLogoUrl };
    setFormData(updated);
    onSaveConfig(updated);
    setFeedback({ type: 'success', message: 'Logo de l\'église mis à jour et appliqué immédiatement.' });
    setTimeout(() => setFeedback(null), 3000);
  };

  const handleIconChange = (newIconUrl: string | undefined) => {
    const updated = { ...formData, iconUrl: newIconUrl };
    setFormData(updated);
    onSaveConfig(updated);
    // Dynamically update favicon if icon changes
    if (newIconUrl) {
      const link = document.querySelector("link[rel*='icon']") as HTMLLinkElement;
      if (link) {
        link.href = newIconUrl;
      }
    }
    setFeedback({ type: 'success', message: 'Icône de l\'application mise à jour avec succès.' });
    setTimeout(() => setFeedback(null), 3000);
  };

  const handleAddAccount = () => {
    if (!newPhone.trim()) {
      setFeedback({ type: 'error', message: 'Veuillez saisir un numéro ou code marchand.' });
      return;
    }

    const newAcc: MobileMoneyAccount = {
      id: `momo-${Date.now()}`,
      provider: newProvider,
      phoneOrCode: newPhone.trim(),
      accountHolder: newHolder.trim() || `${formData.acronym} Trésorerie`,
      isActive: true,
      notes: newNotes.trim() || undefined,
    };

    const updatedAccounts = [...(formData.mobileMoneyAccounts || []), newAcc];
    const updatedConfig = { ...formData, mobileMoneyAccounts: updatedAccounts };
    setFormData(updatedConfig);
    setNewPhone('');
    setNewHolder('');
    setNewNotes('');
    setShowAddAccount(false);
    setFeedback({ type: 'success', message: `Compte ${newProvider} ajouté à la configuration.` });
    setTimeout(() => setFeedback(null), 3000);
  };

  const handleRemoveAccount = (id: string) => {
    const updatedAccounts = (formData.mobileMoneyAccounts || []).filter((acc) => acc.id !== id);
    setFormData((prev) => ({ ...prev, mobileMoneyAccounts: updatedAccounts }));
  };

  const handleToggleAccountStatus = (id: string) => {
    const updatedAccounts = (formData.mobileMoneyAccounts || []).map((acc) =>
      acc.id === id ? { ...acc, isActive: !acc.isActive } : acc
    );
    setFormData((prev) => ({ ...prev, mobileMoneyAccounts: updatedAccounts }));
  };

  const handleUpdateAccountField = (id: string, field: keyof MobileMoneyAccount, val: any) => {
    const updatedAccounts = (formData.mobileMoneyAccounts || []).map((acc) =>
      acc.id === id ? { ...acc, [field]: val } : acc
    );
    setFormData((prev) => ({ ...prev, mobileMoneyAccounts: updatedAccounts }));
  };

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveConfig(formData);
    setFeedback({ type: 'success', message: 'Paramètres et comptes de paiement enregistrés avec succès.' });
    setTimeout(() => setFeedback(null), 3000);
  };

  const handleExportBackup = () => {
    const jsonStr = StorageService.exportBackupJson();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sauvegarde_ges_epro_${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setFeedback({ type: 'success', message: 'Sauvegarde complète JSON téléchargée.' });
    setTimeout(() => setFeedback(null), 3000);
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const content = evt.target?.result as string;
      const ok = StorageService.importBackupJson(content);
      if (ok) {
        onDataReloaded();
        setFeedback({ type: 'success', message: 'Données restaurées avec succès depuis le fichier JSON !' });
      } else {
        setFeedback({ type: 'error', message: 'Format de fichier de sauvegarde invalide.' });
      }
    };
    reader.readAsText(file);
  };

  const handleResetDemo = () => {
    if (confirm('Attention : Voulez-vous réinitialiser toutes les données avec les informations de démonstration de la MIDF ? Vos modifications courantes seront remplacées.')) {
      StorageService.resetAllToDefault();
      onDataReloaded();
      setFeedback({ type: 'success', message: 'Données réinitialisées avec succès.' });
      setTimeout(() => setFeedback(null), 3000);
    }
  };

  return (
    <>
      <div 
        className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
        onClick={onClose}
      >
        <div 
          className="relative bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 my-auto"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="bg-slate-900 text-white p-4 sm:p-5 flex items-center justify-between border-b border-slate-800 shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0">
                <Settings className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold font-serif">{t('settings_title')}</h2>
                <p className="text-xs text-slate-400">Orange Money, MTN MoMo, Wave, {t('church_identity').toLowerCase()}</p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Feedback Alert */}
          {feedback && (
            <div className={`m-5 mb-0 p-3 rounded-xl text-xs flex items-center gap-2 shrink-0 ${
              feedback.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-rose-50 text-rose-800 border border-rose-200'
            }`}>
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          <div className="p-4 sm:p-6 space-y-6 overflow-y-auto min-h-0 text-xs flex-1">
            {/* Main Form */}
            <form onSubmit={handleSaveConfig} className="space-y-6">
            
            {/* Section 1: Church Identity */}
            <div className="space-y-4">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b pb-1.5">
                <Building className="w-4 h-4 text-amber-600" />
                Identité de la Mission
              </h3>

              {/* Church Logo & App Icon Uploader */}
              <div className="space-y-3">
                <ChurchLogoUpload
                  currentLogoUrl={formData.logoUrl}
                  onLogoChange={handleLogoChange}
                  title="Logo Officiel de l'Église"
                  description="Ce logo s'affiche sur la barre supérieure, les reçus de trésorerie, les badges, les fiches d'inscription et les attestations."
                  defaultLogo="/church-logo.svg"
                  label="Logo"
                  badgeDefaultText="Blason par Défaut"
                />

                <ChurchLogoUpload
                  currentLogoUrl={formData.iconUrl}
                  onLogoChange={handleIconChange}
                  title="Icône de l'Application & Raccourci Écran d'accueil"
                  description="Cette icône personnalisée s'affiche comme favicon du navigateur et icône lors de l'installation sur mobile (PWA)."
                  defaultLogo="/icon.svg"
                  label="Icône"
                  badgeDefaultText="Icône Standard"
                />
              </div>

              {/* Section Signature & Tampon Numériques */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-blue-200/80 dark:border-blue-800/50 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-blue-200/60">
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                      <Stamp className="w-4 h-4 text-blue-600" />
                      Signature & Tampon Numériques Officiels
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Apposez automatiquement la signature pastorale et le cachet officiel sur les fiches d'inscription, reçus et attestations.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsSigModalOpen(true)}
                    className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer w-fit"
                  >
                    <PenTool className="w-3.5 h-3.5" />
                    <span>Gérer / Importer Signature & Tampon</span>
                  </button>
                </div>

                {/* Status Badges & Quick Preview */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="bg-white p-3 rounded-xl border border-slate-200 flex items-center justify-between">
                    <div className="space-y-0.5">
                      <span className="text-[11px] font-bold text-slate-800 flex items-center gap-1">
                        <PenTool className="w-3 h-3 text-blue-600" />
                        Signature Numérique :
                      </span>
                      <span className="text-[10px] text-slate-500 block">
                        {formData.signatureUrl ? 'Image ou tracé configuré' : 'Aucune signature importée'}
                      </span>
                    </div>
                    {formData.signatureUrl ? (
                      <div className="h-10 w-20 border border-slate-200 rounded-lg p-1 bg-slate-50 flex items-center justify-center overflow-hidden">
                        <img src={formData.signatureUrl} alt="Signature" className="max-h-full max-w-full object-contain filter contrast-125" referrerPolicy="no-referrer" />
                      </div>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600">
                        Inactif
                      </span>
                    )}
                  </div>

                  <div className="bg-white p-3 rounded-xl border border-slate-200 flex items-center justify-between">
                    <div className="space-y-0.5">
                      <span className="text-[11px] font-bold text-slate-800 flex items-center gap-1">
                        <Stamp className="w-3 h-3 text-amber-600" />
                        Tampon Numérique / Cachet :
                      </span>
                      <span className="text-[10px] text-slate-500 block">
                        {formData.stampUrl ? 'Cachet officiel actif' : 'Aucun cachet importé'}
                      </span>
                    </div>
                    {formData.stampUrl ? (
                      <div className="h-10 w-12 border border-slate-200 rounded-lg p-1 bg-slate-50 flex items-center justify-center overflow-hidden">
                        <img src={formData.stampUrl} alt="Tampon" className="max-h-full max-w-full object-contain filter contrast-125 rotate-[-4deg]" referrerPolicy="no-referrer" />
                      </div>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600">
                        Inactif
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Nom Complet de l'Église</label>
                  <input
                    type="text"
                    required
                    value={formData.churchName}
                    onChange={(e) => handleChange('churchName', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Acronyme / Sigle</label>
                  <input
                    type="text"
                    required
                    value={formData.acronym}
                    onChange={(e) => handleChange('acronym', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Devise Monétaire Principale</label>
                  <select
                    value={formData.currency}
                    onChange={(e) => handleChange('currency', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:ring-2 focus:ring-amber-500/50"
                  >
                    {WORLD_CURRENCIES.map((c) => (
                      <option key={c.code} value={c.symbol}>
                        {c.name} ({c.symbol}) — {c.region}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Devise Spirituelle / Slogan</label>
                  <input
                    type="text"
                    value={formData.tagline}
                    onChange={(e) => handleChange('tagline', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Pasteur Principal / Fondateur</label>
                  <input
                    type="text"
                    value={formData.leadPastor}
                    onChange={(e) => handleChange('leadPastor', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Téléphone Secrétariat</label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => handleChange('phone', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Email Contact</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleChange('email', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Adresse Géographique</label>
                  <input
                    type="text"
                    value={formData.address}
                    onChange={(e) => handleChange('address', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                  />
                </div>

                {/* Numéro du Récépissé de Dépôt ou Agrément Officiel */}
                <div className="sm:col-span-2 p-3.5 rounded-xl bg-amber-50/60 border border-amber-200/80 space-y-2">
                  <div>
                    <label className="block font-bold text-slate-900 text-xs flex items-center justify-between mb-1">
                      <span className="flex items-center gap-1.5 text-amber-950">
                        <FileCheck className="w-4 h-4 text-emerald-600" />
                        Numéro du Récépissé de Dépôt ou de l'Agrément de l'Église
                      </span>
                      <span className="text-[10px] text-amber-800 font-semibold bg-amber-100 px-2 py-0.5 rounded-full border border-amber-200">
                        Reconnaissance Officielle
                      </span>
                    </label>
                    <input
                      type="text"
                      value={formData.legalRegistrationNumber || ''}
                      onChange={(e) => handleChange('legalRegistrationNumber', e.target.value)}
                      placeholder="Ex: Récépissé N° 142/INT/DGAT/DAG/SDVA ou Arrêté N° 085/MIS/DGAT..."
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/50 text-xs font-mono"
                    />
                    <p className="text-[10px] text-slate-500 mt-1">
                      Ce numéro légal ou agrément ministériel est automatiquement inscrit sur les reçus de dîmes/dons, cartes pastorales, attestations et fiches officielles.
                    </p>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 text-xs mb-1 flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-slate-500" />
                      <span>Référence au Journal Officiel ou Décision Ministérielle (Optionnel)</span>
                    </label>
                    <input
                      type="text"
                      value={formData.officialJournalNumber || ''}
                      onChange={(e) => handleChange('officialJournalNumber', e.target.value)}
                      placeholder="Ex: Journal Officiel de la République N° 48 du 28 Novembre 2019"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/50 text-xs"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Section 1b: Équipe & Collaborateurs de l'Église (Synchronisation & Mots de Passe) */}
            <div className="space-y-4 pt-4 border-t border-slate-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-2">
                <div>
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <Users className="w-4 h-4 text-amber-600" />
                    Équipe & Collaborateurs de l'Église
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Connexion unique par numéro ou compte Google, génération des mots de passe pastoraux et partage automatique
                  </p>
                </div>

                {onOpenChurchTeamSync && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenChurchTeamSync();
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 transition-all shadow-md shadow-amber-500/20 cursor-pointer self-start sm:self-auto shrink-0 select-none active:scale-95"
                  >
                    <Users className="w-3.5 h-3.5 stroke-[2.5]" />
                    <span>Gérer l'Équipe & Collaborateurs</span>
                  </button>
                )}
              </div>

              {/* Informational Card */}
              <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white border border-slate-800 space-y-3 shadow-md">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-bold text-xs text-white">Réseau d'Équipe & Synchronisation</h4>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold border border-emerald-500/30">
                          {ChurchTeamSync.getCollaborators().length} Collaborateur(s)
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Identifiant Église : <strong className="text-amber-300 font-mono">{formData.phone || formData.email || 'GES-7749'}</strong>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
                    {onOpenCollaboratorDomain && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenCollaboratorDomain();
                        }}
                        className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
                      >
                        <Globe className="w-3.5 h-3.5" />
                        <span>Domaine Collaborateurs</span>
                      </button>
                    )}

                    {onOpenDeviceSetup && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenDeviceSetup();
                        }}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
                      >
                        <Smartphone className="w-3.5 h-3.5 text-amber-400" />
                        <span>Lier cet Appareil</span>
                      </button>
                    )}

                    {onOpenChurchTeamSync && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenChurchTeamSync();
                        }}
                        className="px-3 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
                      >
                        <span>Ouvrir l'Espace Équipe</span>
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[11px]">
                  <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700/80 space-y-1">
                    <span className="text-amber-400 font-bold flex items-center gap-1">
                      <KeyRound className="w-3.5 h-3.5" />
                      Mots de Passe Pastoraux
                    </span>
                    <p className="text-slate-300 text-[10px]">
                      Générez les codes d'accès en 1 clic pour le secrétariat, la trésorerie et le protocole.
                    </p>
                  </div>

                  <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700/80 space-y-1">
                    <span className="text-emerald-400 font-bold flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" />
                      Règles de Diffusion
                    </span>
                    <p className="text-slate-300 text-[10px]">
                      Tout ce que le pasteur valide est automatiquement synchronisé et disponible pour tous.
                    </p>
                  </div>

                  <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700/80 space-y-1">
                    <span className="text-sky-400 font-bold flex items-center gap-1">
                      <BellRing className="w-3.5 h-3.5" />
                      Boîte Pastorale Directe
                    </span>
                    <p className="text-slate-300 text-[10px]">
                      Le pasteur reçoit en temps réel toutes les saisies effectuées par ses collaborateurs.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Section 1c: Conception des Cartes de Membre & Cartes de Baptême */}
            {onOpenCardDesigner && (
              <div className="space-y-4 pt-4 border-t border-slate-200">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-2">
                  <div>
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-amber-600" />
                      Cartes de Membres & Cartes de Baptême
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Concevez, personnalisez les thèmes (Or, Bleu, Pourpre), générez le QR Code et imprimez vos cartes officielles
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenCardDesigner();
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 transition-all shadow-md shadow-amber-500/20 cursor-pointer self-start sm:self-auto shrink-0 select-none active:scale-95"
                  >
                    <CreditCard className="w-3.5 h-3.5 stroke-[2.5]" />
                    <span>Ouvrir le Concepteur de Cartes</span>
                  </button>
                </div>
              </div>
            )}

            {/* Section 2: Mobile Money & Bank Payment Accounts Configuration */}
            <div className="space-y-4 pt-4 border-t border-slate-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-2">
                <div>
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-emerald-600" />
                    Comptes de Paiement Mobile Money & Banque
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Configurez vos numéros Orange Money, MTN MoMo, Wave, Moov pour les dîmes et offrandes
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowAddAccount(!showAddAccount)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 text-xs font-semibold flex items-center gap-1.5 transition-colors shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{showAddAccount ? 'Fermer l\'ajout' : 'Ajouter un Compte'}</span>
                </button>
              </div>

              {/* Form to add a new account */}
              {showAddAccount && (
                <div className="p-4 rounded-xl bg-slate-50 border border-emerald-300 space-y-3 animate-in fade-in duration-150">
                  <h4 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                    <Plus className="w-3.5 h-3.5 text-emerald-600" />
                    Nouveau Compte Mobile Money pour l'Église
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Opérateur / Réseau</label>
                      <select
                        value={newProvider}
                        onChange={(e) => setNewProvider(e.target.value as any)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                      >
                        <option value="Orange Money">Orange Money</option>
                        <option value="MTN MoMo">MTN MoMo</option>
                        <option value="Wave">Wave</option>
                        <option value="Moov Money">Moov Money</option>
                        <option value="Autre">Autre Moyen</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Numéro de Téléphone ou Code Marchand <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={newPhone}
                        onChange={(e) => setNewPhone(e.target.value)}
                        placeholder="Ex: +225 07 07 12 34 56 ou Code 12345"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/50"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Titulaire du Compte / Nom affiché</label>
                      <input
                        type="text"
                        value={newHolder}
                        onChange={(e) => setNewHolder(e.target.value)}
                        placeholder="Ex: MIDF Trésorerie Centrale"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/50"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Instructions ou Note pour les fidèles</label>
                      <input
                        type="text"
                        value={newNotes}
                        onChange={(e) => setNewNotes(e.target.value)}
                        placeholder="Ex: Mentionner son nom et type de don en motif"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/50"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowAddAccount(false)}
                      className="px-3 py-1.5 rounded-lg bg-slate-200 text-slate-700 font-semibold"
                    >
                      Annuler
                    </button>
                    <button
                      type="button"
                      onClick={handleAddAccount}
                      className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1.5 shadow-sm"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Ajouter ce Numéro</span>
                    </button>
                  </div>
                </div>
              )}

              {/* List of Configured Mobile Money Accounts */}
              <div className="space-y-2">
                {(!formData.mobileMoneyAccounts || formData.mobileMoneyAccounts.length === 0) ? (
                  <div className="p-4 rounded-xl bg-slate-50 border border-dashed border-slate-300 text-center text-slate-500">
                    Aucun compte Mobile Money configuré. Cliquez sur « Ajouter un Compte » ci-dessus pour renseigner vos numéros Orange, MTN ou Wave.
                  </div>
                ) : (
                  formData.mobileMoneyAccounts.map((account) => {
                    const style = PROVIDER_COLORS[account.provider] || PROVIDER_COLORS['Autre'];
                    return (
                      <div
                        key={account.id}
                        className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                          account.isActive ? 'bg-white border-slate-200' : 'bg-slate-50/70 border-slate-200 opacity-60'
                        }`}
                      >
                        <div className="flex items-start sm:items-center gap-3 min-w-0">
                          <span className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border shrink-0 ${style.bg} ${style.text} ${style.border}`}>
                            {account.provider}
                          </span>

                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                value={account.phoneOrCode}
                                onChange={(e) => handleUpdateAccountField(account.id, 'phoneOrCode', e.target.value)}
                                className="font-mono font-bold text-slate-900 text-xs px-2 py-1 rounded border border-transparent hover:border-slate-300 focus:border-amber-500 bg-transparent"
                                title="Modifier le numéro"
                              />
                              {!account.isActive && (
                                <span className="text-[10px] text-slate-400 italic">Désactivé</span>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-slate-500">
                              <span>Titulaire : <strong>{account.accountHolder}</strong></span>
                              {account.notes && (
                                <span className="text-slate-400 italic">• {account.notes}</span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                          <button
                            type="button"
                            onClick={() => handleToggleAccountStatus(account.id)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                              account.isActive 
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100' 
                                : 'bg-slate-100 text-slate-600 border-slate-300 hover:bg-slate-200'
                            }`}
                          >
                            {account.isActive ? 'Actif' : 'Inactif'}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleRemoveAccount(account.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            title="Supprimer ce compte"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Bank Account Details */}
              <div className="space-y-1.5 pt-2">
                <label className="block font-semibold text-slate-700 flex items-center gap-1.5">
                  <CreditCard className="w-3.5 h-3.5 text-blue-600" />
                  <span>Coordonnées Bancaires / RIB / IBAN de l'Église (Optionnel)</span>
                </label>
                <input
                  type="text"
                  value={formData.bankDetails || ''}
                  onChange={(e) => handleChange('bankDetails', e.target.value)}
                  placeholder="Ex: Société Générale CI - Compte N° CI097 01001 0023456789 42 (MIDF)"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-500/50"
                />
              </div>
            </div>

            {/* Section 2b: Multi-Églises, Paroisses & Antennes */}
            <div className="space-y-4 pt-4 border-t border-slate-200">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <Building className="w-4 h-4 text-sky-600" />
                    Multi-Églises, Paroisses & Antennes Régionales
                  </h3>
                  <p className="text-slate-500 text-[11px] mt-0.5">
                    Créez, modifiez et supervisez les différentes annexes, temples et églises de la mission
                  </p>
                </div>

                {onOpenChurches && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenChurches();
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Gérer les Églises ({StorageService.getBranches().length})</span>
                  </button>
                )}
              </div>
            </div>

            {/* Section 3: Home Cells (Cellules de Maison & Quartiers) */}
            <div className="space-y-4 pt-4 border-t border-slate-200">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <Home className="w-4 h-4 text-amber-600" />
                    Cellules de Prière de Maison & Quartiers
                  </h3>
                  <p className="text-slate-500 text-[11px] mt-0.5">
                    Configurez le nom, le quartier et le responsable de chaque cellule de maison
                  </p>
                </div>

                {onOpenHomeCells && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenHomeCells();
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Gérer les Cellules ({homeCells.length})</span>
                  </button>
                )}
              </div>

              {/* Quick overview of home cells */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {homeCells.slice(0, 6).map((cell) => (
                  <div
                    key={cell.id}
                    className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 flex items-start justify-between gap-2 text-xs"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-slate-900 truncate">{cell.name}</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800 border border-amber-200">
                          {cell.neighborhood}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-600 flex items-center gap-1">
                        <UserCheck className="w-3 h-3 text-slate-400 shrink-0" />
                        <span className="truncate">Resp: <strong>{cell.leader}</strong></span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {homeCells.length > 6 && (
                <div className="text-[11px] text-slate-500 italic text-center">
                  + {homeCells.length - 6} autres cellules configurées dans la mission.
                </div>
              )}
            </div>

            {/* Section 3b: Agenda des Visites Pastorales & Suivi des Fidèles */}
            <div className="space-y-4 pt-4 border-t border-slate-200">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-amber-600" />
                    Agenda des Visites Pastorales & Suivi des Fidèles
                  </h3>
                  <p className="text-slate-500 text-[11px] mt-0.5">
                    Planifiez les visites aux membres et assurez le suivi pastoral de la communauté
                  </p>
                </div>

                {onOpenVisitsAgenda && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenVisitsAgenda();
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Ouvrir l'Agenda ({StorageService.getPastoralVisits().length})</span>
                  </button>
                )}
              </div>

              <div className="p-3 bg-amber-50/50 rounded-xl border border-amber-200/80 text-xs text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <span className="font-bold block">Visites Programmées & Suivi Pastoral</span>
                  <span className="text-[11px] text-amber-800">
                    {StorageService.getPastoralVisits().filter(v => v.status === 'planifiee').length} visite(s) planifiée(s) dans l'agenda.
                  </span>
                </div>
                {onOpenVisitsAgenda && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenVisitsAgenda();
                    }}
                    className="px-3 py-1.5 rounded-lg bg-white hover:bg-amber-100 text-amber-900 font-semibold border border-amber-300 text-xs cursor-pointer self-start sm:self-auto shrink-0 shadow-2xs"
                  >
                    Consulter l'agenda →
                  </button>
                )}
              </div>
            </div>

            {/* Section 3c: Dossier de Stockage des Fichiers Exportés */}
            <div className="space-y-4 pt-4 border-t border-slate-200">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <FolderOpen className="w-4 h-4 text-slate-700" />
                    Dossier de Stockage Local & Fichiers de l'Appareil
                  </h3>
                  <p className="text-slate-500 text-[11px] mt-0.5">
                    Retrouvez, téléchargez et gérez tous vos fichiers générés (fiches PDF, listes Excel/CSV, documents Word et sauvegardes)
                  </p>
                </div>

                {onOpenStorageFolder && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenStorageFolder();
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Dossier de Stockage ({StorageService.getExportArchives().length})</span>
                  </button>
                )}
              </div>
            </div>

            {/* Section 3d: Cartes Pastorales & Missionnaires Officielles */}
            <div className="space-y-4 pt-4 border-t border-slate-200">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <Crown className="w-4 h-4 text-amber-500" />
                    Générateur de Carte Pastorale & Missionnaire
                  </h3>
                  <p className="text-slate-500 text-[11px] mt-0.5">
                    Conception officielle de cartes ministérielles pour pasteurs et missionnaires (Réservé au Pasteur Fondateur)
                  </p>
                </div>

                {onOpenPastoralCard && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenPastoralCard();
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-slate-900 to-indigo-950 hover:from-slate-800 hover:to-indigo-900 text-amber-300 border border-amber-500/40 font-bold text-xs flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
                  >
                    <Crown className="w-3.5 h-3.5 text-amber-400" />
                    <span>Générer une Carte Pastorale</span>
                  </button>
                )}
              </div>

              <div className="p-3 bg-slate-900 text-slate-200 rounded-xl border border-slate-800 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-amber-300">Conformité Légale & Internationale</span>
                    <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-full font-mono">
                      Haute Sécurité
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Sceau de l'église, signature du Fondateur, QR Code de vérification numérique, mandat pastoral et protection diplomatique.
                  </p>
                </div>
                {onOpenPastoralCard && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenPastoralCard();
                    }}
                    className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer shrink-0 transition-all shadow-xs"
                  >
                    Ouvrir l'éditeur →
                  </button>
                )}
              </div>
            </div>

            {/* Section 3e: Gestion de Toutes les Catégories */}
            <div className="space-y-4 pt-4 border-t border-slate-200">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <Layers className="w-4 h-4 text-purple-600" />
                    Toutes les Catégories de l'Application
                  </h3>
                  <p className="text-slate-500 text-[11px] mt-0.5">
                    Créez et personnalisez les rubriques de dîmes, dépenses, paiements, ministères, cultes, cours et prières
                  </p>
                </div>

                {onOpenCategories && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenCategories();
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Gérer les Catégories</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenCategories?.('contributions');
                  }}
                  className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-white hover:border-purple-300 text-left transition-all cursor-pointer"
                >
                  <div className="font-bold text-slate-900">💰 Dîmes & Dons</div>
                  <div className="text-[10px] text-slate-500">Types de recettes</div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenCategories?.('expenses');
                  }}
                  className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-white hover:border-purple-300 text-left transition-all cursor-pointer"
                >
                  <div className="font-bold text-slate-900">🏷️ Dépenses</div>
                  <div className="text-[10px] text-slate-500">Sorties de caisse</div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenCategories?.('trainings');
                  }}
                  className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-white hover:border-purple-300 text-left transition-all cursor-pointer"
                >
                  <div className="font-bold text-slate-900">🎓 École & Cursus</div>
                  <div className="text-[10px] text-slate-500">Formations & Fiches</div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenCategories?.('prayers');
                  }}
                  className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-white hover:border-purple-300 text-left transition-all cursor-pointer"
                >
                  <div className="font-bold text-slate-900">🔥 Prières</div>
                  <div className="text-[10px] text-slate-500">Sujets d'intercession</div>
                </button>
              </div>
            </div>

            {/* Section 4: Mot de Passe d'Accès au Lancement & Sécurité */}
            <div className="space-y-4 pt-4 border-t border-slate-200">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <Lock className="w-4 h-4 text-amber-600" />
                    Mot de Passe d'Accès au Lancement
                  </h3>
                  <p className="text-slate-500 text-[11px] mt-0.5">
                    Sécurisez l'application avec un mot de passe ou code PIN obligatoire au démarrage
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isLockEnabled}
                      onChange={(e) => {
                        const val = e.target.checked;
                        setIsLockEnabled(val);
                        StorageService.setSecurityLockEnabled(val);
                        const sec = SecurityService.getSecurityConfig();
                        SecurityService.saveSecurityConfig({ ...sec, isLockEnabled: val, requirePinOnStartup: val });
                        if (!val) {
                          sessionStorage.setItem('ges_app_authenticated', 'true');
                        }
                        window.dispatchEvent(new CustomEvent('ges-security-lock-changed', { detail: { isLockEnabled: val } }));
                        setFeedback({
                          type: 'success',
                          message: val 
                            ? 'Mot de passe au lancement ACTIVÉ : un code PIN sera demandé au démarrage.' 
                            : 'Mot de passe au lancement DÉSACTIVÉ : accès direct et libre à l\'application.'
                        });
                        setTimeout(() => setFeedback(null), 3500);
                      }}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-amber-500"></div>
                  </label>
                  <span className={`text-xs font-bold ${isLockEnabled ? 'text-amber-700' : 'text-slate-500'}`}>
                    {isLockEnabled ? 'Actif' : 'Désactivé'}
                  </span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <div className="relative flex-1">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <KeyRound className="w-4 h-4 text-slate-400" />
                    </div>
                    <input
                      type="text"
                      value={newPasswordInput}
                      onChange={(e) => setNewPasswordInput(e.target.value)}
                      placeholder="Nouveau mot de passe ou code PIN..."
                      className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300 bg-white text-slate-900 placeholder-slate-400 focus:outline-hidden focus:border-amber-500"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (!newPasswordInput.trim()) {
                        setFeedback({ type: 'error', message: 'Veuillez saisir un nouveau mot de passe.' });
                        return;
                      }
                      const cleanPass = newPasswordInput.trim();
                      StorageService.setAppPassword(cleanPass);
                      // Synchronize with SecurityService role passwords
                      const sec = SecurityService.getSecurityConfig();
                      SecurityService.saveSecurityConfig({
                        ...sec,
                        passwords: {
                          ...sec.passwords,
                          pasteur: cleanPass,
                          fondateur: cleanPass,
                        },
                      });
                      setCurrentAppPassword(cleanPass);
                      setNewPasswordInput('');
                      setPasswordSavedMsg(true);
                      setTimeout(() => setPasswordSavedMsg(false), 3500);
                    }}
                    className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer shrink-0"
                  >
                    Changer le Mot de Passe
                  </button>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                  <span>Mot de passe actuel enregistré : <strong className="font-mono text-slate-800">{currentAppPassword}</strong></span>
                  {passwordSavedMsg && (
                    <span className="text-emerald-600 font-bold animate-in fade-in">✓ Mot de passe mis à jour !</span>
                  )}
                </div>
              </div>
            </div>

            {/* Section: Thème de l'Application (Clair / Sombre / Système) */}
            <div className="space-y-3 pt-4 border-t border-slate-200">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <Sun className="w-4 h-4 text-amber-500" />
                    Thème de l'Application & Mode d'Affichage
                  </h3>
                  <p className="text-slate-500 text-[11px] mt-0.5">
                    Basculez entre le thème clair lumineux, le thème sombre reposant pour les yeux ou l'ajustement automatique.
                  </p>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 uppercase">
                  {currentTheme === 'dark' ? 'Sombre' : currentTheme === 'light' ? 'Clair' : 'Auto'}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleThemeChange('light')}
                  className={`p-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                    currentTheme === 'light'
                      ? 'bg-amber-500 text-slate-950 border-amber-600 shadow-sm ring-2 ring-amber-400/40'
                      : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  <Sun className="w-4 h-4 text-amber-600" />
                  <span>Thème Clair</span>
                  <span className="text-[10px] font-normal opacity-80">Lumineux & contrasté</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleThemeChange('dark')}
                  className={`p-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                    currentTheme === 'dark'
                      ? 'bg-slate-900 text-amber-300 border-slate-950 shadow-sm ring-2 ring-amber-400/40'
                      : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  <Moon className="w-4 h-4 text-indigo-500" />
                  <span>Thème Sombre</span>
                  <span className="text-[10px] font-normal opacity-80">Reposant pour les yeux</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleThemeChange('auto')}
                  className={`p-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                    currentTheme === 'auto'
                      ? 'bg-amber-500 text-slate-950 border-amber-600 shadow-sm ring-2 ring-amber-400/40'
                      : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  <Monitor className="w-4 h-4 text-blue-600" />
                  <span>Automatique</span>
                  <span className="text-[10px] font-normal opacity-80">Suit le système</span>
                </button>
              </div>

              {onOpenThemeCustomizer && (
                <button
                  type="button"
                  onClick={onOpenThemeCustomizer}
                  className="w-full p-3 rounded-xl border border-amber-200 dark:border-amber-700/40 bg-amber-50/70 dark:bg-amber-900/15 hover:bg-amber-100/70 dark:hover:bg-amber-900/25 text-slate-900 dark:text-slate-100 text-xs font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Palette className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                    <span>Palettes & Thèmes particuliers par fonctionnalité et utilisateur</span>
                  </span>
                  <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 shrink-0">
                    Configurer →
                  </span>
                </button>
              )}
            </div>

            {/* Section: Langue de l'application */}
            <div className="space-y-3 pt-4 border-t border-slate-200">
              <div>
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <Globe className="w-4 h-4 text-amber-500" />
                  {t('app_language')}
                </h3>
                <p className="text-slate-500 text-[11px] mt-0.5">
                  {t('app_language_desc')}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                {SUPPORTED_LANGUAGES.map((lang) => {
                  const isSelected = currentLanguage === lang.code;
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => handleLanguageChange(lang.code)}
                      className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-amber-500 text-slate-950 border-amber-600 shadow-sm ring-2 ring-amber-400/40 scale-[1.02]'
                          : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      <span className="text-xl leading-none">{lang.flag}</span>
                      <span className="text-[11px] font-bold">{lang.label}</span>
                      {isSelected && (
                        <span className="text-[9px] font-black text-slate-950 uppercase tracking-wider bg-amber-300 px-1.5 py-0.2 rounded-full">
                          {t('status_active')}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Section: Notifications Système */}
            <div className="space-y-3 pt-4 border-t border-slate-200">
              <div>
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <Bell className="w-4 h-4 text-emerald-500" />
                  Notifications & Permissions du Système
                </h3>
                <p className="text-slate-500 text-[11px] mt-0.5">
                  Gérez l'autorisation des notifications sur votre navigateur et votre appareil.
                </p>
              </div>

              {/* Notification permission status row in Settings */}
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <div className={`w-3 h-3 rounded-full shrink-0 ${
                    notifStatus === 'granted'
                      ? 'bg-emerald-500'
                      : notifStatus === 'denied'
                      ? 'bg-rose-500'
                      : 'bg-amber-500 animate-ping'
                  }`} />
                  <span className="text-xs font-bold text-slate-800">
                    Notifications du système :{' '}
                    <span className={
                      notifStatus === 'granted'
                        ? 'text-emerald-700 font-extrabold'
                        : notifStatus === 'denied'
                        ? 'text-rose-700 font-extrabold'
                        : 'text-amber-700 font-extrabold'
                    }>
                      {notifStatus === 'granted'
                        ? 'Accordées (Actives)'
                        : notifStatus === 'denied'
                        ? 'Bloquées par le navigateur'
                        : 'En attente d\'autorisation'}
                    </span>
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setIsNotifModalOpen(true)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    notifStatus === 'granted'
                      ? 'bg-white hover:bg-slate-100 text-emerald-800 border border-emerald-300 shadow-2xs'
                      : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 text-white shadow-xs'
                  }`}
                >
                  {notifStatus === 'granted' ? 'Vérifier la permission' : 'Accorder la permission...'}
                </button>
              </div>

              {onOpenDevicePermissions && (
                <div className="p-3 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-between gap-2 flex-wrap">
                  <div className="text-xs text-slate-800">
                    <strong className="block text-indigo-950">Autorisations Matérielles (Caméra, Micro & Notifications)</strong>
                    <span className="text-[11px] text-slate-600">
                      Assistant guidé pour autoriser la caméra (Scanner QR, photos) et le microphone (dictée vocale).
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenDevicePermissions('all')}
                    className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer shadow-xs"
                  >
                    Gérer Caméra & Micro...
                  </button>
                </div>
              )}
            </div>

            {/* Section 5: Disponibilité, Comptes Concepteur & Licence */}
            <div className="space-y-4 pt-4 border-t border-slate-200">
              {/* Espace Concepteur & Perception */}
              <div className="p-4 rounded-2xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-600/40 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-black">
                      <Crown className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-black uppercase tracking-wider text-slate-950">
                        Espace Concepteur : Comptes de Paiement & Clés
                      </h4>
                      <p className="text-[11px] text-slate-600">
                        Prince Abel (Concepteur & Développeur Principal) — Configuration des encaissements
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsCreatorAdminOpen(true)}
                    className="px-3.5 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-amber-400 font-bold text-xs flex items-center gap-1.5 shadow-sm cursor-pointer w-fit"
                  >
                    <Crown className="w-3.5 h-3.5" />
                    <span>Ouvrir le Portail Concepteur</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px] pt-1">
                  <div className="p-2.5 rounded-xl bg-white border border-slate-200 space-y-0.5">
                    <span className="font-bold text-orange-600 flex items-center gap-1">
                      <Smartphone className="w-3 h-3" /> Orange Money Concepteur :
                    </span>
                    <span className="font-mono font-bold text-slate-900 block select-all">
                      {creatorConfig.orangeMoney.phone}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      Titulaire : {creatorConfig.orangeMoney.accountHolder} (Disponible)
                    </span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-white border border-slate-200 space-y-0.5">
                    <span className="font-bold text-blue-600 flex items-center gap-1">
                      <CreditCard className="w-3 h-3" /> Carte de Crédit Concepteur :
                    </span>
                    <span className="font-mono font-bold text-slate-900 block select-all">
                      {creatorConfig.creditCard.cardNumber}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      Titulaire : {creatorConfig.creditCard.cardHolder}
                    </span>
                  </div>
                </div>

                <div className="text-[10.5px] text-slate-500 bg-amber-100/50 p-2 rounded-lg border border-amber-200/60">
                  <strong>Autres comptes :</strong> MTN MoMo, Moov Money et Compte bancaire sont notés <em>« non disponible pour l'instant (à renseigner plus tard) »</em>.
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Licence & Essai */}
                <div className="p-3.5 rounded-2xl bg-amber-50/80 dark:bg-amber-950/25 border border-amber-500/35 dark:border-amber-500/40 flex flex-col justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-amber-900 font-bold text-xs">
                      <Crown className="w-4 h-4 text-amber-600" />
                      <span>Licence & Essai Gratuit (90 Jours)</span>
                    </div>
                    <p className="text-[11px] text-slate-600">
                      Application gratuite pendant 90 jours d'essai, puis paiement unique de 35€ (accès à vie, sans abonnement récurrent).
                    </p>
                  </div>
                  {onOpenTrialModal && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenTrialModal();
                      }}
                      className="mt-3 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Crown className="w-3.5 h-3.5" />
                      <span>Gérer la Licence (35€)</span>
                    </button>
                  )}
                </div>

                {/* Multiplateforme */}
                <div className="p-3.5 rounded-2xl bg-blue-50/80 dark:bg-blue-950/25 border border-blue-500/35 dark:border-blue-500/40 flex flex-col justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-blue-900 dark:text-blue-200 font-bold text-xs">
                      <Play className="w-4 h-4 text-emerald-600 dark:text-emerald-400 fill-current" />
                      <Apple className="w-4 h-4 text-slate-900 dark:text-white fill-current" />
                      <span>Play Store, App Store & PC</span>
                    </div>
                    <p className="text-[11px] text-slate-600">
                      Disponible sur smartphone Android, iPhone, iPad, ordinateurs PC Windows et Mac en PWA autonome.
                    </p>
                  </div>
                  {onOpenMultiPlatform && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenMultiPlatform();
                      }}
                      className="mt-3 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Laptop className="w-3.5 h-3.5" />
                      <span>Voir les Téléchargements</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Save Buttons */}
            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold transition-all shadow-md flex items-center gap-2 cursor-pointer"
              >
                <Save className="w-4 h-4 stroke-[2.5]" />
                <span>{t('save_full_config')}</span>
              </button>
            </div>
          </form>

          {/* Offline Capability Card */}
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-slate-800 space-y-2.5">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-amber-500 text-slate-950 font-bold">
                <WifiOff className="w-4 h-4" />
              </span>
              <div>
                <h4 className="font-bold text-xs text-slate-900">Application 100% Hors-Ligne (PWA Autonome)</h4>
                <p className="text-[11px] text-slate-600">
                  Cette application est conçue pour fonctionner partout, même sans aucune connexion internet ni réseau mobile.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-[11px]">
              <div className="bg-white/80 p-2.5 rounded-lg border border-amber-200/60 flex items-center gap-2">
                <HardDrive className="w-4 h-4 text-amber-600 shrink-0" />
                <div>
                  <span className="text-slate-500 block text-[10px]">Stockage local</span>
                  <strong className="text-slate-800 font-semibold">{StorageService.getMembers().length} membres</strong>
                </div>
              </div>
              <div className="bg-white/80 p-2.5 rounded-lg border border-amber-200/60 flex items-center gap-2">
                <Database className="w-4 h-4 text-emerald-600 shrink-0" />
                <div>
                  <span className="text-slate-500 block text-[10px]">Finances locales</span>
                  <strong className="text-slate-800 font-semibold">{StorageService.getContributions().length} transactions</strong>
                </div>
              </div>
              <div className="bg-white/80 p-2.5 rounded-lg border border-amber-200/60 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
                <div>
                  <span className="text-slate-500 block text-[10px]">Service Worker</span>
                  <strong className="text-slate-800 font-semibold">Cache actif</strong>
                </div>
              </div>
            </div>
          </div>

          {/* Backup & Restore Section */}
          <div className="space-y-3 pt-6 border-t border-slate-200">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Sauvegarde & Restauration des Données
            </h3>
            <p className="text-slate-500 text-[11px]">
              Toutes les données de l'église (membres, reçus de dîmes, comptes de paiement, formations) sont conservées localement dans votre navigateur. Vous pouvez exporter un fichier de sauvegarde à tout moment.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={handleExportBackup}
                className="p-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 flex items-center gap-2.5 text-left transition-colors font-semibold text-slate-800"
              >
                <Download className="w-5 h-5 text-blue-600 shrink-0" />
                <div>
                  <div className="text-xs">Exporter Sauvegarde JSON</div>
                  <div className="text-[10px] text-slate-400 font-normal">Télécharger toutes les données</div>
                </div>
              </button>

              <label className="p-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 flex items-center gap-2.5 text-left transition-colors font-semibold text-slate-800 cursor-pointer">
                <Upload className="w-5 h-5 text-emerald-600 shrink-0" />
                <div>
                  <div className="text-xs">Restaurer Sauvegarde JSON</div>
                  <div className="text-[10px] text-slate-400 font-normal">Importer un fichier JSON</div>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json"
                  onChange={handleImportBackup}
                  className="hidden"
                />
              </label>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={handleResetDemo}
                className="text-[11px] text-rose-600 hover:text-rose-800 flex items-center gap-1 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Réinitialiser les données aux valeurs de démonstration</span>
              </button>
            </div>
          </div>
        </div>

          {/* Modal Footer */}
          <div className="bg-slate-50 dark:bg-slate-950/70 px-6 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
            <span className="text-[11px] text-slate-500 italic">
              GES-E-PRO — Gestion Église Professionnelle
            </span>
            <button
              onClick={onClose}
              className="px-4 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold transition-colors cursor-pointer"
            >
              Fermer
            </button>
          </div>
        </div>
      </div>

      {/* Digital Signature and Stamp Modal */}
      {isSigModalOpen && (
        <DigitalSignatureStampModal
          isOpen={isSigModalOpen}
          onClose={() => setIsSigModalOpen(false)}
          config={formData}
          onSaveConfig={(updated) => {
            setFormData(updated);
            onSaveConfig(updated);
            setFeedback({ type: 'success', message: 'Signature et tampon officiels enregistrés avec succès !' });
            setTimeout(() => setFeedback(null), 3000);
          }}
        />
      )}

      {/* Creator License and Payment Admin Modal */}
      {isCreatorAdminOpen && (
        <CreatorLicenseAdminModal
          isOpen={isCreatorAdminOpen}
          onClose={() => {
            setIsCreatorAdminOpen(false);
            setCreatorConfig(CreatorLicenseService.getCreatorConfig());
          }}
          churchConfig={formData}
          onKeyActivatedLocally={() => {
            if (onOpenTrialModal) onOpenTrialModal();
          }}
        />
      )}

      {/* Notification Permission Modal */}
      <NotificationPermissionModal
        isOpen={isNotifModalOpen}
        onClose={() => setIsNotifModalOpen(false)}
        onPermissionGranted={() => {
          setNotifStatus('granted');
        }}
      />
    </>
  );
};
