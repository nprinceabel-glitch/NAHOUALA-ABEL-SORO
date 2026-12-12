import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { 
  X, 
  Search, 
  Sparkles, 
  Calendar, 
  Users, 
  HandCoins, 
  GraduationCap, 
  Plus, 
  Flame, 
  BellRing, 
  Home, 
  Building, 
  Upload, 
  Download, 
  Share2, 
  Smartphone, 
  Lock, 
  Crown, 
  HelpCircle, 
  Settings, 
  ShieldCheck, 
  Globe,
  Sun,
  Moon,
  ExternalLink,
  ChevronRight,
  FolderOpen,
  CreditCard,
  IdCard,
  Eye,
  Layers,
  Wine,
  Baby,
  BarChart3,
  Radio,
  HeartHandshake,
  QrCode,
  Landmark,
  ScanLine,
  Stamp,
  MessageSquare
} from 'lucide-react';
import { UserRole } from '../types';
import { ROLE_DEFINITIONS, SecurityService } from '../lib/permissions';
import { useTranslation, SUPPORTED_LANGUAGES, AppLanguage } from '../lib/i18n';
import { ThemeService } from '../services/themeService';
import { getLiveDocumentationVersion } from '../data/appDocumentationRegistry';

interface UnifiedToolsModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeRole?: UserRole;
  trialStatus?: { daysRemaining: number; isTrial: boolean; hasActiveLicense: boolean };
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
  onOpenSettings: () => void;
  onNavigateToTab?: (tab: 'dashboard' | 'members' | 'contributions' | 'assets' | 'trainings' | 'events' | 'report') => void;
}

export const UnifiedToolsModal: React.FC<UnifiedToolsModalProps> = ({
  isOpen,
  onClose,
  activeRole = 'pasteur' as UserRole,
  trialStatus,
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
  onOpenSettings,
  onNavigateToTab,
}) => {
  const { t, language, setLanguage } = useTranslation();
  const [searchTerm, setSearchTerm] = useState('');
  const currentRoleDef = ROLE_DEFINITIONS[activeRole] || ROLE_DEFINITIONS.pasteur;
  const isPastor = SecurityService.isPastorRole(activeRole);
  const canManageMembers = isPastor || Boolean(currentRoleDef.canManageMembers);
  const canViewMembers = isPastor || Boolean(currentRoleDef.canViewMembersDirectory || currentRoleDef.canManageMembers);
  const canManageTreasury = isPastor || Boolean(currentRoleDef.canManageTreasury);
  const canViewTreasury = isPastor || Boolean(currentRoleDef.canViewTreasury || currentRoleDef.canManageTreasury);
  const canManageAttendance = isPastor || Boolean(currentRoleDef.canManageAttendance);
  const canViewReport = isPastor || Boolean(currentRoleDef.canViewWeeklyReport || currentRoleDef.canManageAttendance);
  const canManageAssets = isPastor || Boolean(currentRoleDef.canManageAssets);
  const canViewAssets = isPastor || Boolean(currentRoleDef.canViewAssets || currentRoleDef.canManageAssets);
  const canViewEvents = isPastor || Boolean(currentRoleDef.canViewEvents || currentRoleDef.canManageEvents);
  const canViewTrainings = isPastor || Boolean(currentRoleDef.canViewTrainings || currentRoleDef.canManageTrainings);
  const canScanDocuments = isPastor || canManageMembers || canManageTreasury || canManageAssets;
  const canUseImportExport = isPastor || canManageMembers || canManageTreasury;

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

  if (!isOpen) return null;

  const handleAction = (callback?: () => void) => {
    if (callback) {
      onClose();
      callback();
    }
  };

  const sections = [
    {
      id: 'actions',
      title: 'Actions & Enregistrements Rapides',
      color: 'text-amber-700 dark:text-amber-400',
      badgeBg: 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300',
      items: [
        {
          id: 'add-event',
          title: 'Nouveau Culte ou Événement',
          desc: 'Programmer un culte, veillée, conférence ou répétition',
          icon: Calendar,
          iconColor: 'text-amber-600 bg-amber-50 dark:bg-amber-950/50',
          action: () => handleAction(onQuickAddEvent),
          badge: 'Culte',
          visible: isPastor,
        },
        {
          id: 'qr-attendance-scanner',
          title: 'Scanner QR, Absences & Service Communication',
          desc: 'Pointer présences/absences, renseigner les motifs d\'absence (Malade, Deuil, Voyage, Occupation...) et programmer appels ou visites',
          icon: QrCode,
          iconColor: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50',
          action: () => handleAction(onOpenQrScanner),
          badge: 'Scanner & Comm.',
          visible: Boolean(onOpenQrScanner) && canManageAttendance,
        },
        {
          id: 'whatsapp-groups-hub',
          title: 'WhatsApp Groupes & Diffusion Départements',
          desc: 'Envoyer un message WhatsApp groupé par département ou à tous les membres, créer des groupes et intégrer vos groupes existants',
          icon: MessageSquare,
          iconColor: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50',
          action: () => handleAction(onOpenWhatsAppHub),
          badge: 'WhatsApp',
          visible: Boolean(onOpenWhatsAppHub) && canViewMembers,
        },
        {
          id: 'universal-doc-scanner',
          title: 'Scanner Tout Document (IA)',
          desc: 'Numériser CNI, fiches, reçus, factures, dons, biens ou PDF et remplir automatiquement le domaine concerné (avec sauvegarde optionnelle)',
          icon: ScanLine,
          iconColor: 'text-amber-600 bg-amber-50 dark:bg-amber-950/50',
          action: () => handleAction(onOpenUniversalDocumentScanner),
          badge: 'IA Multi-Domaines',
          visible: Boolean(onOpenUniversalDocumentScanner) && canScanDocuments,
        },
        {
          id: 'add-member',
          title: 'Inscrire un Nouveau Membre',
          desc: 'Fiche complète, coordonnées, photo, pièce d\'identité recto/verso',
          icon: Users,
          iconColor: 'text-blue-600 bg-blue-50 dark:bg-blue-950/50',
          action: () => handleAction(onQuickAddMember),
          badge: 'Fidèle',
          visible: canManageMembers,
        },
        {
          id: 'card-designer',
          title: 'Concevoir Cartes de Membre & Baptême',
          desc: 'Éditeur visuel : Cartes de membres avec QR Code et certificats de baptême par immersion',
          icon: CreditCard,
          iconColor: 'text-amber-600 bg-amber-50 dark:bg-amber-950/50',
          action: () => handleAction(onOpenCardDesigner),
          badge: 'Concepteur',
          visible: Boolean(onOpenCardDesigner) && canManageMembers,
        },
        {
          id: 'add-contribution',
          title: 'Enregistrer une Dîme / Don / Offrande',
          desc: 'Entrée de trésorerie avec reçu officiel imprimable',
          icon: HandCoins,
          iconColor: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50',
          action: () => handleAction(onQuickAddContribution),
          badge: 'Recette',
          visible: canManageTreasury,
        },
        {
          id: 'add-expense',
          title: 'Enregistrer une Dépense',
          desc: 'Charge de l\'église, factures, loyer, logistique pastorale',
          icon: HandCoins,
          iconColor: 'text-rose-600 bg-rose-50 dark:bg-rose-950/50',
          action: () => handleAction(onQuickAddExpense),
          badge: 'Dépense',
          visible: Boolean(onQuickAddExpense) && canManageTreasury,
        },
        {
          id: 'add-training',
          title: 'Nouveau Programme de Formation',
          desc: 'Cursus d\'affermissement, discipulat ou école biblique',
          icon: GraduationCap,
          iconColor: 'text-purple-600 bg-purple-50 dark:bg-purple-950/50',
          action: () => handleAction(onQuickAddTraining),
          badge: 'Cours',
          visible: isPastor,
        },
        {
          id: 'church-assets',
          title: canManageAssets ? 'Patrimoine & Biens de l\'Église' : 'Patrimoine & Biens (Lecture seule)',
          desc: 'Inventaire matériel & immobilier, achats sur fonds de l\'église, dons en nature, prêts, maintenance & étiquettes QR',
          icon: Landmark,
          iconColor: 'text-amber-700 bg-amber-50 dark:bg-amber-950/50',
          action: () => handleAction(() => onNavigateToTab?.('assets')),
          badge: canManageAssets ? 'Patrimoine' : 'Lecture seule',
          visible: Boolean(onNavigateToTab) && canViewAssets,
        },
        {
          id: 'view-members-dir',
          title: 'Annuaire des Membres (Lecture seule)',
          desc: 'Consulter la liste et les fiches non confidentielles des membres sans modification',
          icon: Users,
          iconColor: 'text-blue-600 bg-blue-50 dark:bg-blue-950/50',
          action: () => handleAction(() => onNavigateToTab?.('members')),
          badge: 'Lecture seule',
          visible: Boolean(onNavigateToTab) && !canManageMembers && canViewMembers,
        },
        {
          id: 'view-events-cal',
          title: 'Cultes & Événements (Lecture seule)',
          desc: 'Consulter le programme des cultes, imprimer le bulletin et exporter l\'agenda',
          icon: Calendar,
          iconColor: 'text-amber-600 bg-amber-50 dark:bg-amber-950/50',
          action: () => handleAction(() => onNavigateToTab?.('events')),
          badge: 'Lecture seule',
          visible: Boolean(onNavigateToTab) && !currentRoleDef.canManageEvents && canViewEvents,
        },
        {
          id: 'view-treasury-ro',
          title: 'Trésorerie & Bilans (Lecture seule)',
          desc: 'Consulter les dîmes, dépenses, grand livre, reçus et états financiers sans modification',
          icon: HandCoins,
          iconColor: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50',
          action: () => handleAction(() => onNavigateToTab?.('contributions')),
          badge: 'Lecture seule',
          visible: Boolean(onNavigateToTab) && !canManageTreasury && canViewTreasury,
        },
        {
          id: 'view-trainings-ro',
          title: 'Formations & Diplômes (Lecture seule)',
          desc: 'Consulter les programmes, cours, relevés et attestations sans modification',
          icon: GraduationCap,
          iconColor: 'text-purple-600 bg-purple-50 dark:bg-purple-950/50',
          action: () => handleAction(() => onNavigateToTab?.('trainings')),
          badge: 'Lecture seule',
          visible: Boolean(onNavigateToTab) && !currentRoleDef.canManageTrainings && canViewTrainings,
        },
        {
          id: 'view-report-ro',
          title: 'Rapport Hebdomadaire (Lecture seule)',
          desc: 'Consulter la synthèse hebdomadaire des cultes, effectifs et finances',
          icon: BarChart3,
          iconColor: 'text-purple-600 bg-purple-50 dark:bg-purple-950/50',
          action: () => handleAction(() => onNavigateToTab?.('report')),
          badge: 'Lecture seule',
          visible: Boolean(onNavigateToTab) && !canManageAttendance && canViewReport,
        },
      ],
    },
    {
      id: 'cards_and_sacraments',
      title: 'Cartes, Baptêmes & Sacrements',
      color: 'text-amber-700 dark:text-amber-400',
      badgeBg: 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300',
      items: [
        {
          id: 'cards-showcase',
          title: 'Visuel & Galerie des Cartes de Membre & Baptême',
          desc: 'Aperçu haute fidélité des cartes, certificats, 6 thèmes d\'élite et maquettes HD',
          icon: Eye,
          iconColor: 'text-amber-600 bg-amber-50 dark:bg-amber-950/50',
          action: () => handleAction(onOpenCardsShowcase),
          badge: 'Galerie HD',
          visible: Boolean(onOpenCardsShowcase) && canManageMembers,
        },
        {
          id: 'card-designer-tool',
          title: 'Concepteur Avancé de Cartes & Certificats',
          desc: 'Édition Recto/Verso avec QR Code et grille Sainte Cène (12 mois, 6 mois, personnalisé)',
          icon: CreditCard,
          iconColor: 'text-amber-600 bg-amber-50 dark:bg-amber-950/50',
          action: () => handleAction(onOpenCardDesigner),
          badge: 'Concepteur',
          visible: Boolean(onOpenCardDesigner) && canManageMembers,
        },
        {
          id: 'batch-card-print',
          title: 'Impression Groupée de Cartes (Planche A4)',
          desc: 'Imprimer plusieurs cartes de membre ou de baptême par page A4 avec repères massicotables',
          icon: Layers,
          iconColor: 'text-blue-600 bg-blue-50 dark:bg-blue-950/50',
          action: () => handleAction(onOpenBatchCardPrint),
          badge: 'Planche A4',
          visible: Boolean(onOpenBatchCardPrint) && canManageMembers,
        },
        {
          id: 'communion-tracking',
          title: 'Registre & Émargement Sainte Cène',
          desc: 'Suivi numérique mensuel des baptisés participant à la Sainte Cène avec calcul du taux de participation',
          icon: Wine,
          iconColor: 'text-rose-600 bg-rose-50 dark:bg-rose-950/50',
          action: () => handleAction(onOpenCommunionTracking),
          badge: 'Sainte Cène',
          visible: Boolean(onOpenCommunionTracking) && canManageMembers,
        },
        {
          id: 'child-dedication',
          title: 'Présentation & Dédicace d\'Enfants',
          desc: 'Registre des bébés et enfants présentés au Seigneur avec certificats officiels imprimables',
          icon: Baby,
          iconColor: 'text-pink-600 bg-pink-50 dark:bg-pink-950/50',
          action: () => handleAction(onOpenChildDedication),
          badge: 'Dédicace',
          visible: Boolean(onOpenChildDedication) && canManageMembers,
        },
        {
          id: 'demographics',
          title: 'Pyramide des Âges & Analyses Démographiques',
          desc: 'Distribution par tranche d\'âge, ratio hommes/femmes, taux de baptême et départements',
          icon: BarChart3,
          iconColor: 'text-teal-600 bg-teal-50 dark:bg-teal-950/50',
          action: () => handleAction(onOpenDemographics),
          badge: 'Démographie',
          visible: Boolean(onOpenDemographics) && canManageMembers,
        },
      ],
    },
    {
      id: 'spiritual',
      title: 'Prière, Intercession & Vie Pastorale',
      color: 'text-orange-700 dark:text-orange-400',
      badgeBg: 'bg-orange-100 text-orange-900 border-orange-300 dark:bg-orange-950/60 dark:text-orange-300',
      items: [
        {
          id: 'pastoral-box',
          title: 'Boîte Pastorale & Ministère Sacerdotal',
          desc: 'Agenda des visites, fiches de cure d\'âme, calendrier d\'intercession et suivi spirituel',
          icon: HeartHandshake,
          iconColor: 'text-amber-600 bg-amber-50 dark:bg-amber-950/50',
          action: () => handleAction(onOpenPastoralBox),
          badge: 'Essentiel Pasteur',
          visible: Boolean(onOpenPastoralBox) && isPastor,
        },
        {
          id: 'prayer-calendar',
          title: 'Heures de Prière & Intercession',
          desc: 'Heures sacrées de prière, versets et sujets d\'intercession',
          icon: Flame,
          iconColor: 'text-amber-500 bg-amber-50 dark:bg-amber-950/50',
          action: () => handleAction(onOpenPrayerCalendar),
          badge: 'Prière',
          visible: Boolean(onOpenPrayerCalendar) && isPastor,
        },
        {
          id: 'pastor-absence-alerts',
          title: 'Alertes Pasteur (Membres Actifs Absents & Urgences)',
          desc: 'Suivi instantané des membres actifs absents et programme automatique des visites urgentes',
          icon: BellRing,
          iconColor: 'text-rose-600 bg-rose-50 dark:bg-rose-950/50',
          action: () => handleAction(onOpenPastorAlerts),
          badge: 'Urgences',
          visible: Boolean(onOpenPastorAlerts) && isPastor,
        },
        {
          id: 'pastoral-alerts',
          title: 'Permissions Notifications Appareil',
          desc: 'Notifications de rappels sur PC et smartphone',
          icon: BellRing,
          iconColor: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50',
          action: () => handleAction(onOpenNotificationPermission),
          badge: 'Notifications',
          visible: Boolean(onOpenNotificationPermission),
        },
        {
          id: 'home-cells',
          title: 'Cellules de Maison & Quartiers',
          desc: 'Groupes de prière de maison, animateurs et effectifs',
          icon: Home,
          iconColor: 'text-amber-600 bg-amber-50 dark:bg-amber-950/50',
          action: () => handleAction(onOpenHomeCells),
          badge: 'Cellules',
          visible: Boolean(onOpenHomeCells) && isPastor,
        },
        {
          id: 'multi-churches',
          title: 'Gestion Multi-Églises & Paroisses',
          desc: 'Gestion des antennes, temples rattachés et réseaux d\'églises',
          icon: Building,
          iconColor: 'text-sky-600 bg-sky-50 dark:bg-sky-950/50',
          action: () => handleAction(onOpenChurchesModal),
          badge: 'Paroisses',
          visible: Boolean(onOpenChurchesModal) && isPastor,
        },
      ],
    },
    {
      id: 'data',
      title: 'Données, Import / Export & Mobilité',
      color: 'text-indigo-700 dark:text-indigo-400',
      badgeBg: 'bg-indigo-100 text-indigo-900 border-indigo-300 dark:bg-indigo-950/60 dark:text-indigo-300',
      items: [
        {
          id: 'universal-import',
          title: 'Importer des Données (Universel)',
          desc: 'Excel, CSV, fiches membres ou écritures autorisées',
          icon: Upload,
          iconColor: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/50',
          action: () => handleAction(onOpenUniversalImport),
          badge: 'Import',
          visible: Boolean(onOpenUniversalImport) && canUseImportExport,
        },
        {
          id: 'universal-export',
          title: 'Exporter des Données (Universel)',
          desc: 'Export Word, PDF officiel, Excel/CSV et sauvegardes JSON',
          icon: Download,
          iconColor: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50',
          action: () => handleAction(onOpenUniversalExport),
          badge: 'Export',
          visible: Boolean(onOpenUniversalExport) && canUseImportExport,
        },
        {
          id: 'share-access',
          title: 'Partager l\'Accès Libre (Sans Google)',
          desc: 'Lien direct accessible sur tous les téléphones et tablettes',
          icon: Share2,
          iconColor: 'text-teal-600 bg-teal-50 dark:bg-teal-950/50',
          action: () => handleAction(onOpenShareAccessModal),
          badge: 'Lien Libre',
          visible: isPastor,
        },
        {
          id: 'install-app',
          title: 'Télécharger / Installer l\'Application',
          desc: 'Android (Play Store / APK), iPhone (App Store / PWA), Windows, Mac',
          icon: Smartphone,
          iconColor: 'text-amber-600 bg-amber-50 dark:bg-amber-950/50',
          action: () => handleAction(onOpenMultiPlatform || onOpenInstallModal),
          badge: 'Multiplateforme',
          visible: true,
        },
      ],
    },
    {
      id: 'security',
      title: 'Sécurité, Profils & Licence',
      color: 'text-emerald-700 dark:text-emerald-400',
      badgeBg: 'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300',
      items: [
        {
          id: 'my-signature-stamp',
          title: 'Ma Signature & Mon Tampon Numérique',
          desc: 'Enregistrer ma signature et générer mon tampon standard apposé automatiquement sur mes documents',
          icon: Stamp,
          iconColor: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/50',
          action: () => handleAction(onOpenMySignatureStamp),
          badge: currentRoleDef.badge,
          visible: Boolean(onOpenMySignatureStamp),
        },
        {
          id: 'church-team-sync',
          title: 'Équipe & Collaborateurs de l\'Église',
          desc: 'Générer les mots de passe des collaborateurs, règles de partage et réception automatique des saisies',
          icon: Users,
          iconColor: 'text-amber-600 bg-amber-50 dark:bg-amber-950/50',
          action: () => handleAction(onOpenChurchTeamSync),
          badge: 'Équipe & Sync',
          visible: Boolean(onOpenChurchTeamSync) && isPastor,
        },
        {
          id: 'collaborator-domain',
          title: 'Domaine Collaborateurs (Mots de Passe)',
          desc: 'Portail dédié pour que chaque collaborateur du pasteur reçoive son mot de passe attribué',
          icon: Globe,
          iconColor: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50',
          action: () => handleAction(onOpenCollaboratorDomain),
          badge: 'Portail Équipe',
          visible: Boolean(onOpenCollaboratorDomain) && isPastor,
        },
        {
          id: 'device-church-setup',
          title: 'Liaison Appareil (Code Église / Google)',
          desc: 'Associer cet appareil installé par Code Église, Numéro officiel ou Compte Google',
          icon: Smartphone,
          iconColor: 'text-sky-600 bg-sky-50 dark:bg-sky-950/50',
          action: () => handleAction(onOpenDeviceSetup),
          badge: 'Appareil',
          visible: Boolean(onOpenDeviceSetup) && isPastor,
        },
        {
          id: 'switch-role',
          title: 'Changer de Profil ou de Rôle',
          desc: `Profil actuel: ${currentRoleDef.title} (${currentRoleDef.badge})`,
          icon: ShieldCheck,
          iconColor: 'text-amber-600 bg-amber-50 dark:bg-amber-950/50',
          action: () => handleAction(onOpenLockModal),
          badge: 'Profils',
          visible: Boolean(onOpenLockModal),
        },
        {
          id: 'lock-app',
          title: 'Verrouiller l\'Accès Immédiatement',
          desc: 'Exige le mot de passe ou code PIN pour réaccéder',
          icon: Lock,
          iconColor: 'text-rose-600 bg-rose-50 dark:bg-rose-950/50',
          action: () => handleAction(onLockApp),
          badge: 'Sécurité',
          visible: Boolean(onLockApp),
        },
        {
          id: 'trial-license',
          title: trialStatus?.hasActiveLicense ? 'Licence Officielle Activée' : `Licence & Période d'Essai (${trialStatus?.daysRemaining ?? 90}j)`,
          desc: 'Essai 3 mois gratuit puis 35€ paiement unique à vie',
          icon: Crown,
          iconColor: 'text-amber-500 bg-amber-50 dark:bg-amber-950/50',
          action: () => handleAction(onOpenTrialModal),
          badge: '35€ Unique',
          visible: Boolean(onOpenTrialModal) && isPastor,
        },
      ],
    },
    {
      id: 'support',
      title: 'Assistance, Démo, Paramètres & Auteur',
      color: 'text-slate-700 dark:text-slate-300',
      badgeBg: 'bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-200',
      items: [
        {
          id: 'app-settings',
          title: 'Paramètres Généraux de l\'Église',
          desc: 'Identité, récépissé d\'agrément, signatures, logo et sauvegardes',
          icon: Settings,
          iconColor: 'text-slate-700 bg-slate-100 dark:bg-slate-800 dark:text-slate-200',
          action: () => handleAction(onOpenSettings),
          badge: 'Configuration',
          visible: isPastor,
        },
        {
          id: 'device-permissions',
          title: 'Autorisations Appareil (Caméra, Micro)',
          desc: 'Guide pas-à-pas pour autoriser le microphone, la caméra QR et les notifications',
          icon: ShieldCheck,
          iconColor: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50',
          action: () => handleAction(onOpenDevicePermissions),
          badge: 'Caméra & Micro',
          visible: Boolean(onOpenDevicePermissions),
        },
        {
          id: 'help-center',
          title: 'Aide',
          desc: 'Guide d\'utilisation, nouveautés des versions, FAQ et présentation officielle',
          icon: HelpCircle,
          iconColor: 'text-blue-600 bg-blue-50 dark:bg-blue-950/50',
          action: () => handleAction(onOpenHelp),
          badge: 'Aide & Docs',
          visible: Boolean(onOpenHelp),
        },
        {
          id: 'updates-notification',
          title: 'Mises à Jour & Nouveautés',
          desc: 'Vérifier la dernière version et les fonctionnalités récentes',
          icon: Sparkles,
          iconColor: 'text-amber-600 bg-amber-50 dark:bg-amber-950/50',
          action: () => handleAction(onOpenUpdatesModal),
          badge: `Version ${getLiveDocumentationVersion()}`,
          visible: Boolean(onOpenUpdatesModal),
        },
        {
          id: 'creator-portal',
          title: 'Espace Concepteur Prince Abel',
          desc: 'Orange Money (+225 07 47 15 82 45) & activation de licence',
          icon: Crown,
          iconColor: 'text-amber-500 bg-amber-50 dark:bg-amber-950/50',
          action: () => handleAction(onOpenCreatorAdmin),
          badge: 'Auteur',
          visible: Boolean(onOpenCreatorAdmin) && isPastor,
        },
      ],
    },
  ];

  const filteredSections = sections.map((sec) => ({
    ...sec,
    items: sec.items.filter((item) => {
      if (!item.visible) return false;
      if (!searchTerm.trim()) return true;
      const term = searchTerm.toLowerCase();
      return (
        item.title.toLowerCase().includes(term) ||
        item.desc.toLowerCase().includes(term) ||
        item.badge?.toLowerCase().includes(term)
      );
    }),
  })).filter((sec) => sec.items.length > 0);

  return createPortal(
    <div 
      className="fixed inset-0 z-[70] overflow-y-auto bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div 
        className="relative bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-4xl overflow-hidden my-auto flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 sm:p-6 bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 flex items-center justify-center shadow-lg shadow-amber-500/20 font-bold shrink-0">
              <Sparkles className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-white font-serif">
                  Menu Outils & Toutes les Fonctionnalités
                </h2>
                <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-bold">
                  Point Central
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Tous les boutons du haut de l'application réunis et organisés en un seul endroit
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            title="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Toolbar (Search + Language + Theme) */}
        <div className="p-3 sm:p-4 bg-slate-50 dark:bg-slate-950/50 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Rechercher un outil, une action, un export, une fonction..."
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs"
              >
                ✕
              </button>
            )}
          </div>

          {/* Quick Shortcuts: Language & Theme */}
          <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
            {/* Language Selector */}
            <div className="flex items-center bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-1">
              <Globe className="w-3.5 h-3.5 text-amber-500 ml-1.5 mr-1" />
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as AppLanguage)}
                className="text-xs font-bold bg-transparent text-slate-700 dark:text-slate-200 pr-2 py-0.5 focus:outline-hidden cursor-pointer"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                    {l.flag} {l.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={() => {
                ThemeService.toggleTheme();
              }}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:text-amber-500 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Basculer Mode Clair / Sombre"
            >
              {ThemeService.isDarkEffective() ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  <span className="text-[11px]">Mode Clair</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-slate-600" />
                  <span className="text-[11px]">Mode Sombre</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-6 overflow-y-auto min-h-0 flex-1 space-y-6">
          {filteredSections.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <Search className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                Aucun outil ne correspond à « {searchTerm} »
              </p>
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="text-xs text-amber-600 hover:underline font-bold"
              >
                Réinitialiser la recherche
              </button>
            </div>
          ) : (
            filteredSections.map((sec) => (
              <div key={sec.id} className="space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                  <h3 className={`text-xs font-black uppercase tracking-wider ${sec.color}`}>
                    {sec.title}
                  </h3>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${sec.badgeBg}`}>
                    {sec.items.length} outils
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {sec.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={item.action}
                        className="group text-left p-3.5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/60 hover:bg-amber-50/50 dark:hover:bg-slate-800/80 hover:border-amber-400 dark:hover:border-amber-500/50 transition-all shadow-2xs hover:shadow-md cursor-pointer flex flex-col justify-between gap-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${item.iconColor} group-hover:scale-105 transition-transform`}>
                            <Icon className="w-5 h-5" />
                          </div>
                          {item.badge && (
                            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
                              {item.badge}
                            </span>
                          )}
                        </div>

                        <div>
                          <div className="font-bold text-slate-900 dark:text-white text-xs group-hover:text-amber-700 dark:group-hover:text-amber-400 flex items-center justify-between">
                            <span>{item.title}</span>
                            <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug line-clamp-2">
                            {item.desc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 dark:bg-slate-950/70 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>Rôle connecté : <strong>{currentRoleDef.title}</strong></span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs cursor-pointer transition-colors"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
