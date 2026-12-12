import React from 'react';
import { Member, Contribution, ChurchExpense, TrainingProgram, ChurchConfig, ChurchEvent, ChurchAsset, UserRole } from '../types';
import { formatCurrency, formatDate, getStatusBadge } from '../lib/formatters';
import { computeAgeGroupsSummary } from '../lib/ageGroups';
import { DashboardAnalyticsChart } from './DashboardAnalyticsChart';
import { ROLE_DEFINITIONS, SecurityService } from '../lib/permissions';
import { 
  Users, 
  HandCoins, 
  GraduationCap, 
  TrendingUp, 
  TrendingDown,
  Droplets, 
  UserCheck, 
  Calendar, 
  ArrowRight,
  Receipt,
  Award,
  Sparkles,
  BookOpen,
  Smartphone,
  Download,
  Cross,
  Clock,
  Radio,
  MapPin,
  Flame,
  FileText,
  HelpCircle,
  Mic,
  RefreshCw,
  BellRing,
  ShieldCheck,
  CheckCheck,
  HeartHandshake,
  QrCode,
  Landmark,
  ScanLine,
  Lock
} from 'lucide-react';
import { useTranslation } from '../lib/i18n';
import { ChurchTeamSync } from '../services/churchTeamSyncService';
import { cloudSyncService } from '../services/cloudSyncService';
import { TeamActivityRecord } from '../types';

interface DashboardProps {
  members: Member[];
  contributions: Contribution[];
  expenses?: ChurchExpense[];
  trainings: TrainingProgram[];
  events: ChurchEvent[];
  assets?: ChurchAsset[];
  config: ChurchConfig;
  activeRole?: UserRole;
  onNavigateToMembers: () => void;
  onNavigateToContributions: () => void;
  onNavigateToAssets?: () => void;
  onNavigateToTrainings: () => void;
  onNavigateToEvents: () => void;
  onNavigateToReport?: () => void;
  onSelectMember: (member: Member) => void;
  onViewReceipt: (contribution: Contribution) => void;
  onOpenInstallModal?: () => void;
  onOpenSettings?: () => void;
  onAddExpense?: () => void;
  onOpenHelp?: () => void;
  onOpenPresentation?: () => void;
  onOpenPrayerCalendar?: () => void;
  onOpenChurchTeamSync?: () => void;
  onOpenPastoralBox?: () => void;
  onOpenQrScanner?: () => void;
  onOpenUniversalDocumentScanner?: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  members,
  contributions,
  expenses = [],
  trainings,
  events = [],
  assets = [],
  config,
  activeRole = 'pasteur' as UserRole,
  onNavigateToMembers,
  onNavigateToContributions,
  onNavigateToAssets,
  onNavigateToTrainings,
  onNavigateToEvents,
  onNavigateToReport,
  onSelectMember,
  onViewReceipt,
  onOpenInstallModal,
  onOpenSettings,
  onAddExpense,
  onOpenHelp,
  onOpenPresentation,
  onOpenPrayerCalendar,
  onOpenChurchTeamSync,
  onOpenPastoralBox,
  onOpenQrScanner,
  onOpenUniversalDocumentScanner,
}) => {
  const { t } = useTranslation();

  const isPastor = SecurityService.isPastorRole(activeRole);
  const perms = ROLE_DEFINITIONS[activeRole] || ROLE_DEFINITIONS.pasteur;
  const canViewMembers = isPastor || Boolean(perms.canViewMembersDirectory || perms.canManageMembers);
  const canViewTreasury = isPastor || Boolean(perms.canViewTreasury || perms.canManageTreasury);
  const canViewAssets = isPastor || Boolean(perms.canViewAssets || perms.canManageAssets);
  const canViewReport = isPastor || Boolean(perms.canViewWeeklyReport || perms.canManageAttendance);
  const canManageAttendance = isPastor || Boolean(perms.canManageAttendance);
  const canViewTrainings = isPastor || Boolean(perms.canViewTrainings || perms.canManageTrainings);
  const canViewEvents = isPastor || Boolean(perms.canViewEvents || perms.canManageEvents);
  const canScanDocs = isPastor || Boolean(perms.canManageMembers || perms.canManageTreasury || perms.canManageAssets);

  // Real-time team activities state received from collaborators
  const [teamActivities, setTeamActivities] = React.useState<TeamActivityRecord[]>(() => 
    ChurchTeamSync.getActivityLog().slice(0, 5)
  );
  const [syncState, setSyncState] = React.useState(() => cloudSyncService.getStatus());
  const [isRefreshingSync, setIsRefreshingSync] = React.useState(false);

  React.useEffect(() => {
    const handleUpdate = () => {
      setTeamActivities(ChurchTeamSync.getActivityLog().slice(0, 5));
      setSyncState(cloudSyncService.getStatus());
    };
    const handleStatus = (e: any) => {
      if (e?.detail) setSyncState(e.detail);
    };

    window.addEventListener('ges-team-activity-updated', handleUpdate);
    window.addEventListener('ges-church-data-synced', handleUpdate);
    window.addEventListener('ges-cloud-sync-status', handleStatus);

    return () => {
      window.removeEventListener('ges-team-activity-updated', handleUpdate);
      window.removeEventListener('ges-church-data-synced', handleUpdate);
      window.removeEventListener('ges-cloud-sync-status', handleStatus);
    };
  }, []);

  const handleForceSync = async () => {
    setIsRefreshingSync(true);
    await cloudSyncService.pullServerState();
    setTeamActivities(ChurchTeamSync.getActivityLog().slice(0, 5));
    setSyncState(cloudSyncService.getStatus());
    setTimeout(() => setIsRefreshingSync(false), 700);
  };
  // Stats calculations
  const totalMembers = members.length;
  const activeMembers = members.filter((m) => m.status === 'actif' || m.status === 'ancien').length;
  const baptizedMembers = members.filter((m) => m.isBaptized).length;
  const newConverts = members.filter((m) => m.status === 'nouveau').length;

  const totalContributionsAmount = contributions.reduce((sum, c) => sum + c.amount, 0);
  const totalExpensesAmount = expenses.reduce((sum, e) => sum + e.amount, 0);
  const netBalance = totalContributionsAmount - totalExpensesAmount;

  // Contributions by type
  const contribTypesMap = contributions.reduce((acc, c) => {
    acc[c.type] = (acc[c.type] || 0) + c.amount;
    return acc;
  }, {} as Record<string, number>);

  // Training statistics
  const activeTrainings = trainings.filter((t) => t.status === 'en_cours');
  const totalEnrolled = trainings.reduce((acc, t) => acc + t.enrollments.length, 0);
  const totalCertified = trainings.reduce(
    (acc, t) => acc + t.enrollments.filter((e) => e.status === 'certifié').length,
    0
  );

  // Patrimoine & Biens statistics
  const totalAssetsCount = assets.reduce((sum, a) => sum + (a.quantity || 1), 0);
  const ownedAssets = assets.filter(
    (a) =>
      a.acquisitionMode === 'achat_fonds' ||
      a.acquisitionMode === 'don_volontaire' ||
      a.acquisitionMode === 'don_mixte'
  );
  const totalAssetsValuation = ownedAssets.reduce((sum, a) => sum + (a.unitValue || 0) * (a.quantity || 1), 0);
  const churchPurchasedAssetsCount = assets.filter((a) => a.acquisitionMode === 'achat_fonds').length;
  const donatedAssetsCount = assets.filter((a) => a.acquisitionMode === 'don_volontaire').length;
  const borrowedAssetsCount = assets.filter(
    (a) => a.acquisitionMode === 'pret_determine' || a.acquisitionMode === 'pret_indetermine'
  ).length;
  const rentedAssetsCount = assets.filter((a) => a.acquisitionMode === 'location').length;

  // Recent data
  const recentMembers = [...members].slice(0, 4);
  const recentContributions = [...contributions].slice(0, 5);
  const ageSummary = React.useMemo(() => computeAgeGroupsSummary(members), [members]);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 p-6 md:p-8 text-white shadow-lg border border-slate-700">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 max-w-2xl">
            {/* Church Logo Emblem */}
            <div 
              onClick={isPastor && onOpenSettings ? onOpenSettings : undefined}
              title={isPastor && onOpenSettings ? "Cliquer pour modifier ou importer le logo de l'église" : undefined}
              className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white border-2 border-amber-500/40 p-1 flex items-center justify-center shrink-0 shadow-lg ${
                isPastor && onOpenSettings ? 'cursor-pointer hover:border-amber-400 hover:scale-105 transition-all' : ''
              }`}
            >
              {config.logoUrl ? (
                <img
                  src={config.logoUrl}
                  alt={config.acronym}
                  className="w-full h-full object-contain"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <Cross className="w-8 h-8 text-amber-400 stroke-[2.5]" />
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-500/30 text-amber-300 text-xs font-semibold uppercase tracking-wider">
                  <Sparkles className="w-3.5 h-3.5" />
                  {isPastor ? t('ministerial_dashboard') : `Espace Collaborateur • ${perms.title}`}
                </span>
                {isPastor && onOpenSettings && (
                  <button
                    onClick={onOpenSettings}
                    className="text-[11px] text-slate-300 hover:text-amber-300 underline underline-offset-2 flex items-center gap-1 cursor-pointer"
                  >
                    <span>{t('change_logo')}</span>
                  </button>
                )}
              </div>
              <h1 className="text-xl sm:text-2xl md:text-3xl font-bold font-serif tracking-tight text-white">
                {config.churchName}
              </h1>
              <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
                « L'Esprit du Seigneur est sur moi, car il m'a oint pour annoncer une bonne nouvelle aux pauvres; il m'a envoyé pour proclamer aux captifs la délivrance... » 
                <span className="italic text-amber-400 block mt-0.5 font-serif text-xs">— Luc 4:18-19</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Collaborator Scope Banner (shown to non-pastor roles) */}
      {!isPastor && (
        <div className="rounded-2xl border border-amber-300/80 dark:border-amber-600/40 bg-amber-50/90 dark:bg-amber-950/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-amber-400 flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                  Espace Collaborateur • Accès Restreint ({perms.title})
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-amber-200/80 dark:bg-amber-500/20 text-amber-950 dark:text-amber-200 border border-amber-300/70 dark:border-amber-500/30 text-[10px] font-bold">
                  {perms.badge}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{perms.description}</p>
            </div>
          </div>
        </div>
      )}

      {/* Pastor & Collaborators Live Sync Hub Widget (Pasteurs uniquement) */}
      {isPastor && (
        <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 border-2 border-emerald-500/40 rounded-2xl p-4 sm:p-5 text-white shadow-xl space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                </span>
                <span className="font-extrabold text-xs sm:text-sm text-emerald-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Users className="w-4 h-4" />
                  Synchronisation Pastorale Automatique & Instantanée
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold">
                  {syncState.connectedDevices} appareil{syncState.connectedDevices > 1 ? 's' : ''} connecté{syncState.connectedDevices > 1 ? 's' : ''}
                </span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed max-w-2xl">
                Toutes les informations saisies par vos collaborateurs (Secrétariat, Trésorerie, Protocole) sur leur téléphone ou tablette sont <strong>automatiquement et immédiatement disponibles sur cet appareil du pasteur</strong>.
              </p>
            </div>

            <div className="flex items-center gap-2 self-start md:self-auto shrink-0 flex-wrap">
              <button
                type="button"
                onClick={handleForceSync}
                disabled={isRefreshingSync}
                title="Forcer la récupération immédiate de toutes les données du serveur"
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 hover:border-emerald-500/40 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs active:scale-95 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-emerald-400 ${isRefreshingSync ? 'animate-spin' : ''}`} />
                <span>{isRefreshingSync ? 'Actualisation...' : 'Actualiser'}</span>
              </button>

              {onOpenChurchTeamSync && (
                <button
                  type="button"
                  onClick={onOpenChurchTeamSync}
                  className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer shadow-md shadow-emerald-500/20 active:scale-95"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Équipe du Pasteur & Collaborateurs</span>
                </button>
              )}
            </div>
          </div>

          {/* Live Entries Stream from Collaborators */}
          {teamActivities.length > 0 ? (
            <div className="space-y-2 pt-2 border-t border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 font-bold uppercase tracking-wider">
                <span className="flex items-center gap-1 text-amber-300">
                  <BellRing className="w-3.5 h-3.5 shrink-0" />
                  Dernières saisies reçues en direct des collaborateurs
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  {onOpenPastoralBox && (
                    <button
                      type="button"
                      onClick={onOpenPastoralBox}
                      className="text-amber-400 hover:text-amber-300 hover:underline text-[11px] font-bold cursor-pointer flex items-center gap-1"
                    >
                      <HeartHandshake className="w-3 h-3" />
                      <span>Boîte Pastorale & Visites →</span>
                    </button>
                  )}
                  {onOpenChurchTeamSync && (
                    <button
                      type="button"
                      onClick={onOpenChurchTeamSync}
                      className="text-emerald-400 hover:underline text-[11px] font-medium cursor-pointer"
                    >
                      Journal d'équipe ({teamActivities.length}+) →
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {teamActivities.slice(0, 3).map((act) => {
                  const dateObj = new Date(act.timestamp);
                  const timeStr = dateObj.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
                  return (
                    <div
                      key={act.id}
                      onClick={onOpenChurchTeamSync}
                      className="p-3 rounded-xl bg-slate-800/90 hover:bg-slate-800 border border-slate-700 hover:border-emerald-500/40 transition-all cursor-pointer space-y-1.5 shadow-inner"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          act.role === 'secretariat' ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30' :
                          act.role === 'tresorier' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                          act.role === 'protocole' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                          act.role === 'communication' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30' :
                          act.role === 'gestionnaire_biens' ? 'bg-orange-500/20 text-orange-300 border border-orange-500/30' :
                          act.role === 'missionnaire' ? 'bg-teal-500/20 text-teal-300 border border-teal-500/30' :
                          act.role === 'pasteur_annexe' ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30' :
                          'bg-slate-700 text-slate-300 border border-slate-600'
                        }`}>
                          {act.collaboratorName}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">{timeStr}</span>
                      </div>
                      <p className="font-bold text-xs text-white truncate">{act.title}</p>
                      <p className="text-[11px] text-slate-300 line-clamp-1">{act.description}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-300">
              <span className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Système prêt : transmettez les liens WhatsApp à vos collaborateurs pour commencer à recevoir leurs saisies.</span>
              </span>
              {onOpenChurchTeamSync && (
                <button
                  type="button"
                  onClick={onOpenChurchTeamSync}
                  className="text-amber-300 hover:text-amber-200 font-bold underline text-xs cursor-pointer self-start sm:self-auto"
                >
                  Envoyer les accès WhatsApp →
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* KPI Cards Grid */}
      {(canViewMembers || canViewTreasury || canViewTrainings) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Membres */}
          {canViewMembers && (
            <div 
              onClick={onNavigateToMembers}
              className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-sm hover:shadow-md transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('registered_members')}</span>
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Users className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-3">
                <div className="text-3xl font-bold text-slate-900 font-serif">{totalMembers}</div>
                <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1 font-medium text-emerald-600">
                    <UserCheck className="w-3.5 h-3.5" />
                    {activeMembers} {t('status_active')}
                  </span>
                  <span>•</span>
                  <span className="text-blue-600 font-medium">+{newConverts} {t('status_new')}</span>
                </div>
              </div>
            </div>
          )}

          {/* Card 2: Baptisés */}
          {canViewMembers && (
            <div 
              onClick={onNavigateToMembers}
              className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-sm hover:shadow-md transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('baptized')}</span>
                <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Droplets className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-3">
                <div className="text-3xl font-bold text-slate-900 font-serif">{baptizedMembers}</div>
                <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                  <span className="text-teal-700 font-medium">
                    {totalMembers > 0 ? Math.round((baptizedMembers / totalMembers) * 100) : 0}% {t('flock_ratio')}
                  </span>
                  <span>•</span>
                  <span>{totalMembers - baptizedMembers} {t('in_preparation')}</span>
                </div>
              </div>
            </div>
          )}

          {/* Card 3: Trésorerie & Caisse */}
          {canViewTreasury && (
            <div 
              onClick={onNavigateToContributions}
              className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-sm hover:shadow-md transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('current_balance')}</span>
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <HandCoins className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-3">
                <div className="text-2xl sm:text-3xl font-bold text-slate-900 font-serif truncate">
                  {formatCurrency(netBalance, config.currency)}
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1 font-medium text-emerald-600">
                    <TrendingUp className="w-3.5 h-3.5" />
                    +{formatCurrency(totalContributionsAmount, config.currency)}
                  </span>
                  <span className="inline-flex items-center gap-1 font-medium text-rose-600">
                    <TrendingDown className="w-3.5 h-3.5" />
                    -{formatCurrency(totalExpensesAmount, config.currency)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Card 4: Formations & Discipulat */}
          {canViewTrainings && (
            <div 
              onClick={onNavigateToTrainings}
              className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-sm hover:shadow-md transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('active_trainings')}</span>
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <GraduationCap className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-3">
                <div className="text-3xl font-bold text-slate-900 font-serif">{activeTrainings.length}</div>
                <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-medium text-amber-700">{totalEnrolled} {t('learners')}</span>
                  <span>•</span>
                  <span className="font-medium text-emerald-600">{totalCertified} {t('graduates')}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Effectifs Exacts par Tranche d'Âge */}
      {canViewMembers && (
        <div
          onClick={onNavigateToMembers}
          className="bg-white rounded-xl p-4 sm:p-5 border border-slate-200/80 shadow-xs hover:shadow-md transition-all cursor-pointer space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-amber-600" />
              <h2 className="text-xs sm:text-sm font-bold text-slate-900">
                Effectifs Exacts par Tranche d'Âge ({ageSummary.totalMembers} membres)
              </h2>
            </div>
            <span className="text-xs font-semibold text-amber-700 flex items-center gap-1">
              <span>Voir et filtrer dans l'annuaire</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {ageSummary.groups
              .filter((row) => row.meta.id !== 'non_renseigne' || row.count > 0)
              .map((row) => (
                <div
                  key={row.meta.id}
                  className={`p-3 rounded-xl border ${row.meta.cardBgClass} ${row.meta.cardBorderClass}`}
                >
                  <div className="flex items-center justify-between gap-1 text-[11px] font-bold text-slate-700">
                    <span className="flex items-center gap-1.5 truncate">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${row.meta.dotColorClass}`} />
                      <span className="truncate">{row.meta.pluralLabel}</span>
                    </span>
                    <span className="text-[10px] font-mono text-slate-500">{row.percentage}%</span>
                  </div>
                  <div className="mt-1 flex items-baseline justify-between gap-1">
                    <span className="text-xl font-black text-slate-900 font-serif tabular-nums">
                      {row.count}
                    </span>
                    <span className="text-[10px] text-slate-600 font-medium">{row.meta.rangeLabel}</span>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Patrimoine & Biens de l'Église Summary Card */}
      {canViewAssets && onNavigateToAssets && (
        <div
          onClick={onNavigateToAssets}
          className="bg-white rounded-xl p-4 sm:p-5 border border-slate-200/80 shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-amber-50 border border-amber-200/70 text-amber-700 flex items-center justify-center shrink-0">
              <Landmark className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Patrimoine & Biens de l'Église
              </div>
              <div className="mt-0.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="text-xl font-bold text-slate-900 font-serif tabular-nums">
                  {formatCurrency(totalAssetsValuation, config.currency)}
                </span>
                <span className="text-xs text-slate-600 tabular-nums">
                  {assets.length} fiches ({totalAssetsCount} unités) · {churchPurchasedAssetsCount} achats · {donatedAssetsCount} dons
                  {borrowedAssetsCount > 0 ? ` · ${borrowedAssetsCount} prêtés` : ''}
                  {rentedAssetsCount > 0 ? ` · ${rentedAssetsCount} loués` : ''}
                </span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onNavigateToAssets();
            }}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 font-semibold text-xs flex items-center justify-center gap-2 transition-colors shrink-0 cursor-pointer"
          >
            <span>{perms.canManageAssets ? 'Gérer le Patrimoine' : 'Consulter le Patrimoine'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Recharts Analytics Visualization Component (Pasteurs uniquement - croise finances, membres et cultes) */}
      {isPastor && (
        <DashboardAnalyticsChart
          contributions={contributions}
          expenses={expenses}
          members={members}
          events={events}
          config={config}
        />
      )}

      {/* Program des Cultes de la Semaine Spotlight Ribbon */}
      {(canViewEvents || canManageAttendance) && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-700 flex items-center justify-center">
                <Calendar className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold font-serif text-slate-900">
                  Programme des Cultes & Rendez-vous de la Semaine
                </h2>
                <p className="text-[11px] text-slate-500">
                  Cultes de délivrance, enseignements bibliques et célébrations dominicales
                </p>
              </div>
            </div>
            {canViewEvents && (
              <button
                onClick={onNavigateToEvents}
                className="text-xs font-semibold text-amber-600 hover:text-amber-700 flex items-center gap-1 cursor-pointer"
              >
                <span>Voir tout le programme ({events.length})</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
            {events.slice(0, 4).map((evt) => (
              <div
                key={evt.id}
                onClick={canViewEvents ? onNavigateToEvents : onNavigateToReport}
                className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-amber-50/50 hover:border-amber-300 transition-all cursor-pointer space-y-1.5 group"
              >
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-900">
                    {evt.dayOfWeek || evt.date}
                  </span>
                  <span className="font-mono text-slate-600 font-semibold flex items-center gap-1">
                    <Clock className="w-2.5 h-2.5" />
                    {evt.startTime}
                  </span>
                </div>
                <h3 className="font-bold text-xs text-slate-900 group-hover:text-amber-900 line-clamp-1">
                  {evt.title}
                </h3>
                <p className="text-[10px] text-slate-500 line-clamp-1">
                  {evt.preacherOrHost} • {evt.location}
                </p>
                {evt.isOnlineStreamed && (
                  <div className="flex items-center gap-1 text-[10px] text-rose-600 font-bold">
                    <Radio className="w-2.5 h-2.5" />
                    <span>En direct</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2-Column Section: Financial Breakdown & Training Courses / Members / Resources */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Financial summary & Recent contributions */}
        {canViewTreasury && (
          <div className="lg:col-span-2 space-y-6">
            {/* Financial Breakdown Card */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Répartition des Finances de l'Église</h2>
                  <p className="text-xs text-slate-500">Par type d'engagement financier des fidèles</p>
                </div>
                <button
                  onClick={onNavigateToContributions}
                  className="text-xs font-medium text-amber-600 hover:text-amber-700 flex items-center gap-1"
                >
                  Tout voir <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-3.5">
                {(Object.entries(contribTypesMap) as [string, number][]).map(([type, amount]) => {
                  const percentage = totalContributionsAmount > 0 
                    ? Math.round((amount / totalContributionsAmount) * 100) 
                    : 0;
                  return (
                    <div key={type} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-slate-700">{type}</span>
                        <span className="font-semibold text-slate-900">
                          {formatCurrency(amount, config.currency)} ({percentage}%)
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            type === 'Dîme' 
                              ? 'bg-blue-600' 
                              : type === 'Projet de Construction' 
                              ? 'bg-amber-500' 
                              : type === 'Offrande Ordinaire' 
                              ? 'bg-emerald-500' 
                              : 'bg-indigo-500'
                          }`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Recent Contributions Table */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Dernières Contributions Enregistrées</h2>
                  <p className="text-xs text-slate-500">Dîmes, offrandes et souscriptions récentes</p>
                </div>
                <button
                  onClick={onNavigateToContributions}
                  className="text-xs font-semibold text-amber-600 hover:text-amber-700 flex items-center gap-1"
                >
                  Gestion financière <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead className="bg-slate-50 text-slate-700 uppercase tracking-wider font-semibold border-y border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3">Date</th>
                      <th className="py-2.5 px-3">Donateur</th>
                      <th className="py-2.5 px-3">Type</th>
                      <th className="py-2.5 px-3">Moyen</th>
                      <th className="py-2.5 px-3 text-right">Montant</th>
                      <th className="py-2.5 px-3 text-center">Reçu</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recentContributions.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-2.5 px-3 whitespace-nowrap">{formatDate(c.date)}</td>
                        <td className="py-2.5 px-3 font-medium text-slate-900">{c.donorName}</td>
                        <td className="py-2.5 px-3">
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 font-medium text-slate-700">
                            {c.type}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-slate-500">
                          <span className="font-medium text-slate-700 block">{c.paymentMethod}</span>
                          {c.transactionRef && (
                            <span className="text-[10px] font-mono text-emerald-600 block">
                              {c.transactionRef}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right font-semibold text-emerald-700">
                          {formatCurrency(c.amount, c.currency)}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <button
                            onClick={() => onViewReceipt(c)}
                            title="Imprimer ou consulter le reçu officiel"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-amber-50 text-amber-800 hover:bg-amber-100 transition-colors border border-amber-200/60 font-medium text-[11px]"
                          >
                            <Receipt className="w-3 h-3" />
                            Reçu
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Right Col (or full width when treasury hidden): Trainings, Quick Members & Resources */}
        <div className={canViewTreasury ? 'space-y-6' : 'lg:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-6 items-start'}>
          {/* Active Training Cohorts */}
          {canViewTrainings && (
            <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Pôle Formation GES-E-PRO</h2>
                  <p className="text-xs text-slate-500">Programmes et promotions en cours</p>
                </div>
                <button
                  onClick={onNavigateToTrainings}
                  className="text-xs font-medium text-amber-600 hover:text-amber-700 flex items-center gap-1"
                >
                  Gérer <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-4">
                {trainings.slice(0, 3).map((prog) => {
                  const completedCount = prog.enrollments.filter((e) => e.status === 'certifié').length;
                  return (
                    <div 
                      key={prog.id}
                      onClick={onNavigateToTrainings}
                      className="p-3.5 rounded-xl border border-slate-100 bg-slate-50/70 hover:bg-amber-50/50 hover:border-amber-200 transition-all cursor-pointer group"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-800">
                          <BookOpen className="w-3.5 h-3.5" />
                          <span className="truncate">{prog.code}</span>
                        </div>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                          prog.status === 'en_cours' 
                            ? 'bg-emerald-100 text-emerald-800' 
                            : prog.status === 'planifié'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-slate-200 text-slate-700'
                        }`}>
                          {prog.status === 'en_cours' ? 'En cours' : prog.status === 'planifié' ? 'Planifié' : 'Terminé'}
                        </span>
                      </div>

                      <h3 className="font-semibold text-slate-900 text-sm mt-1 group-hover:text-amber-900 transition-colors">
                        {prog.title}
                      </h3>
                      
                      <p className="text-slate-500 text-xs mt-1 line-clamp-2">
                        {prog.description}
                      </p>

                      <div className="mt-3 pt-2 border-t border-slate-200/60 flex items-center justify-between text-xs text-slate-500">
                        <span>{prog.enrollments.length} inscrits</span>
                        <span className="flex items-center gap-1 text-emerald-700 font-medium">
                          <Award className="w-3 h-3" />
                          {completedCount} certifiés
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quick Members Spotlight */}
          {canViewMembers && (
            <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Derniers Membres Enregistrés</h2>
                  <p className="text-xs text-slate-500">Nouveaux membres & serviteurs</p>
                </div>
                <button
                  onClick={onNavigateToMembers}
                  className="text-xs font-medium text-amber-600 hover:text-amber-700 flex items-center gap-1"
                >
                  Répertoire <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-3">
                {recentMembers.map((m) => {
                  const badge = getStatusBadge(m.status);
                  return (
                    <div
                      key={m.id}
                      onClick={() => onSelectMember(m)}
                      className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 cursor-pointer transition-colors border border-transparent hover:border-slate-200"
                    >
                      <div className="flex items-center gap-3">
                        {m.photoUrl ? (
                          <img
                            src={m.photoUrl}
                            alt={`${m.firstName} ${m.lastName}`}
                            className="w-9 h-9 rounded-full object-cover shadow-xs border border-slate-200 shrink-0"
                          />
                        ) : (
                          <div className={`w-9 h-9 rounded-full ${m.avatarBg || 'bg-blue-600'} text-white flex items-center justify-center font-bold text-xs shadow-sm shrink-0`}>
                            {m.firstName.charAt(0)}{m.lastName.charAt(0)}
                          </div>
                        )}
                        <div>
                          <div className="font-semibold text-slate-900 text-sm">
                            {m.firstName} {m.lastName}
                          </div>
                          <div className="text-xs text-slate-500">
                            {m.department} • {m.cellGroup.split(' - ')[0]}
                          </div>
                        </div>
                      </div>

                      <span className={`text-[11px] px-2 py-0.5 rounded-md border font-medium ${badge.bg} ${badge.color}`}>
                        {badge.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quick Help Card (Bouton Aide uniquement) */}
          {onOpenHelp && (
            <div className="bg-gradient-to-br from-slate-900 to-indigo-950 rounded-2xl p-5 border border-slate-800 shadow-md text-white">
              <div className="flex items-center gap-2 mb-2 text-amber-400">
                <Sparkles className="w-4 h-4" />
                <span className="text-xs font-bold uppercase tracking-wider">Centre de Ressources</span>
              </div>
              <h3 className="font-bold text-sm text-white mb-1">
                Besoin d'aide ou de documentation ?
              </h3>
              <p className="text-xs text-slate-300 mb-4 leading-relaxed">
                Consultez le guide complet, les dernières nouveautés et la présentation officielle à jour depuis un seul espace.
              </p>
              <button
                id="dashboard-open-help-btn"
                type="button"
                onClick={onOpenHelp}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs transition-all cursor-pointer shadow-xs active:scale-95"
              >
                <HelpCircle className="w-4 h-4" />
                <span>Aide</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
