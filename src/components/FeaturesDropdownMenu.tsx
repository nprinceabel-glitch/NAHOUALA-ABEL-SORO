import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Baby,
  BarChart3,
  BellRing,
  Building,
  Calendar,
  Check,
  ChevronRight,
  CreditCard,
  Crown,
  Download,
  Eye,
  FileText,
  Flame,
  Globe,
  GraduationCap,
  HandCoins,
  HeartHandshake,
  HelpCircle,
  Home,
  Landmark,
  Layers,
  LayoutDashboard,
  Lock,
  MessageSquare,
  Moon,
  Palette,
  Presentation,
  QrCode,
  ScanLine,
  Search,
  Settings,
  Share2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Stamp,
  Sun,
  TrendingUp,
  Upload,
  Users,
  Wine,
  X,
} from 'lucide-react';
import { UserRole } from '../types';
import { ROLE_DEFINITIONS, SecurityService } from '../lib/permissions';
import { AppLanguage, SUPPORTED_LANGUAGES, useTranslation } from '../lib/i18n';
import { ThemeService } from '../services/themeService';
import { getLiveDocumentationVersion } from '../data/appDocumentationRegistry';

export type AppTabId =
  | 'dashboard'
  | 'events'
  | 'members'
  | 'contributions'
  | 'financial_report'
  | 'assets'
  | 'trainings'
  | 'report';

export interface FeaturesDropdownMenuProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: AppTabId;
  setActiveTab: (tab: AppTabId) => void;
  activeRole?: UserRole;
  trialStatus?: { daysRemaining: number; isTrial: boolean; hasActiveLicense: boolean };
  unreadPastorAlerts?: number;
  onQuickSwitchRole?: (role: UserRole) => void;
  onQuickAddEvent: () => void;
  onQuickAddMember: () => void;
  onQuickAddContribution: () => void;
  onQuickAddExpense?: () => void;
  onQuickAddTraining: () => void;
  onOpenPastoralBox?: () => void;
  onOpenPrayerCalendar?: () => void;
  onOpenNotificationPermission?: () => void;
  onOpenUniversalImport?: () => void;
  onOpenUniversalExport?: () => void;
  onOpenHomeCells?: () => void;
  onOpenChurchesModal?: () => void;
  onOpenShareAccessModal: () => void;
  onOpenMultiPlatform?: () => void;
  onOpenInstallModal: () => void;
  onOpenCardDesigner?: () => void;
  onOpenCardsShowcase?: () => void;
  onOpenBatchCardPrint?: () => void;
  onOpenCommunionTracking?: () => void;
  onOpenChildDedication?: () => void;
  onOpenDemographics?: () => void;
  onOpenChurchTeamSync?: () => void;
  onOpenCollaboratorDomain?: () => void;
  onOpenDeviceSetup?: () => void;
  onOpenLockModal?: () => void;
  onLockApp?: () => void;
  onOpenTrialModal?: () => void;
  onOpenHelp?: () => void;
  onOpenPresentation?: () => void;
  onOpenUpdatesModal?: () => void;
  onOpenCreatorAdmin?: () => void;
  onOpenQrScanner?: () => void;
  onOpenDevicePermissions?: () => void;
  onOpenPastorAlerts?: () => void;
  onOpenUniversalDocumentScanner?: () => void;
  onOpenMySignatureStamp?: () => void;
  onOpenWhatsAppHub?: () => void;
  onOpenThemeCustomizer?: () => void;
  onOpenSettings: () => void;
}

interface MenuItem {
  id: string;
  title: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
  action: () => void;
  visible: boolean;
  isActive?: boolean;
  highlight?: string;
}

interface MenuCategory {
  id: string;
  label: string;
  items: MenuItem[];
}

export const FeaturesDropdownMenu: React.FC<FeaturesDropdownMenuProps> = ({
  isOpen,
  onClose,
  activeTab,
  setActiveTab,
  activeRole = 'pasteur' as UserRole,
  trialStatus,
  unreadPastorAlerts = 0,
  onQuickSwitchRole,
  onQuickAddEvent,
  onQuickAddMember,
  onQuickAddContribution,
  onQuickAddExpense,
  onQuickAddTraining,
  onOpenPastoralBox,
  onOpenPrayerCalendar,
  onOpenNotificationPermission,
  onOpenUniversalImport,
  onOpenUniversalExport,
  onOpenHomeCells,
  onOpenChurchesModal,
  onOpenShareAccessModal,
  onOpenMultiPlatform,
  onOpenInstallModal,
  onOpenCardDesigner,
  onOpenCardsShowcase,
  onOpenBatchCardPrint,
  onOpenCommunionTracking,
  onOpenChildDedication,
  onOpenDemographics,
  onOpenChurchTeamSync,
  onOpenCollaboratorDomain,
  onOpenDeviceSetup,
  onOpenLockModal,
  onLockApp,
  onOpenTrialModal,
  onOpenHelp,
  onOpenPresentation,
  onOpenUpdatesModal,
  onOpenCreatorAdmin,
  onOpenQrScanner,
  onOpenDevicePermissions,
  onOpenPastorAlerts,
  onOpenUniversalDocumentScanner,
  onOpenMySignatureStamp,
  onOpenWhatsAppHub,
  onOpenThemeCustomizer,
  onOpenSettings,
}) => {
  const { t, language, setLanguage } = useTranslation();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [isDark, setIsDark] = useState(() => ThemeService.isDarkEffective());
  const searchInputRef = useRef<HTMLInputElement>(null);

  const currentRoleDef = ROLE_DEFINITIONS[activeRole] || ROLE_DEFINITIONS.pasteur;
  const isPastor = SecurityService.isPastorRole(activeRole);
  const canViewEvents = SecurityService.canAccessTab(activeRole, 'events');
  const canViewMembers = SecurityService.canAccessTab(activeRole, 'members');
  const canManageMembers = isPastor || Boolean(currentRoleDef.canManageMembers);
  const canViewTreasury = SecurityService.canAccessTab(activeRole, 'contributions');
  const canManageTreasury = isPastor || Boolean(currentRoleDef.canManageTreasury);
  const canViewAssets = SecurityService.canAccessTab(activeRole, 'assets');
  const canManageAssets = isPastor || Boolean(currentRoleDef.canManageAssets);
  const canViewTrainings = SecurityService.canAccessTab(activeRole, 'trainings');
  const canViewReport = SecurityService.canAccessTab(activeRole, 'report');
  const canManageAttendance = isPastor || Boolean(currentRoleDef.canManageAttendance);
  const canScanDocuments = isPastor || canManageMembers || canManageTreasury || canManageAssets;
  const canUseImportExport = isPastor || canManageMembers || canManageTreasury;

  useEffect(() => {
    if (!isOpen) return;
    setIsDark(ThemeService.isDarkEffective());
    const timer = window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 40);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const runAction = (fn?: () => void) => {
    onClose();
    fn?.();
  };

  const goTab = (tab: AppTabId) => {
    onClose();
    setActiveTab(tab);
  };

  const liveCategories: MenuCategory[] = [
    {
      id: 'modules',
      label: 'Modules principaux',
      items: [
        {
          id: 'nav-dashboard',
          title: t('dashboard'),
          desc: 'Vue générale, statistiques et graphiques',
          icon: LayoutDashboard,
          action: () => goTab('dashboard'),
          visible: true,
          isActive: activeTab === 'dashboard',
        },
        {
          id: 'nav-events',
          title: t('cults_events'),
          desc: 'Programme des cultes, agenda et prédications',
          icon: Calendar,
          action: () => goTab('events'),
          visible: canViewEvents,
          isActive: activeTab === 'events',
        },
        {
          id: 'nav-members',
          title: t('members'),
          desc: 'Annuaire, fiches fidèles et nouveaux convertis',
          icon: Users,
          action: () => goTab('members'),
          visible: canViewMembers,
          isActive: activeTab === 'members',
        },
        {
          id: 'nav-contributions',
          title: t('treasury'),
          desc: 'Dîmes, offrandes, dépenses et reçus',
          icon: HandCoins,
          action: () => goTab('contributions'),
          visible: canViewTreasury,
          isActive: activeTab === 'contributions',
        },
        {
          id: 'nav-financial-report',
          title: 'Rapport Financier',
          desc: 'Bilans périodiques, graphiques et états A4',
          icon: TrendingUp,
          action: () => goTab('financial_report'),
          visible: canViewTreasury,
          isActive: activeTab === 'financial_report',
        },
        {
          id: 'nav-assets',
          title: 'Biens & Patrimoine',
          desc: 'Inventaire matériel, immobilier et prêts',
          icon: Landmark,
          action: () => goTab('assets'),
          visible: canViewAssets,
          isActive: activeTab === 'assets',
        },
        {
          id: 'nav-trainings',
          title: t('trainings'),
          desc: 'Écoles bibliques, parcours et certificats',
          icon: GraduationCap,
          action: () => goTab('trainings'),
          visible: canViewTrainings,
          isActive: activeTab === 'trainings',
        },
        {
          id: 'nav-report',
          title: t('weekly_report'),
          desc: 'Synthèse hebdomadaire effectifs et finances',
          icon: FileText,
          action: () => goTab('report'),
          visible: canViewReport,
          isActive: activeTab === 'report',
        },
      ],
    },
    {
      id: 'actions',
      label: 'Actions & Scanners',
      items: [
        {
          id: 'act-qr-scanner',
          title: 'Scanner QR & Absences',
          desc: 'Pointer présences et suivre les absents',
          icon: QrCode,
          action: () => runAction(onOpenQrScanner),
          visible: Boolean(onOpenQrScanner) && canManageAttendance,
        },
        {
          id: 'act-doc-scanner',
          title: 'Scanner Document (IA)',
          desc: 'Numériser CNI, factures, reçus ou fiches',
          icon: ScanLine,
          action: () => runAction(onOpenUniversalDocumentScanner),
          visible: Boolean(onOpenUniversalDocumentScanner) && canScanDocuments,
        },
        {
          id: 'act-whatsapp-hub',
          title: 'WhatsApp Groupes & Diffusion',
          desc: 'Messages groupés par département',
          icon: MessageSquare,
          action: () => runAction(onOpenWhatsAppHub),
          visible: Boolean(onOpenWhatsAppHub) && canViewMembers,
        },
        {
          id: 'act-add-member',
          title: 'Nouveau Membre',
          desc: 'Inscrire un fidèle avec photo et fiche',
          icon: Users,
          action: () => runAction(onQuickAddMember),
          visible: canManageMembers,
        },
        {
          id: 'act-add-contribution',
          title: 'Nouvelle Dîme / Offrande',
          desc: 'Enregistrer une recette et reçu officiel',
          icon: HandCoins,
          action: () => runAction(onQuickAddContribution),
          visible: canManageTreasury,
        },
        {
          id: 'act-add-expense',
          title: 'Nouvelle Dépense',
          desc: 'Saisir une charge ou facture de l’église',
          icon: HandCoins,
          action: () => runAction(onQuickAddExpense),
          visible: Boolean(onQuickAddExpense) && canManageTreasury,
        },
        {
          id: 'act-add-event',
          title: 'Nouveau Culte / Événement',
          desc: 'Planifier un culte, veillée ou conférence',
          icon: Calendar,
          action: () => runAction(onQuickAddEvent),
          visible: isPastor,
        },
        {
          id: 'act-add-training',
          title: 'Nouvelle Formation',
          desc: 'Créer un cursus d’enseignement',
          icon: GraduationCap,
          action: () => runAction(onQuickAddTraining),
          visible: isPastor,
        },
      ],
    },
    {
      id: 'cards',
      label: 'Cartes & Sacrements',
      items: [
        {
          id: 'card-showcase',
          title: 'Galerie des Cartes HD',
          desc: 'Aperçu cartes de membre et baptême',
          icon: Eye,
          action: () => runAction(onOpenCardsShowcase),
          visible: Boolean(onOpenCardsShowcase) && canManageMembers,
        },
        {
          id: 'card-designer',
          title: 'Concepteur de Cartes',
          desc: 'Éditeur Recto/Verso avec QR Code',
          icon: CreditCard,
          action: () => runAction(onOpenCardDesigner),
          visible: Boolean(onOpenCardDesigner) && canManageMembers,
        },
        {
          id: 'card-batch',
          title: 'Impression Planche A4',
          desc: 'Imprimer plusieurs cartes par page',
          icon: Layers,
          action: () => runAction(onOpenBatchCardPrint),
          visible: Boolean(onOpenBatchCardPrint) && canManageMembers,
        },
        {
          id: 'sac-communion',
          title: 'Registre Sainte Cène',
          desc: 'Émargement mensuel des baptisés',
          icon: Wine,
          action: () => runAction(onOpenCommunionTracking),
          visible: Boolean(onOpenCommunionTracking) && canManageMembers,
        },
        {
          id: 'sac-dedication',
          title: 'Présentation d’Enfants',
          desc: 'Registre et certificats de dédicace',
          icon: Baby,
          action: () => runAction(onOpenChildDedication),
          visible: Boolean(onOpenChildDedication) && canManageMembers,
        },
        {
          id: 'sac-demographics',
          title: 'Analyses Démographiques',
          desc: 'Pyramide des âges et taux de baptême',
          icon: BarChart3,
          action: () => runAction(onOpenDemographics),
          visible: Boolean(onOpenDemographics) && canManageMembers,
        },
      ],
    },
    {
      id: 'pastoral',
      label: 'Vie Pastorale & Réseau',
      items: [
        {
          id: 'pas-box',
          title: 'Boîte Pastorale',
          desc: 'Visites, cure d’âme et suivi spirituel',
          icon: HeartHandshake,
          action: () => runAction(onOpenPastoralBox),
          visible: Boolean(onOpenPastoralBox) && (isPastor || Boolean(currentRoleDef.canManagePastoral)),
        },
        {
          id: 'pas-prayer',
          title: 'Prière & Intercession',
          desc: 'Heures de prière, versets et sujets',
          icon: Flame,
          action: () => runAction(onOpenPrayerCalendar),
          visible: Boolean(onOpenPrayerCalendar) && isPastor,
        },
        {
          id: 'pas-alerts',
          title: 'Alertes Pasteur & Visites',
          desc: 'Membres actifs absents et urgences',
          icon: BellRing,
          action: () => runAction(onOpenPastorAlerts),
          visible: Boolean(onOpenPastorAlerts) && isPastor,
          highlight: unreadPastorAlerts > 0 ? `${unreadPastorAlerts}` : undefined,
        },
        {
          id: 'pas-cells',
          title: 'Cellules de Maison',
          desc: 'Groupes de quartier, hôtes et effectifs',
          icon: Home,
          action: () => runAction(onOpenHomeCells),
          visible: Boolean(onOpenHomeCells) && isPastor,
        },
        {
          id: 'pas-churches',
          title: 'Multi-Églises & Paroisses',
          desc: 'Antennes, temples et réseau rattaché',
          icon: Building,
          action: () => runAction(onOpenChurchesModal),
          visible: Boolean(onOpenChurchesModal) && isPastor,
        },
        {
          id: 'pas-notifs',
          title: 'Notifications Appareil',
          desc: 'Rappels et alarmes sur cet appareil',
          icon: BellRing,
          action: () => runAction(onOpenNotificationPermission),
          visible: Boolean(onOpenNotificationPermission),
        },
      ],
    },
    {
      id: 'data',
      label: 'Données & Application',
      items: [
        {
          id: 'dat-import',
          title: 'Importer des Données',
          desc: 'Excel, CSV ou fiches membres',
          icon: Upload,
          action: () => runAction(onOpenUniversalImport),
          visible: Boolean(onOpenUniversalImport) && canUseImportExport,
        },
        {
          id: 'dat-export',
          title: 'Exporter des Données',
          desc: 'Word, PDF officiel, Excel et JSON',
          icon: Download,
          action: () => runAction(onOpenUniversalExport),
          visible: Boolean(onOpenUniversalExport) && canUseImportExport,
        },
        {
          id: 'dat-share',
          title: 'Partager Accès Libre',
          desc: 'Lien public sans compte Google requis',
          icon: Share2,
          action: () => runAction(onOpenShareAccessModal),
          visible: isPastor,
        },
        {
          id: 'dat-install',
          title: 'Installer l’Application',
          desc: 'Android, iOS, Windows, Mac et hors-ligne',
          icon: Smartphone,
          action: () => runAction(onOpenMultiPlatform || onOpenInstallModal),
          visible: true,
        },
      ],
    },
    {
      id: 'admin',
      label: 'Équipe, Sécurité & Paramètres',
      items: [
        {
          id: 'adm-signature',
          title: 'Ma Signature & Tampon',
          desc: 'Signature personnelle et cachet officiel',
          icon: Stamp,
          action: () => runAction(onOpenMySignatureStamp),
          visible: Boolean(onOpenMySignatureStamp),
        },
        {
          id: 'adm-team',
          title: 'Équipe & Synchronisation',
          desc: 'Collaborateurs, rôles et codes d’accès',
          icon: Users,
          action: () => runAction(onOpenChurchTeamSync),
          visible: Boolean(onOpenChurchTeamSync) && isPastor,
        },
        {
          id: 'adm-collab-domain',
          title: 'Domaine Collaborateurs',
          desc: 'Portail de récupération des accès équipe',
          icon: Globe,
          action: () => runAction(onOpenCollaboratorDomain),
          visible: Boolean(onOpenCollaboratorDomain) && isPastor,
        },
        {
          id: 'adm-device-setup',
          title: 'Liaison Appareil',
          desc: 'Associer via Code Église, tél. ou Google',
          icon: Smartphone,
          action: () => runAction(onOpenDeviceSetup),
          visible: Boolean(onOpenDeviceSetup) && isPastor,
        },
        {
          id: 'adm-switch-role',
          title: 'Changer de Profil / Rôle',
          desc: `Profil actif : ${currentRoleDef.title.split('/')[0].trim()}`,
          icon: ShieldCheck,
          action: () => runAction(onOpenLockModal),
          visible: Boolean(onOpenLockModal),
        },
        {
          id: 'adm-lock',
          title: 'Verrouiller l’Application',
          desc: 'Verrouillage immédiat par mot de passe',
          icon: Lock,
          action: () => runAction(onLockApp),
          visible: Boolean(onLockApp),
        },
        {
          id: 'adm-themes',
          title: 'Thèmes & Couleurs par Fonction',
          desc: 'Palettes personnalisées par utilisateur et module',
          icon: Palette,
          action: () => runAction(onOpenThemeCustomizer),
          visible: Boolean(onOpenThemeCustomizer),
        },
        {
          id: 'adm-settings',
          title: 'Paramètres de l’Église',
          desc: 'Identité, logo, devises et sauvegardes',
          icon: Settings,
          action: () => runAction(onOpenSettings),
          visible: isPastor,
        },
        {
          id: 'adm-license',
          title: trialStatus?.hasActiveLicense
            ? 'Licence Officielle Activée'
            : `Licence & Essai (${trialStatus?.daysRemaining ?? 90}j)`,
          desc: 'Gestion d’abonnement et activation',
          icon: Crown,
          action: () => runAction(onOpenTrialModal),
          visible: Boolean(onOpenTrialModal) && isPastor,
        },
        {
          id: 'adm-permissions',
          title: 'Autorisations Appareil',
          desc: 'Caméra QR, microphone et notifications',
          icon: ShieldCheck,
          action: () => runAction(onOpenDevicePermissions),
          visible: Boolean(onOpenDevicePermissions),
        },
        {
          id: 'adm-help',
          title: 'Centre d’Aide & Guide',
          desc: 'Documentation et foire aux questions',
          icon: HelpCircle,
          action: () => runAction(onOpenHelp),
          visible: Boolean(onOpenHelp),
        },
        {
          id: 'adm-presentation',
          title: 'Présentation Officielle',
          desc: 'Démonstration guidée de l’application',
          icon: Presentation,
          action: () => runAction(onOpenPresentation),
          visible: Boolean(onOpenPresentation),
        },
        {
          id: 'adm-updates',
          title: 'Mises à Jour',
          desc: `Version ${getLiveDocumentationVersion()} et nouveautés`,
          icon: Sparkles,
          action: () => runAction(onOpenUpdatesModal),
          visible: Boolean(onOpenUpdatesModal),
        },
        {
          id: 'adm-creator',
          title: 'Espace Concepteur',
          desc: 'Administration globale et licences',
          icon: Crown,
          action: () => runAction(onOpenCreatorAdmin),
          visible: Boolean(onOpenCreatorAdmin) && isPastor,
        },
      ],
    },
  ]
    .map((cat) => ({
      ...cat,
      items: cat.items.filter((item) => item.visible),
    }))
    .filter((cat) => cat.items.length > 0);

  const normalizedSearch = searchTerm.trim().toLowerCase();

  const displayedCategories = liveCategories
    .filter((cat) => normalizedSearch !== '' || selectedCategory === 'all' || cat.id === selectedCategory)
    .map((cat) => ({
      ...cat,
      items: cat.items.filter((item) => {
        if (!normalizedSearch) return true;
        return (
          item.title.toLowerCase().includes(normalizedSearch) ||
          item.desc.toLowerCase().includes(normalizedSearch) ||
          cat.label.toLowerCase().includes(normalizedSearch)
        );
      }),
    }))
    .filter((cat) => cat.items.length > 0);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="features-dropdown-panel"
          role="menu"
          aria-label="Menu des fonctionnalités GES-E-PRO"
          initial={{ opacity: 0, y: -10, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.96 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="origin-top-right fixed inset-x-2 top-[68px] sm:inset-x-auto sm:absolute sm:right-0 sm:top-full sm:mt-2 w-auto sm:w-[740px] max-w-[calc(100vw-1rem)] bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl shadow-[0_24px_60px_-12px_rgba(15,23,42,0.45)] dark:shadow-[0_24px_60px_-12px_rgba(0,0,0,0.9)] border-2 border-slate-300 dark:border-amber-400/55 z-50 overflow-hidden flex flex-col max-h-[82vh] will-change-transform"
        >
      {/* Top Bar of Dropdown: Search + Theme + Language */}
      <div className="p-3 bg-slate-50 dark:bg-slate-950/70 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2 shrink-0">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Rechercher une fonctionnalité..."
            className="w-full pl-9 pr-8 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-amber-500/40"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              aria-label="Effacer la recherche"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Language */}
        <div className="flex items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 shrink-0">
          <Globe className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 mr-1" />
          <select
            aria-label="Langue"
            value={language}
            onChange={(e) => setLanguage(e.target.value as AppLanguage)}
            className="text-xs font-medium bg-transparent text-slate-800 dark:text-slate-200 focus:outline-hidden cursor-pointer"
          >
            {SUPPORTED_LANGUAGES.map((l) => (
              <option
                key={l.code}
                value={l.code}
                className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              >
                {l.flag} {l.code.toUpperCase()}
              </option>
            ))}
          </select>
        </div>

        {/* Theme Customizer Button */}
        {onOpenThemeCustomizer && (
          <button
            type="button"
            onClick={() => runAction(onOpenThemeCustomizer)}
            title="Personnaliser le thème et les couleurs par fonctionnalité"
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:text-amber-600 dark:hover:text-amber-400 text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            <Palette className="w-3.5 h-3.5 text-amber-500" />
            <span className="hidden sm:inline">Thèmes</span>
          </button>
        )}

        {/* Light / Dark Toggle */}
        <button
          type="button"
          onClick={() => {
            ThemeService.toggleTheme();
            setIsDark(ThemeService.isDarkEffective());
          }}
          title="Changer le thème clair / sombre"
          className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:text-amber-600 dark:hover:text-amber-400 text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
        >
          {isDark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
          <span className="hidden sm:inline">{isDark ? 'Clair' : 'Sombre'}</span>
        </button>

        {/* Close */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer le menu"
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Body: Sidebar Categories (sm+) / Horizontal Categories (mobile) + Clean List */}
      <div className="flex flex-col sm:flex-row min-h-0 flex-1 overflow-hidden">
        {/* Category Rail */}
        <aside className="sm:w-52 border-b sm:border-b-0 sm:border-r border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 p-2 flex sm:flex-col gap-1 overflow-x-auto sm:overflow-y-auto shrink-0">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('all');
              setSearchTerm('');
            }}
            className={`text-left px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center justify-between ${
              selectedCategory === 'all' && !normalizedSearch
                ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
            }`}
          >
            <span>Toutes les fonctions</span>
          </button>

          {liveCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setSelectedCategory(cat.id);
                setSearchTerm('');
              }}
              className={`text-left px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center justify-between gap-2 ${
                selectedCategory === cat.id && !normalizedSearch
                  ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 font-semibold'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
              }`}
            >
              <span className="truncate">{cat.label}</span>
              <span className="text-[10px] opacity-70 tabular-nums">{cat.items.length}</span>
            </button>
          ))}
        </aside>

        {/* Scrollable Feature List */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-5 min-h-0">
          {displayedCategories.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Aucune fonctionnalité trouvée pour « {searchTerm} ».
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setSelectedCategory('all');
                }}
                className="text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
              >
                Tout afficher
              </button>
            </div>
          ) : (
            displayedCategories.map((cat) => (
              <div key={cat.id} className="space-y-1.5">
                <div className="flex items-center justify-between pb-1 border-b border-slate-100 dark:border-slate-800">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {cat.label}
                  </h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-1">
                  {cat.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="menuitem"
                        onClick={item.action}
                        className={`group w-full text-left px-2.5 py-2 rounded-xl transition-colors flex items-center gap-2.5 cursor-pointer ${
                          item.isActive
                            ? 'bg-amber-50 dark:bg-amber-500/15 text-amber-900 dark:text-amber-300'
                            : 'hover:bg-slate-100 dark:hover:bg-slate-800/80 text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                            item.isActive
                              ? 'bg-amber-500 text-slate-950'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 group-hover:text-amber-600 dark:group-hover:text-amber-400'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold truncate">{item.title}</span>
                            {item.isActive && <Check className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />}
                            {item.highlight && (
                              <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400 tabular-nums shrink-0">
                                {item.highlight}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {item.desc}
                          </p>
                        </div>

                        <ChevronRight className="w-3.5 h-3.5 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Footer: Active Role & Quick Switch */}
      <div className="px-3.5 py-2.5 bg-slate-50 dark:bg-slate-950/70 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="truncate">
            Profil : <strong className="text-slate-900 dark:text-slate-200">{currentRoleDef.title.split('/')[0].trim()}</strong>
          </span>
          {activeRole !== 'pasteur' && isPastor && onQuickSwitchRole && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onQuickSwitchRole('pasteur');
              }}
              className="text-amber-600 dark:text-amber-400 font-semibold hover:underline cursor-pointer whitespace-nowrap"
            >
              Revenir en mode Pasteur
            </button>
          )}
        </div>

        {onOpenLockModal && (
          <button
            type="button"
            onClick={() => runAction(onOpenLockModal)}
            className="text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-amber-600 dark:hover:text-amber-400 flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Changer / Verrouiller</span>
          </button>
        )}
      </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
