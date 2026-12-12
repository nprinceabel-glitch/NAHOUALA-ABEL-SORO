import React, { useState, useEffect } from 'react';
import { Member, Contribution, ChurchExpense, TrainingProgram, ChurchConfig, ChurchEvent, CultNote, StudentEnrollment, ServiceAttendance, UserRole, CollaboratorAccount, PastorAbsenceAlert, ChurchAsset, ScannedDocumentDomain } from './types';
import { StorageService } from './services/storage';
import { storeDocumentBlob } from './services/documentStorage';
import { VisitAutomationService } from './services/visitAutomationService';
import { SecurityService, ROLE_DEFINITIONS, AppTab } from './lib/permissions';
import { Navbar } from './components/Navbar';
import { Dashboard } from './components/Dashboard';
import { MembersView } from './components/MembersView';
import { ContributionsView } from './components/ContributionsView';
import { FinancialReportView } from './components/FinancialReportView';
import { AssetsView } from './components/AssetsView';
import { TrainingView } from './components/TrainingView';
import { EventsView } from './components/EventsView';
import { WeeklyReportView } from './components/WeeklyReportView';
import { AddMemberModal } from './components/AddMemberModal';
import { MemberDetailModal } from './components/MemberDetailModal';
import { MemberCardBadgeModal } from './components/MemberCardBadgeModal';
import { MemberRegistrationFormModal } from './components/MemberRegistrationFormModal';
import { ImportMembersModal } from './components/ImportMembersModal';
import { AddContributionModal } from './components/AddContributionModal';
import { ContributionReceiptModal } from './components/ContributionReceiptModal';
import { AddEditExpenseModal } from './components/AddEditExpenseModal';
import { AddProgramModal } from './components/AddProgramModal';
import { ImportMemberCardModal } from './components/ImportMemberCardModal';
import { AddEditEventModal } from './components/AddEditEventModal';
import { AddEditAttendanceModal } from './components/AddEditAttendanceModal';
import { EnrollStudentModal } from './components/EnrollStudentModal';
import { CertificateModal } from './components/CertificateModal';
import { SettingsModal } from './components/SettingsModal';
import { HomeCellsModal } from './components/HomeCellsModal';
import { PWAInstallModal } from './components/PWAInstallModal';
import { ShareAccessModal } from './components/ShareAccessModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { AppLockModal } from './components/AppLockModal';
import { UnifiedExportModal, ExportRubric } from './components/UnifiedExportModal';
import { UnifiedImportModal, ImportRubric } from './components/UnifiedImportModal';
import { PastoralVisitsAgendaModal } from './components/PastoralVisitsAgendaModal';
import { DeviceStorageFolderModal } from './components/DeviceStorageFolderModal';
import { PrayerCalendarModal } from './components/PrayerCalendarModal';
import { PrayerService } from './services/prayerService';
import { TrialAndLicenseModal } from './components/TrialAndLicenseModal';
import { MultiPlatformDownloadModal } from './components/MultiPlatformDownloadModal';
import { FloatingPWAInstallPrompt } from './components/FloatingPWAInstallPrompt';
import { LicenseService } from './services/licenseService';
import { ThemeService } from './services/themeService';
import { ThemeCustomizerModal } from './components/ThemeCustomizerModal';
import { CreatorLicenseService } from './services/creatorLicenseService';
import { CreatorLicenseAdminModal } from './components/CreatorLicenseAdminModal';
import { RestrictedAccessView } from './components/RestrictedAccessView';
import { AppUpdateNotificationModal } from './components/AppUpdateNotificationModal';
import { ChurchesManagementModal } from './components/ChurchesManagementModal';
import { HelpModal } from './components/HelpModal';
import { AppPresentationModal } from './components/AppPresentationModal';
import { PastoralMissionaryCardModal } from './components/PastoralMissionaryCardModal';
import { PastoralBoxModal } from './components/PastoralBoxModal';
import { NotificationPermissionModal } from './components/NotificationPermissionModal';
import { NotificationBanner } from './components/NotificationBanner';
import { PastoralVisit, PrayerReminderTime } from './types';
import { ManageAllCategoriesModal, CategorySectionKey } from './components/ManageAllCategoriesModal';
import { ChurchTeamSyncModal } from './components/ChurchTeamSyncModal';
import { DeviceChurchSetupModal } from './components/DeviceChurchSetupModal';
import { CollaboratorDomainModal } from './components/CollaboratorDomainModal';
import { ChurchTeamSync } from './services/churchTeamSyncService';
import { CardDesignerModal, CardDocumentType } from './components/CardDesignerModal';
import { CardsShowcaseModal } from './components/CardsShowcaseModal';
import { BatchCardPrintModal, BatchDocumentType } from './components/BatchCardPrintModal';
import { CommunionTrackingModal } from './components/CommunionTrackingModal';
import { ChildDedicationModal } from './components/ChildDedicationModal';
import { AnnualTithingCertificateModal } from './components/AnnualTithingCertificateModal';
import { WhatsAppMessagingModal, WhatsAppHubTab } from './components/WhatsAppMessagingModal';
import { DemographicAnalyticsModal } from './components/DemographicAnalyticsModal';
import { QrAttendanceScannerModal } from './components/QrAttendanceScannerModal';
import { DevicePermissionsModal } from './components/DevicePermissionsModal';
import { PastorAlertsModal } from './components/PastorAlertsModal';
import { UniversalDocumentScannerModal, UniversalScannerSavePayload } from './components/UniversalDocumentScannerModal';
import { CollaboratorSignatureStampModal } from './components/CollaboratorSignatureStampModal';
import { getRecommendedDepartmentByAgeAndGender, isDemographicDepartment } from './lib/ageGroups';
import { CheckCircle2, Cross, Heart, BellRing, X, Sparkles, HeartHandshake, RefreshCw, ShieldAlert } from 'lucide-react';
import { cloudSyncService, PastorNotificationDetail } from './services/cloudSyncService';
import { appUpdateService, AppUpdateState } from './services/appUpdateService';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>(() => {
    const initialRole = SecurityService.getSecurityConfig().activeRole || 'pasteur';
    return SecurityService.getDefaultTabForRole(initialRole);
  });

  // Global Categories Modal state
  const [isGlobalCategoriesOpen, setIsGlobalCategoriesOpen] = useState<boolean>(false);
  const [globalCategoriesTab, setGlobalCategoriesTab] = useState<CategorySectionKey>('contributions');

  // Security & Role-Based Access Control (RBAC) & Launch Authentication
  const [activeRole, setActiveRole] = useState<UserRole>(() => {
    return SecurityService.getSecurityConfig().activeRole || 'pasteur';
  });
  const [isLaunchAuthenticated, setIsLaunchAuthenticated] = useState<boolean>(() => {
    if (!StorageService.isSecurityLockEnabled() || SecurityService.getSecurityConfig().isLockEnabled === false) {
      return true;
    }
    try {
      return typeof sessionStorage !== 'undefined' && sessionStorage.getItem('ges_app_authenticated') === 'true';
    } catch {
      return true;
    }
  });
  const [isAppLockOpen, setIsAppLockOpen] = useState<boolean>(() => {
    if (!StorageService.isSecurityLockEnabled() || SecurityService.getSecurityConfig().isLockEnabled === false) {
      return false;
    }
    try {
      return typeof sessionStorage !== 'undefined' && sessionStorage.getItem('ges_app_authenticated') !== 'true';
    } catch {
      return false;
    }
  });

  // Pastoral / Missionary Card Modal state (Seul le pasteur Fondateur a le droit)
  const [isPastoralCardOpen, setIsPastoralCardOpen] = useState<boolean>(false);
  const [selectedMemberForPastoralCard, setSelectedMemberForPastoralCard] = useState<Member | null>(null);

  // Modals state for Pastoral Visits Agenda, Boîte Pastorale, Storage Folder, Unified Export/Import, License & Platforms
  const [isPastoralBoxOpen, setIsPastoralBoxOpen] = useState<boolean>(false);
  const [isVisitsAgendaOpen, setIsVisitsAgendaOpen] = useState<boolean>(false);
  const [isPrayerCalendarOpen, setIsPrayerCalendarOpen] = useState<boolean>(false);
  const [isStorageFolderOpen, setIsStorageFolderOpen] = useState<boolean>(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState<boolean>(false);
  const [isUniversalImportOpen, setIsUniversalImportOpen] = useState<boolean>(false);
  const [currentExportRubric, setCurrentExportRubric] = useState<ExportRubric>('members');
  const [currentImportRubric, setCurrentImportRubric] = useState<ImportRubric>('members');
  const [isTrialModalOpen, setIsTrialModalOpen] = useState<boolean>(false);
  const [isMultiPlatformOpen, setIsMultiPlatformOpen] = useState<boolean>(false);
  const [isCreatorAdminOpen, setIsCreatorAdminOpen] = useState<boolean>(false);
  const [isNotificationModalOpen, setIsNotificationModalOpen] = useState<boolean>(false);
  const [trialStatus, setTrialStatus] = useState(() => LicenseService.getTrialStatus());
  const [isAccountDeleted, setIsAccountDeleted] = useState<boolean>(() =>
    LicenseService.isAccountDeleted()
  );
  const [updateState, setUpdateState] = useState<AppUpdateState>(() => appUpdateService.getState());
  const [isUpdateBannerDismissed, setIsUpdateBannerDismissed] = useState<boolean>(false);

  const [contributionToEdit, setContributionToEdit] = useState<Contribution | null>(null);

  const permissions = ROLE_DEFINITIONS[activeRole] || ROLE_DEFINITIONS.pasteur;
  const isPastor = SecurityService.isPastorRole(activeRole);

  const getAllowedScanDomainsForRole = (role: UserRole): ScannedDocumentDomain[] | undefined => {
    if (SecurityService.isPastorRole(role)) return undefined;
    switch (role) {
      case 'secretariat':
        return ['member', 'general_document'];
      case 'tresorier':
        return ['contribution', 'expense'];
      case 'gestionnaire_biens':
        return ['asset'];
      default:
        return ['general_document'];
    }
  };

  const getAllowedExportRubricsForRole = (role: UserRole): ExportRubric[] | undefined => {
    if (SecurityService.isPastorRole(role)) return undefined;
    const perms = ROLE_DEFINITIONS[role];
    const allowed: ExportRubric[] = [];
    if (perms?.canManageMembers) allowed.push('members');
    if (perms?.canViewTreasury || perms?.canManageTreasury) allowed.push('treasury');
    if (perms?.canViewEvents || perms?.canManageEvents) allowed.push('events');
    if (perms?.canViewTrainings || perms?.canManageTrainings) allowed.push('trainings');
    return allowed;
  };

  const getAllowedImportRubricsForRole = (role: UserRole): ImportRubric[] | undefined => {
    if (SecurityService.isPastorRole(role)) return undefined;
    const perms = ROLE_DEFINITIONS[role];
    const allowed: ImportRubric[] = [];
    if (perms?.canManageMembers) allowed.push('members');
    if (perms?.canManageTreasury) allowed.push('treasury');
    return allowed;
  };

  // Application Data States
  const [config, setConfig] = useState<ChurchConfig>(StorageService.getConfig());
  const [members, setMembers] = useState<Member[]>([]);
  const [contributions, setContributions] = useState<Contribution[]>([]);
  const [expenses, setExpenses] = useState<ChurchExpense[]>([]);
  const [trainings, setTrainings] = useState<TrainingProgram[]>([]);
  const [events, setEvents] = useState<ChurchEvent[]>([]);
  const [attendances, setAttendances] = useState<ServiceAttendance[]>([]);
  const [assets, setAssets] = useState<ChurchAsset[]>([]);

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleSetActiveTab = (tab: AppTab) => {
    if (!SecurityService.canAccessTab(activeRole, tab)) {
      showToast('Accès restreint : cette rubrique ne relève pas de votre espace collaborateur.');
      return;
    }
    setActiveTab(tab);
  };

  const requirePastor = (featureLabel: string): boolean => {
    if (isPastor) return true;
    showToast(`Accès restreint : ${featureLabel} est strictement réservé aux Pasteurs.`);
    return false;
  };

  // Modals state
  const [selectedMemberForDetail, setSelectedMemberForDetail] = useState<Member | null>(null);
  const [memberToEdit, setMemberToEdit] = useState<Member | null>(null);
  const [isAddMemberOpen, setIsAddMemberOpen] = useState<boolean>(false);
  const [selectedMemberForBadge, setSelectedMemberForBadge] = useState<Member | null>(null);
  const [isPrintRegistrationFormOpen, setIsPrintRegistrationFormOpen] = useState<boolean>(false);
  const [selectedMemberForPrintForm, setSelectedMemberForPrintForm] = useState<Member | null>(null);
  const [isImportMembersOpen, setIsImportMembersOpen] = useState<boolean>(false);
  const [isImportMemberCardOpen, setIsImportMemberCardOpen] = useState<boolean>(false);

  const [isAddContributionOpen, setIsAddContributionOpen] = useState<boolean>(false);
  const [selectedContributionForReceipt, setSelectedContributionForReceipt] = useState<Contribution | null>(null);

  // Church Expenses Modal state
  const [isAddEditExpenseOpen, setIsAddEditExpenseOpen] = useState<boolean>(false);
  const [expenseToEdit, setExpenseToEdit] = useState<ChurchExpense | null>(null);

  const [isAddProgramOpen, setIsAddProgramOpen] = useState<boolean>(false);
  const [programToEdit, setProgramToEdit] = useState<TrainingProgram | null>(null);
  const [programForEnrollment, setProgramForEnrollment] = useState<TrainingProgram | null>(null);
  const [certificateDetails, setCertificateDetails] = useState<{
    member: Member;
    program: TrainingProgram;
    enrollment: StudentEnrollment;
  } | null>(null);

  // Events modal state
  const [isAddEditEventOpen, setIsAddEditEventOpen] = useState<boolean>(false);
  const [eventToEdit, setEventToEdit] = useState<ChurchEvent | null>(null);

  // Attendance modal state
  const [isAddEditAttendanceOpen, setIsAddEditAttendanceOpen] = useState<boolean>(false);
  const [attendanceToEdit, setAttendanceToEdit] = useState<ServiceAttendance | null>(null);
  const [defaultAttendanceDate, setDefaultAttendanceDate] = useState<string | undefined>(undefined);
  const [defaultAttendanceTitle, setDefaultAttendanceTitle] = useState<string | undefined>(undefined);

  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isThemeCustomizerOpen, setIsThemeCustomizerOpen] = useState<boolean>(false);
  const [isHomeCellsOpen, setIsHomeCellsOpen] = useState<boolean>(false);
  const [homeCellsInitialTab, setHomeCellsInitialTab] = useState<'cells' | 'neighborhoods'>('cells');
  const [prefillCellNeighborhood, setPrefillCellNeighborhood] = useState<string | null>(null);
  const [isChurchesOpen, setIsChurchesOpen] = useState<boolean>(false);
  const [isUpdatesOpen, setIsUpdatesOpen] = useState<boolean>(false);
  const [isHelpOpen, setIsHelpOpen] = useState<boolean>(false);
  const [isPresentationOpen, setIsPresentationOpen] = useState<boolean>(false);
  const [filterCell, setFilterCell] = useState<string | undefined>(undefined);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState<boolean>(false);
  const [isShareAccessModalOpen, setIsShareAccessModalOpen] = useState<boolean>(false);
  const [isChurchTeamSyncOpen, setIsChurchTeamSyncOpen] = useState<boolean>(false);
  const [isMySignatureStampOpen, setIsMySignatureStampOpen] = useState<boolean>(false);
  const [isCardDesignerOpen, setIsCardDesignerOpen] = useState<boolean>(false);
  const [isCardsShowcaseOpen, setIsCardsShowcaseOpen] = useState<boolean>(false);
  const [cardDesignerMember, setCardDesignerMember] = useState<Member | null>(null);
  const [cardDesignerType, setCardDesignerType] = useState<CardDocumentType>('member_card');

  // Sacraments, Batch Print & Pastoral Care Enhancements States
  const [isBatchCardPrintOpen, setIsBatchCardPrintOpen] = useState<boolean>(false);
  const [batchPrintInitialIds, setBatchPrintInitialIds] = useState<string[] | undefined>(undefined);
  const [batchPrintInitialDocType, setBatchPrintInitialDocType] = useState<BatchDocumentType>('member_card');
  const handleOpenBatchCardPrint = (memberIds?: string[], docType: BatchDocumentType = 'member_card') => {
    if (!isPastor && !permissions.canManageMembers) {
      showToast('Accès restreint : l’impression groupée de cartes et attestations est réservée aux Pasteurs et au Secrétariat.');
      return;
    }
    setBatchPrintInitialIds(memberIds && memberIds.length > 0 ? memberIds : undefined);
    setBatchPrintInitialDocType(docType);
    setIsBatchCardPrintOpen(true);
  };
  const [isCommunionTrackingOpen, setIsCommunionTrackingOpen] = useState<boolean>(false);
  const [isChildDedicationOpen, setIsChildDedicationOpen] = useState<boolean>(false);
  const [isAnnualTithingOpen, setIsAnnualTithingOpen] = useState<boolean>(false);
  const [annualTithingMember, setAnnualTithingMember] = useState<Member | null>(null);
  const [isWhatsAppModalOpen, setIsWhatsAppModalOpen] = useState<boolean>(false);
  const [whatsAppMember, setWhatsAppMember] = useState<Member | null>(null);
  const [whatsAppInitialTab, setWhatsAppInitialTab] = useState<WhatsAppHubTab>('broadcast');
  const [whatsAppInitialDept, setWhatsAppInitialDept] = useState<string | undefined>(undefined);

  const handleOpenWhatsAppHub = (options?: {
    member?: Member | null;
    tab?: WhatsAppHubTab;
    department?: string;
  }) => {
    setWhatsAppMember(options?.member || null);
    setWhatsAppInitialTab(
      options?.tab || (options?.department ? 'broadcast' : options?.member ? 'individual' : 'broadcast')
    );
    setWhatsAppInitialDept(options?.department);
    setIsWhatsAppModalOpen(true);
  };
  const [isDemographicsOpen, setIsDemographicsOpen] = useState<boolean>(false);
  const [isQrScannerOpen, setIsQrScannerOpen] = useState<boolean>(false);
  const [isPastorAlertsOpen, setIsPastorAlertsOpen] = useState<boolean>(false);
  const [latestPastorAlert, setLatestPastorAlert] = useState<PastorAbsenceAlert | null>(null);
  const [isDevicePermissionsOpen, setIsDevicePermissionsOpen] = useState<boolean>(false);
  const [devicePermissionsFocus, setDevicePermissionsFocus] = useState<'all' | 'camera' | 'microphone' | 'notifications'>('all');
  const [isUniversalDocScannerOpen, setIsUniversalDocScannerOpen] = useState<boolean>(false);
  const [universalDocHint, setUniversalDocHint] = useState<ScannedDocumentDomain | 'auto'>('auto');
  const [universalDocMemberId, setUniversalDocMemberId] = useState<string | undefined>(undefined);

  const handleOpenDevicePermissions = (focus: 'all' | 'camera' | 'microphone' | 'notifications' = 'all') => {
    setDevicePermissionsFocus(focus);
    setIsDevicePermissionsOpen(true);
  };

  const handleOpenUniversalDocScanner = (hint: ScannedDocumentDomain | 'auto' = 'auto', memberId?: string) => {
    if (!isPastor && !permissions.canManageMembers && !permissions.canManageTreasury && !permissions.canManageAssets) {
      showToast('Accès restreint : le scanner documentaire ne relève pas de votre rubrique.');
      return;
    }
    const allowedDomains = getAllowedScanDomainsForRole(activeRole);
    const safeHint: ScannedDocumentDomain | 'auto' =
      hint !== 'auto' && allowedDomains && !allowedDomains.includes(hint)
        ? allowedDomains[0] || 'auto'
        : hint;
    setUniversalDocHint(safeHint);
    setUniversalDocMemberId(allowedDomains && !allowedDomains.includes('member') ? undefined : memberId);
    setIsUniversalDocScannerOpen(true);
  };

  const handleApplyUniversalScannedData = async (payload: UniversalScannerSavePayload) => {
    const allowedDomains = getAllowedScanDomainsForRole(activeRole);
    if (allowedDomains && !allowedDomains.includes(payload.domain)) {
      showToast('Accès restreint : vous ne pouvez pas enregistrer de document dans ce domaine.');
      return;
    }
    let linkedEntityId: string | undefined = payload.targetMemberId;
    let linkedEntityLabel: string | undefined;
    let successMsg = 'Informations extraites enregistrées avec succès.';

    if (payload.domain === 'member' && payload.memberData) {
      const mData = payload.memberData;
      const attachRecto = payload.attachAsMemberIdImages ? payload.scannedFile?.dataUrl : undefined;
      const attachVerso = payload.attachAsMemberIdImages ? (payload.secondaryFileDataUrl || undefined) : undefined;

      if (payload.targetMemberId) {
        const existing = members.find((m) => m.id === payload.targetMemberId);
        if (existing) {
          const updated: Member = {
            ...existing,
            firstName: mData.firstName || existing.firstName,
            lastName: mData.lastName || existing.lastName,
            gender: mData.gender || existing.gender,
            birthDate: mData.birthDate || existing.birthDate,
            birthPlace: mData.birthPlace || existing.birthPlace,
            nationality: mData.nationality || existing.nationality,
            phone: mData.phone || existing.phone,
            email: mData.email || existing.email,
            address: mData.address || existing.address,
            city: mData.city || existing.city,
            profession: mData.profession || existing.profession,
            maritalStatus: mData.maritalStatus || existing.maritalStatus,
            idDocumentType: mData.idDocumentType || existing.idDocumentType,
            idDocumentTypeOther: mData.idDocumentTypeOther || existing.idDocumentTypeOther,
            idDocumentNumber: mData.idDocumentNumber || existing.idDocumentNumber,
            isBaptized: mData.isBaptized ?? existing.isBaptized,
            baptismDate: mData.baptismDate || existing.baptismDate,
            baptismLocation: mData.baptismLocation || existing.baptismLocation,
            baptismOfficiant: mData.baptismOfficiant || existing.baptismOfficiant,
            originChurchName: mData.originChurchName || existing.originChurchName,
            originCity: mData.originCity || existing.originCity,
            pastoralNotes: mData.pastoralNotes || existing.pastoralNotes,
            department: mData.department || existing.department,
            idDocumentRectoUrl: attachRecto || existing.idDocumentRectoUrl,
            idDocumentVersoUrl: attachVerso || existing.idDocumentVersoUrl,
          };
          StorageService.updateMember(updated);
          linkedEntityId = updated.id;
          linkedEntityLabel = `${updated.firstName} ${updated.lastName} (${updated.matricule})`;
          if (selectedMemberForDetail?.id === updated.id) {
            setSelectedMemberForDetail(updated);
          }
          successMsg = `Fiche membre de ${updated.firstName} ${updated.lastName} mise à jour via scan.`;
        }
      } else {
        const created = StorageService.addMember({
          firstName: mData.firstName || 'Fidèle',
          lastName: mData.lastName || 'SCANNÉ',
          gender: mData.gender || 'M',
          phone: mData.phone || '',
          email: mData.email || '',
          address: mData.address || '',
          city: mData.city || 'Abidjan',
          profession: mData.profession || undefined,
          birthDate: mData.birthDate || undefined,
          birthPlace: mData.birthPlace || undefined,
          nationality: mData.nationality || undefined,
          joinDate: new Date().toISOString().slice(0, 10),
          status: 'nouveau',
          department:
            mData.department ||
            getRecommendedDepartmentByAgeAndGender({
              birthDate: mData.birthDate || undefined,
              gender: mData.gender || 'M',
            }),
          cellGroup: 'Cellule Béthel - Riviera',
          isBaptized: mData.isBaptized || false,
          baptismDate: mData.baptismDate || undefined,
          baptismLocation: mData.baptismLocation || undefined,
          baptismOfficiant: mData.baptismOfficiant || undefined,
          maritalStatus: mData.maritalStatus || 'Célibataire',
          originChurchName: mData.originChurchName || undefined,
          originCity: mData.originCity || undefined,
          pastoralNotes: mData.pastoralNotes || undefined,
          idDocumentType: mData.idDocumentType || undefined,
          idDocumentTypeOther: mData.idDocumentTypeOther || undefined,
          idDocumentNumber: mData.idDocumentNumber || undefined,
          idDocumentRectoUrl: attachRecto,
          idDocumentVersoUrl: attachVerso,
        });
        linkedEntityId = created.id;
        linkedEntityLabel = `${created.firstName} ${created.lastName} (${created.matricule})`;
        successMsg = `Nouveau membre ${created.firstName} ${created.lastName} créé depuis le document.`;
      }
    } else if (payload.domain === 'contribution' && payload.contributionData) {
      const c = payload.contributionData;
      const created = StorageService.addContribution({
        memberId: c.memberId,
        donorName: c.donorName,
        amount: c.amount,
        currency: c.currency || config.currency,
        type: c.type || 'Dîme',
        paymentMethod: c.paymentMethod || 'Espèces',
        transactionRef: c.transactionRef,
        date: c.date || new Date().toISOString().slice(0, 10),
        serviceOrCulte: c.serviceOrCulte || 'Culte Dominical',
        notes: c.notes,
        status: 'validé',
        recordedBy: ROLE_DEFINITIONS[activeRole]?.title || 'Scanner Document',
      });
      linkedEntityId = c.memberId || created.id;
      linkedEntityLabel = `${created.donorName} • ${created.amount.toLocaleString()} ${created.currency}`;
      successMsg = `Recette (${created.receiptNumber}) enregistrée depuis le document.`;
    } else if (payload.domain === 'expense' && payload.expenseData) {
      const ex = payload.expenseData;
      const created = StorageService.addExpense({
        title: ex.title,
        category: ex.category || 'Autre Dépense',
        amount: ex.amount,
        currency: ex.currency || config.currency,
        date: ex.date || new Date().toISOString().slice(0, 10),
        paymentMethod: ex.paymentMethod || 'Espèces',
        beneficiary: ex.beneficiary,
        receiptRef: ex.receiptRef,
        serviceOrOccasion: ex.serviceOrOccasion,
        recordedBy: ROLE_DEFINITIONS[activeRole]?.title || 'Scanner Document',
        status: 'payé',
        notes: ex.notes,
      });
      linkedEntityId = created.id;
      linkedEntityLabel = `${created.title} (${created.amount.toLocaleString()} ${created.currency})`;
      successMsg = `Dépense (${created.expenseNumber}) enregistrée depuis le document.`;
    } else if (payload.domain === 'asset' && payload.assetData) {
      const a = payload.assetData;
      const created = StorageService.addAsset({
        name: a.name,
        category: a.category || 'Autre Bien',
        quantity: a.quantity || 1,
        acquisitionDate: a.acquisitionDate || new Date().toISOString().slice(0, 10),
        acquisitionMode: a.acquisitionMode || 'achat_fonds',
        unitValue: a.unitValue || 0,
        currency: a.currency || config.currency,
        donorName: a.donorName,
        donorMemberId: a.donorMemberId,
        ownerOrLessorName: a.ownerOrLessorName,
        ownerOrLessorMemberId: a.ownerOrLessorMemberId,
        ownerOrLessorPhone: a.ownerOrLessorPhone,
        possessionEndDate: a.possessionEndDate,
        rentalAmount: a.rentalAmount,
        rentalPeriod: a.rentalPeriod,
        dispositionLabel: a.dispositionLabel,
        dispositionConditions: a.dispositionConditions,
        supplierOrOrigin: a.supplierOrOrigin,
        invoiceOrReceiptRef: a.invoiceOrReceiptRef,
        brandModel: a.brandModel,
        serialNumber: a.serialNumber,
        condition: 'bon',
        location: a.location || 'Temple Principal',
        notes: a.notes,
      });
      linkedEntityId = created.id;
      linkedEntityLabel = `${created.name} (${created.inventoryCode})`;
      successMsg = `Bien « ${created.name} » (${created.inventoryCode}) ajouté au patrimoine.`;
    } else if (payload.domain === 'pastoral_care' && payload.pastoralCareData) {
      const p = payload.pastoralCareData;
      const targetMember = members.find((m) => m.id === p.memberId);
      const created = StorageService.addPastoralCareRecord({
        memberId: p.memberId,
        memberName: p.memberName,
        matricule: targetMember?.matricule,
        date: p.date || new Date().toISOString().slice(0, 10),
        counselorName: p.counselorName || config.leadPastor,
        sessionType: p.sessionType || "Cure d'âme",
        spiritualIssues: p.spiritualIssues,
        interviewNotes: p.interviewNotes,
        scripturesGiven: p.scripturesGiven,
        followUpRecommendations: p.followUpRecommendations,
        isConfidential: true,
        status: 'en_cours',
      });
      linkedEntityId = p.memberId || created.id;
      linkedEntityLabel = `${p.memberName} (${p.sessionType})`;
      successMsg = `Fiche de cure d'âme enregistrée pour ${p.memberName}.`;
    } else if (payload.domain === 'event' && payload.eventData) {
      const ev = payload.eventData;
      const created = StorageService.addEvent({
        title: ev.title,
        category: ev.category || 'Culte Dominical',
        date: ev.date || new Date().toISOString().slice(0, 10),
        startTime: ev.startTime || '09:00',
        endTime: ev.endTime || '12:00',
        location: ev.location || 'Temple Principal',
        preacherOrHost: ev.preacherOrHost || config.leadPastor,
        description: ev.description || '',
        theme: ev.theme,
        biblePassage: ev.biblePassage,
        recurrence: 'ponctuel',
        isOnlineStreamed: false,
        targetAudience: 'Tous',
        isActive: true,
      });
      linkedEntityId = created.id;
      linkedEntityLabel = `${created.title} (${created.date || ''})`;
      successMsg = `Événement « ${created.title} » ajouté au programme.`;
    } else if (payload.domain === 'general_document' && payload.generalDocumentData) {
      const gd = payload.generalDocumentData;
      const linkedMember = gd.linkedMemberId ? members.find((m) => m.id === gd.linkedMemberId) : undefined;
      linkedEntityId = linkedMember?.id;
      linkedEntityLabel = linkedMember
        ? `${linkedMember.firstName} ${linkedMember.lastName} (${linkedMember.matricule})`
        : gd.authorOrIssuer || 'Archive Église';
      successMsg = `Document « ${gd.title} » enregistré.`;
    }

    // Optional saving of scanned file blob + archive metadata
    if (payload.saveScannedFile && payload.scannedFile) {
      const docId = `scandoc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      await storeDocumentBlob(docId, payload.scannedFile.dataUrl);
      StorageService.addScannedDocument({
        id: docId,
        title: payload.documentTitle,
        documentCategory: payload.documentCategory,
        domain: payload.domain,
        linkedEntityType: payload.domain,
        linkedEntityId,
        linkedEntityLabel,
        fileName: payload.scannedFile.fileName,
        mimeType: payload.scannedFile.mimeType,
        fileSize: payload.scannedFile.fileSize,
        scannedAt: new Date().toISOString(),
        extractedSummary: payload.extractedSummary,
        hasFileBlob: true,
      });
      successMsg += ' (Document scanné archivé.)';
    } else if (payload.domain === 'general_document') {
      const docId = `scandoc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      StorageService.addScannedDocument({
        id: docId,
        title: payload.documentTitle,
        documentCategory: payload.documentCategory,
        domain: payload.domain,
        linkedEntityType: payload.domain,
        linkedEntityId,
        linkedEntityLabel,
        fileName: payload.generalDocumentData?.referenceNumber || 'fiche-sans-fichier',
        mimeType: 'text/plain',
        fileSize: 0,
        scannedAt: new Date().toISOString(),
        extractedSummary: payload.extractedSummary,
        hasFileBlob: false,
      });
    } else {
      successMsg += ' (Fichier non conservé selon votre choix.)';
    }

    reloadData();
    showToast(successMsg);
  };

  // Post-install device setup & Collaborator Domain (/collaborateurs) states
  const [isCollaboratorDomainStandalone, setIsCollaboratorDomainStandalone] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const path = window.location.pathname.toLowerCase();
    const params = new URLSearchParams(window.location.search);
    return (
      path.includes('/collaborateurs') ||
      params.get('espace') === 'collaborateur' ||
      params.get('domain') === 'collaborateurs'
    );
  });
  const [isCollaboratorDomainOpen, setIsCollaboratorDomainOpen] = useState<boolean>(false);
  const [collabDomainPrefillChurch, setCollabDomainPrefillChurch] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    return new URLSearchParams(window.location.search).get('church') || '';
  });
  const [isDeviceSetupOpen, setIsDeviceSetupOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const path = window.location.pathname.toLowerCase();
    const params = new URLSearchParams(window.location.search);
    const isCollabUrl =
      path.includes('/collaborateurs') ||
      params.get('espace') === 'collaborateur' ||
      params.get('domain') === 'collaborateurs';
    if (isCollabUrl) return false;

    const isInstalledStandalone =
      Boolean(window.matchMedia?.('(display-mode: standalone)')?.matches) ||
      (window.navigator as any).standalone === true ||
      document.referrer.includes('android-app://') ||
      params.get('installed') === '1' ||
      params.get('setupDevice') === '1';

    return (
      isInstalledStandalone &&
      !ChurchTeamSync.getDeviceChurchLink().linked &&
      !ChurchTeamSync.hasExistingAccountOrSavedData()
    );
  });
  const [isDeviceSetupMandatory, setIsDeviceSetupMandatory] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const isInstalledStandalone =
      Boolean(window.matchMedia?.('(display-mode: standalone)')?.matches) ||
      (window.navigator as any).standalone === true ||
      document.referrer.includes('android-app://') ||
      new URLSearchParams(window.location.search).get('installed') === '1';
    return (
      isInstalledStandalone &&
      !ChurchTeamSync.getDeviceChurchLink().linked &&
      !ChurchTeamSync.hasExistingAccountOrSavedData()
    );
  });

  const handleOpenCardDesigner = (member?: Member, type: CardDocumentType = 'member_card') => {
    if (!isPastor && !permissions.canManageMembers) {
      showToast('Accès restreint : le studio de cartes et certificats est réservé aux Pasteurs et au Secrétariat.');
      return;
    }
    setCardDesignerMember(member || null);
    setCardDesignerType(type);
    setIsCardDesignerOpen(true);
  };

  const handleUpdateMemberFromCardDesigner = (updatedMember: Member) => {
    if (!isPastor && !permissions.canManageMembers) {
      showToast('Accès restreint : la modification des fiches membres est réservée aux Pasteurs et au Secrétariat.');
      return;
    }
    StorageService.updateMember(updatedMember);
    reloadData();
    showToast('Fiche du fidèle mise à jour avec succès !');
  };

  // Initial Load
  const reloadData = () => {
    setConfig(StorageService.getConfig());
    setMembers(StorageService.getMembers());
    setContributions(StorageService.getContributions());
    setExpenses(StorageService.getExpenses());
    setTrainings(StorageService.getTrainings());
    setEvents(StorageService.getEvents());
    setAttendances(StorageService.getAttendances());
    setAssets(StorageService.getAssets());
  };

  useEffect(() => {
    reloadData();
    ThemeService.init();
    const currentConfig = StorageService.getConfig();
    CreatorLicenseService.recordInstallation(currentConfig);
    CreatorLicenseService.fetchCreatorPaymentConfig().catch(() => {});

    // Support direct church link with ?role= or ?teamSync= or ?church=
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      let effectiveRole: UserRole = SecurityService.getSecurityConfig().activeRole || 'pasteur';
      const requestedRole = params.get('role');
      if (requestedRole && (requestedRole in ROLE_DEFINITIONS)) {
        effectiveRole = requestedRole as UserRole;
        setActiveRole(effectiveRole);
        SecurityService.setActiveRole(effectiveRole);
        setActiveTab(SecurityService.getDefaultTabForRole(effectiveRole));
      } else if (!SecurityService.canAccessTab(effectiveRole, activeTab)) {
        setActiveTab(SecurityService.getDefaultTabForRole(effectiveRole));
      }
      if (params.get('teamSync') === 'true' && SecurityService.isPastorRole(effectiveRole)) {
        setIsChurchTeamSyncOpen(true);
      }
      const urlChurch = params.get('church');
      if (urlChurch) {
        setCollabDomainPrefillChurch(urlChurch);
      }
    }
  }, []);

  // Apply per-user and per-feature theme whenever user/role or active feature changes
  useEffect(() => {
    const activeCollab = ChurchTeamSync.getActiveCollaboratorSession();
    const userKey = ThemeService.resolveUserKey(activeRole, activeCollab);
    ThemeService.applyContextualTheme(userKey, isPastoralBoxOpen ? 'pastoral' : activeTab);
  }, [activeRole, activeTab, isPastoralBoxOpen]);

  // Detect fresh PWA installation and immediately prompt Church identification on device
  useEffect(() => {
    const handleAppInstalled = () => {
      CreatorLicenseService.recordInstallation(StorageService.getConfig(), activeRole);
      CreatorLicenseService.syncCurrentAccountHeartbeat(StorageService.getConfig(), activeRole);
      if (
        !ChurchTeamSync.getDeviceChurchLink().linked &&
        !ChurchTeamSync.hasExistingAccountOrSavedData() &&
        !isCollaboratorDomainStandalone
      ) {
        setIsDeviceSetupMandatory(true);
        setIsDeviceSetupOpen(true);
      }
    };
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => window.removeEventListener('appinstalled', handleAppInstalled);
  }, [isCollaboratorDomainStandalone, activeRole]);

  // Real-time synchronization between Pastor and Collaborators across tabs & devices
  useEffect(() => {
    const handleSync = () => {
      reloadData();
    };

    const handleTeamActivity = () => {
      reloadData();
    };

    const handlePastorInstantNotif = (e: CustomEvent<any>) => {
      reloadData();
      if (e?.detail?.alert && SecurityService.isPastorRole(activeRole)) {
        setLatestPastorAlert(e.detail.alert as PastorAbsenceAlert);
      }
    };

    window.addEventListener('ges-church-data-synced', handleSync);
    window.addEventListener('ges-church-collab-updated', handleSync);
    window.addEventListener('ges-team-activity-updated', handleTeamActivity);
    window.addEventListener('ges-pastor-instant-notification', handlePastorInstantNotif as EventListener);
    window.addEventListener('storage', handleSync);

    return () => {
      window.removeEventListener('ges-church-data-synced', handleSync);
      window.removeEventListener('ges-church-collab-updated', handleSync);
      window.removeEventListener('ges-team-activity-updated', handleTeamActivity);
      window.removeEventListener('ges-pastor-instant-notification', handlePastorInstantNotif as EventListener);
      window.removeEventListener('storage', handleSync);
    };
  }, [activeRole]);

  // Real-time license updates, account deletion & automatic update status listener
  useEffect(() => {
    const syncLicense = () => setTrialStatus(LicenseService.getTrialStatus());
    const handleDeleted = (e: Event) => {
      const detail = (e as CustomEvent<{ deleted?: boolean }>).detail;
      setIsAccountDeleted(Boolean(detail?.deleted ?? LicenseService.isAccountDeleted()));
    };
    const handleUpdateStatus = (e: Event) => {
      const detail = (e as CustomEvent<AppUpdateState>).detail;
      if (detail) setUpdateState(detail);
    };

    window.addEventListener('ges-license-updated', syncLicense);
    window.addEventListener('ges-account-deleted', handleDeleted);
    window.addEventListener('ges-app-update-status', handleUpdateStatus);

    return () => {
      window.removeEventListener('ges-license-updated', syncLicense);
      window.removeEventListener('ges-account-deleted', handleDeleted);
      window.removeEventListener('ges-app-update-status', handleUpdateStatus);
    };
  }, []);

  // Periodic & real-time account/device heartbeat to report active device & pull remote license/revocation state
  useEffect(() => {
    CreatorLicenseService.syncCurrentAccountHeartbeat(config, activeRole);
    const onForceHeartbeat = () => {
      if (navigator.onLine) {
        CreatorLicenseService.syncCurrentAccountHeartbeat(config, activeRole);
      }
    };
    window.addEventListener('ges-force-license-heartbeat', onForceHeartbeat);
    const timer = setInterval(() => {
      if (navigator.onLine) {
        CreatorLicenseService.syncCurrentAccountHeartbeat(config, activeRole);
      }
    }, 45_000);
    return () => {
      clearInterval(timer);
      window.removeEventListener('ges-force-license-heartbeat', onForceHeartbeat);
    };
  }, [config.churchName, config.phone, config.email, config.leadPastor, activeRole]);

  // Dynamic Church Branding sync across document title
  useEffect(() => {
    if (config.churchName) {
      document.title = `${config.acronym ? `${config.acronym} — ` : ''}${config.churchName}`;
    }
  }, [config.churchName, config.acronym]);

  // Security lock listener
  useEffect(() => {
    const handleSecurityLockChanged = (e: any) => {
      const enabled = e.detail?.isLockEnabled;
      if (!enabled) {
        setIsLaunchAuthenticated(true);
        setIsAppLockOpen(false);
      }
    };

    window.addEventListener('ges-security-lock-changed', handleSecurityLockChanged);
    return () => {
      window.removeEventListener('ges-security-lock-changed', handleSecurityLockChanged);
    };
  }, []);

  const handleUniversalDataImported = (type: 'member' | 'pastoral_care' | 'contribution' | 'expense' | 'all') => {
    reloadData();
    showToast(`Données (${type}) importées avec succès dans l'application.`);
  };

  const handleRoleChanged = (newRole: UserRole) => {
    setActiveRole(newRole);
    SecurityService.setActiveRole(newRole);
    if (!SecurityService.canAccessTab(newRole, activeTab) || !SecurityService.isPastorRole(newRole)) {
      setActiveTab(SecurityService.getDefaultTabForRole(newRole));
    }
    if (!SecurityService.isPastorRole(newRole)) {
      setLatestPastorAlert(null);
    }
    showToast(`Profil actif : ${ROLE_DEFINITIONS[newRole]?.title || newRole}`);
  };

  // --- Member Handlers ---
  const handleSaveMember = (memberData: Omit<Member, 'id'> & { matricule?: string }, id?: string) => {
    if (!isPastor && !permissions.canManageMembers) {
      showToast('Accès restreint : la modification du registre des membres est réservée aux Pasteurs et au Secrétariat.');
      return;
    }
    const activeCollab = ChurchTeamSync.getActiveCollaboratorSession();
    const authorName = activeCollab ? activeCollab.name : ROLE_DEFINITIONS[activeRole]?.title || 'Pasteur Principal';

    if (id) {
      const existing = members.find((m) => m.id === id);
      if (existing) {
        const updated: Member = { 
          ...existing, 
          ...memberData,
          matricule: memberData.matricule || existing.matricule
        };
        StorageService.updateMember(updated);
        setMembers(StorageService.getMembers());
        if (selectedMemberForDetail?.id === id) {
          setSelectedMemberForDetail(updated);
        }
        ChurchTeamSync.logActivity({
          collaboratorId: activeCollab?.id,
          collaboratorName: authorName,
          role: activeRole,
          actionType: 'member_updated',
          title: 'Fiche membre mise à jour',
          description: `${authorName} a modifié la fiche de ${updated.firstName} ${updated.lastName}.`,
          dataSnippet: `Matricule: ${updated.matricule} - Téléphone: ${updated.phone || 'Non renseigné'}`,
        });
        showToast(`Fiche de ${updated.firstName} ${updated.lastName} mise à jour.`);
      }
    } else {
      const created = StorageService.addMember(memberData);
      setMembers(StorageService.getMembers());
      ChurchTeamSync.logActivity({
        collaboratorId: activeCollab?.id,
        collaboratorName: authorName,
        role: activeRole,
        actionType: 'member_added',
        title: 'Nouveau membre inscrit',
        description: `${authorName} a inscrit un nouveau fidèle : ${created.firstName} ${created.lastName}.`,
        dataSnippet: `Matricule: ${created.matricule} - Téléphone: ${created.phone || 'Non renseigné'}`,
      });
      showToast(`Nouveau membre ${created.firstName} ${created.lastName} enregistré avec matricule ${created.matricule}.`);
    }
    setIsAddMemberOpen(false);
    setMemberToEdit(null);
  };

  const handleDeleteMember = (id: string) => {
    if (!isPastor && !permissions.canManageMembers) {
      showToast('Accès restreint : la suppression d’un membre est réservée aux Pasteurs et au Secrétariat.');
      return;
    }
    StorageService.deleteMember(id);
    setMembers(StorageService.getMembers());
    if (selectedMemberForDetail?.id === id) {
      setSelectedMemberForDetail(null);
    }
    showToast('Fiche membre archivée/supprimée.');
  };

  const handleOpenPrintForm = (member?: Member | null) => {
    if (!isPastor && !permissions.canManageMembers) {
      showToast('Accès restreint : la fiche d’inscription et modification est réservée aux Pasteurs et au Secrétariat.');
      return;
    }
    setSelectedMemberForPrintForm(member || null);
    setIsPrintRegistrationFormOpen(true);
  };

  const handleUpdateMemberPhoto = (memberId: string, photoUrl: string | undefined) => {
    if (!isPastor && !permissions.canManageMembers) {
      showToast('Accès restreint : la modification de la photo membre est réservée aux Pasteurs et au Secrétariat.');
      return;
    }
    const member = members.find((m) => m.id === memberId);
    if (member) {
      const updated: Member = { ...member, photoUrl };
      StorageService.updateMember(updated);
      setMembers(StorageService.getMembers());
      if (selectedMemberForDetail?.id === memberId) {
        setSelectedMemberForDetail(updated);
      }
      showToast("Photo d'identité du membre mise à jour avec succès.");
    }
  };

  const handleImportMembers = (newMembers: Omit<Member, 'id' | 'matricule'>[]) => {
    if (!isPastor && !permissions.canManageMembers) {
      showToast('Accès restreint : l’importation de membres est réservée aux Pasteurs et au Secrétariat.');
      return;
    }
    const createdList = StorageService.addMembers(newMembers);
    setMembers(StorageService.getMembers());
    showToast(`${createdList.length} contact(s) et membre(s) importé(s) avec succès dans le répertoire GES-E-PRO.`);
  };

  const handleAutoAssignDepartments = (scope: 'demographic_only' | 'all') => {
    if (!isPastor && !permissions.canManageMembers) {
      showToast('Accès restreint : réservé aux Pasteurs et au Secrétariat.');
      return;
    }
    let updatedCount = 0;
    const nextMembers = members.map((m) => {
      const recommended = getRecommendedDepartmentByAgeAndGender(m);
      const eligible = scope === 'all' || isDemographicDepartment(m.department);
      if (eligible && m.department !== recommended) {
        updatedCount++;
        return { ...m, department: recommended };
      }
      return m;
    });
    if (updatedCount > 0) {
      StorageService.saveMembers(nextMembers);
      setMembers(nextMembers);
      showToast(`${updatedCount} membre(s) affecté(s) automatiquement à leur département selon l'âge et le sexe.`);
    } else {
      showToast('Tous les membres concernés sont déjà affectés au département correspondant à leur âge et sexe.');
    }
  };

  const handleAssignMembersToCell = (memberIds: string[], targetCellLabel: string) => {
    if (!isPastor && !permissions.canManageMembers) {
      showToast('Accès restreint : réservé aux Pasteurs et au Secrétariat.');
      return;
    }
    const idSet = new Set(memberIds);
    let updatedCount = 0;
    const nextMembers = members.map((m) => {
      if (idSet.has(m.id) && m.cellGroup !== targetCellLabel) {
        updatedCount++;
        return { ...m, cellGroup: targetCellLabel };
      }
      return m;
    });
    if (updatedCount > 0) {
      StorageService.saveMembers(nextMembers);
      setMembers(nextMembers);
      showToast(`${updatedCount} membre(s) rattaché(s) à ${targetCellLabel}.`);
    }
  };

  // --- Contribution Handlers ---
  const handleSaveContribution = (
    contribData: Omit<Contribution, 'id' | 'receiptNumber'>,
    editId?: string
  ) => {
    if (!isPastor && !permissions.canManageTreasury) {
      showToast('Accès restreint : l’enregistrement financier est réservé aux Pasteurs et au Trésorier.');
      return;
    }
    const activeCollab = ChurchTeamSync.getActiveCollaboratorSession();
    const authorName = activeCollab ? activeCollab.name : ROLE_DEFINITIONS[activeRole]?.title || 'Trésorerie';

    if (editId) {
      const existing = contributions.find((c) => c.id === editId);
      if (existing) {
        const updated: Contribution = { ...existing, ...contribData };
        StorageService.updateContribution(updated);
        setContributions(StorageService.getContributions());
        setIsAddContributionOpen(false);
        setContributionToEdit(null);
        setSelectedContributionForReceipt(updated);
        ChurchTeamSync.logActivity({
          collaboratorId: activeCollab?.id,
          collaboratorName: authorName,
          role: activeRole,
          actionType: 'contribution_added',
          title: `Recette modifiée : ${updated.amount.toLocaleString()} ${updated.currency}`,
          description: `${authorName} a modifié l'écriture de ${updated.type} (${updated.amount.toLocaleString()} ${updated.currency}).`,
          dataSnippet: `Reçu N° ${updated.receiptNumber} - Donateur: ${updated.donorName || 'Anonyme'}`,
        });
        showToast(`Recette N° ${updated.receiptNumber} mise à jour avec succès.`);
        return;
      }
    }
    const created = StorageService.addContribution(contribData);
    setContributions(StorageService.getContributions());
    setIsAddContributionOpen(false);
    setContributionToEdit(null);
    setSelectedContributionForReceipt(created);
    ChurchTeamSync.logActivity({
      collaboratorId: activeCollab?.id,
      collaboratorName: authorName,
      role: activeRole,
      actionType: 'contribution_added',
      title: `Nouvelle ${created.type.toUpperCase()} : ${created.amount.toLocaleString()} ${created.currency}`,
      description: `${authorName} a enregistré un versement de ${created.amount.toLocaleString()} ${created.currency} pour ${created.donorName || 'Fidèle'}.`,
      dataSnippet: `Reçu N° ${created.receiptNumber} - Date: ${created.date}`,
    });
    showToast(`Recette enregistrée : ${created.amount.toLocaleString()} ${created.currency} (Reçu N° ${created.receiptNumber}).`);
  };

  const handleDeleteContribution = (id: string) => {
    if (!isPastor && !permissions.canManageTreasury) {
      showToast('Accès restreint : la suppression financière est réservée aux Pasteurs et au Trésorier.');
      return;
    }
    StorageService.deleteContribution(id);
    setContributions(StorageService.getContributions());
    showToast('Écriture de recette supprimée.');
  };

  // --- Church Expenses Handlers ---
  const handleOpenAddExpense = () => {
    if (!isPastor && !permissions.canManageTreasury) {
      showToast('Accès restreint : l’ajout de dépense est réservé aux Pasteurs et au Trésorier.');
      return;
    }
    setExpenseToEdit(null);
    setIsAddEditExpenseOpen(true);
  };

  const handleOpenEditExpense = (expense: ChurchExpense) => {
    if (!isPastor && !permissions.canManageTreasury) {
      showToast('Accès restreint : la modification de dépense est réservée aux Pasteurs et au Trésorier.');
      return;
    }
    setExpenseToEdit(expense);
    setIsAddEditExpenseOpen(true);
  };

  const handleSaveExpense = (expenseData: Omit<ChurchExpense, 'id'>, id?: string) => {
    if (!isPastor && !permissions.canManageTreasury) {
      showToast('Accès restreint : l’enregistrement des dépenses est réservé aux Pasteurs et au Trésorier.');
      return;
    }
    const activeCollab = ChurchTeamSync.getActiveCollaboratorSession();
    const authorName = activeCollab ? activeCollab.name : ROLE_DEFINITIONS[activeRole]?.title || 'Trésorerie';

    if (id) {
      const existing = expenses.find((e) => e.id === id);
      if (existing) {
        const updated: ChurchExpense = { ...existing, ...expenseData };
        StorageService.updateExpense(updated);
        setExpenses(StorageService.getExpenses());
        ChurchTeamSync.logActivity({
          collaboratorId: activeCollab?.id,
          collaboratorName: authorName,
          role: activeRole,
          actionType: 'sync_update',
          title: `Dépense modifiée : ${updated.title}`,
          description: `${authorName} a modifié la dépense "${updated.title}" (${updated.amount.toLocaleString()} ${config.currency}).`,
          dataSnippet: `Bénéficiaire: ${updated.beneficiary || 'Non spécifié'}`,
        });
        showToast(`Dépense "${updated.title}" mise à jour avec succès.`);
      }
    } else {
      const created = StorageService.addExpense(expenseData);
      setExpenses(StorageService.getExpenses());
      ChurchTeamSync.logActivity({
        collaboratorId: activeCollab?.id,
        collaboratorName: authorName,
        role: activeRole,
        actionType: 'sync_update',
        title: `Nouvelle dépense : ${created.title}`,
        description: `${authorName} a enregistré une dépense de ${created.amount.toLocaleString()} ${config.currency}.`,
        dataSnippet: `Bénéficiaire: ${created.beneficiary || 'Non spécifié'} - Caisse: ${created.category || 'Générale'}`,
      });
      showToast(`Dépense de ${created.amount.toLocaleString()} ${config.currency} enregistrée.`);
    }
    setIsAddEditExpenseOpen(false);
    setExpenseToEdit(null);
  };

  const handleDeleteExpense = (id: string) => {
    if (!isPastor && !permissions.canManageTreasury) {
      showToast('Accès restreint : la suppression de dépense est réservée aux Pasteurs et au Trésorier.');
      return;
    }
    StorageService.deleteExpense(id);
    setExpenses(StorageService.getExpenses());
    showToast('Dépense retirée du registre de trésorerie.');
  };

  // --- Patrimoine & Biens Handlers ---
  const handleAddAsset = (
    assetData: Omit<ChurchAsset, 'id' | 'inventoryCode' | 'createdAt' | 'updatedAt'> & { inventoryCode?: string },
    options?: { recordAsTreasuryExpense?: boolean; expensePaymentMethod?: string }
  ) => {
    if (!isPastor && !permissions.canManageAssets) {
      showToast('Accès restreint : l’enregistrement d’un bien est réservé aux Pasteurs et au Responsable des Biens.');
      return;
    }
    const activeCollab = ChurchTeamSync.getActiveCollaboratorSession();
    const authorName = activeCollab ? activeCollab.name : ROLE_DEFINITIONS[activeRole]?.title || 'Administration';

    let created = StorageService.addAsset(assetData);

    if (options?.recordAsTreasuryExpense && (isPastor || permissions.canManageTreasury)) {
      const isPurchase =
        created.acquisitionMode === 'achat_fonds' || created.acquisitionMode === 'don_mixte';
      const isRental = created.acquisitionMode === 'location';

      if (isPurchase || isRental) {
        const expenseAmount = isRental
          ? created.rentalAmount || 0
          : created.acquisitionMode === 'don_mixte'
          ? created.churchFundsShare || 0
          : (created.unitValue || 0) * (created.quantity || 1);

        if (expenseAmount > 0) {
          const exp = StorageService.addExpense({
            title: isRental
              ? `Location Bien (${created.inventoryCode}) : ${created.name}`
              : `Acquisition Bien (${created.inventoryCode}) : ${created.name}`,
            category: isRental ? 'Loyer & Charges du Temple' : 'Sonorisation, Médias & Matériel',
            amount: expenseAmount,
            currency: created.currency || config.currency,
            date: created.acquisitionDate,
            paymentMethod: (options.expensePaymentMethod as any) || 'Espèces',
            beneficiary: isRental
              ? created.ownerOrLessorName || 'Bailleur / Loueur'
              : created.supplierOrOrigin || 'Fournisseur Patrimoine',
            receiptRef: created.invoiceOrReceiptRef || created.inventoryCode,
            serviceOrOccasion: isRental ? 'Location / Bail Patrimoine' : 'Investissement Patrimoine',
            recordedBy: authorName,
            status: 'payé',
            notes: `Dépense générée automatiquement pour le bien ${created.inventoryCode} (${created.name}).`,
          });
          created = { ...created, linkedExpenseId: exp.id };
          StorageService.updateAsset(created);
        }
      }
    }

    const modeSnippetLabel =
      created.acquisitionMode === 'don_volontaire'
        ? 'Don volontaire'
        : created.acquisitionMode === 'don_mixte'
        ? 'Co-financé Don + Église'
        : created.acquisitionMode === 'pret_determine'
        ? `Prêt durée déterminée (${created.ownerOrLessorName || 'Prêteur'})`
        : created.acquisitionMode === 'pret_indetermine'
        ? `Prêt durée indéterminée (${created.ownerOrLessorName || 'Prêteur'})`
        : created.acquisitionMode === 'location'
        ? `Bien loué / Bail (${created.ownerOrLessorName || 'Bailleur'})`
        : created.acquisitionMode === 'autre_mise_a_disposition'
        ? created.dispositionLabel || 'Autre mise à disposition'
        : 'Achat fonds église';

    const snippetValue =
      created.acquisitionMode === 'location' && created.rentalAmount
        ? `Loyer: ${created.rentalAmount.toLocaleString()} ${created.currency}`
        : `Valeur: ${((created.unitValue || 0) * (created.quantity || 1)).toLocaleString()} ${created.currency}`;

    reloadData();
    ChurchTeamSync.logActivity({
      collaboratorId: activeCollab?.id,
      collaboratorName: authorName,
      role: activeRole,
      actionType: 'asset_added',
      title: `Nouveau bien enregistré : ${created.name}`,
      description: `${authorName} a ajouté "${created.name}" (${created.inventoryCode}) au patrimoine de l'église.`,
      dataSnippet: `${modeSnippetLabel} — ${snippetValue}`,
    });
    showToast(`Bien « ${created.name} » (${created.inventoryCode}) enregistré au patrimoine.`);
  };

  const handleUpdateAsset = (updatedAsset: ChurchAsset) => {
    if (!isPastor && !permissions.canManageAssets) {
      showToast('Accès restreint : la modification du patrimoine est réservée aux Pasteurs et au Responsable des Biens.');
      return;
    }
    const activeCollab = ChurchTeamSync.getActiveCollaboratorSession();
    const authorName = activeCollab ? activeCollab.name : ROLE_DEFINITIONS[activeRole]?.title || 'Administration';
    StorageService.updateAsset(updatedAsset);
    setAssets(StorageService.getAssets());
    ChurchTeamSync.logActivity({
      collaboratorId: activeCollab?.id,
      collaboratorName: authorName,
      role: activeRole,
      actionType: 'asset_updated',
      title: `Patrimoine mis à jour : ${updatedAsset.name}`,
      description: `${authorName} a mis à jour le bien "${updatedAsset.name}" (${updatedAsset.inventoryCode}).`,
      dataSnippet: `État: ${updatedAsset.condition} • Emplacement: ${updatedAsset.location}`,
    });
    showToast(`Fiche du bien « ${updatedAsset.name} » mise à jour.`);
  };

  const handleDeleteAsset = (id: string) => {
    if (!isPastor && !permissions.canManageAssets) {
      showToast('Accès restreint : la suppression d’un bien est réservée aux Pasteurs et au Responsable des Biens.');
      return;
    }
    const target = assets.find((a) => a.id === id);
    StorageService.deleteAsset(id);
    setAssets(StorageService.getAssets());
    showToast(target ? `Bien « ${target.name} » retiré de l'inventaire.` : 'Bien retiré de l\'inventaire.');
  };

  const handleMemberCardImported = (importedMember: Member, isUpdated: boolean) => {
    if (!isPastor && !permissions.canManageMembers) {
      showToast('Accès restreint : l’importation d’une fiche membre est réservée aux Pasteurs et au Secrétariat.');
      return;
    }
    setMembers(StorageService.getMembers());
    showToast(
      isUpdated
        ? `Fiche de ${importedMember.firstName} ${importedMember.lastName} mise à jour avec succès.`
        : `Nouveau membre ${importedMember.firstName} ${importedMember.lastName} inséré avec matricule ${importedMember.matricule}.`
    );
    setSelectedMemberForDetail(importedMember);
  };

  // --- Training Program Handlers ---
  const handleSaveProgram = (
    programData: Omit<TrainingProgram, 'id' | 'code'> & { code?: string },
    existingId?: string
  ) => {
    if (!isPastor && !permissions.canManageTrainings) {
      showToast('Accès restreint : la gestion des formations est réservée aux Pasteurs.');
      return;
    }
    if (existingId) {
      const existing = trainings.find((t) => t.id === existingId);
      if (existing) {
        const nextCode = programData.code?.trim()
          ? programData.code.trim().toUpperCase().replace(/\s+/g, '-')
          : existing.code;
        const updated: TrainingProgram = {
          ...existing,
          ...programData,
          code: nextCode,
        };
        StorageService.updateTraining(updated);
        setTrainings(StorageService.getTrainings());
        showToast(`Programme "${updated.title}" (${updated.code}) mis à jour avec succès.`);
      }
    } else {
      const created = StorageService.addTraining(programData);
      setTrainings(StorageService.getTrainings());
      showToast(`Programme "${created.title}" (${created.code}) créé avec succès.`);
    }
    setIsAddProgramOpen(false);
    setProgramToEdit(null);
  };

  const handleUpdateProgram = (updated: TrainingProgram) => {
    if (!isPastor && !permissions.canManageTrainings) {
      showToast('Accès restreint : la modification des formations est réservée aux Pasteurs.');
      return;
    }
    StorageService.updateTraining(updated);
    setTrainings(StorageService.getTrainings());
    showToast(`Programme "${updated.title}" (${updated.code}) mis à jour.`);
  };

  const handleDeleteProgram = (id: string) => {
    if (!isPastor && !permissions.canManageTrainings) {
      showToast('Accès restreint : la suppression des formations est réservée aux Pasteurs.');
      return;
    }
    StorageService.deleteTraining(id);
    setTrainings(StorageService.getTrainings());
    showToast('Programme académique supprimé.');
  };

  const handleEnrollStudent = (programOrId: TrainingProgram | string, enrollment: StudentEnrollment) => {
    if (!isPastor && !permissions.canManageTrainings) {
      showToast('Accès restreint : l’inscription aux formations est réservée aux Pasteurs.');
      return;
    }
    let program: TrainingProgram | undefined;
    if (typeof programOrId === 'string') {
      program = trainings.find((t) => t.id === programOrId);
    } else {
      program = trainings.find((t) => t.id === programOrId.id) || programOrId;
    }
    if (!program) return;

    const existingEnrollments = program.enrollments || [];
    const updatedEnrollments = [
      ...existingEnrollments.filter((e) => e.memberId !== enrollment.memberId),
      enrollment,
    ];
    const updatedProgram = { ...program, enrollments: updatedEnrollments };
    StorageService.updateTraining(updatedProgram);
    setTrainings(StorageService.getTrainings());
    const refreshedMembers = StorageService.getMembers();
    setMembers(refreshedMembers);
    const member = refreshedMembers.find((m) => m.id === enrollment.memberId);
    showToast(`${member?.firstName || 'L\'étudiant'} est maintenant inscrit(e) au cours avec succès.`);
  };

  // --- Event / Culte Handlers ---
  const handleSaveEvent = (eventData: Omit<ChurchEvent, 'id'>, id?: string) => {
    if (!isPastor && !permissions.canManageEvents) {
      showToast('Accès restreint : la modification des cultes et événements est réservée aux Pasteurs.');
      return;
    }
    if (id) {
      const existing = events.find((e) => e.id === id);
      if (existing) {
        const updated: ChurchEvent = { ...existing, ...eventData };
        StorageService.updateEvent(updated);
        setEvents(StorageService.getEvents());
        showToast(`Culte "${updated.title}" mis à jour.`);
      }
    } else {
      const created = StorageService.addEvent(eventData);
      setEvents(StorageService.getEvents());
      showToast(`Nouveau culte "${created.title}" ajouté à l'agenda.`);
    }
    setIsAddEditEventOpen(false);
    setEventToEdit(null);
  };

  const handleDeleteEvent = (id: string) => {
    if (!isPastor && !permissions.canManageEvents) {
      showToast('Accès restreint : la suppression d’un culte ou événement est réservée aux Pasteurs.');
      return;
    }
    StorageService.deleteEvent(id);
    setEvents(StorageService.getEvents());
    showToast('Culte supprimé de l\'agenda.');
  };

  const handleSaveEventNotes = (eventId: string, notes: string, cultNotes: CultNote[]) => {
    const existing = events.find((e) => e.id === eventId);
    if (!existing) return;
    const updated: ChurchEvent = {
      ...existing,
      notes,
      cultNotes,
    };
    StorageService.updateEvent(updated);
    setEvents(StorageService.getEvents());
    showToast(`Notes du culte "${updated.title}" enregistrées.`);
  };

  // --- Attendance Handlers ---
  const handleSaveAttendance = (attendanceData: Omit<ServiceAttendance, 'id'>, id?: string) => {
    if (!isPastor && !permissions.canManageAttendance) {
      showToast('Accès restreint : le pointage des effectifs est réservé aux Pasteurs et au Protocole.');
      return;
    }
    const activeCollab = ChurchTeamSync.getActiveCollaboratorSession();
    const authorName = activeCollab ? activeCollab.name : ROLE_DEFINITIONS[activeRole]?.title || 'Protocole & Accueil';

    if (id) {
      const existing = attendances.find((a) => a.id === id);
      if (existing) {
        const updated: ServiceAttendance = { ...existing, ...attendanceData };
        StorageService.updateAttendance(updated);
        setAttendances(StorageService.getAttendances());
        ChurchTeamSync.logActivity({
          collaboratorId: activeCollab?.id,
          collaboratorName: authorName,
          role: activeRole,
          actionType: 'attendance_counted',
          title: `Effectif culte mis à jour : ${updated.totalAttendance} présents`,
          description: `${authorName} a mis à jour le relevé d'effectif du culte "${updated.serviceTitle}".`,
          dataSnippet: `Total: ${updated.totalAttendance} (Hommes: ${updated.menCount} | Femmes: ${updated.womenCount} | Enfants: ${updated.childrenCount})`,
        });
        showToast(`Effectif du culte "${updated.serviceTitle}" mis à jour.`);
      }
    } else {
      const created = StorageService.addAttendance(attendanceData);
      setAttendances(StorageService.getAttendances());
      ChurchTeamSync.logActivity({
        collaboratorId: activeCollab?.id,
        collaboratorName: authorName,
        role: activeRole,
        actionType: 'attendance_counted',
        title: `Présences culte enregistrées : ${created.totalAttendance} fidèles`,
        description: `${authorName} a compté les présences du culte "${created.serviceTitle}".`,
        dataSnippet: `Total: ${created.totalAttendance} (Hommes: ${created.menCount} | Femmes: ${created.womenCount} | Enfants: ${created.childrenCount})`,
      });
      showToast(`Effectif enregistré : ${created.totalAttendance} présents (${created.serviceTitle}).`);
    }
    setIsAddEditAttendanceOpen(false);
    setAttendanceToEdit(null);
    setDefaultAttendanceDate(undefined);
    setDefaultAttendanceTitle(undefined);
  };

  const handleDeleteAttendance = (id: string) => {
    if (!isPastor && !permissions.canManageAttendance) {
      showToast('Accès restreint : la suppression d’un relevé d’effectif est réservée aux Pasteurs et au Protocole.');
      return;
    }
    StorageService.deleteAttendance(id);
    setAttendances(StorageService.getAttendances());
    showToast('Relevé d\'effectif supprimé.');
  };

  // --- Settings Handlers ---
  const handleSaveConfig = (newConfig: ChurchConfig) => {
    if (!requirePastor('La configuration de l’église')) return;
    StorageService.saveConfig(newConfig);
    setConfig(newConfig);
    showToast('Paramètres généraux de l\'église enregistrés.');
  };

  // --- Post-Install Device Church Setup & Collaborator Domain Handlers ---
  const handleOpenDeviceSetup = (mandatory = false) => {
    setIsDeviceSetupMandatory(mandatory);
    setIsDeviceSetupOpen(true);
  };

  const handleOpenCollaboratorDomain = (prefill?: string) => {
    if (prefill) setCollabDomainPrefillChurch(prefill);
    setIsDeviceSetupOpen(false);
    setIsAppLockOpen(false);
    setIsSettingsOpen(false);
    setIsInstallModalOpen(false);
    setIsChurchTeamSyncOpen(false);
    setIsCollaboratorDomainOpen(true);
  };

  const handleDeviceChurchLinked = (churchMeta: {
    churchName?: string;
    acronym?: string;
    churchCommunityCode?: string;
    churchMasterPhone?: string;
    churchMasterGoogleEmail?: string;
  }) => {
    const current = StorageService.getConfig();
    const hasSavedLocalProfile =
      ChurchTeamSync.hasExistingAccountOrSavedData() &&
      Boolean(typeof localStorage !== 'undefined' && localStorage.getItem('midf_config_v1'));

    const updatedCfg: ChurchConfig = {
      ...current,
      churchName: hasSavedLocalProfile
        ? current.churchName || churchMeta.churchName || ''
        : churchMeta.churchName || current.churchName,
      acronym: hasSavedLocalProfile
        ? current.acronym || churchMeta.acronym || ''
        : churchMeta.acronym || current.acronym,
      phone: hasSavedLocalProfile
        ? current.phone || churchMeta.churchMasterPhone || ''
        : churchMeta.churchMasterPhone || current.phone,
      email: hasSavedLocalProfile
        ? current.email || churchMeta.churchMasterGoogleEmail || ''
        : churchMeta.churchMasterGoogleEmail || current.email,
    };
    StorageService.saveConfig(updatedCfg);
    setConfig(updatedCfg);
    reloadData();
    setIsDeviceSetupOpen(false);
    setIsDeviceSetupMandatory(false);
    showToast(
      `Appareil rattaché à « ${updatedCfg.churchName} »${
        churchMeta.churchCommunityCode ? ` (${churchMeta.churchCommunityCode})` : ''
      }.`
    );
  };

  const handleConfigureNewChurch = (newChurch: {
    churchName: string;
    phone: string;
    email: string;
    code: string;
  }) => {
    const current = StorageService.getConfig();
    const updatedCfg: ChurchConfig = {
      ...current,
      churchName: newChurch.churchName,
      phone: newChurch.phone || current.phone,
      email: newChurch.email || current.email,
    };
    StorageService.saveConfig(updatedCfg);
    setConfig(updatedCfg);

    const teamCfg = ChurchTeamSync.getConnectionConfig(updatedCfg);
    ChurchTeamSync.saveConnectionConfig({
      ...teamCfg,
      churchMasterPhone: newChurch.phone || teamCfg.churchMasterPhone,
      churchMasterGoogleEmail: newChurch.email || teamCfg.churchMasterGoogleEmail,
      churchCommunityCode: newChurch.code,
    });

    ChurchTeamSync.markDeviceChurchLinked({
      identifier: newChurch.code,
      matchedBy: 'code',
      churchCode: newChurch.code,
      churchName: newChurch.churchName,
    });

    cloudSyncService.pushFullSync();
    setIsDeviceSetupOpen(false);
    setIsDeviceSetupMandatory(false);
    showToast(`Église « ${newChurch.churchName} » initialisée (Code : ${newChurch.code}).`);
  };

  const handleCollaboratorAuthenticated = (role: UserRole, collaborator?: CollaboratorAccount) => {
    handleRoleChanged(role);
    setIsLaunchAuthenticated(true);
    sessionStorage.setItem('ges_app_authenticated', 'true');
    setIsAppLockOpen(false);
    setIsCollaboratorDomainOpen(false);
    setIsDeviceSetupOpen(false);
    setIsDeviceSetupMandatory(false);

    if (isCollaboratorDomainStandalone && typeof window !== 'undefined') {
      setIsCollaboratorDomainStandalone(false);
      window.history.replaceState({}, '', '/');
    }

    reloadData();
    const userKey = ThemeService.resolveUserKey(role, collaborator || ChurchTeamSync.getActiveCollaboratorSession());
    ThemeService.applyContextualTheme(userKey, isPastoralBoxOpen ? 'pastoral' : activeTab);
    if (collaborator) {
      showToast(
        `Bienvenue ${collaborator.name} ! Espace « ${ROLE_DEFINITIONS[role]?.title || role} » activé.`
      );
    }
  };

  if (isCollaboratorDomainStandalone) {
    return (
      <CollaboratorDomainModal
        isOpen={true}
        isStandaloneDomain={true}
        initialChurchIdentifier={collabDomainPrefillChurch}
        config={config}
        onExitDomainToApp={() => {
          setIsCollaboratorDomainStandalone(false);
          if (typeof window !== 'undefined') {
            window.history.replaceState({}, '', '/');
          }
        }}
        onAuthenticated={handleCollaboratorAuthenticated}
      />
    );
  }

  if (isAccountDeleted) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-slate-900 border-2 border-rose-500/60 rounded-3xl p-6 text-center space-y-4 shadow-2xl">
          <div className="w-16 h-16 rounded-2xl bg-rose-500/20 text-rose-400 mx-auto flex items-center justify-center">
            <ShieldAlert className="w-9 h-9" />
          </div>
          <h1 className="text-xl font-black text-white">Compte ou Appareil Désactivé</h1>
          <p className="text-xs text-slate-300 leading-relaxed">
            {LicenseService.getAccountDeletedReason() ||
              "Ce compte ou appareil a été désactivé par le concepteur de l'application GES-E-PRO. L'accès depuis cet appareil n'est plus autorisé."}
          </p>
          <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700 text-[11px] text-slate-300">
            Support & Réactivation : <strong>Prince Abel (+225 07 47 15 82 45)</strong>
          </div>
          <div className="flex flex-col gap-2 pt-2">
            <a
              href="https://wa.me/2250747158245?text=Bonjour%20Prince%20Abel%2C%20mon%20compte%20GES-E-PRO%20a%20%C3%A9t%C3%A9%20supprim%C3%A9%20ou%20d%C3%A9sactiv%C3%A9."
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs"
            >
              Contacter le concepteur sur WhatsApp
            </a>
            <button
              type="button"
              onClick={() => CreatorLicenseService.syncCurrentAccountHeartbeat(config, activeRole)}
              className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs cursor-pointer"
            >
              Vérifier le statut du compte
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen ges-app-canvas text-slate-900 dark:text-slate-100 font-sans flex flex-col selection:bg-amber-500 selection:text-slate-950 transition-colors duration-200">
      {/* Offline Status Badge */}
      <OfflineIndicator />

      {/* Floating 1-Click PWA Install Window */}
      <FloatingPWAInstallPrompt
        onOpenInstallGuide={() => setIsInstallModalOpen(true)}
        onInstallSuccess={() => showToast('Application GES-E-PRO installée avec succès !')}
      />

      {/* Automatic App Update Ready Banner (1-Click Non-Destructive Update) */}
      {updateState.updateAvailable && !isUpdateBannerDismissed && (
        <div className="bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 text-slate-950 px-4 py-2 text-xs font-bold flex flex-wrap items-center justify-between gap-2 shadow-md z-40">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>
              Nouvelle mise à jour GES-E-PRO v{updateState.latestVersion} disponible pour cet appareil (vos données restent 100% conservées).
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={updateState.isApplying}
              onClick={() => appUpdateService.applyUpdateAndReload(false)}
              className="px-3 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 text-amber-400 font-black flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${updateState.isApplying ? 'animate-spin' : ''}`} />
              <span>{updateState.isApplying ? 'Mise à jour...' : 'Mettre à jour maintenant'}</span>
            </button>
            <button
              type="button"
              onClick={() => setIsUpdateBannerDismissed(true)}
              className="p-1 rounded-lg hover:bg-black/10 text-slate-900 cursor-pointer"
              title="Masquer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Live Pastor Absence & Urgent Visit Floating Alert */}
      {isPastor && latestPastorAlert && (
        <div className="fixed bottom-20 right-4 z-[90] max-w-md w-[calc(100%-2rem)] bg-slate-900 text-white rounded-2xl shadow-2xl border-2 border-rose-500 p-4 space-y-2.5 animate-in fade-in slide-in-from-bottom-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                <BellRing className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-black uppercase tracking-wider text-rose-300">
                  Alerte Pasteur • Urgence {latestPastorAlert.urgency}
                </p>
                <h4 className="text-xs sm:text-sm font-bold text-white leading-snug">
                  {latestPastorAlert.title}
                </h4>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setLatestPastorAlert(null)}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer shrink-0"
              title="Fermer l'alerte"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-slate-200 leading-relaxed">
            {latestPastorAlert.message}
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                VisitAutomationService.markAlertRead(latestPastorAlert.id);
                setLatestPastorAlert(null);
                setIsPastorAlertsOpen(true);
              }}
              className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
            >
              Ouvrir Alertes Pasteur
            </button>
            <button
              type="button"
              onClick={() => {
                setLatestPastorAlert(null);
                setIsVisitsAgendaOpen(true);
              }}
              className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
            >
              Agenda Visites
            </button>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-2xl border border-slate-700 flex items-center gap-2.5 text-xs animate-in slide-in-from-bottom-5">
          <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
          <span className="flex-1">{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer ml-1"
            title="Fermer cette notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Navigation Header */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={handleSetActiveTab}
        config={config}
        activeRole={activeRole}
        trialStatus={trialStatus}
        onQuickSwitchRole={handleRoleChanged}
        onOpenLockModal={() => setIsAppLockOpen(true)}
        onOpenTrialModal={() => {
          if (!requirePastor('La gestion de licence')) return;
          setIsTrialModalOpen(true);
        }}
        onOpenMultiPlatform={() => setIsMultiPlatformOpen(true)}
        onLockApp={() => {
          try {
            sessionStorage.removeItem('ges_app_authenticated');
          } catch {
            // ignore storage errors
          }
          setIsLaunchAuthenticated(false);
          setIsAppLockOpen(true);
        }}
        onOpenUniversalImport={() => {
          const allowed = getAllowedImportRubricsForRole(activeRole);
          if (allowed && allowed.length === 0) {
            showToast("Accès restreint : l'importation n'est pas autorisée pour votre profil.");
            return;
          }
          const preferred: ImportRubric =
            activeTab === 'contributions'
              ? 'treasury'
              : activeTab === 'events'
              ? 'events'
              : activeTab === 'trainings'
              ? 'trainings'
              : 'members';
          setCurrentImportRubric(allowed ? (allowed.includes(preferred) ? preferred : allowed[0]) : preferred);
          setIsUniversalImportOpen(true);
        }}
        onOpenUniversalExport={() => {
          const allowed = getAllowedExportRubricsForRole(activeRole);
          if (allowed && allowed.length === 0) {
            showToast("Accès restreint : l'exportation n'est pas autorisée pour votre profil.");
            return;
          }
          const preferred: ExportRubric =
            activeTab === 'contributions'
              ? 'treasury'
              : activeTab === 'events'
              ? 'events'
              : activeTab === 'trainings'
              ? 'trainings'
              : 'members';
          setCurrentExportRubric(allowed ? (allowed.includes(preferred) ? preferred : allowed[0]) : preferred);
          setIsExportModalOpen(true);
        }}
        onOpenPrayerCalendar={() => {
          if (!requirePastor('Le calendrier de prière')) return;
          setIsPrayerCalendarOpen(true);
        }}
        onOpenSettings={() => {
          if (!requirePastor('La configuration de l’église')) return;
          setIsSettingsOpen(true);
        }}
        onOpenInstallModal={() => setIsInstallModalOpen(true)}
        onOpenCardDesigner={() => handleOpenCardDesigner()}
        onOpenCardsShowcase={() => {
          if (!isPastor && !permissions.canManageMembers) {
            showToast('Accès restreint : la galerie des cartes est réservée aux Pasteurs et au Secrétariat.');
            return;
          }
          setIsCardsShowcaseOpen(true);
        }}
        onOpenBatchCardPrint={() => handleOpenBatchCardPrint()}
        onOpenCommunionTracking={() => {
          if (!requirePastor('Le suivi de Sainte-Cène')) return;
          setIsCommunionTrackingOpen(true);
        }}
        onOpenChildDedication={() => {
          if (!requirePastor('La présentation des enfants')) return;
          setIsChildDedicationOpen(true);
        }}
        onOpenDemographics={() => {
          if (!requirePastor('Les statistiques démographiques')) return;
          setIsDemographicsOpen(true);
        }}
        onOpenChurchTeamSync={() => {
          if (!requirePastor('La synchronisation et gestion d’équipe')) return;
          setIsChurchTeamSyncOpen(true);
        }}
        onOpenShareAccessModal={() => {
          if (!requirePastor('Le partage d’accès')) return;
          setIsShareAccessModalOpen(true);
        }}
        onOpenHomeCells={() => {
          if (!requirePastor('La gestion des cellules de maison')) return;
          setIsHomeCellsOpen(true);
        }}
        onOpenChurchesModal={() => {
          if (!requirePastor('La supervision multi-églises')) return;
          setIsChurchesOpen(true);
        }}
        onOpenUpdatesModal={() => setIsUpdatesOpen(true)}
        onOpenHelp={() => setIsHelpOpen(true)}
        onOpenPresentation={() => setIsPresentationOpen(true)}
        onOpenNotificationPermission={() => setIsNotificationModalOpen(true)}
        onOpenCreatorAdmin={() => {
          if (!requirePastor('L’administration licence')) return;
          setIsCreatorAdminOpen(true);
        }}
        onQuickAddMember={() => {
          if (!isPastor && !permissions.canManageMembers) {
            showToast('Accès restreint : la création de membre est réservée aux Pasteurs et au Secrétariat.');
            return;
          }
          setMemberToEdit(null);
          setIsAddMemberOpen(true);
        }}
        onQuickAddContribution={() => {
          if (!isPastor && !permissions.canManageTreasury) {
            showToast('Accès restreint : la Trésorerie est réservée aux Pasteurs et au Trésorier.');
            return;
          }
          setContributionToEdit(null);
          setIsAddContributionOpen(true);
        }}
        onQuickAddExpense={() => {
          if (!isPastor && !permissions.canManageTreasury) {
            showToast('Accès restreint : les dépenses sont réservées aux Pasteurs et au Trésorier.');
            return;
          }
          handleOpenAddExpense();
        }}
        onQuickAddTraining={() => {
          if (!requirePastor('La création de formation')) return;
          setIsAddProgramOpen(true);
        }}
        onQuickAddEvent={() => {
          if (!requirePastor('La planification des cultes')) return;
          setEventToEdit(null);
          setIsAddEditEventOpen(true);
        }}
        onOpenPastoralBox={() => {
          if (!isPastor && !permissions.canManagePastoral) {
            showToast('Accès restreint : la Boîte Pastorale est réservée aux profils pastoraux et missionnaires.');
            return;
          }
          setIsPastoralBoxOpen(true);
        }}
        onOpenCollaboratorDomain={() => handleOpenCollaboratorDomain()}
        onOpenDeviceSetup={() => {
          if (!requirePastor('La configuration d’appareil')) return;
          handleOpenDeviceSetup(false);
        }}
        onOpenWhatsAppHub={() => handleOpenWhatsAppHub({ tab: 'broadcast' })}
        onOpenQrScanner={() => {
          if (!isPastor && !permissions.canManageAttendance) {
            showToast('Accès restreint : le pointage QR est réservé aux profils autorisés.');
            return;
          }
          setIsQrScannerOpen(true);
        }}
        onOpenDevicePermissions={() => handleOpenDevicePermissions('all')}
        onOpenPastorAlerts={() => {
          if (!requirePastor('Les alertes pastorales')) return;
          setIsPastorAlertsOpen(true);
        }}
        onOpenUniversalDocumentScanner={() => handleOpenUniversalDocScanner('auto')}
        onOpenMySignatureStamp={() => setIsMySignatureStampOpen(true)}
        onOpenThemeCustomizer={() => setIsThemeCustomizerOpen(true)}
      />

      {/* Global Notification Permission Banner (if not yet granted) */}
      <NotificationBanner onOpenModal={() => setIsNotificationModalOpen(true)} />

      {/* Main App Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'dashboard' && (
          <Dashboard
            members={members}
            contributions={contributions}
            expenses={expenses}
            trainings={trainings}
            events={events}
            assets={assets}
            config={config}
            activeRole={activeRole}
            onNavigateToMembers={() => handleSetActiveTab('members')}
            onNavigateToContributions={() => handleSetActiveTab('contributions')}
            onNavigateToAssets={() => handleSetActiveTab('assets')}
            onNavigateToTrainings={() => handleSetActiveTab('trainings')}
            onNavigateToEvents={() => handleSetActiveTab('events')}
            onNavigateToReport={() => handleSetActiveTab('report')}
            onSelectMember={(m) => {
              if (!isPastor && !permissions.canViewMembersDirectory) return;
              setSelectedMemberForDetail(m);
            }}
            onViewReceipt={(c) => {
              if (!isPastor && !permissions.canViewTreasury) return;
              setSelectedContributionForReceipt(c);
            }}
            onOpenInstallModal={() => setIsInstallModalOpen(true)}
            onOpenSettings={() => {
              if (!requirePastor('La configuration de l’église')) return;
              setIsSettingsOpen(true);
            }}
            onAddExpense={() => {
              if (!isPastor && !permissions.canManageTreasury) {
                showToast('Accès restreint : les dépenses sont réservées aux Pasteurs et au Trésorier.');
                return;
              }
              handleOpenAddExpense();
            }}
            onOpenHelp={() => setIsHelpOpen(true)}
            onOpenPresentation={() => setIsPresentationOpen(true)}
            onOpenPrayerCalendar={() => {
              if (!requirePastor('Le calendrier de prière')) return;
              setIsPrayerCalendarOpen(true);
            }}
            onOpenChurchTeamSync={() => {
              if (!requirePastor('La gestion de l’équipe')) return;
              setIsChurchTeamSyncOpen(true);
            }}
            onOpenPastoralBox={() => {
              if (!isPastor && !permissions.canManagePastoral) {
                showToast('Accès restreint : la Boîte Pastorale est réservée aux profils pastoraux et missionnaires.');
                return;
              }
              setIsPastoralBoxOpen(true);
            }}
            onOpenQrScanner={() => {
              if (!isPastor && !permissions.canManageAttendance) return;
              setIsQrScannerOpen(true);
            }}
            onOpenUniversalDocumentScanner={() => handleOpenUniversalDocScanner('auto')}
          />
        )}

        {activeTab === 'report' && (
          !SecurityService.canAccessTab(activeRole, 'report') ? (
            <RestrictedAccessView
              moduleName="Effectifs & Rapport Hebdomadaire"
              moduleDescription="Ce module d'effectifs et de suivi des cultes est réservé aux Pasteurs ainsi qu'aux collaborateurs du Secrétariat, Protocole et Communication."
              currentRole={activeRole}
              onUnlockOrSwitchRole={() => setIsAppLockOpen(true)}
            />
          ) : (
            <WeeklyReportView
              members={members}
              contributions={contributions}
              events={events}
              attendances={attendances}
              config={config}
              canViewFinances={isPastor || Boolean(permissions.canViewTreasury)}
              canManageAttendance={isPastor || Boolean(permissions.canManageAttendance)}
              canManageContributions={isPastor || Boolean(permissions.canManageTreasury)}
              onAddAttendance={(defaultDate, defaultTitle) => {
                if (!isPastor && !permissions.canManageAttendance) {
                  showToast('Accès restreint : la saisie des effectifs est réservée aux Pasteurs et au Protocole.');
                  return;
                }
                setAttendanceToEdit(null);
                setDefaultAttendanceDate(defaultDate);
                setDefaultAttendanceTitle(defaultTitle);
                setIsAddEditAttendanceOpen(true);
              }}
              onEditAttendance={(att) => {
                if (!isPastor && !permissions.canManageAttendance) {
                  showToast('Accès restreint : la modification des effectifs est réservée aux Pasteurs et au Protocole.');
                  return;
                }
                setAttendanceToEdit(att);
                setDefaultAttendanceDate(undefined);
                setDefaultAttendanceTitle(undefined);
                setIsAddEditAttendanceOpen(true);
              }}
              onDeleteAttendance={handleDeleteAttendance}
              onAddContribution={() => {
                if (!isPastor && !permissions.canManageTreasury) {
                  showToast('Accès restreint : la saisie financière est réservée aux Pasteurs et au Trésorier.');
                  return;
                }
                setContributionToEdit(null);
                setIsAddContributionOpen(true);
              }}
              onViewReceipt={(c) => {
                if (!isPastor && !permissions.canViewTreasury) return;
                setSelectedContributionForReceipt(c);
              }}
              onOpenQrScanner={(isPastor || Boolean(permissions.canManageAttendance)) ? () => setIsQrScannerOpen(true) : undefined}
            />
          )
        )}

        {activeTab === 'events' && (
          !SecurityService.canAccessTab(activeRole, 'events') ? (
            <RestrictedAccessView
              moduleName="Cultes & Agenda Pastoral"
              moduleDescription="La planification des cultes, l'ordre de service et les prédications sont réservés aux Pasteurs (et au Secrétariat Général en consultation seule)."
              currentRole={activeRole}
              onUnlockOrSwitchRole={() => setIsAppLockOpen(true)}
            />
          ) : (
            <EventsView
              events={events}
              config={config}
              activeRole={activeRole}
              canManageEvents={isPastor || Boolean(permissions.canManageEvents)}
              onAddEvent={() => {
                if (!isPastor && !permissions.canManageEvents) return;
                setEventToEdit(null);
                setIsAddEditEventOpen(true);
              }}
              onEditEvent={(evt) => {
                if (!isPastor && !permissions.canManageEvents) return;
                setEventToEdit(evt);
                setIsAddEditEventOpen(true);
              }}
              onDeleteEvent={handleDeleteEvent}
              onSaveEventNotes={handleSaveEventNotes}
              onNavigateToReport={() => handleSetActiveTab('report')}
              onOpenExport={() => {
                setCurrentExportRubric('events');
                setIsExportModalOpen(true);
              }}
              onOpenImport={(isPastor || Boolean(permissions.canManageEvents)) ? () => {
                setCurrentImportRubric('events');
                setIsUniversalImportOpen(true);
              } : undefined}
              onOpenQrScanner={(isPastor || Boolean(permissions.canManageAttendance)) ? () => setIsQrScannerOpen(true) : undefined}
            />
          )
        )}

        {activeTab === 'members' && (
          !SecurityService.canAccessTab(activeRole, 'members') ? (
            <RestrictedAccessView
              moduleName="Répertoire des Membres & Fidèles"
              moduleDescription="L'annuaire et les fiches des membres sont strictement réservés aux Pasteurs, au Secrétariat Général et au Service Communication (en lecture seule pour le suivi)."
              currentRole={activeRole}
              onUnlockOrSwitchRole={() => setIsAppLockOpen(true)}
            />
          ) : (
            <MembersView
              members={members}
              onSelectMember={(m) => setSelectedMemberForDetail(m)}
              onAddMember={() => {
                if (!isPastor && !permissions.canManageMembers) return;
                setMemberToEdit(null);
                setIsAddMemberOpen(true);
              }}
              onEditMember={(m) => {
                if (!isPastor && !permissions.canManageMembers) return;
                setMemberToEdit(m);
                setIsAddMemberOpen(true);
              }}
              onDeleteMember={(id) => {
                if (!isPastor && !permissions.canManageMembers) return;
                handleDeleteMember(id);
              }}
              onShowBadge={(m) => {
                if (!isPastor && !permissions.canManageMembers) return;
                setSelectedMemberForBadge(m);
              }}
              onAutoAssignDepartments={handleAutoAssignDepartments}
              onAssignMembersToCell={handleAssignMembersToCell}
              onCreateCellForNeighborhood={(nb) => {
                if (!requirePastor('La création d’une cellule de maison')) return;
                setPrefillCellNeighborhood(nb);
                setHomeCellsInitialTab('cells');
                setIsHomeCellsOpen(true);
              }}
              onOpenCardDesigner={(m, type) => handleOpenCardDesigner(m, type)}
              onOpenCardsShowcase={() => {
                if (!isPastor && !permissions.canManageMembers) return;
                setIsCardsShowcaseOpen(true);
              }}
              onOpenBatchCardPrint={handleOpenBatchCardPrint}
              onOpenCommunionTracking={() => {
                if (!requirePastor('Le suivi de Sainte-Cène')) return;
                setIsCommunionTrackingOpen(true);
              }}
              onOpenChildDedication={() => {
                if (!requirePastor('La présentation des enfants')) return;
                setIsChildDedicationOpen(true);
              }}
              onOpenDemographics={() => {
                if (!requirePastor('Les statistiques démographiques')) return;
                setIsDemographicsOpen(true);
              }}
              onOpenWhatsApp={(m) => handleOpenWhatsAppHub({ member: m, tab: 'individual' })}
              onOpenWhatsAppHub={(opts) =>
                handleOpenWhatsAppHub({
                  tab: opts?.tab || 'broadcast',
                  department: opts?.department,
                })
              }
              onOpenAnnualTithingCertificate={(m) => {
                if (!isPastor && !permissions.canViewTreasury) {
                  showToast('Accès restreint : les attestations de dîmes relèvent de la Trésorerie.');
                  return;
                }
                setAnnualTithingMember(m);
                setIsAnnualTithingOpen(true);
              }}
              onOpenPrintForm={(m) => {
                if (!isPastor && !permissions.canManageMembers) return;
                handleOpenPrintForm(m);
              }}
              onOpenExport={(isPastor || permissions.canManageMembers) ? () => {
                setCurrentExportRubric('members');
                setIsExportModalOpen(true);
              } : undefined}
              onOpenImport={() => {
                if (!isPastor && !permissions.canManageMembers) return;
                setCurrentImportRubric('members');
                setIsUniversalImportOpen(true);
              }}
              onOpenUniversalImport={() => {
                if (!isPastor && !permissions.canManageMembers) return;
                setCurrentImportRubric('members');
                setIsUniversalImportOpen(true);
              }}
              onOpenVisitsAgenda={() => {
                if (!requirePastor('L’agenda des visites pastorales')) return;
                setIsVisitsAgendaOpen(true);
              }}
              onOpenStorageFolder={() => {
                if (!isPastor && !permissions.canManageMembers) return;
                setIsStorageFolderOpen(true);
              }}
              onOpenHomeCells={() => {
                if (!requirePastor('Les cellules de maison')) return;
                setPrefillCellNeighborhood(null);
                setHomeCellsInitialTab('cells');
                setIsHomeCellsOpen(true);
              }}
              onMemberImported={handleMemberCardImported}
              onOpenQrScanner={(isPastor || permissions.canManageAttendance) ? () => setIsQrScannerOpen(true) : undefined}
              onOpenUniversalDocumentScanner={() => handleOpenUniversalDocScanner('member')}
              filterCell={filterCell}
              onOpenPastoralCard={(m) => {
                if (!requirePastor('La Carte Pastorale & Missionnaire')) return;
                setSelectedMemberForPastoralCard(m || null);
                setIsPastoralCardOpen(true);
              }}
              canManageMembers={isPastor || Boolean(permissions.canManageMembers)}
              canViewPrivateDetails={isPastor || Boolean(permissions.canViewMemberPrivateDetails)}
              canViewTreasury={isPastor || Boolean(permissions.canViewTreasury)}
              canViewTrainings={isPastor || Boolean(permissions.canViewTrainings || permissions.canManageTrainings)}
              isPastor={isPastor}
            />
          )
        )}

        {activeTab === 'contributions' && (
          !SecurityService.canAccessTab(activeRole, 'contributions') ? (
            <RestrictedAccessView
              moduleName="Trésorerie & Finances"
              moduleDescription="Les dîmes, offrandes, dépenses et bilans financiers sont réservés aux Pasteurs et au Trésorier Général (consultation seule pour le Secrétariat Général)."
              currentRole={activeRole}
              onUnlockOrSwitchRole={() => setIsAppLockOpen(true)}
            />
          ) : (
            <ContributionsView
              contributions={contributions}
              expenses={expenses}
              config={config}
              members={members}
              canManageTreasury={isPastor || Boolean(permissions.canManageTreasury)}
              onAddContribution={() => {
                if (!isPastor && !permissions.canManageTreasury) return;
                setContributionToEdit(null);
                setIsAddContributionOpen(true);
              }}
              onEditContribution={(isPastor || permissions.canManageTreasury) ? (contrib) => {
                setContributionToEdit(contrib);
                setIsAddContributionOpen(true);
              } : undefined}
              onDeleteContribution={handleDeleteContribution}
              onViewReceipt={(c) => setSelectedContributionForReceipt(c)}
              onOpenAnnualTithingCertificate={(m) => {
                setAnnualTithingMember(m || members[0] || null);
                setIsAnnualTithingOpen(true);
              }}
              onUpdateConfig={isPastor ? handleSaveConfig : undefined}
              onAddExpense={handleOpenAddExpense}
              onEditExpense={handleOpenEditExpense}
              onDeleteExpense={handleDeleteExpense}
              onAddContributionForMember={(isPastor || permissions.canManageTreasury) ? (member, eventTitle, remainingAmount) => {
                setContributionToEdit({
                  id: '',
                  receiptNumber: '',
                  memberId: member.id,
                  donorName: `${member.firstName} ${member.lastName}`,
                  amount: remainingAmount > 0 ? remainingAmount : 10000,
                  type: 'Don Spécial',
                  paymentMethod: 'Orange Money',
                  date: new Date().toISOString().split('T')[0],
                  notes: `Cotisation : ${eventTitle}`,
                  recordedBy: 'Trésorerie Centrale',
                  serviceOrCulte: 'Autre Événement Spécial',
                  createdAt: new Date().toISOString(),
                });
                setIsAddContributionOpen(true);
              } : undefined}
              onOpenStorageFolder={() => setIsStorageFolderOpen(true)}
              onOpenExport={() => {
                setCurrentExportRubric('treasury');
                setIsExportModalOpen(true);
              }}
              onOpenImport={(isPastor || permissions.canManageTreasury) ? () => {
                setCurrentImportRubric('treasury');
                setIsUniversalImportOpen(true);
              } : undefined}
              onOpenFinancialReport={() => handleSetActiveTab('financial_report')}
            />
          )
        )}

        {activeTab === 'financial_report' && (
          !SecurityService.canAccessTab(activeRole, 'financial_report') ? (
            <RestrictedAccessView
              moduleName="Rapport Financier"
              moduleDescription="Les états financiers consolidés, analyses graphiques et bilans A4 sont réservés aux Pasteurs, à la Trésorerie Générale et au Secrétariat Général (consultation seule)."
              currentRole={activeRole}
              onUnlockOrSwitchRole={() => setIsAppLockOpen(true)}
            />
          ) : (
            <FinancialReportView
              contributions={contributions}
              expenses={expenses}
              config={config}
              canManageTreasury={isPastor || Boolean(permissions.canManageTreasury)}
              onNavigateToTreasury={() => handleSetActiveTab('contributions')}
              onViewReceipt={(c) => setSelectedContributionForReceipt(c)}
            />
          )
        )}

        {activeTab === 'assets' && (
          !SecurityService.canAccessTab(activeRole, 'assets') ? (
            <RestrictedAccessView
              moduleName="Biens & Patrimoine de l'Église"
              moduleDescription="L'inventaire des biens, acquisitions, dons matériels et sorties de matériel est réservé aux Pasteurs et au Responsable Gestion des Biens."
              currentRole={activeRole}
              onUnlockOrSwitchRole={() => setIsAppLockOpen(true)}
            />
          ) : (
            <AssetsView
              assets={assets}
              config={config}
              members={members}
              canManageAssets={Boolean(permissions.canManageAssets)}
              canRecordTreasuryExpense={isPastor || Boolean(permissions.canManageTreasury)}
              onAddAsset={handleAddAsset}
              onUpdateAsset={handleUpdateAsset}
              onDeleteAsset={handleDeleteAsset}
            />
          )
        )}

        {activeTab === 'trainings' && (
          !SecurityService.canAccessTab(activeRole, 'trainings') ? (
            <RestrictedAccessView
              moduleName="Formations & Écoles de Délivrance"
              moduleDescription="Les manuels doctrinaux, cours d'affermissement et programmes de discipulat sont réservés aux Pasteurs (et au Secrétariat Général en consultation seule)."
              currentRole={activeRole}
              onUnlockOrSwitchRole={() => setIsAppLockOpen(true)}
            />
          ) : (
            <TrainingView
              trainings={trainings}
              members={members}
              config={config}
              canManageTrainings={isPastor || Boolean(permissions.canManageTrainings)}
              onAddProgram={() => {
                if (!isPastor && !permissions.canManageTrainings) return;
                setProgramToEdit(null);
                setIsAddProgramOpen(true);
              }}
              onEditProgram={(isPastor || Boolean(permissions.canManageTrainings)) ? (prog) => {
                setProgramToEdit(prog);
                setIsAddProgramOpen(true);
              } : undefined}
              onDeleteProgram={handleDeleteProgram}
              onUpdateProgram={handleUpdateProgram}
              onEnrollStudent={(prog) => {
                if (!isPastor && !permissions.canManageTrainings) return;
                setProgramForEnrollment(prog);
              }}
              onViewCertificate={(m, p, e) =>
                setCertificateDetails({ member: m, program: p, enrollment: e })
              }
              onOpenExport={() => {
                setCurrentExportRubric('trainings');
                setIsExportModalOpen(true);
              }}
              onOpenImport={(isPastor || Boolean(permissions.canManageTrainings)) ? () => {
                setCurrentImportRubric('trainings');
                setIsUniversalImportOpen(true);
              } : undefined}
              onSaveConfig={isPastor ? handleSaveConfig : undefined}
            />
          )
        )}
      </main>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 text-xs py-6 border-t border-slate-800 mt-12 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-white border border-amber-500/40 p-0.5 text-slate-950 flex items-center justify-center overflow-hidden shrink-0">
              {config.logoUrl ? (
                <img src={config.logoUrl} alt={config.acronym} className="w-full h-full object-contain" referrerPolicy="no-referrer" />
              ) : (
                <Cross className="w-4 h-4 text-amber-400 stroke-[2.5]" />
              )}
            </div>
            <span className="font-semibold text-slate-200">
              {config.acronym} — {config.churchName}
            </span>
          </div>

          <div className="flex items-center gap-4 text-slate-400 text-[11px]">
            <span>{config.address}</span>
            <span>•</span>
            <span>Tél: {config.phone}</span>
          </div>

          <div className="flex items-center gap-1 text-[11px] text-amber-400 font-serif">
            <Heart className="w-3.5 h-3.5 fill-amber-400/20" />
            <span>À Dieu seul soit toute la Gloire</span>
          </div>
        </div>
      </footer>

      {/* --- Modals Portal Area --- */}

      {/* 1. Add / Edit Event Modal */}
      <AddEditEventModal
        isOpen={isAddEditEventOpen}
        eventToEdit={eventToEdit}
        onClose={() => {
          setIsAddEditEventOpen(false);
          setEventToEdit(null);
        }}
        onSave={handleSaveEvent}
      />

      {/* 2. Add / Edit Member Modal */}
      {isAddMemberOpen && (
        <AddMemberModal
          memberToEdit={memberToEdit}
          onClose={() => {
            setIsAddMemberOpen(false);
            setMemberToEdit(null);
          }}
          onSave={handleSaveMember}
          onPrintBlankForm={() => handleOpenPrintForm(null)}
          onOpenHomeCells={() => setIsHomeCellsOpen(true)}
          onOpenDevicePermissions={(focus) => handleOpenDevicePermissions(focus || 'microphone')}
        />
      )}

      {/* 3. Member Detail Modal */}
      {selectedMemberForDetail && (
        <MemberDetailModal
          member={selectedMemberForDetail}
          contributions={contributions}
          trainings={trainings}
          config={config}
          onClose={() => setSelectedMemberForDetail(null)}
          onEdit={() => {
            const m = selectedMemberForDetail;
            setSelectedMemberForDetail(null);
            setMemberToEdit(m);
            setIsAddMemberOpen(true);
          }}
          onShowBadge={() => {
            const m = selectedMemberForDetail;
            setSelectedMemberForDetail(null);
            setSelectedMemberForBadge(m);
          }}
          onOpenCardDesigner={(m, type) => {
            setSelectedMemberForDetail(null);
            handleOpenCardDesigner(m, type);
          }}
          onViewReceipt={(c) => {
            setSelectedMemberForDetail(null);
            setSelectedContributionForReceipt(c);
          }}
          onUpdatePhoto={(isPastor || permissions.canManageMembers) ? handleUpdateMemberPhoto : undefined}
          onUpdateMember={(isPastor || permissions.canManageMembers) ? (updated) => {
            handleUpdateMemberFromCardDesigner(updated);
            setSelectedMemberForDetail(updated);
          } : undefined}
          onPrintForm={(m) => {
            setSelectedMemberForDetail(null);
            handleOpenPrintForm(m);
          }}
          onOpenWhatsApp={(m) => {
            setSelectedMemberForDetail(null);
            handleOpenWhatsAppHub({ member: m, tab: 'individual' });
          }}
          onOpenAnnualTithingCertificate={(m) => {
            setSelectedMemberForDetail(null);
            setAnnualTithingMember(m);
            setIsAnnualTithingOpen(true);
          }}
          onOpenPastoralCard={(m) => {
            setSelectedMemberForDetail(null);
            setSelectedMemberForPastoralCard(m);
            setIsPastoralCardOpen(true);
          }}
          onViewCertificate={(m, p, e) => {
            setSelectedMemberForDetail(null);
            setCertificateDetails({ member: m, program: p, enrollment: e });
          }}
          onOpenUniversalDocumentScanner={(m) => {
            setSelectedMemberForDetail(null);
            handleOpenUniversalDocScanner('member', m.id);
          }}
          canEditMember={isPastor || Boolean(permissions.canManageMembers)}
          canViewPrivateDetails={isPastor || Boolean(permissions.canViewMemberPrivateDetails)}
          canViewTreasury={isPastor || Boolean(permissions.canViewTreasury)}
          canViewTrainings={isPastor || Boolean(permissions.canViewTrainings || permissions.canManageTrainings)}
          isPastor={isPastor}
        />
      )}

      {/* 4. Member ID Card Badge Modal */}
      {selectedMemberForBadge && (
        <MemberCardBadgeModal
          member={selectedMemberForBadge}
          config={config}
          onClose={() => setSelectedMemberForBadge(null)}
          onOpenCardDesigner={(m) => handleOpenCardDesigner(m, 'member_card')}
          onUpdateMember={(updated) => {
            handleUpdateMemberFromCardDesigner(updated);
            setSelectedMemberForBadge(updated);
          }}
        />
      )}

      {/* 4b. Printable Member Registration & Information Form Modal (A4) */}
      {isPrintRegistrationFormOpen && (
        <MemberRegistrationFormModal
          initialMember={selectedMemberForPrintForm}
          allMembers={members}
          config={config}
          onUpdateConfig={isPastor ? handleSaveConfig : undefined}
          onUpdateMember={(isPastor || permissions.canManageMembers) ? (updated) => {
            handleUpdateMemberFromCardDesigner(updated);
            if (selectedMemberForPrintForm?.id === updated.id) {
              setSelectedMemberForPrintForm(updated);
            }
          } : undefined}
          onClose={() => {
            setIsPrintRegistrationFormOpen(false);
            setSelectedMemberForPrintForm(null);
          }}
        />
      )}

      {/* 4c. Batch Import Members & Contacts Modal */}
      {isImportMembersOpen && (
        <ImportMembersModal
          isOpen={isImportMembersOpen}
          existingMembers={members}
          onClose={() => setIsImportMembersOpen(false)}
          onImport={handleImportMembers}
        />
      )}

      {/* 4d. Import Individual Member Card Modal (From another mobile / WhatsApp) */}
      {isImportMemberCardOpen && (
        <ImportMemberCardModal
          isOpen={isImportMemberCardOpen}
          onClose={() => setIsImportMemberCardOpen(false)}
          onMemberImported={handleMemberCardImported}
        />
      )}

      {/* 5. Add / Edit Contribution Modal */}
      {isAddContributionOpen && (
        <AddContributionModal
          members={members}
          config={config}
          contributionToEdit={contributionToEdit}
          onClose={() => {
            setIsAddContributionOpen(false);
            setContributionToEdit(null);
          }}
          onSave={handleSaveContribution}
        />
      )}

      {/* 5-universal. Universal Import Modal (CSV, Excel, Word, PDF, JSON, Copier-Coller) */}
      {isUniversalImportOpen && (
        <UnifiedImportModal
          isOpen={isUniversalImportOpen}
          config={config}
          members={members}
          initialRubric={currentImportRubric}
          allowedRubrics={getAllowedImportRubricsForRole(activeRole)}
          onImportMembers={(newMembers) => {
            if (!isPastor && !permissions.canManageMembers) {
              showToast('Accès restreint : l’importation de membres est réservée aux Pasteurs et au Secrétariat.');
              return;
            }
            newMembers.forEach((m) => StorageService.addMember(m));
            reloadData();
            showToast(`${newMembers.length} membre(s) importé(s) avec succès !`);
          }}
          onClose={() => setIsUniversalImportOpen(false)}
          onImportSuccess={(msg) => showToast(msg)}
          onRefreshData={reloadData}
          onOpenStorageFolder={() => {
            setIsUniversalImportOpen(false);
            setIsStorageFolderOpen(true);
          }}
        />
      )}

      {/* Unified Export Modal (JSON, PDF, CSV, Word) */}
      {isExportModalOpen && (
        <UnifiedExportModal
          isOpen={isExportModalOpen}
          onClose={() => setIsExportModalOpen(false)}
          members={members}
          contributions={contributions}
          expenses={expenses}
          trainings={trainings}
          events={events}
          initialRubric={currentExportRubric}
          allowedRubrics={getAllowedExportRubricsForRole(activeRole)}
          config={config}
          onOpenStorageFolder={() => {
            setIsExportModalOpen(false);
            setIsStorageFolderOpen(true);
          }}
        />
      )}

      {/* Prayer Calendar & Hours Reminder Modal */}
      {isPrayerCalendarOpen && (
        <PrayerCalendarModal
          isOpen={isPrayerCalendarOpen}
          onClose={() => setIsPrayerCalendarOpen(false)}
          config={config}
          members={members}
          onOpenStorageFolder={() => {
            setIsPrayerCalendarOpen(false);
            setIsStorageFolderOpen(true);
          }}
        />
      )}

      {/* Pastoral Visits Agenda Modal (Rappel & Alarme) */}
      {isVisitsAgendaOpen && (
        <PastoralVisitsAgendaModal
          isOpen={isVisitsAgendaOpen}
          onClose={() => setIsVisitsAgendaOpen(false)}
          members={members}
          config={config}
          onVisitCreated={(v) => showToast(`Visite pastorale planifiée pour ${v.memberName}`)}
        />
      )}

      {/* Device Storage Folder Modal (Retrouver tous les fichiers exportés CSV, Word, PDF, JSON) */}
      {isStorageFolderOpen && (
        <DeviceStorageFolderModal
          isOpen={isStorageFolderOpen}
          onClose={() => setIsStorageFolderOpen(false)}
          onFileSelect={(archive) => {
            showToast(`Fichier « ${archive.fileName} » sélectionné.`);
          }}
          onOpenExport={() => {
            setIsStorageFolderOpen(false);
            const allowed = getAllowedExportRubricsForRole(activeRole);
            if (allowed && allowed.length === 0) {
              showToast("Accès restreint : l'exportation n'est pas autorisée pour votre profil.");
              return;
            }
            if (allowed) setCurrentExportRubric(allowed[0]);
            setIsExportModalOpen(true);
          }}
          onOpenImport={() => {
            setIsStorageFolderOpen(false);
            const allowed = getAllowedImportRubricsForRole(activeRole);
            if (allowed && allowed.length === 0) {
              showToast("Accès restreint : l'importation n'est pas autorisée pour votre profil.");
              return;
            }
            if (allowed) setCurrentImportRubric(allowed[0]);
            setIsUniversalImportOpen(true);
          }}
        />
      )}

      {/* Trial & License Modal (90 jours d'essai gratuit + 35€ paiement unique) */}
      {isTrialModalOpen && (
        <TrialAndLicenseModal
          isOpen={isTrialModalOpen}
          onClose={() => setIsTrialModalOpen(false)}
          churchConfig={config}
          onLicenseActivated={() => {
            setTrialStatus(LicenseService.getTrialStatus());
            showToast('Félicitations ! Votre licence permanente est activée.');
          }}
        />
      )}

      {/* Creator License & Payment Admin Modal (Prince Abel) */}
      {isCreatorAdminOpen && (
        <CreatorLicenseAdminModal
          isOpen={isCreatorAdminOpen}
          onClose={() => setIsCreatorAdminOpen(false)}
          churchConfig={config}
          onKeyActivatedLocally={() => {
            setTrialStatus(LicenseService.getTrialStatus());
            showToast('Licence activée avec succès.');
          }}
        />
      )}

      {/* Multiplatform Download Modal (Play Store, App Store, Desktop, PWA) */}
      {isMultiPlatformOpen && (
        <MultiPlatformDownloadModal
          isOpen={isMultiPlatformOpen}
          onClose={() => setIsMultiPlatformOpen(false)}
        />
      )}

      {/* 5-security. App Lock & Launch Authentication Modal */}
      {isAppLockOpen && (
        <AppLockModal
          isOpen={isAppLockOpen}
          config={config}
          initialRole={activeRole}
          isDismissible={true}
          onClose={() => {
            setIsLaunchAuthenticated(true);
            sessionStorage.setItem('ges_app_authenticated', 'true');
            setIsAppLockOpen(false);
          }}
          onUnlock={(role) => {
            handleRoleChanged(role);
            setIsLaunchAuthenticated(true);
            sessionStorage.setItem('ges_app_authenticated', 'true');
            setIsAppLockOpen(false);
          }}
          onOpenCollaboratorDomain={() => handleOpenCollaboratorDomain()}
          onOpenDeviceSetup={() => {
            setIsAppLockOpen(false);
            handleOpenDeviceSetup(false);
          }}
        />
      )}

      {/* 5b. Add / Edit Church Expense Modal */}
      <AddEditExpenseModal
        isOpen={isAddEditExpenseOpen}
        expenseToEdit={expenseToEdit}
        config={config}
        onClose={() => {
          setIsAddEditExpenseOpen(false);
          setExpenseToEdit(null);
        }}
        onSave={handleSaveExpense}
      />

      {/* 6. Contribution Official Receipt Modal */}
      {selectedContributionForReceipt && (
        <ContributionReceiptModal
          contribution={selectedContributionForReceipt}
          config={config}
          onClose={() => setSelectedContributionForReceipt(null)}
          onUpdateMember={(isPastor || permissions.canManageMembers) ? handleUpdateMemberFromCardDesigner : undefined}
        />
      )}

      {/* 7. Add / Edit Training Program Modal */}
      {isAddProgramOpen && (
        <AddProgramModal
          programToEdit={programToEdit}
          existingPrograms={trainings}
          config={config}
          onClose={() => {
            setIsAddProgramOpen(false);
            setProgramToEdit(null);
          }}
          onSave={handleSaveProgram}
        />
      )}

      {/* 8. Enroll Student Modal */}
      {programForEnrollment && (
        <EnrollStudentModal
          program={programForEnrollment}
          members={members}
          onClose={() => setProgramForEnrollment(null)}
          onEnroll={handleEnrollStudent}
        />
      )}

      {/* 9. Certificate of Completion Modal */}
      {certificateDetails && (
        <CertificateModal
          member={certificateDetails.member}
          program={certificateDetails.program}
          enrollment={certificateDetails.enrollment}
          config={config}
          onClose={() => setCertificateDetails(null)}
        />
      )}

      {/* 10. Settings & Backup Modal */}
      {isSettingsOpen && (
        <SettingsModal
          config={config}
          onSaveConfig={handleSaveConfig}
          onDataReloaded={reloadData}
          onClose={() => setIsSettingsOpen(false)}
          onOpenChurchTeamSync={() => {
            setIsSettingsOpen(false);
            setIsChurchTeamSyncOpen(true);
          }}
          onOpenCardDesigner={() => {
            setIsSettingsOpen(false);
            handleOpenCardDesigner();
          }}
          onOpenHomeCells={() => {
            setIsSettingsOpen(false);
            setIsHomeCellsOpen(true);
          }}
          onOpenChurches={() => {
            setIsSettingsOpen(false);
            setIsChurchesOpen(true);
          }}
          onOpenVisitsAgenda={() => {
            setIsSettingsOpen(false);
            setIsVisitsAgendaOpen(true);
          }}
          onOpenStorageFolder={() => {
            setIsSettingsOpen(false);
            setIsStorageFolderOpen(true);
          }}
          onOpenPastoralCard={() => {
            setIsSettingsOpen(false);
            setIsPastoralCardOpen(true);
          }}
          onOpenCategories={(tab) => {
            setIsSettingsOpen(false);
            setGlobalCategoriesTab(tab || 'contributions');
            setIsGlobalCategoriesOpen(true);
          }}
          onOpenCollaboratorDomain={() => handleOpenCollaboratorDomain()}
          onOpenDeviceSetup={() => {
            setIsSettingsOpen(false);
            handleOpenDeviceSetup(false);
          }}
          onOpenDevicePermissions={(focus) => {
            setIsSettingsOpen(false);
            handleOpenDevicePermissions(focus || 'all');
          }}
          onOpenThemeCustomizer={() => {
            setIsSettingsOpen(false);
            setIsThemeCustomizerOpen(true);
          }}
        />
      )}

      {/* 10a. Self-Service Collaborator / Role Signature & Standard Stamp Modal */}
      {isMySignatureStampOpen && (
        <CollaboratorSignatureStampModal
          isOpen={isMySignatureStampOpen}
          onClose={() => setIsMySignatureStampOpen(false)}
          config={config}
          onUpdateConfig={handleSaveConfig}
          role={activeRole}
          collaborator={ChurchTeamSync.getActiveCollaboratorSession()}
          signerName={
            ChurchTeamSync.getActiveCollaboratorSession()?.name ||
            (isPastor ? config.leadPastor : undefined)
          }
          onSaved={() => {
            showToast('Signature et tampon numérique enregistrés et prêts sur vos documents !');
          }}
        />
      )}

      {/* 10b. Home Cells Manager Modal (Quartiers, Noms, Responsables) */}
      {isHomeCellsOpen && (
        <HomeCellsModal
          isOpen={isHomeCellsOpen}
          onClose={() => {
            setIsHomeCellsOpen(false);
            setPrefillCellNeighborhood(null);
          }}
          members={members}
          initialTab={homeCellsInitialTab}
          prefillNeighborhood={prefillCellNeighborhood}
          onCellsUpdated={reloadData}
          onAssignMembersToCell={handleAssignMembersToCell}
          onFilterMemberByCell={(cellLabel) => {
            setIsHomeCellsOpen(false);
            setPrefillCellNeighborhood(null);
            setFilterCell(cellLabel);
            setActiveTab('members');
          }}
        />
      )}

      {/* 10c. Multi-Churches Management Modal */}
      {isChurchesOpen && (
        <ChurchesManagementModal
          isOpen={isChurchesOpen}
          onClose={() => setIsChurchesOpen(false)}
          members={members}
          onBranchesUpdated={reloadData}
        />
      )}

      {/* 10d. App Updates Notification Modal */}
      {isUpdatesOpen && (
        <AppUpdateNotificationModal
          isOpen={isUpdatesOpen}
          onClose={() => setIsUpdatesOpen(false)}
          onApplyUpdate={() => {
            showToast('Actualisation du cache et installation de la mise à jour...');
          }}
        />
      )}

      {/* 11. PWA Install & Android Setup Modal */}
      {isInstallModalOpen && (
        <PWAInstallModal
          onClose={() => setIsInstallModalOpen(false)}
          onOpenDeviceSetup={() => {
            setIsInstallModalOpen(false);
            handleOpenDeviceSetup(false);
          }}
          onOpenCollaboratorDomain={() => handleOpenCollaboratorDomain()}
        />
      )}

      {/* 11b. Share Access Modal (Public link without Google block) */}
      {isShareAccessModalOpen && (
        <ShareAccessModal
          onClose={() => setIsShareAccessModalOpen(false)}
        />
      )}

      {/* 12. Add / Edit Service Attendance Modal */}
      <AddEditAttendanceModal
        isOpen={isAddEditAttendanceOpen}
        attendanceToEdit={attendanceToEdit}
        events={events}
        defaultDate={defaultAttendanceDate}
        defaultServiceTitle={defaultAttendanceTitle}
        onClose={() => {
          setIsAddEditAttendanceOpen(false);
          setAttendanceToEdit(null);
          setDefaultAttendanceDate(undefined);
          setDefaultAttendanceTitle(undefined);
        }}
        onSave={handleSaveAttendance}
      />

      {/* 13. Centre d'Aide & Guide d'Utilisation Modal */}
      <HelpModal
        isOpen={isHelpOpen}
        onClose={() => setIsHelpOpen(false)}
        config={config}
        onOpenPresentation={() => {
          setIsHelpOpen(false);
          setIsPresentationOpen(true);
        }}
        onOpenUpdatesModal={() => {
          setIsHelpOpen(false);
          setIsUpdatesOpen(true);
        }}
      />

      {/* 14. Présentation Officielle de l'Application Modal */}
      <AppPresentationModal
        isOpen={isPresentationOpen}
        onClose={() => setIsPresentationOpen(false)}
        config={config}
        onBackToHelp={() => {
          setIsPresentationOpen(false);
          setIsHelpOpen(true);
        }}
        onNavigateToTab={(tab) => {
          setIsPresentationOpen(false);
          handleSetActiveTab(tab);
        }}
        onOpenUniversalImport={() => {
          setIsPresentationOpen(false);
          const allowed = getAllowedImportRubricsForRole(activeRole);
          if (allowed && allowed.length === 0) {
            showToast("Accès restreint : l'importation n'est pas autorisée pour votre profil.");
            return;
          }
          if (allowed) setCurrentImportRubric(allowed[0]);
          setIsUniversalImportOpen(true);
        }}
        onOpenVisitsAgenda={() => {
          setIsPresentationOpen(false);
          if (!requirePastor('L’agenda des visites pastorales')) return;
          setIsVisitsAgendaOpen(true);
        }}
        onOpenStorageFolder={() => {
          setIsPresentationOpen(false);
          setIsStorageFolderOpen(true);
        }}
        onOpenTrialModal={() => {
          setIsPresentationOpen(false);
          if (!requirePastor('La gestion de licence')) return;
          setIsTrialModalOpen(true);
        }}
        onOpenCreatorAdmin={() => {
          setIsPresentationOpen(false);
          if (!requirePastor('L’administration licence')) return;
          setIsCreatorAdminOpen(true);
        }}
      />

      {/* 15-pastoral-box. Boîte Pastorale Complète (Visites, Prières, Cure d'Âme) */}
      {(isPastor || permissions.canManagePastoral) && (
        <PastoralBoxModal
          isOpen={isPastoralBoxOpen}
          onClose={() => setIsPastoralBoxOpen(false)}
          members={members}
          config={config}
          onOpenPrayerCalendar={() => {
            setIsPastoralBoxOpen(false);
            setIsPrayerCalendarOpen(true);
          }}
        />
      )}

      {/* 15c. Pastoral & Missionary Official Card Modal (Réservé au Pasteur Fondateur) */}
      {isPastoralCardOpen && isPastor && (
        <PastoralMissionaryCardModal
          isOpen={isPastoralCardOpen}
          onClose={() => {
            setIsPastoralCardOpen(false);
            setSelectedMemberForPastoralCard(null);
          }}
          config={config}
          allMembers={members}
          activeRole={activeRole}
          initialMember={selectedMemberForPastoralCard}
          onSwitchToFounder={() => {
            setIsPastoralCardOpen(false);
            setIsAppLockOpen(true);
          }}
        />
      )}

      {/* 16. Notification Permission & Pastoral Alerts Modal */}
      <NotificationPermissionModal
        isOpen={isNotificationModalOpen}
        onClose={() => setIsNotificationModalOpen(false)}
        onPermissionGranted={() => {
          showToast('Notifications et alarmes pastorales activées sur cet appareil !');
        }}
      />

      {/* 17. Global Categories Manager Modal (All categories in the application) */}
      {isGlobalCategoriesOpen && (
        <ManageAllCategoriesModal
          isOpen={isGlobalCategoriesOpen}
          initialTab={globalCategoriesTab}
          config={config}
          onSaveConfig={(updatedConfig) => {
            handleSaveConfig(updatedConfig);
            showToast('Catégories sauvegardées avec succès.');
          }}
          onClose={() => setIsGlobalCategoriesOpen(false)}
        />
      )}

      {/* 18. Church Team Collaboration & Multi-User Synchronization Modal */}
      {isChurchTeamSyncOpen && (
        <ChurchTeamSyncModal
          isOpen={isChurchTeamSyncOpen}
          onClose={() => setIsChurchTeamSyncOpen(false)}
          churchConfig={config}
          onUpdateChurchConfig={(newCfg) => {
            handleSaveConfig(newCfg);
            showToast('Coordonnées et identifiants de l\'église mis à jour.');
          }}
          activeRole={activeRole}
          onSwitchRole={handleRoleChanged}
          onRefreshData={reloadData}
          onOpenCollaboratorDomain={() => handleOpenCollaboratorDomain()}
        />
      )}

      {/* 19. Member Cards & Baptism Cards Designer Modal */}
      {isCardDesignerOpen && (
        <CardDesignerModal
          isOpen={isCardDesignerOpen}
          onClose={() => setIsCardDesignerOpen(false)}
          config={config}
          members={members}
          initialMember={cardDesignerMember}
          initialType={cardDesignerType}
          onUpdateMember={handleUpdateMemberFromCardDesigner}
          onUpdateConfig={handleSaveConfig}
        />
      )}

      {/* 20. Cards Showcase & Visual Gallery Modal */}
      {isCardsShowcaseOpen && (
        <CardsShowcaseModal
          isOpen={isCardsShowcaseOpen}
          onClose={() => setIsCardsShowcaseOpen(false)}
          config={config}
          members={members}
          onOpenDesigner={(m, type) => handleOpenCardDesigner(m, type || 'member_card')}
        />
      )}

      {/* 21. Batch Card Print Modal (A4 Multi-cards, Baptism & Attestations) */}
      {isBatchCardPrintOpen && (
        <BatchCardPrintModal
          isOpen={isBatchCardPrintOpen}
          onClose={() => {
            setIsBatchCardPrintOpen(false);
            setBatchPrintInitialIds(undefined);
          }}
          config={config}
          members={members}
          contributions={contributions}
          initialSelectedMemberIds={batchPrintInitialIds}
          initialDocType={batchPrintInitialDocType}
        />
      )}

      {/* 22. Holy Communion Attendance & Tracking Modal */}
      {isCommunionTrackingOpen && (
        <CommunionTrackingModal
          isOpen={isCommunionTrackingOpen}
          onClose={() => setIsCommunionTrackingOpen(false)}
          config={config}
          members={members}
        />
      )}

      {/* 23. Child Dedication & Presentation Modal */}
      {isChildDedicationOpen && (
        <ChildDedicationModal
          isOpen={isChildDedicationOpen}
          onClose={() => setIsChildDedicationOpen(false)}
          config={config}
          members={members}
        />
      )}

      {/* 24. Annual Tithing Certificate Modal */}
      {isAnnualTithingOpen && annualTithingMember && (
        <AnnualTithingCertificateModal
          isOpen={isAnnualTithingOpen}
          onClose={() => {
            setIsAnnualTithingOpen(false);
            setAnnualTithingMember(null);
          }}
          config={config}
          member={annualTithingMember}
          allMembers={members}
          contributions={contributions}
        />
      )}

      {/* 25. WhatsApp & SMS Pastoral / Group Messaging Modal */}
      {isWhatsAppModalOpen && (
        <WhatsAppMessagingModal
          isOpen={isWhatsAppModalOpen}
          onClose={() => {
            setIsWhatsAppModalOpen(false);
            setWhatsAppMember(null);
            setWhatsAppInitialDept(undefined);
          }}
          member={whatsAppMember}
          allMembers={members}
          config={config}
          initialTab={whatsAppInitialTab}
          initialDepartment={whatsAppInitialDept}
          canManageGroups={
            isPastor ||
            Boolean(permissions.canManageMembers) ||
            activeRole === 'communication'
          }
          senderLabel={ROLE_DEFINITIONS[activeRole]?.title || 'Pasteur Principal'}
        />
      )}

      {/* 26. Demographic Analytics & Church Age Pyramid Modal */}
      {isDemographicsOpen && (
        <DemographicAnalyticsModal
          isOpen={isDemographicsOpen}
          onClose={() => setIsDemographicsOpen(false)}
          members={members}
          config={config}
        />
      )}

      {/* 27. Post-Install Device Church Linking Modal (Code Église / Numéro / Compte Google) */}
      <DeviceChurchSetupModal
        isOpen={isDeviceSetupOpen}
        isMandatory={isDeviceSetupMandatory}
        config={config}
        onLinked={handleDeviceChurchLinked}
        onOpenCollaboratorDomain={(prefill) => handleOpenCollaboratorDomain(prefill)}
        onConfigureNewChurch={handleConfigureNewChurch}
        onClose={() => {
          setIsDeviceSetupOpen(false);
          setIsDeviceSetupMandatory(false);
        }}
      />

      {/* 28. Dedicated Collaborator Access Domain (/collaborateurs) */}
      <CollaboratorDomainModal
        isOpen={isCollaboratorDomainOpen}
        isStandaloneDomain={false}
        initialChurchIdentifier={collabDomainPrefillChurch}
        config={config}
        onClose={() => setIsCollaboratorDomainOpen(false)}
        onAuthenticated={handleCollaboratorAuthenticated}
      />

      {/* 29. QR Code Attendance Scanner & Absentee Follow-Up Modal */}
      {isQrScannerOpen && (
        <QrAttendanceScannerModal
          isOpen={isQrScannerOpen}
          onClose={() => setIsQrScannerOpen(false)}
          members={members}
          events={events}
          config={config}
          onDataUpdated={reloadData}
          onOpenVisitsAgenda={() => {
            setIsQrScannerOpen(false);
            if (!requirePastor('L’agenda des visites pastorales')) return;
            setIsVisitsAgendaOpen(true);
          }}
          onOpenDevicePermissions={() => handleOpenDevicePermissions('camera')}
          onOpenPastorAlerts={() => {
            if (!requirePastor('Les alertes pastorales')) return;
            setIsPastorAlertsOpen(true);
          }}
        />
      )}

      {/* 30. Guided Device Permissions Modal (Caméra, Microphone, Notifications) */}
      <DevicePermissionsModal
        isOpen={isDevicePermissionsOpen}
        initialFocus={devicePermissionsFocus}
        onClose={() => setIsDevicePermissionsOpen(false)}
        onPermissionsUpdated={() => {
          showToast('Autorisations de l\'appareil vérifiées et actualisées.');
        }}
      />

      {/* 31. Pastor Absence Alerts & Urgent Auto-Visits Center */}
      {isPastor && (
        <PastorAlertsModal
          isOpen={isPastorAlertsOpen}
          onClose={() => setIsPastorAlertsOpen(false)}
          members={members}
          config={config}
          onOpenVisitsAgenda={() => {
            setIsPastorAlertsOpen(false);
            setIsVisitsAgendaOpen(true);
          }}
          onOpenQrScanner={() => {
            setIsPastorAlertsOpen(false);
            setIsQrScannerOpen(true);
          }}
          onDataUpdated={reloadData}
        />
      )}

      {/* 32. Universal AI Document Scanner (Any document -> Any Domain + Optional File Archiving) */}
      {isUniversalDocScannerOpen && (
        <UniversalDocumentScannerModal
          isOpen={isUniversalDocScannerOpen}
          onClose={() => setIsUniversalDocScannerOpen(false)}
          members={members}
          config={config}
          initialDomainHint={universalDocHint}
          initialMemberId={universalDocMemberId}
          allowedDomains={getAllowedScanDomainsForRole(activeRole)}
          onApplyScannedData={handleApplyUniversalScannedData}
          onOpenDevicePermissions={(focus) => handleOpenDevicePermissions(focus || 'camera')}
        />
      )}

      {/* 33. Theme & Per-User / Per-Feature Palette Customizer Modal */}
      <ThemeCustomizerModal
        isOpen={isThemeCustomizerOpen}
        onClose={() => setIsThemeCustomizerOpen(false)}
        activeRole={activeRole}
        activeFeature={isPastoralBoxOpen ? 'pastoral' : activeTab}
      />
    </div>
  );
}
