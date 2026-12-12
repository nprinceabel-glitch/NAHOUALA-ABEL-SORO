import React, { useState, useMemo, useEffect } from 'react';
import { Member, MemberStatus, Department, AgeGroupId } from '../types';
import { StorageService } from '../services/storage';
import { formatDate, getStatusBadge, downloadCSV } from '../lib/formatters';
import { exportMembersFullCSV } from '../lib/csvExport';
import { classifyMemberAge, computeAgeGroupsSummary, ALL_AGE_GROUPS, getRecommendedDepartmentByAgeAndGender, isDemographicDepartment } from '../lib/ageGroups';
import { buildNeighborhoodStats, extractMemberNeighborhood, formatHomeCellLabel, normalizeNeighborhoodKey } from '../lib/neighborhoods';
import { ImportMemberCardModal } from './ImportMemberCardModal';
import { useTranslation } from '../lib/i18n';
import { 
  Users, 
  Search, 
  UserPlus, 
  Download, 
  LayoutGrid, 
  List, 
  Phone, 
  Droplets, 
  CheckCircle2, 
  IdCard, 
  CreditCard,
  Edit, 
  Trash2, 
  Eye,
  Printer,
  Upload,
  Home,
  Smartphone,
  Share2,
  FileSpreadsheet,
  FileCode,
  Lock,
  ShieldAlert,
  Calendar,
  FolderOpen,
  Crown,
  Layers,
  Wine,
  Baby,
  BarChart3,
  MessageSquare,
  FileText,
  QrCode,
  CheckSquare,
  Square,
  ScanLine,
  Sparkles,
  X,
  MapPin,
  Compass,
  Plus,
  ArrowRight,
  RotateCcw
} from 'lucide-react';
import { BatchDocumentType } from './BatchCardPrintModal';
import { GroupedActionMenu } from './GroupedActionMenu';

interface MembersViewProps {
  members: Member[];
  onSelectMember: (member: Member) => void;
  onAddMember: () => void;
  onEditMember: (member: Member) => void;
  onDeleteMember: (id: string) => void;
  onShowBadge: (member: Member) => void;
  onOpenCardDesigner?: (member?: Member, type?: 'member_card' | 'baptism_card') => void;
  onOpenCardsShowcase?: () => void;
  onOpenBatchCardPrint?: (memberIds?: string[], docType?: BatchDocumentType) => void;
  onOpenCommunionTracking?: () => void;
  onOpenChildDedication?: () => void;
  onOpenDemographics?: () => void;
  onOpenWhatsApp?: (member: Member) => void;
  onOpenWhatsAppHub?: (options?: { tab?: 'broadcast' | 'groups' | 'individual'; department?: string }) => void;
  onOpenAnnualTithingCertificate?: (member: Member) => void;
  onOpenPrintForm?: (member?: Member) => void;
  onOpenExport?: () => void;
  onOpenImport?: () => void;
  onOpenUniversalImport?: () => void;
  onOpenHomeCells?: () => void;
  onOpenVisitsAgenda?: () => void;
  onOpenStorageFolder?: () => void;
  onOpenPastoralCard?: (member?: Member) => void;
  onMemberImported?: (member: Member, isUpdated: boolean) => void;
  onOpenQrScanner?: () => void;
  onOpenUniversalDocumentScanner?: () => void;
  onAutoAssignDepartments?: (scope: 'demographic_only' | 'all') => void;
  onAssignMembersToCell?: (memberIds: string[], cellLabel: string) => void;
  onCreateCellForNeighborhood?: (neighborhood: string) => void;
  filterCell?: string;
  canManageMembers?: boolean;
  canViewPrivateDetails?: boolean;
  canViewTreasury?: boolean;
  canViewTrainings?: boolean;
  isPastor?: boolean;
}

export const MembersView: React.FC<MembersViewProps> = ({
  members,
  onSelectMember,
  onAddMember,
  onEditMember,
  onDeleteMember,
  onShowBadge,
  onOpenCardDesigner,
  onOpenCardsShowcase,
  onOpenBatchCardPrint,
  onOpenCommunionTracking,
  onOpenChildDedication,
  onOpenDemographics,
  onOpenWhatsApp,
  onOpenWhatsAppHub,
  onOpenAnnualTithingCertificate,
  onOpenPrintForm,
  onOpenExport,
  onOpenImport,
  onOpenUniversalImport,
  onOpenHomeCells,
  onOpenVisitsAgenda,
  onOpenStorageFolder,
  onOpenPastoralCard,
  onMemberImported,
  onOpenQrScanner,
  onOpenUniversalDocumentScanner,
  onAutoAssignDepartments,
  onAssignMembersToCell,
  onCreateCellForNeighborhood,
  filterCell,
  canManageMembers = true,
  canViewPrivateDetails = true,
  canViewTreasury = true,
  canViewTrainings = true,
  isPastor = true,
}) => {
  const { t } = useTranslation();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedBranch, setSelectedBranch] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedDept, setSelectedDept] = useState<string>('all');
  const [selectedCell, setSelectedCell] = useState<string>(filterCell || 'all');
  useEffect(() => {
    if (filterCell) {
      setSelectedCell(filterCell);
    }
  }, [filterCell]);
  const [selectedNeighborhood, setSelectedNeighborhood] = useState<string>('all');
  const [selectedBaptism, setSelectedBaptism] = useState<string>('all');
  const [selectedAgeGroup, setSelectedAgeGroup] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'table' | 'neighborhoods'>('grid');
  const [nucleusThreshold, setNucleusThreshold] = useState<number>(3);
  const [neighborhoodCoverageFilter, setNeighborhoodCoverageFilter] = useState<'all' | 'nucleus' | 'needs_dispatch' | 'emerging'>('all');
  const [isImportCardModalOpen, setIsImportCardModalOpen] = useState(false);
  const [isAutoAssignModalOpen, setIsAutoAssignModalOpen] = useState(false);
  const [selectedPrintIds, setSelectedPrintIds] = useState<string[]>([]);
  const [memberToDelete, setMemberToDelete] = useState<Member | null>(null);

  const homeCells = useMemo(() => StorageService.getHomeCells(), [members]);
  const branches = useMemo(() => StorageService.getBranches(), []);

  const ageSummary = useMemo(() => computeAgeGroupsSummary(members), [members]);

  const neighborhoodMetrics = useMemo(
    () => buildNeighborhoodStats(members, homeCells, nucleusThreshold),
    [members, homeCells, nucleusThreshold]
  );

  const autoAssignStats = useMemo(() => {
    let demographicOnlyCount = 0;
    let allMembersCount = 0;
    for (const m of members) {
      const recommended = getRecommendedDepartmentByAgeAndGender(m);
      if (m.department !== recommended) {
        allMembersCount++;
        if (isDemographicDepartment(m.department)) {
          demographicOnlyCount++;
        }
      }
    }
    return { demographicOnlyCount, allMembersCount };
  }, [members]);

  // Filtered members
  const filteredMembers = useMemo(() => {
    return members.filter((m) => {
      const memberNb = extractMemberNeighborhood(m, homeCells);
      const memberNbKey = normalizeNeighborhoodKey(memberNb);
      const matchSearch =
        m.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        m.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        m.matricule.toLowerCase().includes(searchTerm.toLowerCase()) ||
        m.phone.includes(searchTerm) ||
        m.city.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (m.address ? m.address.toLowerCase().includes(searchTerm.toLowerCase()) : false) ||
        memberNb.toLowerCase().includes(searchTerm.toLowerCase()) ||
        m.cellGroup.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (m.profession ? m.profession.toLowerCase().includes(searchTerm.toLowerCase()) : false) ||
        (m.baptismOfficiant ? m.baptismOfficiant.toLowerCase().includes(searchTerm.toLowerCase()) : false);

      const matchBranch = selectedBranch === 'all' || (m.churchId ? m.churchId === selectedBranch : selectedBranch === 'branch-central');
      const matchStatus = selectedStatus === 'all' || m.status === selectedStatus;
      const matchDept = selectedDept === 'all' || m.department === selectedDept;
      const matchCell =
        selectedCell === 'all' ||
        m.cellGroup === selectedCell ||
        m.cellGroup.toLowerCase().includes(selectedCell.toLowerCase());
      const matchNeighborhood =
        selectedNeighborhood === 'all' || memberNbKey === selectedNeighborhood;
      const matchBaptism =
        selectedBaptism === 'all'
          ? true
          : selectedBaptism === 'baptized'
          ? m.isBaptized
          : !m.isBaptized;
      const matchAgeGroup =
        selectedAgeGroup === 'all' || classifyMemberAge(m).groupId === selectedAgeGroup;

      return matchSearch && matchBranch && matchStatus && matchDept && matchCell && matchNeighborhood && matchBaptism && matchAgeGroup;
    });
  }, [members, homeCells, searchTerm, selectedBranch, selectedStatus, selectedDept, selectedCell, selectedNeighborhood, selectedBaptism, selectedAgeGroup]);

  const filteredNeighborhoodMetrics = useMemo(() => {
    const metrics = buildNeighborhoodStats(filteredMembers, homeCells, nucleusThreshold);
    if (neighborhoodCoverageFilter === 'all') return metrics;
    return {
      ...metrics,
      groups: metrics.groups.filter((g) => {
        if (neighborhoodCoverageFilter === 'nucleus') return g.coverageStatus === 'nucleus_ready';
        if (neighborhoodCoverageFilter === 'needs_dispatch') return g.coverageStatus === 'covered_needs_dispatch';
        if (neighborhoodCoverageFilter === 'emerging') return g.coverageStatus === 'emerging_zone';
        return true;
      }),
    };
  }, [filteredMembers, homeCells, nucleusThreshold, neighborhoodCoverageFilter]);

  const toggleSelectPrintMember = (id: string) => {
    setSelectedPrintIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const allFilteredSelected =
    filteredMembers.length > 0 &&
    filteredMembers.every((m) => selectedPrintIds.includes(m.id));

  const toggleSelectAllVisiblePrint = () => {
    const visibleIds = filteredMembers.map((m) => m.id);
    if (allFilteredSelected) {
      setSelectedPrintIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedPrintIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const clearPrintSelection = () => setSelectedPrintIds([]);

  // Export to CSV
  const handleExportCSV = () => {
    exportMembersFullCSV(filteredMembers, 'GES');
  };

  // Export to JSON
  const handleExportJSON = () => {
    const dataStr = JSON.stringify(filteredMembers, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `GES-E-PRO-membres-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const neighborhoodAlertsCount =
    neighborhoodMetrics.uncoveredNucleusCount + neighborhoodMetrics.membersToReassignCount;
  const toolsBadgeCount =
    neighborhoodAlertsCount + (canManageMembers ? autoAssignStats.demographicOnlyCount : 0);

  const hasCardsMenu =
    canManageMembers &&
    Boolean(onOpenCardsShowcase || onOpenCardDesigner || onOpenBatchCardPrint);

  const hasToolsMenu = Boolean(
    onOpenQrScanner ||
      (canManageMembers && onOpenUniversalDocumentScanner) ||
      onOpenWhatsAppHub ||
      (isPastor && onOpenHomeCells) ||
      (canManageMembers && onAutoAssignDepartments) ||
      (canManageMembers && isPastor && (onOpenCommunionTracking || onOpenChildDedication || onOpenDemographics)) ||
      true
  );

  const hasActiveFilters =
    searchTerm.trim() !== '' ||
    selectedBranch !== 'all' ||
    selectedStatus !== 'all' ||
    selectedDept !== 'all' ||
    selectedCell !== 'all' ||
    selectedNeighborhood !== 'all' ||
    selectedBaptism !== 'all' ||
    selectedAgeGroup !== 'all';

  const resetAllFilters = () => {
    setSearchTerm('');
    setSelectedBranch('all');
    setSelectedStatus('all');
    setSelectedDept('all');
    setSelectedCell('all');
    setSelectedNeighborhood('all');
    setSelectedBaptism('all');
    setSelectedAgeGroup('all');
  };

  return (
    <div className="space-y-6">
      {/* Top Header with Clean Structured Action Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold font-serif text-slate-900 dark:text-slate-100 flex items-center gap-2.5">
            <Users className="w-6 h-6 text-amber-600 dark:text-amber-400 shrink-0" />
            <span className="truncate">{t('members_directory')}</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {t('members_directory_desc')}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap shrink-0">
          {/* 1. Données & Fichiers Dropdown */}
          {canManageMembers && (
            <GroupedActionMenu
              buttonId="members-toolbar-data-btn"
              label="Données"
              icon={<FolderOpen className="w-4 h-4 text-amber-500" />}
              menuWidthClass="w-72"
              sections={[
                {
                  title: 'Import, Export & Fiches',
                  items: [
                    {
                      id: 'members-view-export-btn',
                      label: `${t('export')} les membres`,
                      description: 'Formats JSON, PDF, CSV et Word',
                      icon: <Download className="w-4 h-4 text-amber-600 dark:text-amber-400" />,
                      onClick: () => {
                        if (onOpenExport) {
                          onOpenExport();
                        } else {
                          handleExportCSV();
                        }
                      },
                    },
                    {
                      id: 'members-view-import-btn',
                      label: `${t('import')} des données`,
                      description: 'Excel, CSV, JSON, Word ou copier-coller',
                      icon: <Upload className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
                      hidden: !(onOpenImport || onOpenUniversalImport),
                      onClick: () => (onOpenImport || onOpenUniversalImport)?.(),
                    },
                    {
                      id: 'members-view-print-form-btn',
                      label: t('print_membership_form'),
                      description: 'Formulaire d’enregistrement vierge A4',
                      icon: <Printer className="w-4 h-4 text-slate-700 dark:text-slate-300" />,
                      hidden: !onOpenPrintForm,
                      onClick: () => onOpenPrintForm?.(),
                    },
                  ],
                },
              ]}
            />
          )}

          {/* 2. Cartes & Impressions A4 Dropdown */}
          {hasCardsMenu && (
            <GroupedActionMenu
              buttonId="members-toolbar-cards-btn"
              label="Cartes & A4"
              icon={<CreditCard className="w-4 h-4 text-amber-500" />}
              badge={selectedPrintIds.length > 0 ? selectedPrintIds.length : undefined}
              menuWidthClass="w-72"
              sections={[
                {
                  title: 'Cartes officielles & Éditions',
                  items: [
                    {
                      id: 'members-view-cards-showcase-btn',
                      label: 'Visuel des Cartes',
                      description: 'Galerie HD membres & baptême',
                      icon: <Eye className="w-4 h-4 text-amber-600 dark:text-amber-400" />,
                      hidden: !onOpenCardsShowcase,
                      onClick: () => onOpenCardsShowcase?.(),
                    },
                    {
                      id: 'members-view-card-designer-btn',
                      label: 'Concevoir Cartes & Baptême',
                      description: 'Éditeur Recto/Verso avec QR Code',
                      icon: <CreditCard className="w-4 h-4 text-amber-600 dark:text-amber-400" />,
                      hidden: !onOpenCardDesigner,
                      onClick: () => onOpenCardDesigner?.(),
                    },
                    {
                      id: 'members-view-batch-card-print-btn',
                      label: 'Impression / Export A4',
                      description: 'Planches groupées, baptêmes et attestations',
                      icon: <Layers className="w-4 h-4 text-blue-600 dark:text-blue-400" />,
                      badge: selectedPrintIds.length > 0 ? `${selectedPrintIds.length} sél.` : undefined,
                      hidden: !onOpenBatchCardPrint,
                      onClick: () =>
                        onOpenBatchCardPrint?.(
                          selectedPrintIds.length > 0 ? selectedPrintIds : undefined,
                          'member_card'
                        ),
                    },
                  ],
                },
              ]}
            />
          )}

          {/* 3. Outils, Territoire & Sacrements Dropdown */}
          {hasToolsMenu && (
            <GroupedActionMenu
              buttonId="members-toolbar-tools-btn"
              label="Outils & Suivi"
              icon={<Compass className="w-4 h-4 text-emerald-400" />}
              badge={toolsBadgeCount > 0 ? toolsBadgeCount : undefined}
              menuWidthClass="w-80"
              sections={[
                {
                  title: 'Scanners & Communication',
                  items: [
                    {
                      id: 'members-view-qr-scanner-btn',
                      label: 'Scanner QR Présences',
                      description: 'Pointage des cartes et suivi des absents',
                      icon: <QrCode className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
                      hidden: !onOpenQrScanner,
                      onClick: () => onOpenQrScanner?.(),
                    },
                    {
                      id: 'members-view-doc-scanner-btn',
                      label: 'Scanner Document',
                      description: 'Numériser CNI, fiche ou certificat (IA)',
                      icon: <ScanLine className="w-4 h-4 text-amber-600 dark:text-amber-400" />,
                      hidden: !(canManageMembers && onOpenUniversalDocumentScanner),
                      onClick: () => onOpenUniversalDocumentScanner?.(),
                    },
                    {
                      id: 'members-view-whatsapp-hub-btn',
                      label: 'WhatsApp Groupé & Groupes',
                      description: 'Diffusion par département ou à l’église',
                      icon: <MessageSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
                      hidden: !onOpenWhatsAppHub,
                      onClick: () =>
                        onOpenWhatsAppHub?.({
                          tab: 'broadcast',
                          department: selectedDept !== 'all' ? selectedDept : undefined,
                        }),
                    },
                  ],
                },
                {
                  title: 'Territoire & Départements',
                  items: [
                    {
                      id: 'members-view-neighborhoods-toggle-btn',
                      label: 'Quartiers & Noyaux',
                      description: 'Regrouper par zone et détecter de futures cellules',
                      icon: <MapPin className="w-4 h-4 text-amber-600 dark:text-amber-400" />,
                      badge: neighborhoodAlertsCount > 0 ? neighborhoodAlertsCount : undefined,
                      active: viewMode === 'neighborhoods',
                      onClick: () =>
                        setViewMode((prev) => (prev === 'neighborhoods' ? 'grid' : 'neighborhoods')),
                    },
                    {
                      id: 'members-view-home-cells-btn',
                      label: 'Cellules de Maison',
                      description: 'Gérer les cellules et responsables de quartier',
                      icon: <Home className="w-4 h-4 text-amber-600 dark:text-amber-400" />,
                      hidden: !(isPastor && onOpenHomeCells),
                      onClick: () => onOpenHomeCells?.(),
                    },
                    {
                      id: 'members-view-auto-assign-dept-btn',
                      label: 'Affectation Auto Départements',
                      description: 'Classer selon tranche d’âge et sexe',
                      icon: <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />,
                      badge:
                        autoAssignStats.demographicOnlyCount > 0
                          ? autoAssignStats.demographicOnlyCount
                          : undefined,
                      hidden: !(canManageMembers && onAutoAssignDepartments),
                      onClick: () => setIsAutoAssignModalOpen(true),
                    },
                  ],
                },
                ...(canManageMembers && isPastor
                  ? [
                      {
                        title: 'Sacrements & Analyses',
                        items: [
                          {
                            id: 'members-view-communion-tracking-btn',
                            label: 'Émargement Sainte Cène',
                            description: 'Suivi mensuel des membres baptisés',
                            icon: <Wine className="w-4 h-4 text-rose-600 dark:text-rose-400" />,
                            hidden: !onOpenCommunionTracking,
                            onClick: () => onOpenCommunionTracking?.(),
                          },
                          {
                            id: 'members-view-child-dedication-btn',
                            label: 'Dédicace d’Enfants',
                            description: 'Registre et certificats de présentation',
                            icon: <Baby className="w-4 h-4 text-pink-600 dark:text-pink-400" />,
                            hidden: !onOpenChildDedication,
                            onClick: () => onOpenChildDedication?.(),
                          },
                          {
                            id: 'members-view-demographics-btn',
                            label: 'Démographie',
                            description: 'Pyramide des âges, baptêmes et départements',
                            icon: <BarChart3 className="w-4 h-4 text-teal-600 dark:text-teal-400" />,
                            hidden: !onOpenDemographics,
                            onClick: () => onOpenDemographics?.(),
                          },
                        ],
                      },
                    ]
                  : []),
              ]}
            />
          )}

          {/* 4. Primary Action CTA */}
          {canManageMembers ? (
            <button
              type="button"
              id="members-view-add-btn"
              onClick={onAddMember}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserPlus className="w-4 h-4 stroke-[2.5]" />
              <span>{t('add_member')}</span>
            </button>
          ) : (
            <div
              title="Annuaire en lecture seule : réservé au suivi et à la communication"
              className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 select-none"
            >
              <Lock className="w-3.5 h-3.5 text-slate-400" />
              <span>Annuaire Lecture Seule</span>
            </div>
          )}
        </div>
      </div>

      {/* Effectifs Exacts par Tranche d'Âge */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-amber-600" />
            <h2 className="text-xs sm:text-sm font-bold text-slate-900">
              Effectifs Exacts par Tranche d'Âge
            </h2>
            <span className="text-[11px] text-slate-500 font-medium">
              (Cliquez sur une catégorie pour filtrer)
            </span>
          </div>
          <div className="flex items-center gap-2 text-[11px]">
            {ageSummary.averageAge !== null && (
              <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold border border-slate-200">
                Âge moyen : <strong className="text-slate-900">{ageSummary.averageAge} ans</strong>
              </span>
            )}
            {selectedAgeGroup !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedAgeGroup('all')}
                className="px-2.5 py-0.5 rounded-full bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold cursor-pointer transition-colors"
              >
                Tout afficher ({members.length})
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {ageSummary.groups
            .filter((row) => row.meta.id !== 'non_renseigne' || row.count > 0)
            .map((row) => {
              const isSelected = selectedAgeGroup === row.meta.id;
              return (
                <button
                  key={row.meta.id}
                  type="button"
                  onClick={() =>
                    setSelectedAgeGroup((prev) => (prev === row.meta.id ? 'all' : row.meta.id))
                  }
                  className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-slate-900 text-white border-amber-500 ring-2 ring-amber-400/50 shadow-sm'
                      : `${row.meta.cardBgClass} ${row.meta.cardBorderClass} text-slate-900`
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="flex items-center gap-1.5 text-[11px] font-bold truncate">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${row.meta.dotColorClass}`} />
                      <span className="truncate">{row.meta.pluralLabel}</span>
                    </span>
                    <span
                      className={`text-[10px] font-mono font-semibold ${
                        isSelected ? 'text-amber-300' : 'text-slate-500'
                      }`}
                    >
                      {row.percentage}%
                    </span>
                  </div>
                  <div className="mt-1 flex items-baseline justify-between gap-1">
                    <span className="text-xl font-black font-serif tabular-nums">
                      {row.count}
                    </span>
                    <span
                      className={`text-[10px] font-medium ${
                        isSelected ? 'text-slate-300' : 'text-slate-600'
                      }`}
                    >
                      {row.meta.rangeLabel}
                    </span>
                  </div>
                </button>
              );
            })}
        </div>
      </div>

      {/* Search & Filter Bar (2 clean, spacious rows) */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
        {/* Row 1: Search + Primary Filters + View Mode Switch */}
        <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={t('search_member_placeholder')}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-900 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
            />
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              aria-label={t('all_statuses_filter')}
              className="w-full sm:w-40 py-2 px-3 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 focus:bg-white dark:focus:bg-slate-900 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
            >
              <option value="all">{t('all_statuses_filter')}</option>
              <option value="actif">{t('status_active')}</option>
              <option value="ancien">Leader</option>
              <option value="nouveau">{t('status_new')}</option>
              <option value="visiteur">Visiteur</option>
              <option value="inactif">{t('status_inactive')}</option>
            </select>

            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              aria-label={t('all_departments_filter')}
              className="w-full sm:w-48 py-2 px-3 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 focus:bg-white dark:focus:bg-slate-900 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
            >
              <option value="all">{t('all_departments_filter')}</option>
              <option value="Pastorale">Pastorale</option>
              <option value="Intercession & Délivrance">Intercession & Délivrance</option>
              <option value="Louange & Adoration">Louange & Adoration</option>
              <option value="Protocole & Accueil">Protocole & Accueil</option>
              <option value="Médias & Communication">Médias & Communication</option>
              <option value="École du Dimanche (Enfants)">École du Dimanche</option>
              <option value="Jeunesse (Impact)">Jeunesse (Impact)</option>
              <option value="Département des Femmes">Femmes</option>
              <option value="Département des Hommes">Hommes</option>
              <option value="Action Sociale & Diaconat">Action Sociale</option>
            </select>

            {/* View Mode Segmented Switch */}
            <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl shrink-0">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                  viewMode === 'grid'
                    ? 'bg-white dark:bg-slate-900 shadow-xs text-amber-600 dark:text-amber-400'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
                title="Vue en Grille"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Grille</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                  viewMode === 'table'
                    ? 'bg-white dark:bg-slate-900 shadow-xs text-amber-600 dark:text-amber-400'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
                title="Vue en Tableau"
              >
                <List className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Tableau</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('neighborhoods')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                  viewMode === 'neighborhoods'
                    ? 'bg-white dark:bg-slate-900 shadow-xs text-amber-600 dark:text-amber-400'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
                title="Vue par Quartier d'Habitation & Noyaux"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Quartiers</span>
              </button>
            </div>
          </div>
        </div>

        {/* Row 2: Secondary Filters (spacious 5-column grid) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <select
            value={selectedBranch}
            onChange={(e) => setSelectedBranch(e.target.value)}
            aria-label={t('all_branches')}
            className="w-full py-2 px-3 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 focus:bg-white dark:focus:bg-slate-900 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50 font-medium"
          >
            <option value="all">{t('all_branches')} ({branches.length})</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.city})
              </option>
            ))}
          </select>

          <select
            value={selectedAgeGroup}
            onChange={(e) => setSelectedAgeGroup(e.target.value)}
            aria-label="Filtrer par tranche d'âge"
            className="w-full py-2 px-3 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 focus:bg-white dark:focus:bg-slate-900 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50 font-medium"
            title="Filtrer par tranche d'âge"
          >
            <option value="all">Toutes tranches d'âge</option>
            {ALL_AGE_GROUPS.map((g) => (
              <option key={g.id} value={g.id}>
                {g.pluralLabel} ({ageSummary.countsById[g.id as AgeGroupId]})
              </option>
            ))}
          </select>

          <select
            value={selectedNeighborhood}
            onChange={(e) => setSelectedNeighborhood(e.target.value)}
            aria-label="Filtrer par quartier d'habitation"
            className="w-full py-2 px-3 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 focus:bg-white dark:focus:bg-slate-900 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50 font-medium"
            title="Filtrer par quartier d'habitation"
          >
            <option value="all">Tous les quartiers ({neighborhoodMetrics.totalNeighborhoods})</option>
            {neighborhoodMetrics.groups.map((g) => (
              <option key={g.normalizedKey} value={g.normalizedKey}>
                {g.neighborhood} ({g.memberCount})
              </option>
            ))}
          </select>

          <select
            value={selectedCell}
            onChange={(e) => setSelectedCell(e.target.value)}
            aria-label={t('all_cells_filter')}
            className="w-full py-2 px-3 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 focus:bg-white dark:focus:bg-slate-900 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
          >
            <option value="all">{t('all_cells_filter')}</option>
            {homeCells.map((c) => {
              const label = c.neighborhood ? `${c.name} - ${c.neighborhood}` : c.name;
              return (
                <option key={c.id} value={label}>
                  {label} ({c.leader})
                </option>
              );
            })}
          </select>

          <select
            value={selectedBaptism}
            onChange={(e) => setSelectedBaptism(e.target.value)}
            aria-label={t('baptism_all')}
            className="w-full py-2 px-3 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 focus:bg-white dark:focus:bg-slate-900 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
          >
            <option value="all">{t('baptism_all')}</option>
            <option value="baptized">{t('baptism_yes')}</option>
            <option value="not_baptized">{t('baptism_no')}</option>
          </select>
        </div>

        {/* Count & Quick Contextual Actions */}
        <div className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3 flex-wrap">
            <span>
              <strong className="text-slate-800 dark:text-slate-200 tabular-nums">{filteredMembers.length}</strong> fidèles affichés
              {members.length !== filteredMembers.length && (
                <span className="tabular-nums"> (sur {members.length})</span>
              )}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 text-teal-700 dark:text-teal-400 tabular-nums">
              <Droplets className="w-3 h-3" />
              {filteredMembers.filter((m) => m.isBaptized).length} baptisés
            </span>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {onOpenWhatsAppHub && selectedDept !== 'all' && (
              <button
                type="button"
                onClick={() => onOpenWhatsAppHub({ tab: 'broadcast', department: selectedDept })}
                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>WhatsApp · {selectedDept}</span>
              </button>
            )}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Réinitialiser les filtres</span>
              </button>
            )}
          </div>
        </div>
        {/* Selection Bar for Grouped / Individual Printing & Downloading */}
        {canManageMembers && onOpenBatchCardPrint && filteredMembers.length > 0 && (
          <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={toggleSelectAllVisiblePrint}
                className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                {allFilteredSelected ? (
                  <CheckSquare className="w-3.5 h-3.5 text-amber-600" />
                ) : (
                  <Square className="w-3.5 h-3.5 text-slate-500" />
                )}
                <span>
                  {allFilteredSelected
                    ? 'Tout désélectionner'
                    : `Sélectionner tout (${filteredMembers.length})`}
                </span>
              </button>

              {selectedPrintIds.length > 0 ? (
                <span className="text-[11px] font-bold text-amber-800 bg-amber-100 border border-amber-300 px-2.5 py-1 rounded-full">
                  {selectedPrintIds.length} membre(s) sélectionné(s) —{' '}
                  {selectedPrintIds.length === 1 ? 'Impression individuelle' : 'Groupée sur même page'}
                </span>
              ) : (
                <span className="text-[11px] text-slate-500">
                  Cochez un ou plusieurs membres pour préparer cartes, baptêmes ou attestations
                </span>
              )}
            </div>

            {selectedPrintIds.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap">
                <GroupedActionMenu
                  label="Imprimer Sélection"
                  badge={selectedPrintIds.length}
                  icon={<Printer className="w-3.5 h-3.5" />}
                  triggerVariant="primary"
                  size="sm"
                  menuWidthClass="w-64"
                  sections={[
                    {
                      title: 'Documents groupés A4',
                      items: [
                        {
                          id: 'batch-member-card',
                          label: 'Cartes de Membre',
                          description: 'Cartes officielles avec QR Code',
                          icon: <CreditCard className="w-4 h-4 text-amber-600" />,
                          onClick: () => onOpenBatchCardPrint(selectedPrintIds, 'member_card'),
                        },
                        {
                          id: 'batch-baptism',
                          label: 'Certificats de Baptême',
                          description: 'Format individuel ou groupé',
                          icon: <Droplets className="w-4 h-4 text-teal-600" />,
                          onClick: () => onOpenBatchCardPrint(selectedPrintIds, 'baptism_simple'),
                        },
                        {
                          id: 'batch-attestation',
                          label: 'Attestations de Membre',
                          description: 'Attestations officielles nominatives',
                          icon: <FileText className="w-4 h-4 text-indigo-600" />,
                          onClick: () => onOpenBatchCardPrint(selectedPrintIds, 'attestation_membre'),
                        },
                        {
                          id: 'batch-other-doc',
                          label: 'Autre document personnalisé',
                          description: 'Modèle libre à imprimer',
                          icon: <Printer className="w-4 h-4 text-slate-600" />,
                          onClick: () => onOpenBatchCardPrint(selectedPrintIds, 'attestation_autre'),
                        },
                      ],
                    },
                  ]}
                />
                <button
                  type="button"
                  onClick={clearPrintSelection}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-700 text-[11px] font-semibold cursor-pointer"
                >
                  Vider
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Content Rendering: Neighborhoods vs Grid vs Table */}
      {filteredMembers.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-200">
          <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">Aucun fidèle ne correspond à vos critères</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            {canManageMembers
              ? "Essayez d'ajuster vos filtres de recherche ou enregistrez un nouveau membre dans l'église."
              : "Essayez d'ajuster vos filtres de recherche."}
          </p>
          {canManageMembers && (
            <button
              onClick={onAddMember}
              className="mt-4 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <UserPlus className="w-4 h-4" />
              Ajouter un Membre
            </button>
          )}
        </div>
      ) : viewMode === 'neighborhoods' ? (
        <div className="space-y-4">
          {/* Neighborhood Dispatch & Nucleus Summary Header */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm sm:text-base font-bold font-serif text-slate-900 flex items-center gap-2">
                  <Compass className="w-5 h-5 text-amber-600" />
                  <span>Répartition des Membres par Quartier d'Habitation & Noyaux de Cellules</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Regroupez les fidèles selon leur zone d'habitation, orientez-les vers la cellule de leur quartier et identifiez les noyaux prêts pour l'ouverture d'une nouvelle cellule.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <label className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 font-semibold text-slate-700">
                  <span>Seuil noyau :</span>
                  <select
                    value={nucleusThreshold}
                    onChange={(e) => setNucleusThreshold(Number(e.target.value))}
                    className="bg-transparent font-bold text-slate-900 focus:outline-hidden cursor-pointer"
                  >
                    <option value={2}>2 membres</option>
                    <option value={3}>3 membres</option>
                    <option value={5}>5 membres</option>
                  </select>
                </label>

                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                  {[
                    { id: 'all', label: `Tous (${neighborhoodMetrics.groups.length})` },
                    { id: 'nucleus', label: `Noyaux sans cellule (${neighborhoodMetrics.uncoveredNucleusCount})` },
                    { id: 'needs_dispatch', label: `À orienter (${neighborhoodMetrics.groups.filter((g) => g.coverageStatus === 'covered_needs_dispatch').length})` },
                    { id: 'emerging', label: `Zones émergentes (${neighborhoodMetrics.groups.filter((g) => g.coverageStatus === 'emerging_zone').length})` },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setNeighborhoodCoverageFilter(f.id as any)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                        neighborhoodCoverageFilter === f.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-[11px] text-slate-500 font-medium">Quartiers recensés</div>
                <div className="text-xl font-black font-serif text-slate-900 mt-0.5">
                  {neighborhoodMetrics.totalNeighborhoods}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                <div className="text-[11px] text-emerald-700 font-medium">Quartiers avec cellule</div>
                <div className="text-xl font-black font-serif text-emerald-900 mt-0.5">
                  {neighborhoodMetrics.coveredNeighborhoods}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                <div className="text-[11px] text-amber-800 font-medium">Noyaux prêts (sans cellule)</div>
                <div className="text-xl font-black font-serif text-amber-950 mt-0.5">
                  {neighborhoodMetrics.uncoveredNucleusCount}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200">
                <div className="text-[11px] text-indigo-700 font-medium">Membres à orienter localement</div>
                <div className="text-xl font-black font-serif text-indigo-950 mt-0.5">
                  {neighborhoodMetrics.membersToReassignCount}
                </div>
              </div>
            </div>
          </div>

          {/* Neighborhood Group Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredNeighborhoodMetrics.groups.map((group) => {
              const primaryCell = group.matchingCells[0];
              const isNucleus = group.coverageStatus === 'nucleus_ready';
              const needsDispatch = group.coverageStatus === 'covered_needs_dispatch';
              const noCell = group.matchingCells.length === 0 && group.coverageStatus !== 'unknown';

              return (
                <div
                  key={group.normalizedKey}
                  className={`bg-white rounded-2xl border p-4.5 shadow-xs space-y-3 flex flex-col justify-between ${
                    isNucleus
                      ? 'border-amber-400 ring-2 ring-amber-300/40'
                      : needsDispatch
                      ? 'border-indigo-300'
                      : 'border-slate-200'
                  }`}
                >
                  <div className="space-y-3">
                    {/* Group Header */}
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-base font-bold font-serif text-slate-900 flex items-center gap-1.5">
                            <MapPin className="w-4 h-4 text-amber-600 shrink-0" />
                            <span>{group.neighborhood}</span>
                          </h3>
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-900 text-white">
                            {group.memberCount} membre{group.memberCount > 1 ? 's' : ''}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {group.cities.join(', ') || 'Ville non précisée'} • {group.baptizedCount} baptisé(s) • {group.leadersCount} actif(s)/leader(s)
                        </p>
                      </div>

                      {isNucleus && (
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-900 border border-amber-300 shrink-0">
                          Noyau détecté (≥ {nucleusThreshold})
                        </span>
                      )}
                      {group.coverageStatus === 'emerging_zone' && (
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200 shrink-0">
                          Zone sans cellule
                        </span>
                      )}
                      {needsDispatch && (
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-200 shrink-0">
                          {group.misalignedMembers.length} à réaffecter
                        </span>
                      )}
                      {group.coverageStatus === 'covered_aligned' && (
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 shrink-0">
                          Cellule couverte
                        </span>
                      )}
                    </div>

                    {/* Cell Coverage Banner */}
                    {primaryCell ? (
                      <div className="p-2.5 rounded-xl bg-emerald-50/80 border border-emerald-200 text-xs flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="font-bold text-emerald-950 flex items-center gap-1.5">
                            <Home className="w-3.5 h-3.5 text-emerald-600" />
                            <span>{formatHomeCellLabel(primaryCell)}</span>
                          </div>
                          <div className="text-[11px] text-emerald-800 mt-0.5">
                            Resp. : {primaryCell.leader} {primaryCell.meetingDay ? `• ${primaryCell.meetingDay}` : ''}
                          </div>
                        </div>
                        {group.misalignedMembers.length > 0 && canManageMembers && onAssignMembersToCell && (
                          <button
                            type="button"
                            onClick={() =>
                              onAssignMembersToCell(
                                group.misalignedMembers.map((m) => m.id),
                                formatHomeCellLabel(primaryCell)
                              )
                            }
                            className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer shadow-xs"
                          >
                            <ArrowRight className="w-3.5 h-3.5" />
                            <span>Affecter {group.misalignedMembers.length} membre(s) ici</span>
                          </button>
                        )}
                      </div>
                    ) : noCell ? (
                      <div
                        className={`p-2.5 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-2 ${
                          isNucleus
                            ? 'bg-amber-50 border-amber-300 text-amber-950'
                            : 'bg-slate-50 border-slate-200 text-slate-700'
                        }`}
                      >
                        <div>
                          <div className="font-bold">
                            {isNucleus
                              ? `Noyau de ${group.memberCount} membres sans cellule locale`
                              : 'Aucune cellule de maison active dans ce quartier'}
                          </div>
                          {group.suggestedLeaders[0] && (
                            <div className="text-[11px] opacity-85 mt-0.5">
                              Responsable pressenti :{' '}
                              <strong>
                                {group.suggestedLeaders[0].firstName} {group.suggestedLeaders[0].lastName}
                              </strong>
                            </div>
                          )}
                        </div>
                        {isPastor && onCreateCellForNeighborhood && (
                          <button
                            type="button"
                            onClick={() => onCreateCellForNeighborhood(group.neighborhood)}
                            className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-bold flex items-center gap-1 cursor-pointer shadow-xs"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Créer une cellule ici</span>
                          </button>
                        )}
                      </div>
                    ) : null}

                    {/* Members in this neighborhood */}
                    <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                      {group.members.map((m) => {
                        const ageInfo = classifyMemberAge(m);
                        const isAligned = primaryCell ? group.alignedMembers.some((am) => am.id === m.id) : false;
                        return (
                          <div
                            key={m.id}
                            className="p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100/80 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs transition-colors"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className={`w-8 h-8 rounded-lg ${m.avatarBg || 'bg-blue-600'} text-white flex items-center justify-center font-bold text-xs shrink-0`}>
                                {m.firstName.charAt(0)}{m.lastName.charAt(0)}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <button
                                    type="button"
                                    onClick={() => onSelectMember(m)}
                                    className="font-bold text-slate-900 hover:text-amber-700 cursor-pointer truncate"
                                  >
                                    {m.firstName} {m.lastName}
                                  </button>
                                  <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-semibold border ${ageInfo.group.badgeClass}`}>
                                    {ageInfo.group.shortLabel}
                                  </span>
                                </div>
                                <div className="text-[11px] text-slate-500 truncate">
                                  {m.address || m.city} {m.phone ? `• ${m.phone}` : ''}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              {canManageMembers && onAssignMembersToCell ? (
                                <select
                                  value={m.cellGroup}
                                  onChange={(e) => onAssignMembersToCell([m.id], e.target.value)}
                                  title="Changer la cellule de ce membre"
                                  className={`px-2 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer max-w-[180px] ${
                                    primaryCell
                                      ? isAligned
                                        ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                                        : 'bg-amber-50 border-amber-300 text-amber-900'
                                      : 'bg-white border-slate-300 text-slate-700'
                                  }`}
                                >
                                  {homeCells.map((c) => {
                                    const label = formatHomeCellLabel(c);
                                    return (
                                      <option key={c.id} value={label}>
                                        {label}
                                      </option>
                                    );
                                  })}
                                  {!homeCells.some((c) => formatHomeCellLabel(c) === m.cellGroup) && (
                                    <option value={m.cellGroup}>{m.cellGroup || 'Non rattaché'}</option>
                                  )}
                                </select>
                              ) : (
                                <span
                                  className={`px-2 py-0.5 rounded-lg border text-[10px] font-semibold ${
                                    primaryCell
                                      ? isAligned
                                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                        : 'bg-amber-50 border-amber-200 text-amber-800'
                                      : 'bg-white border-slate-200 text-slate-700'
                                  }`}
                                >
                                  {m.cellGroup.split(' - ')[0] || 'Non rattaché'}
                                </span>
                              )}

                              {primaryCell && !isAligned && canManageMembers && onAssignMembersToCell && (
                                <button
                                  type="button"
                                  onClick={() => onAssignMembersToCell([m.id], formatHomeCellLabel(primaryCell))}
                                  className="px-2 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-bold cursor-pointer"
                                  title={`Affecter directement à ${formatHomeCellLabel(primaryCell)}`}
                                >
                                  Orienter
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredMembers.map((m) => {
            const badge = getStatusBadge(m.status);
            const ageInfo = classifyMemberAge(m);
            const isSelectedForPrint = selectedPrintIds.includes(m.id);
            return (
              <div
                key={m.id}
                className={`bg-white rounded-2xl p-5 border transition-all flex flex-col justify-between group ${
                  isSelectedForPrint
                    ? 'border-amber-500 ring-2 ring-amber-400/30 shadow-md'
                    : 'border-slate-200 hover:border-amber-300 hover:shadow-md'
                }`}
              >
                <div>
                  {/* Top card bar */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      {canManageMembers && onOpenBatchCardPrint && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleSelectPrintMember(m.id);
                          }}
                          title={
                            isSelectedForPrint
                              ? 'Retirer de la sélection d’impression'
                              : 'Sélectionner pour impression / téléchargement'
                          }
                          className="p-1 rounded-lg hover:bg-amber-50 transition-colors cursor-pointer shrink-0"
                        >
                          {isSelectedForPrint ? (
                            <CheckSquare className="w-4 h-4 text-amber-600" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-300 group-hover:text-slate-500" />
                          )}
                        </button>
                      )}
                      {m.photoUrl ? (
                        <img
                          src={m.photoUrl}
                          alt={`${m.firstName} ${m.lastName}`}
                          className="w-12 h-12 rounded-xl object-cover shadow-xs border border-slate-200 shrink-0"
                        />
                      ) : (
                        <div className={`w-12 h-12 rounded-xl ${m.avatarBg || 'bg-blue-600'} text-white flex items-center justify-center text-base font-serif font-bold shadow-sm shrink-0`}>
                          {m.firstName.charAt(0)}{m.lastName.charAt(0)}
                        </div>
                      )}
                      <div>
                        <h3 
                          onClick={() => onSelectMember(m)}
                          className="font-bold font-serif text-slate-900 hover:text-amber-600 cursor-pointer transition-colors leading-tight"
                        >
                          {m.firstName} {m.lastName}
                        </h3>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[11px] font-mono text-slate-400">
                            {m.matricule}
                          </span>
                          {m.profession && (
                            <span className="text-[11px] text-amber-700 font-medium truncate max-w-[140px]" title={m.profession}>
                              • {m.profession}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium border ${badge.bg} ${badge.color}`}>
                        {badge.label}
                      </span>
                      <span
                        title={`Tranche d'âge : ${ageInfo.rangeLabel}`}
                        className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border ${ageInfo.group.badgeClass}`}
                      >
                        {ageInfo.mentionText}
                      </span>
                      {m.isBaptized && (
                        <span 
                          title={m.baptismOfficiant ? `Baptisé par immersion par le Pasteur : ${m.baptismOfficiant}` : "Baptisé par immersion"}
                          className="text-[10px] text-teal-700 bg-teal-50 px-1.5 py-0.5 rounded border border-teal-200 flex items-center gap-0.5"
                        >
                          <Droplets className="w-2.5 h-2.5" /> Baptisé
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Attributes */}
                  <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Département :</span>
                      <span className="font-medium text-slate-800 truncate max-w-[170px]">{m.department}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Quartier :</span>
                      <span className="font-semibold text-amber-800 truncate max-w-[170px] flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-amber-600 shrink-0" />
                        {extractMemberNeighborhood(m, homeCells)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Cellule :</span>
                      <span className="font-medium text-slate-700">{m.cellGroup.split(' - ')[0]}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Téléphone :</span>
                      <span className="font-mono text-slate-800 flex items-center gap-1">
                        <Phone className="w-3 h-3 text-slate-400" />
                        {m.phone || 'Non renseigné'}
                      </span>
                    </div>
                  </div>

                  {/* Prayer request snippet if present (Pastoral confidentiality) */}
                  {canViewPrivateDetails && m.prayerRequests && (
                    <div className="mt-3 p-2 bg-amber-50/70 border border-amber-200/60 rounded-lg text-[11px] text-amber-900 italic line-clamp-1">
                      « {m.prayerRequests} »
                    </div>
                  )}
                </div>

                {/* Bottom Actions (Streamlined primary actions + overflow menu) */}
                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectMember(m)}
                      className="text-slate-700 dark:text-slate-200 hover:text-amber-700 dark:hover:text-amber-400 font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                      title="Consulter la fiche complète"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Fiche</span>
                    </button>
                  </div>

                  <GroupedActionMenu
                    label="Actions"
                    triggerVariant="compact"
                    size="sm"
                    placement="top-right"
                    menuWidthClass="w-60"
                    sections={[
                      {
                        title: 'Fiche & Suivi',
                        items: [
                          {
                            id: `card-badge-${m.id}`,
                            label: 'Badge Membre',
                            icon: <IdCard className="w-3.5 h-3.5 text-amber-600" />,
                            hidden: !canManageMembers,
                            onClick: () => onShowBadge(m),
                          },
                          {
                            id: `card-edit-${m.id}`,
                            label: 'Modifier le membre',
                            icon: <Edit className="w-3.5 h-3.5 text-blue-600" />,
                            hidden: !canManageMembers,
                            onClick: () => onEditMember(m),
                          },
                          {
                            id: `card-wa-${m.id}`,
                            label: 'Message WhatsApp',
                            icon: <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />,
                            hidden: !onOpenWhatsApp,
                            onClick: () => onOpenWhatsApp?.(m),
                          },
                          {
                            id: `card-print-${m.id}`,
                            label: 'Imprimer / Partager Fiche',
                            icon: <Printer className="w-3.5 h-3.5 text-amber-600" />,
                            hidden: !(canManageMembers && onOpenPrintForm),
                            onClick: () => onOpenPrintForm?.(m),
                          },
                          {
                            id: `card-tithing-${m.id}`,
                            label: 'Attestation Dîmes Annuelle',
                            icon: <FileText className="w-3.5 h-3.5 text-amber-600" />,
                            hidden: !(canViewTreasury && onOpenAnnualTithingCertificate),
                            onClick: () => onOpenAnnualTithingCertificate?.(m),
                          },
                          {
                            id: `card-select-${m.id}`,
                            label: isSelectedForPrint ? 'Retirer de la sélection' : 'Sélectionner pour A4',
                            icon: <CheckSquare className="w-3.5 h-3.5 text-blue-600" />,
                            hidden: !(canManageMembers && onOpenBatchCardPrint),
                            active: isSelectedForPrint,
                            onClick: () => toggleSelectPrintMember(m.id),
                          },
                        ],
                      },
                      {
                        items: [
                          {
                            id: `card-delete-${m.id}`,
                            label: 'Supprimer ce membre',
                            icon: <Trash2 className="w-3.5 h-3.5" />,
                            tone: 'danger',
                            hidden: !canManageMembers,
                            onClick: () => setMemberToDelete(m),
                          },
                        ],
                      },
                    ]}
                  />
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Table View */
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200 uppercase tracking-wider text-[11px]">
                <tr>
                  {canManageMembers && onOpenBatchCardPrint && (
                    <th className="p-3 w-10 text-center">
                      <button
                        type="button"
                        onClick={toggleSelectAllVisiblePrint}
                        title={allFilteredSelected ? 'Tout désélectionner' : 'Tout sélectionner'}
                        className="inline-flex items-center justify-center cursor-pointer"
                      >
                        {allFilteredSelected ? (
                          <CheckSquare className="w-4 h-4 text-amber-600" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400" />
                        )}
                      </button>
                    </th>
                  )}
                  <th className="p-3">{t('member_matricule')}</th>
                  <th className="p-3">{t('member')}</th>
                  <th className="p-3">Tranche d'Âge</th>
                  <th className="p-3">{t('member_status')}</th>
                  <th className="p-3">{t('department')}</th>
                  <th className="p-3">Quartier</th>
                  <th className="p-3">{t('home_cells_title')}</th>
                  <th className="p-3">{t('phone')}</th>
                  <th className="p-3">{t('baptized')}</th>
                  <th className="p-3 text-right">{t('actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMembers.map((m) => {
                  const badge = getStatusBadge(m.status);
                  const ageInfo = classifyMemberAge(m);
                  const isSelectedForPrint = selectedPrintIds.includes(m.id);
                  return (
                    <tr
                      key={m.id}
                      className={`transition-colors ${
                        isSelectedForPrint ? 'bg-amber-50/70' : 'hover:bg-slate-50/80'
                      }`}
                    >
                      {canManageMembers && onOpenBatchCardPrint && (
                        <td className="p-3 text-center">
                          <button
                            type="button"
                            onClick={() => toggleSelectPrintMember(m.id)}
                            className="inline-flex items-center justify-center cursor-pointer"
                            title="Sélectionner pour impression / téléchargement"
                          >
                            {isSelectedForPrint ? (
                              <CheckSquare className="w-4 h-4 text-amber-600" />
                            ) : (
                              <Square className="w-4 h-4 text-slate-400" />
                            )}
                          </button>
                        </td>
                      )}
                      <td className="p-3 font-mono text-[11px] text-slate-500 font-medium">
                        {m.matricule}
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-2.5">
                          {m.photoUrl ? (
                            <img
                              src={m.photoUrl}
                              alt={`${m.firstName} ${m.lastName}`}
                              className="w-8 h-8 rounded-lg object-cover shadow-xs border border-slate-200 shrink-0"
                            />
                          ) : (
                            <div className={`w-8 h-8 rounded-lg ${m.avatarBg || 'bg-blue-600'} text-white flex items-center justify-center font-bold text-xs shrink-0`}>
                              {m.firstName.charAt(0)}{m.lastName.charAt(0)}
                            </div>
                          )}
                          <div>
                            <div 
                              onClick={() => onSelectMember(m)}
                              className="font-bold text-slate-900 hover:text-amber-600 cursor-pointer"
                            >
                              {m.firstName} {m.lastName}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {m.profession ? (
                                <span><strong className="text-slate-600 font-medium">{m.profession}</strong> • {m.city}</span>
                              ) : (
                                m.city
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded-full font-semibold border text-[10px] whitespace-nowrap ${ageInfo.group.badgeClass}`}>
                          {ageInfo.mentionText}
                        </span>
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded-full font-medium border text-[10px] ${badge.bg} ${badge.color}`}>
                          {badge.label}
                        </span>
                      </td>
                      <td className="p-3 text-slate-700">{m.department}</td>
                      <td className="p-3 font-medium text-amber-800">{extractMemberNeighborhood(m, homeCells)}</td>
                      <td className="p-3 text-slate-600">{m.cellGroup.split(' - ')[0]}</td>
                      <td className="p-3 font-mono text-[11px] text-slate-700">{m.phone || '-'}</td>
                      <td className="p-3">
                        {m.isBaptized ? (
                          <div className="space-y-0.5">
                            <span className="text-teal-700 font-semibold flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Oui
                            </span>
                            {m.baptismOfficiant && (
                              <span className="text-[10px] text-slate-500 block truncate max-w-[120px]" title={`Baptisé par le Pasteur : ${m.baptismOfficiant}`}>
                                Pst. {m.baptismOfficiant}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">Non</span>
                        )}
                      </td>
                      <td className="p-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onSelectMember(m)}
                            className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                            title="Consulter la fiche"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Fiche</span>
                          </button>

                          <GroupedActionMenu
                            label="Plus d'actions"
                            triggerVariant="icon"
                            menuWidthClass="w-56"
                            sections={[
                              {
                                title: 'Actions sur le membre',
                                items: [
                                  {
                                    id: `row-edit-${m.id}`,
                                    label: 'Modifier',
                                    icon: <Edit className="w-3.5 h-3.5 text-blue-600" />,
                                    hidden: !canManageMembers,
                                    onClick: () => onEditMember(m),
                                  },
                                  {
                                    id: `row-badge-${m.id}`,
                                    label: 'Badge Membre',
                                    icon: <IdCard className="w-3.5 h-3.5 text-amber-600" />,
                                    hidden: !canManageMembers,
                                    onClick: () => onShowBadge(m),
                                  },
                                  {
                                    id: `row-print-${m.id}`,
                                    label: 'Imprimer / Partager Fiche',
                                    icon: <Printer className="w-3.5 h-3.5 text-amber-600" />,
                                    hidden: !(canManageMembers && onOpenPrintForm),
                                    onClick: () => onOpenPrintForm?.(m),
                                  },
                                  {
                                    id: `row-wa-${m.id}`,
                                    label: 'Message WhatsApp',
                                    icon: <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />,
                                    hidden: !onOpenWhatsApp,
                                    onClick: () => onOpenWhatsApp?.(m),
                                  },
                                  {
                                    id: `row-tithing-${m.id}`,
                                    label: 'Attestation Dîmes',
                                    icon: <FileText className="w-3.5 h-3.5 text-amber-600" />,
                                    hidden: !(canViewTreasury && onOpenAnnualTithingCertificate),
                                    onClick: () => onOpenAnnualTithingCertificate?.(m),
                                  },
                                ],
                              },
                              {
                                items: [
                                  {
                                    id: `row-delete-${m.id}`,
                                    label: 'Supprimer',
                                    icon: <Trash2 className="w-3.5 h-3.5" />,
                                    tone: 'danger',
                                    hidden: !canManageMembers,
                                    onClick: () => setMemberToDelete(m),
                                  },
                                ],
                              },
                            ]}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Import Member Card Modal (Mobile file / text paste) */}
      {isImportCardModalOpen && (
        <ImportMemberCardModal
          isOpen={isImportCardModalOpen}
          onClose={() => setIsImportCardModalOpen(false)}
          onMemberImported={(importedMember, isUpdated) => {
            if (onMemberImported) {
              onMemberImported(importedMember, isUpdated);
            }
          }}
        />
      )}

      {/* Auto-Assign Departments by Age & Gender Modal */}
      {isAutoAssignModalOpen && onAutoAssignDepartments && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in"
          onClick={() => setIsAutoAssignModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-lg overflow-hidden my-auto"
          >
            <div className="p-4 sm:p-5 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center text-indigo-300">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold font-serif text-base text-white">
                    Affectation Automatique aux Départements
                  </h3>
                  <p className="text-[11px] text-slate-300">
                    Classement automatique selon la tranche d'âge et le sexe
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAutoAssignModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2">
                <div className="font-bold text-slate-800 dark:text-slate-100">
                  Règles d'affectation appliquées :
                </div>
                <ul className="space-y-1.5 text-slate-700 dark:text-slate-300">
                  <li className="flex items-center justify-between gap-2">
                    <span>• Enfants (0 – 12 ans)</span>
                    <span className="font-bold text-amber-700 dark:text-amber-400">École du Dimanche (Enfants)</span>
                  </li>
                  <li className="flex items-center justify-between gap-2">
                    <span>• Adolescents & Jeunes (13 – 35 ans)</span>
                    <span className="font-bold text-sky-700 dark:text-sky-400">Jeunesse (Impact)</span>
                  </li>
                  <li className="flex items-center justify-between gap-2">
                    <span>• Femmes adultes & aînées (36 ans et +)</span>
                    <span className="font-bold text-rose-700 dark:text-rose-400">Département des Femmes</span>
                  </li>
                  <li className="flex items-center justify-between gap-2">
                    <span>• Hommes adultes & aînés (36 ans et +)</span>
                    <span className="font-bold text-emerald-700 dark:text-emerald-400">Département des Hommes</span>
                  </li>
                </ul>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onAutoAssignDepartments('demographic_only');
                    setIsAutoAssignModalOpen(false);
                  }}
                  className="w-full p-3.5 rounded-xl border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100/80 text-left transition-colors cursor-pointer flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-bold text-indigo-950 text-xs">
                      Mettre à jour les départements démographiques (Recommandé)
                    </div>
                    <div className="text-[11px] text-indigo-800 mt-0.5">
                      Préserve les ministères spécialisés (Pastorale, Louange, Protocole, Médias, etc.).
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-bold text-[11px] shrink-0">
                    {autoAssignStats.demographicOnlyCount} à ajuster
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onAutoAssignDepartments('all');
                    setIsAutoAssignModalOpen(false);
                  }}
                  className="w-full p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/80 text-left transition-colors cursor-pointer flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-bold text-slate-900 dark:text-slate-100 text-xs">
                      Réaffecter tous les membres du répertoire
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                      Aligne l'ensemble des membres sur leur département d'âge et de sexe.
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-white font-bold text-[11px] shrink-0">
                    {autoAssignStats.allMembersCount} à ajuster
                  </span>
                </button>
              </div>
            </div>

            <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex justify-end">
              <button
                type="button"
                onClick={() => setIsAutoAssignModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 cursor-pointer"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
      {/* In-app Member Delete Confirmation Modal */}
      {memberToDelete && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in"
          onClick={() => setMemberToDelete(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-sm overflow-hidden"
          >
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Supprimer ce membre ?
                </h3>
                <p className="text-[11px] text-slate-500">
                  {memberToDelete.firstName} {memberToDelete.lastName} ({memberToDelete.matricule})
                </p>
              </div>
            </div>
            <div className="p-4 text-xs text-slate-600 dark:text-slate-300">
              Confirmez-vous la suppression définitive de ce membre du répertoire ?
            </div>
            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setMemberToDelete(null)}
                className="px-3.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => {
                  const targetId = memberToDelete.id;
                  setMemberToDelete(null);
                  onDeleteMember(targetId);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
              >
                Supprimer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
