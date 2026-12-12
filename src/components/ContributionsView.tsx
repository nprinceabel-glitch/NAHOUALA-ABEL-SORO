import React, { useState, useMemo } from 'react';
import { Contribution, ChurchExpense, ExpenseCategory, ContributionType, PaymentMethod, ChurchConfig, Member } from '../types';
import { formatCurrency, formatDate } from '../lib/formatters';
import { EventContributionsTracker } from './EventContributionsTracker';
import {
  exportContributionsFullCSV,
  exportExpensesFullCSV,
  exportTreasuryLedgerFullCSV
} from '../lib/csvExport';
import { 
  HandCoins, 
  Search, 
  Plus, 
  Download, 
  Receipt, 
  Trash2, 
  Edit, 
  TrendingUp, 
  TrendingDown,
  Building, 
  Heart,
  Smartphone,
  CreditCard,
  Scale,
  Calendar,
  Filter,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  ArrowUpRight,
  ArrowDownRight,
  BookOpen,
  Sliders,
  Printer,
  Upload,
  FileText,
  Lock
} from 'lucide-react';
import { PeriodicTreasuryReportView } from './PeriodicTreasuryReportView';
import { ManageTreasuryTypesModal } from './ManageTreasuryTypesModal';
import { GroupedActionMenu } from './GroupedActionMenu';
import { useTranslation } from '../lib/i18n';

interface ContributionsViewProps {
  contributions: Contribution[];
  expenses: ChurchExpense[];
  config: ChurchConfig;
  members?: Member[];
  onAddContribution: () => void;
  onEditContribution?: (contribution: Contribution) => void;
  onDeleteContribution: (id: string) => void;
  onViewReceipt: (contribution: Contribution) => void;
  onAddExpense: () => void;
  onEditExpense: (expense: ChurchExpense) => void;
  onDeleteExpense: (id: string) => void;
  onOpenAnnualTithingCertificate?: (member?: Member) => void;
  onUpdateConfig?: (newConfig: ChurchConfig) => void;
  onAddContributionForMember?: (member: Member, eventTitle: string, remainingAmount: number) => void;
  onOpenStorageFolder?: () => void;
  onOpenExport?: () => void;
  onOpenImport?: () => void;
  onOpenFinancialReport?: () => void;
  canManageTreasury?: boolean;
}

const PROVIDER_BADGES: Record<string, { bg: string; text: string; border: string }> = {
  'Orange Money': { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200' },
  'MTN MoMo': { bg: 'bg-yellow-50', text: 'text-yellow-800', border: 'border-yellow-300' },
  'Wave': { bg: 'bg-sky-50', text: 'text-sky-700', border: 'border-sky-200' },
  'Moov Money': { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
};

export const ContributionsView: React.FC<ContributionsViewProps> = ({
  contributions,
  expenses = [],
  config,
  members = [],
  onAddContribution,
  onEditContribution,
  onDeleteContribution,
  onViewReceipt,
  onAddExpense,
  onEditExpense,
  onDeleteExpense,
  onOpenAnnualTithingCertificate,
  onUpdateConfig,
  onAddContributionForMember,
  onOpenStorageFolder,
  onOpenExport,
  onOpenImport,
  onOpenFinancialReport,
  canManageTreasury = true,
}) => {
  const { t } = useTranslation();
  // Navigation tabs within Treasury
  const [activeTab, setActiveTab] = useState<'recettes' | 'depenses' | 'cotisations_projets' | 'grand_livre' | 'periodique'>('recettes');
  const [showExportModal, setShowExportModal] = useState(false);
  const [isManageTypesOpen, setIsManageTypesOpen] = useState(false);
  const [confirmDeleteContribId, setConfirmDeleteContribId] = useState<string | null>(null);
  const [confirmDeleteExpenseId, setConfirmDeleteExpenseId] = useState<string | null>(null);

  // Filters for Recettes
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedMethod, setSelectedMethod] = useState<string>('all');
  const [selectedPeriod, setSelectedPeriod] = useState<string>('all');

  // Filters for Dépenses
  const [expenseSearch, setExpenseSearch] = useState('');
  const [selectedExpenseCat, setSelectedExpenseCat] = useState<string>('all');
  const [selectedExpenseMethod, setSelectedExpenseMethod] = useState<string>('all');
  const [selectedExpensePeriod, setSelectedExpensePeriod] = useState<string>('all');

  // Active church mobile money accounts
  const activeAccounts = (config.mobileMoneyAccounts || []).filter((a) => a.isActive);

  // Filtered Recettes
  const filteredContributions = useMemo(() => {
    return contributions.filter((c) => {
      const matchSearch =
        c.donorName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.receiptNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (c.notes && c.notes.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (c.transactionRef && c.transactionRef.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (c.paymentAccount && c.paymentAccount.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchType = selectedType === 'all' || c.type === selectedType;
      const matchMethod = selectedMethod === 'all' || c.paymentMethod === selectedMethod;

      let matchPeriod = true;
      if (selectedPeriod === 'current_month') {
        const now = new Date();
        const d = new Date(c.date);
        matchPeriod = d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      }

      return matchSearch && matchType && matchMethod && matchPeriod;
    });
  }, [contributions, searchTerm, selectedType, selectedMethod, selectedPeriod]);

  // Filtered Dépenses
  const filteredExpenses = useMemo(() => {
    return expenses.filter((e) => {
      const matchSearch =
        e.title.toLowerCase().includes(expenseSearch.toLowerCase()) ||
        e.expenseNumber.toLowerCase().includes(expenseSearch.toLowerCase()) ||
        (e.beneficiary && e.beneficiary.toLowerCase().includes(expenseSearch.toLowerCase())) ||
        (e.receiptRef && e.receiptRef.toLowerCase().includes(expenseSearch.toLowerCase())) ||
        (e.notes && e.notes.toLowerCase().includes(expenseSearch.toLowerCase()));

      const matchCat = selectedExpenseCat === 'all' || e.category === selectedExpenseCat;
      const matchMethod = selectedExpenseMethod === 'all' || e.paymentMethod === selectedExpenseMethod;

      let matchPeriod = true;
      if (selectedExpensePeriod === 'current_month') {
        const now = new Date();
        const d = new Date(e.date);
        matchPeriod = d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      }

      return matchSearch && matchCat && matchMethod && matchPeriod;
    });
  }, [expenses, expenseSearch, selectedExpenseCat, selectedExpenseMethod, selectedExpensePeriod]);

  // Global Financial Statistics (All Time)
  const totalRecettesAllTime = useMemo(() => {
    return contributions.reduce((sum, c) => sum + c.amount, 0);
  }, [contributions]);

  const totalDepensesAllTime = useMemo(() => {
    return expenses.reduce((sum, e) => sum + e.amount, 0);
  }, [expenses]);

  const soldeNetAllTime = totalRecettesAllTime - totalDepensesAllTime;

  // Filtered Stats for Recettes
  const totalFilteredRecettes = filteredContributions.reduce((sum, c) => sum + c.amount, 0);
  const tithesTotal = filteredContributions
    .filter((c) => c.type === 'Dîme')
    .reduce((sum, c) => sum + c.amount, 0);
  const offeringsTotal = filteredContributions
    .filter((c) => c.type === 'Offrande Ordinaire')
    .reduce((sum, c) => sum + c.amount, 0);

  // Filtered Stats for Dépenses
  const totalFilteredDepenses = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);

  // Grand Livre timeline
  const grandLivreItems = useMemo(() => {
    type LedgerRow = {
      id: string;
      date: string;
      ref: string;
      kind: 'RECETTE' | 'DÉPENSE';
      title: string;
      actor: string;
      categoryOrType: string;
      method: string;
      inflow: number;
      outflow: number;
      status: string;
    };

    const list: LedgerRow[] = [];

    contributions.forEach((c) => {
      list.push({
        id: c.id,
        date: c.date,
        ref: c.receiptNumber,
        kind: 'RECETTE',
        title: `Contribution - ${c.type}`,
        actor: c.donorName,
        categoryOrType: c.type,
        method: c.paymentMethod,
        inflow: c.amount,
        outflow: 0,
        status: c.status,
      });
    });

    expenses.forEach((e) => {
      list.push({
        id: e.id,
        date: e.date,
        ref: e.expenseNumber,
        kind: 'DÉPENSE',
        title: e.title,
        actor: e.beneficiary || 'Fournisseur / Bénéficiaire',
        categoryOrType: e.category,
        method: e.paymentMethod,
        inflow: 0,
        outflow: e.amount,
        status: e.status,
      });
    });

    list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    return list;
  }, [contributions, expenses]);

  // Export CSV Handlers
  const handleExportRecettes = () => {
    exportContributionsFullCSV(contributions, config.acronym);
    setShowExportModal(false);
  };

  const handleExportDepenses = () => {
    exportExpensesFullCSV(expenses, config.acronym);
    setShowExportModal(false);
  };

  const handleExportGrandLivre = () => {
    exportTreasuryLedgerFullCSV(contributions, expenses, config.acronym);
    setShowExportModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-serif text-slate-900 flex items-center gap-2.5">
            <HandCoins className="w-6 h-6 text-emerald-600" />
            {t('treasury_title')}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {t('treasury_desc')}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <GroupedActionMenu
            buttonId="treasury-toolbar-menu-btn"
            label="Outils & Rapports"
            icon={<Sliders className="w-4 h-4 text-amber-600 dark:text-amber-400" />}
            menuWidthClass="w-76"
            sections={[
              {
                title: 'Rapports & Attestations',
                items: [
                  {
                    id: 'treasury-open-financial-report',
                    label: 'Rapport Financier A4',
                    description: 'Graphiques, bilans périodiques et impression A4',
                    icon: <TrendingUp className="w-4 h-4 text-amber-600" />,
                    onClick: () => onOpenFinancialReport?.(),
                    hidden: !onOpenFinancialReport,
                  },
                  {
                    id: 'treasury-annual-tithing-cert',
                    label: 'Attestation Dîmes Annuelle',
                    description: 'Récapitulatif annuel officiel d’un fidèle',
                    icon: <FileText className="w-4 h-4 text-amber-600" />,
                    onClick: () => onOpenAnnualTithingCertificate?.(),
                    hidden: !onOpenAnnualTithingCertificate,
                  },
                ],
              },
              {
                title: 'Configuration & Données',
                items: [
                  {
                    id: 'treasury-manage-types',
                    label: 'Types & Règlements',
                    description: 'Catégories d’entrées, dépenses et Mobile Money',
                    icon: <Sliders className="w-4 h-4 text-amber-600" />,
                    onClick: () => setIsManageTypesOpen(true),
                    hidden: !canManageTreasury,
                  },
                  {
                    id: 'treasury-import-universal',
                    label: t('import'),
                    description: 'Importer des reçus, dons ou dîmes',
                    icon: <Upload className="w-4 h-4 text-emerald-600" />,
                    onClick: () => onOpenImport?.(),
                    hidden: !canManageTreasury || !onOpenImport,
                  },
                  {
                    id: 'treasury-export-universal',
                    label: onOpenExport ? t('export') : `${t('export')} CSV`,
                    description: onOpenExport
                      ? 'Exporter en Excel, Word, PDF ou JSON'
                      : 'Recettes, dépenses ou Grand Livre CSV',
                    icon: <Download className="w-4 h-4 text-emerald-600" />,
                    onClick: () => (onOpenExport ? onOpenExport() : setShowExportModal(true)),
                  },
                ],
              },
            ]}
          />

          {canManageTreasury ? (
            <>
              <button
                id="treasury-add-expense-btn"
                type="button"
                onClick={onAddExpense}
                className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
                title="Enregistrer une sortie ou dépense de l'église"
              >
                <TrendingDown className="w-4 h-4" />
                <span>{t('new_expense')}</span>
              </button>

              <button
                id="treasury-add-income-btn"
                type="button"
                onClick={onAddContribution}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
                title="Enregistrer une entrée de trésorerie (dîme, offrande, don)"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                <span>{t('new_income')}</span>
              </button>
            </>
          ) : (
            <span className="px-3 py-2 rounded-xl bg-slate-100 border border-slate-200 text-slate-500 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0">
              <Lock className="w-3.5 h-3.5 text-slate-400" />
              <span>Consultation seule</span>
            </span>
          )}
        </div>
      </div>

      {/* KPI Financial Balance Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Card 1: Total Recettes (Entrées) */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider flex items-center gap-1.5">
              <ArrowUpRight className="w-4 h-4 text-emerald-600" />
              {t('financial_kpi_income')}
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-bold font-serif text-slate-900 mt-2">
            {formatCurrency(totalRecettesAllTime, config.currency)}
          </div>
          <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
            <span className="font-semibold text-emerald-600">{contributions.length} {t('all_tithes_offerings')}</span>
          </p>
        </div>

        {/* Card 2: Total Dépenses (Sorties Modifiables) */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-rose-700 uppercase tracking-wider flex items-center gap-1.5">
              <ArrowDownRight className="w-4 h-4 text-rose-600" />
              {t('financial_kpi_expense')}
            </span>
            <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <TrendingDown className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-bold font-serif text-slate-900 mt-2">
            {formatCurrency(totalDepensesAllTime, config.currency)}
          </div>
          <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
            <span className="font-semibold text-rose-600">{expenses.length} {t('church_outflows')}</span>
          </p>
        </div>

        {/* Card 3: Solde Net en Caisse (Trésorerie Réelle) */}
        <div className={`p-5 rounded-2xl border shadow-xs sm:col-span-2 lg:col-span-1 ${
          soldeNetAllTime >= 0
            ? 'bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 text-white border-emerald-900/50'
            : 'bg-gradient-to-br from-slate-900 via-slate-800 to-rose-950 text-white border-rose-900/50'
        }`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
              <Scale className="w-4 h-4 text-amber-400" />
              {t('financial_kpi_balance')}
            </span>
            <div className="px-2 py-0.5 rounded-full bg-white/10 text-amber-300 text-[10px] font-bold border border-white/15">
              {soldeNetAllTime >= 0 ? '✓' : '⚠️'}
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-bold font-serif text-white mt-2">
            {formatCurrency(soldeNetAllTime, config.currency)}
          </div>
          <p className="text-[11px] text-slate-300 mt-1">
            {t('treasury_available')}
          </p>
        </div>
      </div>

      {/* Configured Mobile Money Accounts Ribbon */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-emerald-600" />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Comptes Mobile Money & Banque de l'Église {config.acronym}
            </span>
          </div>
        </div>

        {activeAccounts.length === 0 ? (
          <p className="text-xs text-slate-500 italic">
            Aucun compte Mobile Money configuré pour le moment.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {activeAccounts.map((acc) => {
              const badge = PROVIDER_BADGES[acc.provider] || { bg: 'bg-slate-50', text: 'text-slate-700', border: 'border-slate-200' };
              return (
                <div 
                  key={acc.id}
                  className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${badge.bg} ${badge.border}`}
                >
                  <div className="min-w-0">
                    <span className={`text-[10px] font-bold uppercase tracking-wider block ${badge.text}`}>
                      {acc.provider}
                    </span>
                    <span className="font-mono font-bold text-xs text-slate-900 truncate block">
                      {acc.phoneOrCode}
                    </span>
                    <span className="text-[10px] text-slate-500 truncate block">
                      {acc.accountHolder}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Tabs Navigation within Treasury */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('recettes')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'recettes'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <ArrowUpRight className="w-4 h-4" />
          <span>{t('tab_incomes')} ({contributions.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('depenses')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'depenses'
              ? 'bg-rose-600 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <TrendingDown className="w-4 h-4" />
          <span>{t('tab_expenses')} ({expenses.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('cotisations_projets')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'cotisations_projets'
              ? 'bg-rose-600 text-white shadow-sm ring-2 ring-rose-400/30'
              : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Heart className="w-4 h-4 text-rose-500" />
          <span>{t('tab_projects')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('grand_livre')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'grand_livre'
              ? 'bg-slate-900 text-amber-400 shadow-sm'
              : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>{t('tab_ledger')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('periodique')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'periodique'
              ? 'bg-amber-500 text-slate-950 shadow-sm'
              : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>{t('tab_reports')}</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: RECETTES & ENTRÉES                                                 */}
      {/* ========================================================================= */}
      {activeTab === 'recettes' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          {/* Filters Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row gap-3">
            <div className="flex-1 relative">
              <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Rechercher par donateur, reçu, numéro Mobile Money, motif..."
                className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-4 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-amber-500"
              >
                <option value="all">Tous les types d'entrées</option>
                <option value="Dîme">Dîme</option>
                <option value="Offrande Ordinaire">Offrande Ordinaire</option>
                <option value="Don Spécial">Don Spécial</option>
                <option value="Projet de Construction">Projet de Construction</option>
                <option value="Action Sociale">Action Sociale</option>
                <option value="Soutien Missionnaire">Soutien Missionnaire</option>
                <option value="Autre">Autre</option>
              </select>

              <select
                value={selectedMethod}
                onChange={(e) => setSelectedMethod(e.target.value)}
                className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-amber-500"
              >
                <option value="all">Tous les modes de paiement</option>
                <option value="Espèces">Espèces</option>
                <option value="Wave">Wave</option>
                <option value="Orange Money">Orange Money</option>
                <option value="MTN MoMo">MTN MoMo</option>
                <option value="Moov Money">Moov Money</option>
                <option value="Virement Bancaire">Virement Bancaire</option>
                <option value="Chèque">Chèque</option>
              </select>

              <select
                value={selectedPeriod}
                onChange={(e) => setSelectedPeriod(e.target.value)}
                className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-amber-500"
              >
                <option value="all">Toutes les dates</option>
                <option value="current_month">Mois en cours</option>
              </select>

              <button
                onClick={handleExportRecettes}
                className="px-3 py-2 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-300 hover:bg-emerald-100 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                title="Exporter les recettes au format CSV"
              >
                <Download className="w-3.5 h-3.5 text-emerald-700" />
                <span>CSV Recettes</span>
              </button>
            </div>
          </div>

          {/* Recettes Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 text-slate-700 uppercase tracking-wider font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">N° Reçu</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Donateur / Fidèle</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Moyen de Paiement</th>
                    <th className="py-3 px-4">Culte / Réunion</th>
                    <th className="py-3 px-4 text-right">Montant</th>
                    <th className="py-3 px-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredContributions.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-400 italic">
                        Aucune contribution trouvée correspondant à ces critères.
                      </td>
                    </tr>
                  ) : (
                    filteredContributions.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-slate-900 whitespace-nowrap">
                          {c.receiptNumber}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">{formatDate(c.date)}</td>
                        <td className="py-3 px-4 font-semibold text-slate-900">
                          {c.donorName}
                          {c.notes && (
                            <span className="block text-[10px] text-slate-400 font-normal truncate max-w-xs">
                              {c.notes}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <span className={`px-2.5 py-0.5 rounded-full font-medium ${
                            c.type === 'Dîme'
                              ? 'bg-blue-50 text-blue-700 border border-blue-200'
                              : c.type === 'Projet de Construction'
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : c.type === 'Offrande Ordinaire'
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-slate-100 text-slate-700'
                          }`}>
                            {c.type}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          <span className="font-semibold text-slate-800 block">{c.paymentMethod}</span>
                          {c.paymentAccount && (
                            <span className="text-[10px] text-slate-400 block truncate max-w-[140px]">
                              {c.paymentAccount}
                            </span>
                          )}
                          {c.transactionRef && (
                            <span className="text-[10px] font-mono text-emerald-700 block truncate max-w-[140px]">
                              Réf: {c.transactionRef}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-slate-500 whitespace-nowrap">{c.serviceOrCulte}</td>
                        <td className="py-3 px-4 text-right font-bold text-emerald-700 whitespace-nowrap text-sm">
                          +{formatCurrency(c.amount, c.currency)}
                        </td>
                        <td className="py-3 px-4 text-center whitespace-nowrap">
                          <div className="flex items-center justify-center gap-1.5">
                            {canManageTreasury && onEditContribution && (
                              <button
                                onClick={() => onEditContribution(c)}
                                title="Modifier cette entrée de trésorerie"
                                className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-amber-100 hover:text-amber-900 text-slate-700 transition-colors font-semibold text-xs flex items-center gap-1 cursor-pointer"
                              >
                                <Edit className="w-3 h-3 text-amber-700" />
                                <span>Modifier</span>
                              </button>
                            )}
                            <button
                              onClick={() => onViewReceipt(c)}
                              title="Consulter et imprimer le reçu officiel de trésorerie"
                              className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 hover:bg-amber-100 transition-colors border border-amber-200/60 font-semibold text-xs flex items-center gap-1 cursor-pointer"
                            >
                              <Receipt className="w-3 h-3" />
                              <span>Reçu</span>
                            </button>
                            {canManageTreasury && (
                              confirmDeleteContribId === c.id ? (
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onDeleteContribution(c.id);
                                      setConfirmDeleteContribId(null);
                                    }}
                                    className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer"
                                  >
                                    Confirmer
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteContribId(null)}
                                    className="px-2 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 text-[11px] font-semibold cursor-pointer"
                                  >
                                    Annuler
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteContribId(c.id)}
                                  title="Supprimer cette contribution"
                                  className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: DÉPENSES DE L'ÉGLISE (MODIFIABLE)                                   */}
      {/* ========================================================================= */}
      {activeTab === 'depenses' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          {/* Top info notice */}
          <div className="p-3.5 rounded-2xl bg-rose-50/80 border border-rose-200 text-rose-900 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-2">
              <TrendingDown className="w-4 h-4 text-rose-600 shrink-0" />
              <span>
                {canManageTreasury ? (
                  <>
                    <strong>Registre des Dépenses de l'Église :</strong> Vous pouvez ajouter, <strong>modifier</strong> et corriger n'importe quelle dépense (montant, libellé, date, catégorie, bénéficiaire) à tout moment.
                  </>
                ) : (
                  <>
                    <strong>Registre des Dépenses de l'Église (Lecture seule) :</strong> Consultation et export CSV autorisés sans possibilité de saisie ou modification.
                  </>
                )}
              </span>
            </div>
            {canManageTreasury && (
              <button
                onClick={onAddExpense}
                className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shrink-0 flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 stroke-[3]" />
                <span>Ajouter une Dépense</span>
              </button>
            )}
          </div>

          {/* Dépenses Filters Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row gap-3">
            <div className="flex-1 relative">
              <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                value={expenseSearch}
                onChange={(e) => setExpenseSearch(e.target.value)}
                placeholder="Rechercher par motif, bénéficiaire, facture, bon de caisse, numéro..."
                className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-4 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <select
                value={selectedExpenseCat}
                onChange={(e) => setSelectedExpenseCat(e.target.value)}
                className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-rose-500"
              >
                <option value="all">Toutes les catégories de dépense</option>
                <option value="Loyer & Charges du Temple">Loyer & Charges du Temple</option>
                <option value="Factures Électricité, Eau & Internet">Factures Électricité, Eau & Internet</option>
                <option value="Sonorisation, Médias & Matériel">Sonorisation, Médias & Matériel</option>
                <option value="Soutien Pastoral & Prédicateurs">Soutien Pastoral & Prédicateurs</option>
                <option value="Action Sociale & Aides Fraternelles">Action Sociale & Aides</option>
                <option value="Événements, Séminaires & Conférences">Événements & Conférences</option>
                <option value="Transports, Carburant & Missions">Transports & Carburant</option>
                <option value="Entretien, Ménage & Fournitures">Entretien & Fournitures</option>
                <option value="Travaux, Construction & Aménagements">Travaux & Construction</option>
                <option value="Autre Dépense">Autre Dépense</option>
              </select>

              <select
                value={selectedExpenseMethod}
                onChange={(e) => setSelectedExpenseMethod(e.target.value)}
                className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-rose-500"
              >
                <option value="all">Tous les modes de paiement</option>
                <option value="Espèces">Espèces</option>
                <option value="Wave">Wave</option>
                <option value="Orange Money">Orange Money</option>
                <option value="MTN MoMo">MTN MoMo</option>
                <option value="Moov Money">Moov Money</option>
                <option value="Virement Bancaire">Virement Bancaire</option>
                <option value="Chèque">Chèque</option>
              </select>

              <select
                value={selectedExpensePeriod}
                onChange={(e) => setSelectedExpensePeriod(e.target.value)}
                className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-rose-500"
              >
                <option value="all">Toutes les dates</option>
                <option value="current_month">Mois en cours</option>
              </select>

              <button
                onClick={handleExportDepenses}
                className="px-3 py-2 rounded-xl bg-rose-50 text-rose-800 border border-rose-300 hover:bg-rose-100 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                title="Exporter les dépenses au format CSV"
              >
                <Download className="w-3.5 h-3.5 text-rose-700" />
                <span>CSV Dépenses</span>
              </button>
            </div>
          </div>

          {/* Dépenses Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 text-slate-700 uppercase tracking-wider font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">N° Dépense</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Motif / Libellé</th>
                    <th className="py-3 px-4">Catégorie</th>
                    <th className="py-3 px-4">Bénéficiaire / Fournisseur</th>
                    <th className="py-3 px-4">Mode / N° Pièce</th>
                    <th className="py-3 px-4 text-right">Montant Sortie</th>
                    <th className="py-3 px-4 text-center">{canManageTreasury ? 'Actions (Modifier)' : 'Consultation'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredExpenses.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-400 italic">
                        Aucune dépense trouvée. Cliquez sur « Nouvelle Dépense » pour en enregistrer une.
                      </td>
                    </tr>
                  ) : (
                    filteredExpenses.map((exp) => (
                      <tr key={exp.id} className="hover:bg-slate-50/80 transition-colors group">
                        <td className="py-3 px-4 font-mono font-bold text-slate-900 whitespace-nowrap">
                          {exp.expenseNumber}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">{formatDate(exp.date)}</td>
                        <td className="py-3 px-4 font-semibold text-slate-900">
                          {exp.title}
                          {exp.notes && (
                            <span className="block text-[10px] text-slate-400 font-normal truncate max-w-xs">
                              {exp.notes}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-2.5 py-0.5 rounded-full font-medium bg-rose-50 text-rose-700 border border-rose-200 text-[11px] whitespace-nowrap">
                            {exp.category}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-700 font-medium">
                          {exp.beneficiary || <span className="text-slate-400 italic">Non précisé</span>}
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          <span className="font-semibold text-slate-800 block">{exp.paymentMethod}</span>
                          {exp.receiptRef && (
                            <span className="text-[10px] font-mono text-slate-500 block truncate max-w-[140px]">
                              Pièce: {exp.receiptRef}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-rose-700 whitespace-nowrap text-sm">
                          -{formatCurrency(exp.amount, exp.currency)}
                        </td>
                        <td className="py-3 px-4 text-center whitespace-nowrap">
                          {canManageTreasury ? (
                            <div className="flex items-center justify-center gap-1.5">
                              {/* MODIFIER BUTTON */}
                              <button
                                type="button"
                                onClick={() => onEditExpense(exp)}
                                title="Modifier cette dépense (montant, date, motif, bénéficiaire)"
                                className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-colors border border-indigo-200 font-bold text-xs flex items-center gap-1 cursor-pointer shadow-2xs"
                              >
                                <Edit className="w-3 h-3 text-indigo-600" />
                                <span>Modifier</span>
                              </button>

                              {/* SUPPRIMER BUTTON */}
                              {confirmDeleteExpenseId === exp.id ? (
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onDeleteExpense(exp.id);
                                      setConfirmDeleteExpenseId(null);
                                    }}
                                    className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer"
                                  >
                                    Confirmer
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteExpenseId(null)}
                                    className="px-2 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 text-[11px] font-semibold cursor-pointer"
                                  >
                                    Annuler
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteExpenseId(exp.id)}
                                  title="Supprimer cette dépense"
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400 italic">Lecture seule</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: GRAND LIVRE DE TRÉSORERIE (CHRONOLOGIQUE)                          */}
      {/* ========================================================================= */}
      {activeTab === 'grand_livre' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Journal Général Chronologique (Recettes & Dépenses)
              </h3>
              <p className="text-xs text-slate-500">
                Toutes les entrées (+) et sorties (−) consolidées pour le contrôle de caisse
              </p>
            </div>
            <button
              onClick={handleExportGrandLivre}
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-400 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs shrink-0"
              title="Exporter le Grand Livre complet en CSV"
            >
              <FileSpreadsheet className="w-4 h-4 text-amber-400" />
              <span>Exporter Grand Livre (CSV Tableur)</span>
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 text-slate-700 uppercase tracking-wider font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">N° Pièce</th>
                    <th className="py-3 px-4">Flux</th>
                    <th className="py-3 px-4">Opération / Libellé</th>
                    <th className="py-3 px-4">Tiers (Fidèle ou Fournisseur)</th>
                    <th className="py-3 px-4">Moyen</th>
                    <th className="py-3 px-4 text-right">Recette (+)</th>
                    <th className="py-3 px-4 text-right">Dépense (−)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {grandLivreItems.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-400 italic">
                        Aucune transaction enregistrée pour le moment.
                      </td>
                    </tr>
                  ) : (
                    grandLivreItems.map((item) => (
                      <tr key={`${item.kind}-${item.id}`} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 whitespace-nowrap">{formatDate(item.date)}</td>
                        <td className="py-3 px-4 font-mono font-bold text-slate-900 whitespace-nowrap">
                          {item.ref}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          {item.kind === 'RECETTE' ? (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px] border border-emerald-300">
                              + ENTRÉE
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-bold text-[10px] border border-rose-300">
                              − DÉPENSE
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-900">
                          {item.title}
                          <span className="block text-[10px] text-slate-400 font-normal">
                            {item.categoryOrType}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-700">{item.actor}</td>
                        <td className="py-3 px-4 text-slate-600">{item.method}</td>
                        <td className="py-3 px-4 text-right font-bold text-emerald-700 whitespace-nowrap text-sm">
                          {item.inflow > 0 ? `+${formatCurrency(item.inflow, config.currency)}` : '-'}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-rose-700 whitespace-nowrap text-sm">
                          {item.outflow > 0 ? `-${formatCurrency(item.outflow, config.currency)}` : '-'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB: SUIVI DES COTISATIONS PAR ÉVÉNEMENT & MARIAGE                        */}
      {/* ========================================================================= */}
      {activeTab === 'cotisations_projets' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <EventContributionsTracker
            members={members}
            contributions={contributions}
            config={config}
            canManageTreasury={canManageTreasury}
            onAddContributionForMember={canManageTreasury ? onAddContributionForMember : undefined}
            onOpenStorageFolder={onOpenStorageFolder}
          />
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: ÉTATS FINANCIERS PÉRIODIQUES & IMPRESSION A4                       */}
      {/* ========================================================================= */}
      {activeTab === 'periodique' && (
        <PeriodicTreasuryReportView
          contributions={contributions}
          expenses={expenses}
          config={config}
          {...(canManageTreasury ? { onOpenManageTypes: () => setIsManageTypesOpen(true) } : {})}
        />
      )}

      {/* Export Options Modal */}
      {showExportModal && (
        <div
          onClick={() => setShowExportModal(false)}
          className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-md w-full max-h-[92vh] flex flex-col my-auto overflow-y-auto p-4 sm:p-6 animate-in fade-in zoom-in-95"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Exporter la Trésorerie en CSV</h3>
                  <p className="text-xs text-slate-500">Compatible avec Excel, Numbers et Google Sheets</p>
                </div>
              </div>
              <button
                onClick={() => setShowExportModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <button
                onClick={handleExportRecettes}
                className="w-full p-3 rounded-xl border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/50 text-left transition-all flex items-center justify-between group cursor-pointer"
              >
                <div>
                  <div className="text-xs font-bold text-slate-900 group-hover:text-emerald-800">
                    Exporter les Recettes & Contributions ({contributions.length})
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Dîmes, offrandes, dons, projets, donateurs et moyens de paiement
                  </div>
                </div>
                <Download className="w-4 h-4 text-emerald-600 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </button>

              <button
                onClick={handleExportDepenses}
                className="w-full p-3 rounded-xl border border-slate-200 hover:border-rose-500 hover:bg-rose-50/50 text-left transition-all flex items-center justify-between group cursor-pointer"
              >
                <div>
                  <div className="text-xs font-bold text-slate-900 group-hover:text-rose-800">
                    Exporter les Dépenses de l'Église ({expenses.length})
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Loyer, CIE, matériel, soutiens pastoraux, aides sociales
                  </div>
                </div>
                <Download className="w-4 h-4 text-rose-600 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </button>

              <button
                onClick={handleExportGrandLivre}
                className="w-full p-3 rounded-xl border border-slate-200 hover:border-amber-500 hover:bg-amber-50/50 text-left transition-all flex items-center justify-between group cursor-pointer"
              >
                <div>
                  <div className="text-xs font-bold text-slate-900 group-hover:text-amber-900">
                    Exporter le Grand Livre Complet (Recettes + Dépenses)
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Journal chronologique consolidé avec solde progressif en caisse
                  </div>
                </div>
                <Download className="w-4 h-4 text-amber-600 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </button>
            </div>

            <div className="mt-5 pt-3 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setShowExportModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manage Custom Types & Methods Modal */}
      {isManageTypesOpen && (
        <ManageTreasuryTypesModal
          isOpen={isManageTypesOpen}
          onClose={() => setIsManageTypesOpen(false)}
          config={config}
          onSaveConfig={onUpdateConfig || (() => {})}
        />
      )}
    </div>
  );
};
