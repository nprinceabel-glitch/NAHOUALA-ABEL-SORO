import React, { useState, useMemo } from 'react';
import {
  Landmark,
  Plus,
  Search,
  Download,
  Printer,
  QrCode,
  Package,
  Building2,
  HeartHandshake,
  Split,
  Wrench,
  ArrowRightLeft,
  Award,
  Edit,
  Trash2,
  Eye,
  LayoutGrid,
  List,
  CheckSquare,
  Square,
  MapPin,
  Lock,
  ShieldCheck,
  AlertTriangle,
  FileSignature,
  X,
  CheckCircle2,
  Clock,
  Infinity as InfinityIcon,
  KeyRound,
  FileText,
  Layers,
  AlertCircle,
} from 'lucide-react';
import {
  ChurchAsset,
  ChurchConfig,
  Member,
  AssetCategory,
  AssetCondition,
  AssetLoanRecord,
  AssetAcquisitionMode,
} from '../types';
import { formatCurrency, formatDate } from '../lib/formatters';
import { AssetFormModal } from './AssetFormModal';
import {
  AssetDetailAndToolsModal,
  AssetToolModalMode,
} from './AssetDetailAndToolsModal';
import { GroupedActionMenu } from './GroupedActionMenu';

const isExternalDisposition = (mode: AssetAcquisitionMode) =>
  mode === 'pret_determine' ||
  mode === 'pret_indetermine' ||
  mode === 'location' ||
  mode === 'autre_mise_a_disposition';

const RENTAL_PERIOD_SHORT: Record<string, string> = {
  jour: '/ jour',
  semaine: '/ sem.',
  mois: '/ mois',
  trimestre: '/ trim.',
  annee: '/ an',
  evenement: '/ événement',
};

const getModeShortLabel = (a: ChurchAsset): string => {
  switch (a.acquisitionMode) {
    case 'don_volontaire':
      return 'Don volontaire';
    case 'don_mixte':
      return 'Co-financé (Don + Église)';
    case 'pret_determine':
      return 'Prêté · Durée déterminée';
    case 'pret_indetermine':
      return 'Prêté · Durée indéterminée';
    case 'location':
      return 'Bien loué / Bail';
    case 'autre_mise_a_disposition':
      return a.dispositionLabel || 'Autre mise à disposition';
    default:
      return 'Achat sur fonds de l’église';
  }
};

interface AssetsViewProps {
  assets: ChurchAsset[];
  config: ChurchConfig;
  members: Member[];
  canManageAssets?: boolean;
  canRecordTreasuryExpense?: boolean;
  onAddAsset: (
    data: Omit<ChurchAsset, 'id' | 'inventoryCode' | 'createdAt' | 'updatedAt'> & {
      inventoryCode?: string;
    },
    options?: {
      recordAsTreasuryExpense?: boolean;
      expensePaymentMethod?: string;
    }
  ) => void;
  onUpdateAsset: (asset: ChurchAsset) => void;
  onDeleteAsset: (id: string) => void;
}

const CONDITION_LABELS: Record<AssetCondition, { label: string; textClass: string }> = {
  neuf: { label: 'Neuf', textClass: 'text-emerald-700 dark:text-emerald-400' },
  bon: { label: 'Bon état', textClass: 'text-sky-700 dark:text-sky-400' },
  a_reviser: { label: 'À réviser', textClass: 'text-amber-700 dark:text-amber-400' },
  en_panne: { label: 'En panne', textClass: 'text-rose-700 dark:text-rose-400' },
  reforme: { label: 'Réformé', textClass: 'text-slate-500 dark:text-slate-400' },
};

const ASSET_CATEGORIES: AssetCategory[] = [
  'Sonorisation & Audio',
  'Instruments de Musique',
  'Médias, Vidéo & Informatique',
  'Mobilier & Culte',
  'Immobilier & Terrains',
  'Véhicules & Logistique',
  'Énergie & Sécurité',
  'Livres, Bibles & Sacrements',
  'Autre Bien',
];

export const AssetsView: React.FC<AssetsViewProps> = ({
  assets,
  config,
  members,
  canManageAssets = true,
  canRecordTreasuryExpense = true,
  onAddAsset,
  onUpdateAsset,
  onDeleteAsset,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [originFilter, setOriginFilter] = useState<
    | 'all'
    | 'achat_fonds'
    | 'don_volontaire'
    | 'don_mixte'
    | 'borrowed'
    | 'location'
    | 'autre_mise_a_disposition'
    | 'loaned'
    | 'overdue'
  >('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [conditionFilter, setConditionFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Modals state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [assetToEdit, setAssetToEdit] = useState<ChurchAsset | null>(null);
  const [toolModalOpen, setToolModalOpen] = useState(false);
  const [toolModalMode, setToolModalMode] = useState<AssetToolModalMode>('detail');
  const [toolModalInitialTab, setToolModalInitialTab] = useState<'overview' | 'maintenance' | 'loan'>('overview');
  const [activeSlipLoan, setActiveSlipLoan] = useState<AssetLoanRecord | null>(null);
  const [activeAsset, setActiveAsset] = useState<ChurchAsset | null>(null);
  const [isMovementsRegistryOpen, setIsMovementsRegistryOpen] = useState(false);
  const [movementsFilter, setMovementsFilter] = useState<'all' | 'active' | 'overdue' | 'returned'>('all');
  const [assetToDelete, setAssetToDelete] = useState<ChurchAsset | null>(null);

  const todayIso = new Date().toISOString().slice(0, 10);

  // Filtered list
  const filteredAssets = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    return assets.filter((a) => {
      if (q) {
        const hay = `${a.inventoryCode} ${a.name} ${a.category} ${a.donorName || ''} ${
          a.ownerOrLessorName || ''
        } ${a.dispositionLabel || ''} ${a.dispositionConditions || ''} ${
          a.supplierOrOrigin || ''
        } ${a.location} ${a.responsiblePerson || ''} ${a.brandModel || ''} ${
          a.serialNumber || ''
        } ${a.activeLoan?.borrowerName || ''} ${a.activeLoan?.exitReason || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (originFilter === 'loaned') {
        if (!a.activeLoan) return false;
      } else if (originFilter === 'overdue') {
        if (
          !a.activeLoan ||
          !a.activeLoan.expectedReturnDate ||
          a.activeLoan.expectedReturnDate >= todayIso
        ) {
          return false;
        }
      } else if (originFilter === 'borrowed') {
        if (
          a.acquisitionMode !== 'pret_determine' &&
          a.acquisitionMode !== 'pret_indetermine'
        ) {
          return false;
        }
      } else if (originFilter !== 'all' && a.acquisitionMode !== originFilter) {
        return false;
      }
      if (categoryFilter !== 'all' && a.category !== categoryFilter) return false;
      if (conditionFilter !== 'all' && a.condition !== conditionFilter) return false;
      return true;
    });
  }, [assets, searchTerm, originFilter, categoryFilter, conditionFilter, todayIso]);

  // Patrimony Metrics
  const stats = useMemo(() => {
    let totalValue = 0;
    let totalUnits = 0;
    let ownedCount = 0;
    let churchFundsTotal = 0;
    let churchFundsCount = 0;
    let donationTotal = 0;
    let donationCount = 0;
    let mixedCount = 0;
    let borrowedFixedCount = 0;
    let borrowedIndefCount = 0;
    let rentedCount = 0;
    let otherDispositionCount = 0;
    let expiredDispositionCount = 0;
    let healthyCount = 0;
    let attentionCount = 0;
    let loanedCount = 0;
    let overdueCount = 0;

    const byCategory: Record<string, number> = {};

    for (const a of assets) {
      const val = (a.unitValue || 0) * (a.quantity || 1);
      totalUnits += a.quantity || 1;

      if (!isExternalDisposition(a.acquisitionMode)) {
        totalValue += val;
        ownedCount += 1;
        byCategory[a.category] = (byCategory[a.category] || 0) + val;

        if (a.acquisitionMode === 'achat_fonds') {
          churchFundsTotal += a.churchFundsShare ?? val;
          churchFundsCount += 1;
        } else if (a.acquisitionMode === 'don_volontaire') {
          donationTotal += a.donorGiftValue ?? val;
          donationCount += 1;
        } else {
          mixedCount += 1;
          churchFundsTotal += a.churchFundsShare || 0;
          donationTotal += a.donorGiftValue ?? Math.max(0, val - (a.churchFundsShare || 0));
        }
      } else {
        if (a.acquisitionMode === 'pret_determine') borrowedFixedCount += 1;
        else if (a.acquisitionMode === 'pret_indetermine') borrowedIndefCount += 1;
        else if (a.acquisitionMode === 'location') rentedCount += 1;
        else otherDispositionCount += 1;

        if (
          a.possessionEndDate &&
          a.possessionEndDate < todayIso &&
          !a.isReturnedToOwner
        ) {
          expiredDispositionCount += 1;
        }
      }

      if (a.condition === 'neuf' || a.condition === 'bon') {
        healthyCount += 1;
      } else if (a.condition === 'a_reviser' || a.condition === 'en_panne') {
        attentionCount += 1;
      }
      if (a.activeLoan) {
        loanedCount += 1;
        if (
          a.activeLoan.expectedReturnDate &&
          a.activeLoan.expectedReturnDate < todayIso
        ) {
          overdueCount += 1;
        }
      }
    }

    const borrowedCount = borrowedFixedCount + borrowedIndefCount;
    const externalCount = borrowedCount + rentedCount + otherDispositionCount;
    const churchPct = totalValue > 0 ? Math.round((churchFundsTotal / totalValue) * 100) : 0;
    const donationPct = totalValue > 0 ? Math.max(0, 100 - churchPct) : 0;

    const topCategories = Object.entries(byCategory)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);

    return {
      totalValue,
      totalUnits,
      ownedCount,
      churchFundsTotal,
      churchFundsCount,
      donationTotal,
      donationCount,
      mixedCount,
      borrowedFixedCount,
      borrowedIndefCount,
      borrowedCount,
      rentedCount,
      otherDispositionCount,
      externalCount,
      expiredDispositionCount,
      healthyCount,
      attentionCount,
      loanedCount,
      overdueCount,
      churchPct,
      donationPct,
      topCategories,
    };
  }, [assets, todayIso]);

  const allMovements = useMemo(() => {
    const entries: Array<{ asset: ChurchAsset; loan: AssetLoanRecord; isActive: boolean; isOverdue: boolean }> = [];
    for (const a of assets) {
      const history = a.loanHistory || [];
      for (const l of history) {
        const isActive = Boolean(a.activeLoan && a.activeLoan.id === l.id && !l.returnedAt);
        const isOverdue = Boolean(
          isActive && l.expectedReturnDate && l.expectedReturnDate < todayIso
        );
        entries.push({ asset: a, loan: l, isActive, isOverdue });
      }
      if (a.activeLoan && !history.some((h) => h.id === a.activeLoan?.id)) {
        const isOverdue = Boolean(
          a.activeLoan.expectedReturnDate && a.activeLoan.expectedReturnDate < todayIso
        );
        entries.push({ asset: a, loan: a.activeLoan, isActive: true, isOverdue });
      }
    }
    return entries.sort((x, y) => (y.loan.borrowedAt || '').localeCompare(x.loan.borrowedAt || ''));
  }, [assets, todayIso]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const allFilteredSelected =
    filteredAssets.length > 0 &&
    filteredAssets.every((a) => selectedIds.includes(a.id));

  const toggleSelectAll = () => {
    const visibleIds = filteredAssets.map((a) => a.id);
    if (allFilteredSelected) {
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const openDetailModal = (
    asset: ChurchAsset,
    mode: AssetToolModalMode = 'detail',
    initialTab: 'overview' | 'maintenance' | 'loan' = 'overview',
    slipLoan: AssetLoanRecord | null = null
  ) => {
    setActiveAsset(asset);
    setToolModalMode(mode);
    setToolModalInitialTab(initialTab);
    setActiveSlipLoan(slipLoan);
    setToolModalOpen(true);
  };

  const openQrLabelsSheet = () => {
    setActiveAsset(null);
    setToolModalMode('qr_labels');
    setToolModalInitialTab('overview');
    setActiveSlipLoan(null);
    setToolModalOpen(true);
  };

  const labelsTargetAssets = useMemo(() => {
    if (selectedIds.length > 0) {
      return assets.filter((a) => selectedIds.includes(a.id));
    }
    return filteredAssets;
  }, [assets, filteredAssets, selectedIds]);

  const handleExportCSV = () => {
    const headers = [
      'Code Inventaire',
      'Désignation',
      'Catégorie',
      'Quantité',
      'Date Acquisition / Début',
      'Origine / Mode de détention',
      'Donateur / Prêteur / Bailleur / Fournisseur',
      'Échéance / Loyer',
      'Valeur Unitaire',
      'Valeur Totale',
      'Devise',
      'État',
      'Localisation',
      'Responsable',
      'N° Série',
      'Sortie en cours (Utilisateur / Motif)',
      'Date retour prévue',
      'Dernier état après retour',
    ];
    const escapeCell = (v: unknown) => {
      const s = String(v ?? '').replace(/"/g, '""');
      return `"${s}"`;
    };
    const rows = filteredAssets.map((a) => {
      const modeLabel = getModeShortLabel(a);
      const originActor = isExternalDisposition(a.acquisitionMode)
        ? a.ownerOrLessorName || 'Prêteur / Bailleur'
        : a.acquisitionMode === 'achat_fonds'
        ? a.supplierOrOrigin || 'Trésorerie Église'
        : a.donorName || 'Donateur';
      const termOrRate =
        a.acquisitionMode === 'location'
          ? `${a.rentalAmount ? formatCurrency(a.rentalAmount, a.currency) : ''} ${
              a.rentalPeriod ? RENTAL_PERIOD_SHORT[a.rentalPeriod] || `/${a.rentalPeriod}` : ''
            }${a.possessionEndDate ? ` · Fin ${a.possessionEndDate}` : ''}`.trim()
          : a.acquisitionMode === 'pret_indetermine'
          ? 'Durée indéterminée'
          : a.possessionEndDate
          ? `Fin : ${a.possessionEndDate}`
          : '';
      const lastReturned = (a.loanHistory || []).find((l) => Boolean(l.returnedAt));
      return [
        a.inventoryCode,
        a.name,
        a.category,
        a.quantity,
        a.acquisitionDate,
        a.isReturnedToOwner ? `${modeLabel} (Restitué)` : modeLabel,
        originActor,
        termOrRate,
        a.unitValue,
        a.unitValue * a.quantity,
        a.currency,
        CONDITION_LABELS[a.condition]?.label || a.condition,
        a.location,
        a.responsiblePerson || '',
        a.serialNumber || '',
        a.activeLoan
          ? `${a.activeLoan.borrowerName} — ${a.activeLoan.exitReason || a.activeLoan.reasonCategory || 'Sortie'}`
          : 'Disponible',
        a.activeLoan?.expectedReturnDate || '',
        lastReturned?.returnCondition
          ? `${CONDITION_LABELS[lastReturned.returnCondition]?.label || lastReturned.returnCondition} (${lastReturned.returnedAt})`
          : '',
      ]
        .map(escapeCell)
        .join(';');
    });

    const csv = '\uFEFF' + [headers.map(escapeCell).join(';'), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Patrimoine_${config.acronym || 'EGLISE'}_${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDownloadInventoryReportHtml = () => {
    const rowsHtml = filteredAssets
      .map((a, idx) => {
        let modeLabel = '';
        if (a.acquisitionMode === 'don_volontaire') {
          modeLabel = `Don volontaire (${a.donorName || 'Anonyme'})`;
        } else if (a.acquisitionMode === 'don_mixte') {
          modeLabel = `Co-financé (${a.donorName || 'Don'} + Église)`;
        } else if (a.acquisitionMode === 'pret_determine') {
          modeLabel = `Prêt à durée déterminée (${a.ownerOrLessorName || 'Prêteur'}${
            a.possessionEndDate ? ` · Fin ${formatDate(a.possessionEndDate)}` : ''
          })`;
        } else if (a.acquisitionMode === 'pret_indetermine') {
          modeLabel = `Prêt à durée indéterminée (${a.ownerOrLessorName || 'Prêteur'})`;
        } else if (a.acquisitionMode === 'location') {
          modeLabel = `Location / Bail (${a.ownerOrLessorName || 'Bailleur'}${
            a.rentalAmount
              ? ` · ${formatCurrency(a.rentalAmount, a.currency)} ${
                  RENTAL_PERIOD_SHORT[a.rentalPeriod || 'mois'] || ''
                }`
              : ''
          })`;
        } else if (a.acquisitionMode === 'autre_mise_a_disposition') {
          modeLabel = `${a.dispositionLabel || 'Mise à disposition'} (${
            a.ownerOrLessorName || 'Partenaire'
          })`;
        } else {
          modeLabel = `Fonds de l’Église${
            a.supplierOrOrigin ? ` (${a.supplierOrOrigin})` : ''
          }`;
        }
        if (a.isReturnedToOwner) {
          modeLabel += ` [Restitué${a.returnedToOwnerDate ? ` le ${formatDate(a.returnedToOwnerDate)}` : ''}]`;
        }
        return `<tr>
          <td>${idx + 1}</td>
          <td style="font-family:monospace;font-weight:700">${a.inventoryCode}</td>
          <td><strong>${a.name}</strong><br/><span style="color:#64748b;font-size:11px">${a.category} · ${a.location}</span></td>
          <td style="text-align:center">${a.quantity}</td>
          <td style="white-space:nowrap">${formatDate(a.acquisitionDate)}</td>
          <td>${modeLabel}</td>
          <td style="text-align:right;font-weight:700;font-family:monospace">${formatCurrency(
            a.unitValue * a.quantity,
            a.currency
          )}</td>
          <td>${CONDITION_LABELS[a.condition]?.label || a.condition}</td>
        </tr>`;
      })
      .join('');

    const totalFilteredVal = filteredAssets
      .filter((a) => !isExternalDisposition(a.acquisitionMode))
      .reduce((s, a) => s + a.unitValue * a.quantity, 0);

    const html = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <title>Registre du Patrimoine - ${config.churchName}</title>
  <style>
    @page { size: A4 landscape; margin: 10mm; }
    * { box-sizing: border-box; font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; }
    body { margin: 0; padding: 16px; background: #f1f5f9; color: #0f172a; }
    .toolbar { max-width: 280mm; margin: 0 auto 14px; background: #0f172a; color: #fff; padding: 12px 16px; border-radius: 10px; display: flex; justify-content: space-between; align-items: center; }
    .toolbar button { background: #f59e0b; color: #0f172a; border: none; padding: 8px 16px; border-radius: 8px; font-weight: 800; cursor: pointer; }
    .sheet { max-width: 280mm; margin: 0 auto; background: #fff; padding: 12mm; border-radius: 8px; box-shadow: 0 8px 24px rgba(0,0,0,0.12); }
    table { width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 12px; }
    th, td { border: 1px solid #cbd5e1; padding: 7px 8px; text-align: left; vertical-align: top; }
    th { background: #f8fafc; font-weight: 800; text-transform: uppercase; font-size: 10px; color: #334155; }
    @media print {
      body { background: #fff; padding: 0; }
      .toolbar { display: none !important; }
      .sheet { box-shadow: none; padding: 0; max-width: none; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <strong>${config.churchName} — Registre Officiel des Biens (${filteredAssets.length} éléments)</strong>
    <button onclick="window.print()">Imprimer / Enregistrer PDF</button>
  </div>
  <div class="sheet">
    <div style="display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #d97706;padding-bottom:10px;">
      <div>
        <div style="font-size:18px;font-weight:900;color:#0f172a">${config.churchName} (${config.acronym})</div>
        <div style="font-size:12px;color:#475569">Inventaire Officiel du Patrimoine — Édité le ${formatDate(
          new Date().toISOString().slice(0, 10)
        )}</div>
      </div>
      <div style="text-align:right">
        <div style="font-size:11px;color:#475569">Valeur Totale Inventoriée</div>
        <div style="font-size:18px;font-weight:900;color:#b45309;font-family:monospace">${formatCurrency(
          totalFilteredVal,
          config.currency
        )}</div>
      </div>
    </div>
    <table>
      <thead>
        <tr>
          <th>#</th>
          <th>Code</th>
          <th>Désignation & Localisation</th>
          <th>Qté</th>
          <th>Date Acq.</th>
          <th>Origine / Financement</th>
          <th style="text-align:right">Valeur Totale</th>
          <th>État</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
  </div>
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Registre_Patrimoine_${config.acronym || 'EGLISE'}_${new Date()
      .toISOString()
      .slice(0, 10)}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-serif text-slate-900 dark:text-white flex items-center gap-2.5">
            <Landmark className="w-6 h-6 text-amber-600 shrink-0" />
            <span>Patrimoine & Biens de l’Église</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Inventaire complet · Achats sur fonds de l’église, dons volontaires, biens prêtés (durée déterminée ou indéterminée), biens loués et mises à disposition
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <GroupedActionMenu
            buttonId="assets-toolbar-menu-btn"
            label="Registres & Outils"
            icon={<Layers className="w-4 h-4 text-amber-600 dark:text-amber-400" />}
            badge={stats.overdueCount > 0 ? `${stats.overdueCount} retard` : undefined}
            menuWidthClass="w-76"
            sections={[
              {
                title: 'Suivi & Étiquetage',
                items: [
                  {
                    id: 'assets-movements-registry',
                    label: 'Sorties & Retours',
                    description:
                      stats.overdueCount > 0
                        ? `${stats.loanedCount} sorti(s) · ${stats.overdueCount} en retard`
                        : `${stats.loanedCount} équipement(s) en sortie`,
                    icon: <ArrowRightLeft className="w-4 h-4 text-amber-600" />,
                    badge: stats.loanedCount > 0 ? stats.loanedCount : undefined,
                    onClick: () => setIsMovementsRegistryOpen(true),
                  },
                  {
                    id: 'assets-qr-labels',
                    label: 'Étiquettes QR A4',
                    description:
                      selectedIds.length > 0
                        ? `${selectedIds.length} bien(s) sélectionné(s)`
                        : 'Planche d’étiquettes pour tous les biens filtrés',
                    icon: <QrCode className="w-4 h-4 text-amber-600" />,
                    badge: selectedIds.length > 0 ? selectedIds.length : undefined,
                    disabled: labelsTargetAssets.length === 0,
                    onClick: openQrLabelsSheet,
                  },
                ],
              },
              {
                title: 'Éditions & Exports',
                items: [
                  {
                    id: 'assets-report-a4',
                    label: 'Registre Officiel A4',
                    description: 'Inventaire complet prêt à imprimer',
                    icon: <Printer className="w-4 h-4 text-slate-600 dark:text-slate-300" />,
                    disabled: filteredAssets.length === 0,
                    onClick: handleDownloadInventoryReportHtml,
                  },
                  {
                    id: 'assets-export-csv',
                    label: 'Exporter CSV',
                    description: 'Tableau compatible Excel et Google Sheets',
                    icon: <Download className="w-4 h-4 text-emerald-600" />,
                    disabled: filteredAssets.length === 0,
                    onClick: handleExportCSV,
                  },
                ],
              },
            ]}
          />

          {canManageAssets ? (
            <button
              type="button"
              id="assets-add-btn"
              onClick={() => {
                setAssetToEdit(null);
                setIsFormOpen(true);
              }}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Enregistrer un Bien</span>
            </button>
          ) : (
            <div className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0">
              <Lock className="w-3.5 h-3.5" />
              <span>Consultation seule</span>
            </div>
          )}
        </div>
      </div>

      {/* 4-Column Summary Strip (Single Elevation Hairline Borders, Tabular Numerals) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Valeur du Patrimoine Propre
          </div>
          <div className="text-xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
            {formatCurrency(stats.totalValue, config.currency)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5 font-mono tabular-nums">
            {stats.ownedCount} acquis ({assets.length} fiches au total · {stats.totalUnits} unités)
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Achetés sur Fonds de l’Église</span>
            <Building2 className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-xl font-extrabold font-mono tabular-nums text-amber-700 dark:text-amber-400 mt-1">
            {formatCurrency(stats.churchFundsTotal, config.currency)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5 font-mono tabular-nums">
            {stats.churchFundsCount} achat(s) directs · {stats.churchPct}% du patrimoine propre
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Dons Volontaires Reçus</span>
            <HeartHandshake className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-extrabold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-1">
            {formatCurrency(stats.donationTotal, config.currency)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5 font-mono tabular-nums">
            {stats.donationCount} don(s) + {stats.mixedCount} co-financé(s) · {stats.donationPct}%
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Prêtés, Loués & Sorties</span>
            <KeyRound className="w-4 h-4 text-sky-600" />
          </div>
          <div className="text-xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
            {stats.borrowedCount}{' '}
            <span className="text-xs font-semibold text-sky-600 dark:text-sky-400">
              prêté(s)
            </span>
            {' · '}
            {stats.rentedCount}{' '}
            <span className="text-xs font-semibold text-violet-600 dark:text-violet-400">
              loué(s)
            </span>
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5 font-mono tabular-nums">
            {stats.otherDispositionCount > 0 ? `${stats.otherDispositionCount} autre(s) · ` : ''}
            {stats.healthyCount}/{assets.length} bon état · {stats.loanedCount} en sortie
            {stats.expiredDispositionCount > 0 ? ` · ${stats.expiredDispositionCount} éch. à revoir` : ''}
          </div>
        </div>
      </div>

      {/* Financing Origin Ratio & Top Categories Strip */}
      {assets.length > 0 && (
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 grid grid-cols-1 lg:grid-cols-2 gap-5 items-center">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-800 dark:text-slate-200">
                Origine du Patrimoine Propre
              </span>
              <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                Fonds Église {stats.churchPct}% · Dons Volontaires {stats.donationPct}%
                {stats.externalCount > 0 ? ` · +${stats.externalCount} sous garde/bail` : ''}
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex">
              <div
                className="h-full bg-amber-500 transition-all"
                style={{ width: `${stats.churchPct}%` }}
                title={`Fonds de l'église : ${stats.churchPct}%`}
              />
              <div
                className="h-full bg-emerald-500 transition-all"
                style={{ width: `${stats.donationPct}%` }}
                title={`Dons volontaires : ${stats.donationPct}%`}
              />
            </div>
            <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-600 dark:text-slate-400">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-amber-500 inline-block" />
                Achat Fonds de l’Église
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500 inline-block" />
                Dons Volontaires des Fidèles
              </span>
              {stats.externalCount > 0 && (
                <span className="text-sky-700 dark:text-sky-400 font-medium">
                  · {stats.borrowedFixedCount} prêt(s) dét. · {stats.borrowedIndefCount} prêt(s) indét. · {stats.rentedCount} location(s)
                </span>
              )}
            </div>
          </div>

          <div className="space-y-1.5 lg:border-l lg:border-slate-200 dark:lg:border-slate-800 lg:pl-5">
            <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
              Principaux Pôles du Patrimoine Propre
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px]">
              {stats.topCategories.map(([cat, val]) => (
                <div key={cat} className="flex items-center justify-between gap-2">
                  <span className="text-slate-600 dark:text-slate-400 truncate">{cat}</span>
                  <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100 shrink-0">
                    {formatCurrency(val, config.currency)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Search, Segmented Origin Filter & Category/State Controls */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Interactive Segmented Control */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-xl overflow-x-auto">
            {[
              { id: 'all', label: `Tous (${assets.length})` },
              { id: 'achat_fonds', label: 'Fonds Église' },
              { id: 'don_volontaire', label: 'Dons' },
              { id: 'don_mixte', label: 'Co-financés' },
              { id: 'borrowed', label: `Prêtés à l’église (${stats.borrowedCount})` },
              { id: 'location', label: `Loués (${stats.rentedCount})` },
              ...(stats.otherDispositionCount > 0
                ? [{ id: 'autre_mise_a_disposition', label: `Autres (${stats.otherDispositionCount})` }]
                : []),
              { id: 'loaned', label: `En sortie (${stats.loanedCount})` },
              ...(stats.overdueCount > 0
                ? [{ id: 'overdue', label: `Retard (${stats.overdueCount})` }]
                : []),
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setOriginFilter(tab.id as any)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  originFilter === tab.id
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Chercher bien, donateur, code, lieu..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-900 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="py-2 px-3 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            >
              <option value="all">Toutes catégories</option>
              {ASSET_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={conditionFilter}
              onChange={(e) => setConditionFilter(e.target.value)}
              className="py-2 px-3 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            >
              <option value="all">Tous états</option>
              <option value="neuf">Neuf</option>
              <option value="bon">Bon état</option>
              <option value="a_reviser">À réviser</option>
              <option value="en_panne">En panne</option>
              <option value="reforme">Réformé</option>
            </select>

            <div className="flex items-center bg-slate-100 dark:bg-slate-950 p-1 rounded-xl shrink-0">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-lg cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-white dark:bg-slate-800 text-amber-600 shadow-2xs'
                    : 'text-slate-500'
                }`}
                title="Vue Tableau"
              >
                <List className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-white dark:bg-slate-800 text-amber-600 shadow-2xs'
                    : 'text-slate-500'
                }`}
                title="Vue Cartes"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Empty States or Content */}
      {assets.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-12 text-center space-y-3">
          <Landmark className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Aucun bien enregistré dans le patrimoine de l’église
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Listez ici la sonorisation, les instruments, le mobilier, les terrains, véhicules et équipements, en précisant leur date d’acquisition et s’ils proviennent d’un don volontaire ou d’un achat sur les fonds de l’église.
          </p>
          {canManageAssets && (
            <button
              type="button"
              onClick={() => {
                setAssetToEdit(null);
                setIsFormOpen(true);
              }}
              className="mt-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Enregistrer le Premier Bien</span>
            </button>
          )}
        </div>
      ) : filteredAssets.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-10 text-center space-y-2">
          <Search className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto" />
          <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
            Aucun bien ne correspond aux filtres actifs
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchTerm('');
              setOriginFilter('all');
              setCategoryFilter('all');
              setConditionFilter('all');
            }}
            className="text-xs font-bold text-amber-600 hover:underline cursor-pointer"
          >
            Réinitialiser les filtres
          </button>
        </div>
      ) : viewMode === 'table' ? (
        /* HIGH-DENSITY DATA TABLE */
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600 dark:text-slate-300">
              <thead className="bg-slate-50 dark:bg-slate-950/70 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800 text-[11px]">
                <tr>
                  <th className="p-3 w-10 text-center">
                    <button
                      type="button"
                      onClick={toggleSelectAll}
                      title="Tout sélectionner pour étiquettes QR"
                      className="inline-flex items-center justify-center cursor-pointer"
                    >
                      {allFilteredSelected ? (
                        <CheckSquare className="w-4 h-4 text-amber-600" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400" />
                      )}
                    </button>
                  </th>
                  <th className="p-3">Bien & Code</th>
                  <th className="p-3">Acquisition</th>
                  <th className="p-3">Origine / Financement</th>
                  <th className="p-3 text-right">Qté</th>
                  <th className="p-3 text-right">Valeur Totale</th>
                  <th className="p-3">Localisation & Garde</th>
                  <th className="p-3">État</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredAssets.map((a) => {
                  const totalVal = a.unitValue * a.quantity;
                  const cond = CONDITION_LABELS[a.condition] || CONDITION_LABELS.bon;
                  const isSelected = selectedIds.includes(a.id);

                  return (
                    <tr
                      key={a.id}
                      className={`transition-colors ${
                        isSelected
                          ? 'bg-amber-50/60 dark:bg-amber-950/20'
                          : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <td className="p-3 text-center">
                        <button
                          type="button"
                          onClick={() => toggleSelect(a.id)}
                          className="inline-flex items-center justify-center cursor-pointer"
                        >
                          {isSelected ? (
                            <CheckSquare className="w-4 h-4 text-amber-600" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-400" />
                          )}
                        </button>
                      </td>

                      <td className="p-3">
                        <div className="flex items-center gap-3 min-w-[220px]">
                          {a.photoUrl ? (
                            <img
                              src={a.photoUrl}
                              alt={a.name}
                              className="w-10 h-10 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 flex items-center justify-center shrink-0">
                              <Package className="w-5 h-5" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => openDetailModal(a, 'detail')}
                              className="font-bold text-slate-900 dark:text-white hover:text-amber-600 text-left line-clamp-1 cursor-pointer"
                            >
                              {a.name}
                            </button>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                              <span className="font-mono">{a.inventoryCode}</span>
                              <span aria-hidden="true">·</span>
                              <span className="truncate max-w-[160px]">{a.category}</span>
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="p-3 whitespace-nowrap font-mono tabular-nums text-[11px] text-slate-700 dark:text-slate-300">
                        <div>{formatDate(a.acquisitionDate)}</div>
                        {isExternalDisposition(a.acquisitionMode) && a.possessionEndDate && !a.isReturnedToOwner && (
                          <div
                            className={`text-[10px] ${
                              a.possessionEndDate < todayIso
                                ? 'text-rose-600 dark:text-rose-400 font-bold'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            Fin : {formatDate(a.possessionEndDate)}
                            {a.possessionEndDate < todayIso ? ' (Échu)' : ''}
                          </div>
                        )}
                      </td>

                      <td className="p-3 min-w-[200px]">
                        {a.acquisitionMode === 'don_volontaire' ? (
                          <div>
                            <div className="font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                              <HeartHandshake className="w-3.5 h-3.5 shrink-0" />
                              <span>Don volontaire</span>
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[190px]">
                              {a.donorName || 'Donateur'}
                            </div>
                          </div>
                        ) : a.acquisitionMode === 'don_mixte' ? (
                          <div>
                            <div className="font-semibold text-indigo-700 dark:text-indigo-400 flex items-center gap-1">
                              <Split className="w-3.5 h-3.5 shrink-0" />
                              <span>Co-financé</span>
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[190px]">
                              {a.donorName || 'Don'} + Église
                            </div>
                          </div>
                        ) : a.acquisitionMode === 'pret_determine' ? (
                          <div>
                            <div className="font-semibold text-sky-700 dark:text-sky-400 flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 shrink-0" />
                              <span>Prêt · Durée déterminée</span>
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[210px]">
                              {a.ownerOrLessorName || 'Prêteur'}
                              {a.isReturnedToOwner ? ' · Restitué' : ''}
                            </div>
                          </div>
                        ) : a.acquisitionMode === 'pret_indetermine' ? (
                          <div>
                            <div className="font-semibold text-teal-700 dark:text-teal-400 flex items-center gap-1">
                              <InfinityIcon className="w-3.5 h-3.5 shrink-0" />
                              <span>Prêt · Durée indéterminée</span>
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[210px]">
                              {a.ownerOrLessorName || 'Prêteur'}
                              {a.isReturnedToOwner ? ' · Restitué' : ' · Sans terme fixe'}
                            </div>
                          </div>
                        ) : a.acquisitionMode === 'location' ? (
                          <div>
                            <div className="font-semibold text-violet-700 dark:text-violet-400 flex items-center gap-1">
                              <KeyRound className="w-3.5 h-3.5 shrink-0" />
                              <span>Bien Loué / Bail</span>
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[210px]">
                              {a.ownerOrLessorName || 'Bailleur'}
                              {a.rentalAmount
                                ? ` · ${formatCurrency(a.rentalAmount, a.currency)} ${
                                    RENTAL_PERIOD_SHORT[a.rentalPeriod || 'mois'] || ''
                                  }`
                                : ''}
                              {a.isReturnedToOwner ? ' · Clos' : ''}
                            </div>
                          </div>
                        ) : a.acquisitionMode === 'autre_mise_a_disposition' ? (
                          <div>
                            <div className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                              <FileText className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate max-w-[175px]">
                                {a.dispositionLabel || 'Mise à disposition'}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[210px]">
                              {a.ownerOrLessorName || 'Propriétaire / Partenaire'}
                              {a.isReturnedToOwner ? ' · Restitué' : ''}
                            </div>
                          </div>
                        ) : (
                          <div>
                            <div className="font-semibold text-amber-700 dark:text-amber-400 flex items-center gap-1">
                              <Building2 className="w-3.5 h-3.5 shrink-0" />
                              <span>Fonds de l’Église</span>
                            </div>
                            {a.supplierOrOrigin && (
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[190px]">
                                {a.supplierOrOrigin}
                              </div>
                            )}
                          </div>
                        )}
                      </td>

                      <td className="p-3 text-right font-mono tabular-nums font-bold text-slate-800 dark:text-slate-200">
                        {a.quantity}
                      </td>

                      <td className="p-3 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-white whitespace-nowrap">
                        {a.acquisitionMode === 'location' && a.rentalAmount ? (
                          <div>
                            <div>
                              {formatCurrency(a.rentalAmount, a.currency)}{' '}
                              <span className="text-[10px] font-normal text-violet-600 dark:text-violet-400">
                                {RENTAL_PERIOD_SHORT[a.rentalPeriod || 'mois'] || ''}
                              </span>
                            </div>
                            {totalVal > 0 && (
                              <div className="text-[10px] font-normal text-slate-500 dark:text-slate-400">
                                Garde : {formatCurrency(totalVal, a.currency)}
                              </div>
                            )}
                          </div>
                        ) : isExternalDisposition(a.acquisitionMode) ? (
                          <div>
                            <div className="text-slate-700 dark:text-slate-300">
                              {totalVal > 0 ? formatCurrency(totalVal, a.currency) : '—'}
                            </div>
                            <div className="text-[10px] font-normal text-sky-700 dark:text-sky-400">
                              Sous garde
                            </div>
                          </div>
                        ) : (
                          formatCurrency(totalVal, a.currency)
                        )}
                      </td>

                      <td className="p-3 min-w-[180px]">
                        <div className="text-slate-800 dark:text-slate-200 font-medium truncate max-w-[200px]">
                          {a.location}
                        </div>
                        {a.activeLoan ? (
                          <div className="text-[11px] text-amber-700 dark:text-amber-400 space-y-0.5 max-w-[220px]">
                            <div className="font-semibold truncate">
                              Sorti : {a.activeLoan.borrowerName}
                              {a.activeLoan.expectedReturnDate &&
                                a.activeLoan.expectedReturnDate < todayIso && (
                                  <span className="text-rose-600 dark:text-rose-400 ml-1 font-bold">
                                    (Retard)
                                  </span>
                                )}
                            </div>
                            <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                              {a.activeLoan.exitReason || a.activeLoan.reasonCategory || 'Sortie'}
                              {a.activeLoan.expectedReturnDate
                                ? ` · Retour ${formatDate(a.activeLoan.expectedReturnDate)}`
                                : ''}
                            </div>
                          </div>
                        ) : (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[180px]">
                            {a.responsiblePerson || a.responsibleDepartment || 'Non assigné'}
                          </div>
                        )}
                      </td>

                      <td className="p-3 whitespace-nowrap">
                        <span className={`font-bold text-[11px] ${cond.textClass}`}>
                          {cond.label}
                        </span>
                        {a.isInsured && (
                          <span className="block text-[10px] text-sky-600 dark:text-sky-400">
                            Assuré
                          </span>
                        )}
                      </td>

                      <td className="p-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openDetailModal(a, 'detail', 'overview')}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-amber-50 dark:hover:bg-amber-950/40 text-slate-700 dark:text-slate-200 hover:text-amber-700 dark:hover:text-amber-300 font-semibold text-[11px] inline-flex items-center gap-1 cursor-pointer transition-colors"
                            title="Fiche, entretien & prêts"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Fiche</span>
                          </button>

                          <GroupedActionMenu
                            label="Actions bien"
                            triggerVariant="icon"
                            placement="top-right"
                            menuWidthClass="w-60"
                            sections={[
                              {
                                items: [
                                  {
                                    id: `row-loan-${a.id}`,
                                    label: a.activeLoan ? 'Enregistrer le Retour' : 'Sortir ce bien',
                                    description: a.activeLoan
                                      ? 'Contrôle d’état après utilisation'
                                      : 'Croisade, cellule, mission...',
                                    icon: <ArrowRightLeft className="w-4 h-4 text-amber-600" />,
                                    onClick: () => openDetailModal(a, 'detail', 'loan'),
                                  },
                                  {
                                    id: `row-don-cert-${a.id}`,
                                    label: 'Attestation de don A4',
                                    icon: <Award className="w-4 h-4 text-emerald-600" />,
                                    hidden:
                                      a.acquisitionMode !== 'don_volontaire' &&
                                      a.acquisitionMode !== 'don_mixte',
                                    onClick: () => openDetailModal(a, 'donation_certificate'),
                                  },
                                  {
                                    id: `row-disp-cert-${a.id}`,
                                    label: 'Convention Prêt / Location A4',
                                    icon: <FileSignature className="w-4 h-4 text-sky-600" />,
                                    hidden: !isExternalDisposition(a.acquisitionMode),
                                    onClick: () => openDetailModal(a, 'disposition_certificate'),
                                  },
                                  {
                                    id: `row-edit-${a.id}`,
                                    label: 'Modifier ce bien',
                                    icon: <Edit className="w-4 h-4 text-blue-600" />,
                                    hidden: !canManageAssets,
                                    onClick: () => {
                                      setAssetToEdit(a);
                                      setIsFormOpen(true);
                                    },
                                  },
                                  {
                                    id: `row-del-${a.id}`,
                                    label: 'Retirer du patrimoine',
                                    icon: <Trash2 className="w-4 h-4" />,
                                    tone: 'danger',
                                    hidden: !canManageAssets,
                                    onClick: () => setAssetToDelete(a),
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
      ) : (
        /* GRID VIEW (Zero-Pill Clean Cards) */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredAssets.map((a) => {
            const totalVal = a.unitValue * a.quantity;
            const cond = CONDITION_LABELS[a.condition] || CONDITION_LABELS.bon;
            const isSelected = selectedIds.includes(a.id);

            return (
              <div
                key={a.id}
                className={`bg-white dark:bg-slate-900 rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-colors ${
                  isSelected
                    ? 'border-amber-500 ring-1 ring-amber-500'
                    : 'border-slate-200 dark:border-slate-800 hover:border-amber-300 dark:hover:border-amber-700'
                }`}
              >
                <div className="space-y-3">
                  {/* Card Top Image/Placeholder & Checkbox */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {a.photoUrl ? (
                        <img
                          src={a.photoUrl}
                          alt={a.name}
                          className="w-12 h-12 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 text-amber-600 flex items-center justify-center shrink-0">
                          <Package className="w-6 h-6" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                          {a.inventoryCode} · {a.category}
                        </div>
                        <h3
                          onClick={() => openDetailModal(a, 'detail')}
                          className="font-bold text-sm text-slate-900 dark:text-white hover:text-amber-600 cursor-pointer line-clamp-2 leading-snug"
                        >
                          {a.name}
                        </h3>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleSelect(a.id)}
                      className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                      title="Sélectionner pour étiquettes QR"
                    >
                      {isSelected ? (
                        <CheckSquare className="w-4 h-4 text-amber-600" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400" />
                      )}
                    </button>
                  </div>

                  {/* Clean Metadata Line (Zero Pill) */}
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono tabular-nums">
                      Acquis le {formatDate(a.acquisitionDate)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">Qté : {a.quantity}</span>
                    <span aria-hidden="true">·</span>
                    <span className={`font-bold ${cond.textClass}`}>{cond.label}</span>
                  </div>

                  {/* Acquisition Origin & Value */}
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500 dark:text-slate-400">Statut / Mode :</span>
                      {a.acquisitionMode === 'don_volontaire' ? (
                        <span className="font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                          <HeartHandshake className="w-3.5 h-3.5" />
                          Don volontaire
                        </span>
                      ) : a.acquisitionMode === 'don_mixte' ? (
                        <span className="font-bold text-indigo-700 dark:text-indigo-400 flex items-center gap-1">
                          <Split className="w-3.5 h-3.5" />
                          Co-financé
                        </span>
                      ) : a.acquisitionMode === 'pret_determine' ? (
                        <span className="font-bold text-sky-700 dark:text-sky-400 flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          Prêt · Durée déterminée
                        </span>
                      ) : a.acquisitionMode === 'pret_indetermine' ? (
                        <span className="font-bold text-teal-700 dark:text-teal-400 flex items-center gap-1">
                          <InfinityIcon className="w-3.5 h-3.5" />
                          Prêt · Durée indéterminée
                        </span>
                      ) : a.acquisitionMode === 'location' ? (
                        <span className="font-bold text-violet-700 dark:text-violet-400 flex items-center gap-1">
                          <KeyRound className="w-3.5 h-3.5" />
                          Bien Loué / Bail
                        </span>
                      ) : a.acquisitionMode === 'autre_mise_a_disposition' ? (
                        <span className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1 truncate max-w-[190px]">
                          <FileText className="w-3.5 h-3.5 shrink-0" />
                          {a.dispositionLabel || 'Mise à disposition'}
                        </span>
                      ) : (
                        <span className="font-bold text-amber-700 dark:text-amber-400 flex items-center gap-1">
                          <Building2 className="w-3.5 h-3.5" />
                          Fonds de l’Église
                        </span>
                      )}
                    </div>

                    {a.donorName && !isExternalDisposition(a.acquisitionMode) && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500 dark:text-slate-400">Donateur :</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[190px]">
                          {a.donorName}
                        </span>
                      </div>
                    )}

                    {isExternalDisposition(a.acquisitionMode) && a.ownerOrLessorName && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500 dark:text-slate-400">
                          {a.acquisitionMode === 'location' ? 'Bailleur :' : 'Prêteur / Prop. :'}
                        </span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[190px]">
                          {a.ownerOrLessorName}
                        </span>
                      </div>
                    )}

                    {isExternalDisposition(a.acquisitionMode) && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500 dark:text-slate-400">Échéance :</span>
                        <span
                          className={`font-mono tabular-nums font-semibold ${
                            a.isReturnedToOwner
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : a.possessionEndDate && a.possessionEndDate < todayIso
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {a.isReturnedToOwner
                            ? `Restitué${a.returnedToOwnerDate ? ` (${formatDate(a.returnedToOwnerDate)})` : ''}`
                            : a.acquisitionMode === 'pret_indetermine'
                            ? 'Durée indéterminée'
                            : a.possessionEndDate
                            ? `${formatDate(a.possessionEndDate)}${
                                a.possessionEndDate < todayIso ? ' (Échu)' : ''
                              }`
                            : 'Non fixée'}
                        </span>
                      </div>
                    )}

                    {a.acquisitionMode === 'location' && a.rentalAmount ? (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500 dark:text-slate-400">Loyer :</span>
                        <span className="font-mono tabular-nums font-extrabold text-violet-700 dark:text-violet-400">
                          {formatCurrency(a.rentalAmount, a.currency)}{' '}
                          {RENTAL_PERIOD_SHORT[a.rentalPeriod || 'mois'] || ''}
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500 dark:text-slate-400">
                          {isExternalDisposition(a.acquisitionMode) ? 'Valeur sous garde :' : 'Valeur estimée :'}
                        </span>
                        <span className="font-mono tabular-nums font-extrabold text-slate-900 dark:text-white">
                          {formatCurrency(totalVal, a.currency)}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        Lieu :
                      </span>
                      <span className="text-slate-700 dark:text-slate-300 truncate max-w-[200px]">
                        {a.location}
                      </span>
                    </div>

                    {a.activeLoan && (
                      <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 space-y-0.5 pt-1 border-t border-slate-100 dark:border-slate-800">
                        <div className="flex items-center gap-1">
                          <ArrowRightLeft className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">
                            Sorti : {a.activeLoan.borrowerName}
                            {a.activeLoan.expectedReturnDate &&
                              a.activeLoan.expectedReturnDate < todayIso && (
                                <span className="text-rose-600 dark:text-rose-400 ml-1">
                                  (En retard)
                                </span>
                              )}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate pl-4">
                          {a.activeLoan.exitReason || a.activeLoan.reasonCategory || 'Sortie'}
                          {a.activeLoan.expectedReturnDate
                            ? ` · Retour ${formatDate(a.activeLoan.expectedReturnDate)}`
                            : ''}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Bottom Actions */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => openDetailModal(a, 'detail', 'overview')}
                      className="font-bold text-amber-700 dark:text-amber-400 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Fiche</span>
                    </button>
                    {a.isInsured && (
                      <span
                        title="Bien assuré / Titre sécurisé"
                        className="text-sky-600 dark:text-sky-400 inline-flex items-center gap-1 text-[11px] font-semibold"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Assuré</span>
                      </span>
                    )}
                  </div>

                  <GroupedActionMenu
                    label="Actions"
                    size="sm"
                    triggerVariant="compact"
                    placement="top-right"
                    menuWidthClass="w-60"
                    sections={[
                      {
                        items: [
                          {
                            id: `card-loan-${a.id}`,
                            label: a.activeLoan ? 'Enregistrer le Retour' : 'Sortie de matériel',
                            icon: <ArrowRightLeft className="w-4 h-4 text-amber-600" />,
                            onClick: () => openDetailModal(a, 'detail', 'loan'),
                          },
                          {
                            id: `card-don-${a.id}`,
                            label: 'Attestation de don A4',
                            icon: <Award className="w-4 h-4 text-emerald-600" />,
                            hidden:
                              a.acquisitionMode !== 'don_volontaire' &&
                              a.acquisitionMode !== 'don_mixte',
                            onClick: () => openDetailModal(a, 'donation_certificate'),
                          },
                          {
                            id: `card-disp-${a.id}`,
                            label: 'Convention Prêt / Location A4',
                            icon: <FileSignature className="w-4 h-4 text-sky-600" />,
                            hidden: !isExternalDisposition(a.acquisitionMode),
                            onClick: () => openDetailModal(a, 'disposition_certificate'),
                          },
                          {
                            id: `card-edit-${a.id}`,
                            label: 'Modifier',
                            icon: <Edit className="w-4 h-4 text-blue-600" />,
                            hidden: !canManageAssets,
                            onClick: () => {
                              setAssetToEdit(a);
                              setIsFormOpen(true);
                            },
                          },
                          {
                            id: `card-del-${a.id}`,
                            label: 'Supprimer',
                            icon: <Trash2 className="w-4 h-4" />,
                            tone: 'danger',
                            hidden: !canManageAssets,
                            onClick: () => setAssetToDelete(a),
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
      )}

      {/* Add / Edit Asset Modal */}
      <AssetFormModal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setAssetToEdit(null);
        }}
        config={config}
        members={members}
        assetToEdit={assetToEdit}
        canRecordTreasuryExpense={canRecordTreasuryExpense}
        onSave={(data, options) => {
          if (assetToEdit) {
            onUpdateAsset({
              ...assetToEdit,
              ...data,
              inventoryCode: data.inventoryCode || assetToEdit.inventoryCode,
            });
          } else {
            onAddAsset(data, options);
          }
        }}
      />

      {/* Detail / Maintenance / Loan / Certificate / QR Labels / Exit Slip Modal */}
      <AssetDetailAndToolsModal
        isOpen={toolModalOpen}
        mode={toolModalMode}
        initialTab={toolModalInitialTab}
        initialLoanForSlip={activeSlipLoan}
        onClose={() => setToolModalOpen(false)}
        config={config}
        asset={
          activeAsset
            ? assets.find((item) => item.id === activeAsset.id) || activeAsset
            : null
        }
        members={members}
        assetsForLabels={labelsTargetAssets}
        canManageAssets={canManageAssets}
        onUpdateAsset={onUpdateAsset}
        onEditAsset={(a) => {
          setAssetToEdit(a);
          setIsFormOpen(true);
        }}
      />

      {/* Global Sorties & Retours Registry Modal */}
      {isMovementsRegistryOpen && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
          onClick={() => setIsMovementsRegistryOpen(false)}
        >
          <div
            className="relative bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-slate-900 text-white border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5">
                <ArrowRightLeft className="w-5 h-5 text-amber-400" />
                <div>
                  <h2 className="text-sm sm:text-base font-bold">
                    Registre Global des Sorties & Retours de Biens
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Motifs (croisades, cellules, missions...), utilisateurs, dates de retour et état après utilisation
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsMovementsRegistryOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-6 py-3 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-900 rounded-xl">
                {[
                  { id: 'all', label: `Tous (${allMovements.length})` },
                  { id: 'active', label: `En sortie (${allMovements.filter((m) => m.isActive).length})` },
                  { id: 'overdue', label: `En retard (${allMovements.filter((m) => m.isOverdue).length})` },
                  { id: 'returned', label: `Retournés (${allMovements.filter((m) => !m.isActive).length})` },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setMovementsFilter(f.id as any)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                      movementsFilter === f.id
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-2xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-3">
              {allMovements.filter((m) => {
                if (movementsFilter === 'active') return m.isActive;
                if (movementsFilter === 'overdue') return m.isOverdue;
                if (movementsFilter === 'returned') return !m.isActive;
                return true;
              }).length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-500">
                  Aucun mouvement de sortie ou retour dans cette vue.
                </div>
              ) : (
                allMovements
                  .filter((m) => {
                    if (movementsFilter === 'active') return m.isActive;
                    if (movementsFilter === 'overdue') return m.isOverdue;
                    if (movementsFilter === 'returned') return !m.isActive;
                    return true;
                  })
                  .map(({ asset: mAsset, loan, isActive, isOverdue }) => (
                    <div
                      key={`${mAsset.id}-${loan.id}`}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-bold text-amber-700 dark:text-amber-400">
                            {loan.slipNumber || mAsset.inventoryCode}
                          </span>
                          <span className="font-bold text-slate-900 dark:text-white">
                            {mAsset.name}
                          </span>
                          {isOverdue && (
                            <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-bold">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              En retard
                            </span>
                          )}
                        </div>

                        <div className="text-slate-700 dark:text-slate-200">
                          <strong>Motif :</strong>{' '}
                          {loan.reasonCategory ? `${loan.reasonCategory} — ` : ''}
                          {loan.exitReason || loan.notes || 'Sortie enregistrée'}
                          {loan.destinationLocation ? ` (${loan.destinationLocation})` : ''}
                        </div>

                        <div className="text-slate-600 dark:text-slate-400 flex flex-wrap gap-x-2.5">
                          <span>
                            Utilisateur : <strong className="text-slate-800 dark:text-slate-200">{loan.borrowerName}</strong>
                          </span>
                          <span>· Qté : {loan.quantityLoaned || 1}</span>
                          <span>· Sorti le {formatDate(loan.borrowedAt)}</span>
                          {loan.returnedAt ? (
                            <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                              · Retourné le {formatDate(loan.returnedAt)}
                            </span>
                          ) : loan.expectedReturnDate ? (
                            <span>
                              · Retour prévu le {formatDate(loan.expectedReturnDate)}
                            </span>
                          ) : null}
                        </div>

                        {(loan.conditionBefore || loan.returnCondition) && (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            État départ :{' '}
                            <strong>
                              {loan.conditionBefore
                                ? CONDITION_LABELS[loan.conditionBefore]?.label
                                : CONDITION_LABELS[mAsset.condition]?.label}
                            </strong>
                            {loan.returnCondition && (
                              <>
                                {' → '}
                                État après utilisation :{' '}
                                <strong
                                  className={
                                    CONDITION_LABELS[loan.returnCondition]?.textClass || ''
                                  }
                                >
                                  {CONDITION_LABELS[loan.returnCondition]?.label}
                                </strong>
                              </>
                            )}
                            {loan.returnNotes ? ` · « ${loan.returnNotes} »` : ''}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setIsMovementsRegistryOpen(false);
                            openDetailModal(mAsset, 'exit_slip', 'loan', loan);
                          }}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <FileSignature className="w-3.5 h-3.5 text-amber-600" />
                          <span>Bon A4</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsMovementsRegistryOpen(false);
                            openDetailModal(mAsset, 'detail', 'loan');
                          }}
                          className={`px-3 py-1.5 rounded-lg font-bold flex items-center gap-1 cursor-pointer ${
                            isActive
                              ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                              : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {isActive ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Retour & État</span>
                            </>
                          ) : (
                            <span>Voir Fiche</span>
                          )}
                        </button>
                      </div>
                    </div>
                  ))
              )}
            </div>
          </div>
        </div>
      )}
      {assetToDelete && (
        <div
          onClick={() => setAssetToDelete(null)}
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-sm w-full p-5 space-y-4"
          >
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold">Retirer du patrimoine</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                  Retirer « {assetToDelete.name} » ({assetToDelete.inventoryCode}) du patrimoine de l&apos;église ?
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setAssetToDelete(null)}
                className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteAsset(assetToDelete.id);
                  setAssetToDelete(null);
                }}
                className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
              >
                Retirer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
