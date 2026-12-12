import React from 'react';
import { ChurchConfig, UserRole } from '../types';
import { AppTab, ROLE_DEFINITIONS, SecurityService } from '../lib/permissions';
import {
  BellRing,
  ChevronDown,
  Cross,
  LayoutDashboard,
  Menu,
  WifiOff,
} from 'lucide-react';
import { VisitAutomationService } from '../services/visitAutomationService';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { useTranslation } from '../lib/i18n';
import { FeaturesDropdownMenu } from './FeaturesDropdownMenu';

interface NavbarProps {
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  config: ChurchConfig;
  activeRole?: UserRole;
  trialStatus?: { daysRemaining: number; isTrial: boolean; hasActiveLicense: boolean };
  onQuickSwitchRole?: (role: UserRole) => void;
  onOpenLockModal?: () => void;
  onOpenTrialModal?: () => void;
  onOpenMultiPlatform?: () => void;
  onLockApp?: () => void;
  onOpenUniversalImport?: () => void;
  onOpenUniversalExport?: () => void;
  onOpenPrayerCalendar?: () => void;
  onOpenPastoralBox?: () => void;
  onOpenSettings: () => void;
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
  onOpenShareAccessModal: () => void;
  onOpenHomeCells?: () => void;
  onOpenChurchesModal?: () => void;
  onOpenUpdatesModal?: () => void;
  onOpenHelp?: () => void;
  onOpenPresentation?: () => void;
  onOpenNotificationPermission?: () => void;
  onOpenCreatorAdmin?: () => void;
  onOpenQrScanner?: () => void;
  onOpenDevicePermissions?: () => void;
  onOpenPastorAlerts?: () => void;
  onOpenUniversalDocumentScanner?: () => void;
  onOpenMySignatureStamp?: () => void;
  onOpenWhatsAppHub?: () => void;
  onOpenThemeCustomizer?: () => void;
  onQuickAddMember: () => void;
  onQuickAddContribution: () => void;
  onQuickAddExpense?: () => void;
  onQuickAddTraining: () => void;
  onQuickAddEvent: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  config,
  activeRole = 'pasteur' as UserRole,
  trialStatus,
  onQuickSwitchRole,
  onOpenLockModal,
  onOpenTrialModal,
  onOpenMultiPlatform,
  onLockApp,
  onOpenUniversalImport,
  onOpenUniversalExport,
  onOpenPrayerCalendar,
  onOpenPastoralBox,
  onOpenSettings,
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
  onOpenShareAccessModal,
  onOpenHomeCells,
  onOpenChurchesModal,
  onOpenUpdatesModal,
  onOpenHelp,
  onOpenPresentation,
  onOpenNotificationPermission,
  onOpenCreatorAdmin,
  onOpenQrScanner,
  onOpenDevicePermissions,
  onOpenPastorAlerts,
  onOpenUniversalDocumentScanner,
  onOpenMySignatureStamp,
  onOpenWhatsAppHub,
  onOpenThemeCustomizer,
  onQuickAddMember,
  onQuickAddContribution,
  onQuickAddExpense,
  onQuickAddTraining,
  onQuickAddEvent,
}) => {
  const { t } = useTranslation();
  const [isMenuOpen, setIsMenuOpen] = React.useState(false);
  const dropdownRef = React.useRef<HTMLDivElement>(null);
  const isOnline = useOnlineStatus();
  const currentRoleDef = ROLE_DEFINITIONS[activeRole] || ROLE_DEFINITIONS.pasteur;
  const isPastor = SecurityService.isPastorRole(activeRole);

  const [unreadPastorAlerts, setUnreadPastorAlerts] = React.useState<number>(() =>
    VisitAutomationService.getUnreadCount()
  );

  React.useEffect(() => {
    const syncPastorAlerts = () => {
      setUnreadPastorAlerts(VisitAutomationService.getUnreadCount());
    };
    window.addEventListener('ges-pastor-alerts-updated', syncPastorAlerts);
    window.addEventListener('ges-pastor-instant-notification', syncPastorAlerts);
    return () => {
      window.removeEventListener('ges-pastor-alerts-updated', syncPastorAlerts);
      window.removeEventListener('ges-pastor-instant-notification', syncPastorAlerts);
    };
  }, []);

  React.useEffect(() => {
    if (!isMenuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isMenuOpen]);

  const activeSectionLabel: Record<NavbarProps['activeTab'], string> = {
    dashboard: t('dashboard'),
    events: t('cults_events'),
    members: t('members'),
    contributions: t('treasury'),
    financial_report: 'Rapport Financier',
    assets: 'Biens & Patrimoine',
    trainings: t('trainings'),
    report: t('weekly_report'),
  };

  return (
    <header className="sticky top-0 z-30 ges-app-header text-white shadow-md border-b transition-colors duration-200">
      {/* Role Alert Banner only when in restricted role */}
      {activeRole !== 'pasteur' && (
        <div className="bg-amber-500/15 border-b border-amber-500/30 px-4 py-1.5 text-xs flex flex-wrap items-center justify-between gap-2 text-amber-200">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
            <span className="truncate">
              <strong>Profil Actif : {currentRoleDef.title}</strong>
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {isPastor && onQuickSwitchRole && (
              <button
                type="button"
                onClick={() => onQuickSwitchRole('pasteur')}
                className="px-2.5 py-0.5 rounded bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 transition-colors text-[11px] cursor-pointer"
              >
                {t('total_access_pastor')}
              </button>
            )}
            {onOpenLockModal && (
              <button
                type="button"
                onClick={onOpenLockModal}
                className="px-2.5 py-0.5 rounded bg-slate-800 text-slate-200 border border-slate-700 hover:bg-slate-700 transition-colors text-[11px] cursor-pointer font-semibold"
              >
                {isPastor ? t('switch_profile') : 'Changer de profil'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Single Clean Header Bar */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-3 h-16">
          {/* Left: Brand Logo + Church Name + Current Section */}
          <button
            id="nav-brand-logo"
            type="button"
            onClick={() => {
              setIsMenuOpen(false);
              setActiveTab('dashboard');
            }}
            className="flex items-center gap-2.5 cursor-pointer select-none group min-w-0 text-left"
            title={`${config.churchName} — Retour à l'accueil`}
          >
            <div className="w-10 h-10 rounded-xl bg-white border border-amber-500/40 flex items-center justify-center shadow-md group-hover:scale-105 transition-transform overflow-hidden p-0.5 shrink-0">
              {config.logoUrl ? (
                <img
                  src={config.logoUrl}
                  alt={config.acronym}
                  className="w-full h-full object-contain"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <Cross className="w-6 h-6 text-amber-400 stroke-[2.5]" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-base sm:text-lg font-bold tracking-tight text-amber-400 font-serif leading-none shrink-0">
                  {config.acronym}
                </span>
                {activeTab !== 'dashboard' && (
                  <span className="hidden sm:inline text-xs font-medium text-slate-300 truncate">
                    · {activeSectionLabel[activeTab]}
                  </span>
                )}
              </div>
              <p className="text-[11px] font-medium text-slate-300 leading-tight max-w-[180px] sm:max-w-[300px] truncate mt-0.5">
                {config.churchName}
              </p>
            </div>
          </button>

          {/* Right: Minimal Status/Home/Alerts + Single Features Dropdown Trigger */}
          <div className="flex items-center gap-2 shrink-0 relative" ref={dropdownRef}>
            {!isOnline && (
              <span
                title="Mode hors ligne actif"
                className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-950/80 border border-amber-500/40 text-[11px] text-amber-300 font-medium"
              >
                <WifiOff className="w-3.5 h-3.5" />
                <span>{t('offline')}</span>
              </span>
            )}

            {activeTab !== 'dashboard' && (
              <button
                type="button"
                id="header-back-dashboard-btn"
                onClick={() => {
                  setIsMenuOpen(false);
                  setActiveTab('dashboard');
                }}
                title="Retour au Tableau de bord"
                className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold transition-colors cursor-pointer"
              >
                <LayoutDashboard className="w-4 h-4 text-amber-400" />
                <span className="hidden sm:inline">Accueil</span>
              </button>
            )}

            {isPastor && unreadPastorAlerts > 0 && onOpenPastorAlerts && (
              <button
                id="header-open-pastor-alerts-btn"
                type="button"
                onClick={() => {
                  setIsMenuOpen(false);
                  onOpenPastorAlerts();
                }}
                title="Alertes Pasteur urgentes"
                className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white border border-rose-400 text-xs font-bold transition-colors cursor-pointer"
              >
                <BellRing className="w-4 h-4" />
                <span className="tabular-nums">{unreadPastorAlerts}</span>
              </button>
            )}

            <button
              id="open-features-dropdown-btn"
              type="button"
              aria-haspopup="menu"
              aria-expanded={isMenuOpen}
              onClick={() => setIsMenuOpen((prev) => !prev)}
              className="flex items-center gap-2 px-3 sm:px-3.5 py-2 rounded-xl ges-accent-btn font-bold text-xs sm:text-sm transition-all cursor-pointer shadow-sm active:scale-95 select-none"
            >
              <Menu className="w-4 h-4 stroke-[2.2]" />
              <span>Fonctionnalités</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-150 ${isMenuOpen ? 'rotate-180' : ''}`}
              />
            </button>

            <FeaturesDropdownMenu
              isOpen={isMenuOpen}
              onClose={() => setIsMenuOpen(false)}
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              activeRole={activeRole}
              trialStatus={trialStatus}
              unreadPastorAlerts={unreadPastorAlerts}
              onQuickSwitchRole={onQuickSwitchRole}
              onQuickAddEvent={onQuickAddEvent}
              onQuickAddMember={onQuickAddMember}
              onQuickAddContribution={onQuickAddContribution}
              onQuickAddExpense={onQuickAddExpense}
              onQuickAddTraining={onQuickAddTraining}
              onOpenPastoralBox={onOpenPastoralBox}
              onOpenPrayerCalendar={onOpenPrayerCalendar}
              onOpenNotificationPermission={onOpenNotificationPermission}
              onOpenUniversalImport={onOpenUniversalImport}
              onOpenUniversalExport={onOpenUniversalExport}
              onOpenHomeCells={onOpenHomeCells}
              onOpenChurchesModal={onOpenChurchesModal}
              onOpenShareAccessModal={onOpenShareAccessModal}
              onOpenMultiPlatform={onOpenMultiPlatform}
              onOpenInstallModal={onOpenInstallModal}
              onOpenCardDesigner={onOpenCardDesigner}
              onOpenCardsShowcase={onOpenCardsShowcase}
              onOpenBatchCardPrint={onOpenBatchCardPrint}
              onOpenCommunionTracking={onOpenCommunionTracking}
              onOpenChildDedication={onOpenChildDedication}
              onOpenDemographics={onOpenDemographics}
              onOpenChurchTeamSync={onOpenChurchTeamSync}
              onOpenCollaboratorDomain={onOpenCollaboratorDomain}
              onOpenDeviceSetup={onOpenDeviceSetup}
              onOpenLockModal={onOpenLockModal}
              onLockApp={onLockApp}
              onOpenTrialModal={onOpenTrialModal}
              onOpenHelp={onOpenHelp}
              onOpenPresentation={onOpenPresentation}
              onOpenUpdatesModal={onOpenUpdatesModal}
              onOpenCreatorAdmin={onOpenCreatorAdmin}
              onOpenQrScanner={onOpenQrScanner}
              onOpenDevicePermissions={onOpenDevicePermissions}
              onOpenPastorAlerts={onOpenPastorAlerts}
              onOpenUniversalDocumentScanner={onOpenUniversalDocumentScanner}
              onOpenMySignatureStamp={onOpenMySignatureStamp}
              onOpenWhatsAppHub={onOpenWhatsAppHub}
              onOpenThemeCustomizer={onOpenThemeCustomizer}
              onOpenSettings={onOpenSettings}
            />
          </div>
        </div>
      </div>
    </header>
  );
};
