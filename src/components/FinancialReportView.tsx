import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowDownRight,
  ArrowUpRight,
  Calendar,
  FileSpreadsheet,
  HandCoins,
  Layers,
  Printer,
  Scale,
  Search,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { ChurchConfig, ChurchExpense, Contribution } from '../types';
import { formatCurrency, formatDate } from '../lib/formatters';
import { PrintPreviewModal } from './PrintPreviewModal';
import { GroupedActionMenu } from './GroupedActionMenu';

export type FinancialReportPeriodMode =
  | 'daily'
  | 'weekly'
  | 'monthly'
  | 'quarterly'
  | 'yearly'
  | 'custom';

interface FinancialReportViewProps {
  contributions: Contribution[];
  expenses: ChurchExpense[];
  config: ChurchConfig;
  canManageTreasury?: boolean;
  onNavigateToTreasury?: () => void;
  onViewReceipt?: (contribution: Contribution) => void;
}

const MONTH_NAMES = [
  'Janvier',
  'Février',
  'Mars',
  'Avril',
  'Mai',
  'Juin',
  'Juillet',
  'Août',
  'Septembre',
  'Octobre',
  'Novembre',
  'Décembre',
];

const SHORT_MONTHS = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function getDateRange(
  mode: FinancialReportPeriodMode,
  refDateStr: string,
  customStart: string,
  customEnd: string
): { startDate: string; endDate: string; label: string } {
  const safeRef = refDateStr || new Date().toISOString().slice(0, 10);
  const parsed = new Date(`${safeRef}T12:00:00`);
  const ref = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  const year = ref.getFullYear();
  const month = ref.getMonth();

  if (mode === 'daily') {
    return {
      startDate: safeRef,
      endDate: safeRef,
      label: `Rapport journalier · ${formatDate(safeRef)}`,
    };
  }

  if (mode === 'weekly') {
    const day = ref.getDay();
    const diffToMonday = day === 0 ? -6 : 1 - day;
    const monday = new Date(ref);
    monday.setDate(ref.getDate() + diffToMonday);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    const startDate = `${monday.getFullYear()}-${pad2(monday.getMonth() + 1)}-${pad2(monday.getDate())}`;
    const endDate = `${sunday.getFullYear()}-${pad2(sunday.getMonth() + 1)}-${pad2(sunday.getDate())}`;
    return {
      startDate,
      endDate,
      label: `Semaine du ${formatDate(startDate)} au ${formatDate(endDate)}`,
    };
  }

  if (mode === 'monthly') {
    const lastDay = new Date(year, month + 1, 0).getDate();
    const startDate = `${year}-${pad2(month + 1)}-01`;
    const endDate = `${year}-${pad2(month + 1)}-${pad2(lastDay)}`;
    return {
      startDate,
      endDate,
      label: `${MONTH_NAMES[month]} ${year}`,
    };
  }

  if (mode === 'quarterly') {
    const quarterIdx = Math.floor(month / 3);
    const startMonth = quarterIdx * 3;
    const endMonth = startMonth + 2;
    const lastDay = new Date(year, endMonth + 1, 0).getDate();
    const startDate = `${year}-${pad2(startMonth + 1)}-01`;
    const endDate = `${year}-${pad2(endMonth + 1)}-${pad2(lastDay)}`;
    return {
      startDate,
      endDate,
      label: `Trimestre ${quarterIdx + 1} · ${year}`,
    };
  }

  if (mode === 'custom') {
    const s = customStart || `${year}-${pad2(month + 1)}-01`;
    const e = customEnd || safeRef;
    const [startDate, endDate] = s <= e ? [s, e] : [e, s];
    return {
      startDate,
      endDate,
      label: `Période du ${formatDate(startDate)} au ${formatDate(endDate)}`,
    };
  }

  return {
    startDate: `${year}-01-01`,
    endDate: `${year}-12-31`,
    label: `Exercice annuel ${year}`,
  };
}

export const FinancialReportView: React.FC<FinancialReportViewProps> = ({
  contributions,
  expenses,
  config,
  canManageTreasury = true,
  onNavigateToTreasury,
  onViewReceipt,
}) => {
  const todayStr = new Date().toISOString().slice(0, 10);
  const [periodMode, setPeriodMode] = useState<FinancialReportPeriodMode>('monthly');
  const [referenceDate, setReferenceDate] = useState<string>(todayStr);
  const [customStart, setCustomStart] = useState<string>(`${todayStr.slice(0, 7)}-01`);
  const [customEnd, setCustomEnd] = useState<string>(todayStr);
  const [methodFilter, setMethodFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [detailTab, setDetailTab] = useState<'overview' | 'incomes' | 'expenses'>('overview');
  const [showPrintPreview, setShowPrintPreview] = useState<boolean>(false);

  const range = useMemo(
    () => getDateRange(periodMode, referenceDate, customStart, customEnd),
    [periodMode, referenceDate, customStart, customEnd]
  );

  const allPaymentMethods = useMemo(() => {
    const set = new Set<string>();
    contributions.forEach((c) => {
      if (c.paymentMethod) set.add(c.paymentMethod);
    });
    expenses.forEach((e) => {
      if (e.paymentMethod) set.add(e.paymentMethod);
    });
    return Array.from(set).sort();
  }, [contributions, expenses]);

  const normalizedQuery = searchTerm.trim().toLowerCase();

  const periodIncomes = useMemo(() => {
    return contributions
      .filter((c) => c.date >= range.startDate && c.date <= range.endDate)
      .filter((c) => methodFilter === 'all' || c.paymentMethod === methodFilter)
      .filter((c) => {
        if (!normalizedQuery) return true;
        return (
          c.donorName.toLowerCase().includes(normalizedQuery) ||
          c.type.toLowerCase().includes(normalizedQuery) ||
          c.receiptNumber.toLowerCase().includes(normalizedQuery) ||
          (c.serviceOrCulte || '').toLowerCase().includes(normalizedQuery) ||
          (c.notes || '').toLowerCase().includes(normalizedQuery)
        );
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [contributions, range.startDate, range.endDate, methodFilter, normalizedQuery]);

  const periodExpenses = useMemo(() => {
    return expenses
      .filter((e) => e.date >= range.startDate && e.date <= range.endDate)
      .filter((e) => methodFilter === 'all' || e.paymentMethod === methodFilter)
      .filter((e) => {
        if (!normalizedQuery) return true;
        return (
          e.title.toLowerCase().includes(normalizedQuery) ||
          e.category.toLowerCase().includes(normalizedQuery) ||
          e.expenseNumber.toLowerCase().includes(normalizedQuery) ||
          (e.beneficiary || '').toLowerCase().includes(normalizedQuery) ||
          (e.notes || '').toLowerCase().includes(normalizedQuery)
        );
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [expenses, range.startDate, range.endDate, methodFilter, normalizedQuery]);

  const summary = useMemo(() => {
    const totalIncome = periodIncomes.reduce((sum, c) => sum + (Number(c.amount) || 0), 0);
    const totalExpense = periodExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    const netBalance = totalIncome - totalExpense;
    const surplusRate = totalIncome > 0 ? (netBalance / totalIncome) * 100 : 0;

    const allTimeIncome = contributions.reduce((sum, c) => sum + (Number(c.amount) || 0), 0);
    const allTimeExpense = expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    const cumulativeBalance = allTimeIncome - allTimeExpense;

    const incomeByTypeMap: Record<string, { amount: number; count: number }> = {};
    periodIncomes.forEach((c) => {
      const key = c.type || 'Autre';
      if (!incomeByTypeMap[key]) incomeByTypeMap[key] = { amount: 0, count: 0 };
      incomeByTypeMap[key].amount += Number(c.amount) || 0;
      incomeByTypeMap[key].count += 1;
    });

    const expenseByCatMap: Record<string, { amount: number; count: number }> = {};
    periodExpenses.forEach((e) => {
      const key = e.category || 'Autre Dépense';
      if (!expenseByCatMap[key]) expenseByCatMap[key] = { amount: 0, count: 0 };
      expenseByCatMap[key].amount += Number(e.amount) || 0;
      expenseByCatMap[key].count += 1;
    });

    const channelMap: Record<string, { income: number; expense: number; count: number }> = {};
    periodIncomes.forEach((c) => {
      const pm = c.paymentMethod || 'Espèces';
      if (!channelMap[pm]) channelMap[pm] = { income: 0, expense: 0, count: 0 };
      channelMap[pm].income += Number(c.amount) || 0;
      channelMap[pm].count += 1;
    });
    periodExpenses.forEach((e) => {
      const pm = e.paymentMethod || 'Espèces';
      if (!channelMap[pm]) channelMap[pm] = { income: 0, expense: 0, count: 0 };
      channelMap[pm].expense += Number(e.amount) || 0;
      channelMap[pm].count += 1;
    });

    const serviceMap: Record<string, { income: number; count: number }> = {};
    periodIncomes.forEach((c) => {
      const srv = c.serviceOrCulte || 'Non rattaché';
      if (!serviceMap[srv]) serviceMap[srv] = { income: 0, count: 0 };
      serviceMap[srv].income += Number(c.amount) || 0;
      serviceMap[srv].count += 1;
    });

    const incomeByType = Object.entries(incomeByTypeMap)
      .map(([name, val]) => ({
        name,
        amount: val.amount,
        count: val.count,
        pct: totalIncome > 0 ? (val.amount / totalIncome) * 100 : 0,
      }))
      .sort((a, b) => b.amount - a.amount);

    const expensesByCategory = Object.entries(expenseByCatMap)
      .map(([name, val]) => ({
        name,
        amount: val.amount,
        count: val.count,
        pct: totalExpense > 0 ? (val.amount / totalExpense) * 100 : 0,
      }))
      .sort((a, b) => b.amount - a.amount);

    const channels = Object.entries(channelMap)
      .map(([method, val]) => ({
        method,
        income: val.income,
        expense: val.expense,
        net: val.income - val.expense,
        count: val.count,
      }))
      .sort((a, b) => b.income + b.expense - (a.income + a.expense));

    const services = Object.entries(serviceMap)
      .map(([service, val]) => ({
        service,
        income: val.income,
        count: val.count,
        pct: totalIncome > 0 ? (val.income / totalIncome) * 100 : 0,
      }))
      .sort((a, b) => b.income - a.income);

    return {
      totalIncome,
      totalExpense,
      netBalance,
      surplusRate,
      cumulativeBalance,
      incomeByType,
      expensesByCategory,
      channels,
      services,
    };
  }, [periodIncomes, periodExpenses, contributions, expenses]);

  const chartData = useMemo(() => {
    const startYear = Number(range.startDate.slice(0, 4));
    const endYear = Number(range.endDate.slice(0, 4));
    const startMonth = Number(range.startDate.slice(5, 7));
    const endMonth = Number(range.endDate.slice(5, 7));
    const isSingleMonthOrShorter =
      startYear === endYear && startMonth === endMonth;

    if (isSingleMonthOrShorter) {
      const bucketMap: Record<string, { label: string; Recettes: number; Dépenses: number }> = {};
      periodIncomes.forEach((c) => {
        const key = c.date;
        if (!bucketMap[key]) {
          bucketMap[key] = { label: key.slice(8, 10) + '/' + key.slice(5, 7), Recettes: 0, Dépenses: 0 };
        }
        bucketMap[key].Recettes += Number(c.amount) || 0;
      });
      periodExpenses.forEach((e) => {
        const key = e.date;
        if (!bucketMap[key]) {
          bucketMap[key] = { label: key.slice(8, 10) + '/' + key.slice(5, 7), Recettes: 0, Dépenses: 0 };
        }
        bucketMap[key].Dépenses += Number(e.amount) || 0;
      });
      return Object.entries(bucketMap)
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([, val]) => val);
    }

    const monthBucket: Record<string, { label: string; Recettes: number; Dépenses: number }> = {};
    if (periodMode === 'yearly') {
      for (let m = 0; m < 12; m += 1) {
        const key = `${startYear}-${pad2(m + 1)}`;
        monthBucket[key] = { label: SHORT_MONTHS[m], Recettes: 0, Dépenses: 0 };
      }
    }
    periodIncomes.forEach((c) => {
      const key = c.date.slice(0, 7);
      const mIdx = Math.max(0, Math.min(11, Number(key.slice(5, 7)) - 1));
      if (!monthBucket[key]) {
        monthBucket[key] = { label: `${SHORT_MONTHS[mIdx]} ${key.slice(2, 4)}`, Recettes: 0, Dépenses: 0 };
      }
      monthBucket[key].Recettes += Number(c.amount) || 0;
    });
    periodExpenses.forEach((e) => {
      const key = e.date.slice(0, 7);
      const mIdx = Math.max(0, Math.min(11, Number(key.slice(5, 7)) - 1));
      if (!monthBucket[key]) {
        monthBucket[key] = { label: `${SHORT_MONTHS[mIdx]} ${key.slice(2, 4)}`, Recettes: 0, Dépenses: 0 };
      }
      monthBucket[key].Dépenses += Number(e.amount) || 0;
    });

    return Object.entries(monthBucket)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([, val]) => val);
  }, [periodIncomes, periodExpenses, range.startDate, range.endDate, periodMode]);

  const handleExportCSV = () => {
    const currency = config.currency || 'FCFA';
    const esc = (val: string | number | undefined) =>
      `"${String(val ?? '').replace(/"/g, '""')}"`;

    const lines: string[] = [
      esc(`RAPPORT FINANCIER OFFICIEL - ${config.churchName} (${config.acronym})`),
      esc(`Période : ${range.label}`),
      esc(`Du ${range.startDate} au ${range.endDate} | Devise : ${currency}`),
      esc(`Généré le : ${new Date().toLocaleString('fr-FR')}`),
      '',
      esc('SYNTHÈSE FINANCIÈRE DE LA PÉRIODE'),
      `${esc('Total Recettes')};${esc(summary.totalIncome)}`,
      `${esc('Total Dépenses')};${esc(summary.totalExpense)}`,
      `${esc('Solde Net de Période')};${esc(summary.netBalance)}`,
      `${esc('Trésorerie Cumulée Globale')};${esc(summary.cumulativeBalance)}`,
      '',
      esc('VENTILATION PAR MODE DE RÈGLEMENT'),
      `${esc('Mode')};${esc('Recettes')};${esc('Dépenses')};${esc('Solde Net')}`,
      ...summary.channels.map(
        (ch) => `${esc(ch.method)};${esc(ch.income)};${esc(ch.expense)};${esc(ch.net)}`
      ),
      '',
      esc('DÉTAIL DES RECETTES'),
      `${esc('Date')};${esc('N° Reçu')};${esc('Donateur')};${esc('Type')};${esc('Mode')};${esc('Culte / Occasion')};${esc('Montant')}`,
      ...periodIncomes.map(
        (c) =>
          `${esc(c.date)};${esc(c.receiptNumber)};${esc(c.donorName)};${esc(c.type)};${esc(
            c.paymentMethod
          )};${esc(c.serviceOrCulte || '')};${esc(c.amount)}`
      ),
      '',
      esc('DÉTAIL DES DÉPENSES'),
      `${esc('Date')};${esc('N° Pièce')};${esc('Motif')};${esc('Catégorie')};${esc('Bénéficiaire')};${esc('Mode')};${esc('Montant')}`,
      ...periodExpenses.map(
        (e) =>
          `${esc(e.date)};${esc(e.expenseNumber)};${esc(e.title)};${esc(e.category)};${esc(
            e.beneficiary || ''
          )};${esc(e.paymentMethod)};${esc(e.amount)}`
      ),
    ];

    const blob = new Blob(['\uFEFF' + lines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `rapport_financier_${range.startDate}_${range.endDate}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Top Executive Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-serif text-slate-900 dark:text-slate-100 flex items-center gap-2.5">
            <Scale className="w-6 h-6 text-amber-500 shrink-0" />
            <span>Rapport Financier Officiel</span>
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-1">
            <span>{range.label}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {periodIncomes.length} entrée(s) et {periodExpenses.length} dépense(s)
            </span>
            <span aria-hidden="true">·</span>
            <span>Devise : {config.currency}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <GroupedActionMenu
            buttonId="fin-report-toolbar-menu-btn"
            label="Options & Export"
            icon={<Layers className="w-4 h-4 text-amber-600" />}
            menuWidthClass="w-64"
            sections={[
              {
                title: 'Actions & Export',
                items: [
                  {
                    id: 'fin-export-csv',
                    label: 'Exporter le rapport (CSV)',
                    description: 'Télécharger le détail pour Excel',
                    icon: <FileSpreadsheet className="w-4 h-4 text-emerald-600" />,
                    onClick: handleExportCSV,
                  },
                  {
                    id: 'fin-goto-treasury',
                    label: canManageTreasury ? 'Saisir en Trésorerie' : 'Voir la Trésorerie',
                    description: 'Ouvrir le registre des dîmes, offrandes et dépenses',
                    icon: <HandCoins className="w-4 h-4 text-amber-600" />,
                    hidden: !onNavigateToTreasury,
                    onClick: () => onNavigateToTreasury?.(),
                  },
                ],
              },
            ]}
          />

          <button
            type="button"
            onClick={() => setShowPrintPreview(true)}
            className="px-4 py-2 rounded-xl ges-accent-btn font-bold text-xs flex items-center gap-1.5 shadow-xs transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimer Bilan A4</span>
          </button>
        </div>
      </div>

      {/* Period & Filter Control Strip */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          {/* Segmented Period Selector */}
          <div className="flex flex-wrap items-center gap-1 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
            {(
              [
                ['daily', 'Jour'],
                ['weekly', 'Semaine'],
                ['monthly', 'Mois'],
                ['quarterly', 'Trimestre'],
                ['yearly', 'Année'],
                ['custom', 'Personnalisé'],
              ] as Array<[FinancialReportPeriodMode, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setPeriodMode(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  periodMode === key
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Date, Channel & Search Filters */}
          <div className="flex flex-wrap items-center gap-2.5">
            {periodMode === 'custom' ? (
              <div className="flex items-center gap-2 text-xs">
                <input
                  type="date"
                  aria-label="Date de début"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-900 dark:text-slate-100"
                />
                <span className="text-slate-400">au</span>
                <input
                  type="date"
                  aria-label="Date de fin"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-900 dark:text-slate-100"
                />
              </div>
            ) : (
              <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs">
                <Calendar className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <input
                  type="date"
                  aria-label="Date de référence"
                  value={referenceDate}
                  onChange={(e) => setReferenceDate(e.target.value)}
                  className="bg-transparent text-slate-800 dark:text-slate-100 font-semibold focus:outline-hidden text-xs cursor-pointer"
                />
              </div>
            )}

            <select
              aria-label="Filtrer par mode de règlement"
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value)}
              className="bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-hidden"
            >
              <option value="all">Tous les règlements</option>
              {allPaymentMethods.map((pm) => (
                <option key={pm} value={pm}>
                  {pm}
                </option>
              ))}
            </select>

            <div className="relative min-w-[190px] flex-1 sm:flex-initial">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Filtrer libellé, donateur..."
                className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden"
              />
            </div>
          </div>
        </div>
      </div>

      {/* 4-Column Executive KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            <span>Recettes de la période</span>
            <TrendingUp className="w-4 h-4" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            +{formatCurrency(summary.totalIncome, config.currency)}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {periodIncomes.length} opération(s) enregistrée(s)
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-rose-700 dark:text-rose-400">
            <span>Dépenses de la période</span>
            <TrendingDown className="w-4 h-4" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            -{formatCurrency(summary.totalExpense, config.currency)}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {periodExpenses.length} décaissement(s)
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
          <div
            className={`flex items-center justify-between text-xs font-semibold ${
              summary.netBalance >= 0
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-rose-700 dark:text-rose-400'
            }`}
          >
            <span>Solde net périodique</span>
            <Scale className="w-4 h-4" />
          </div>
          <div
            className={`text-2xl font-bold font-mono tabular-nums ${
              summary.netBalance >= 0
                ? 'text-emerald-700 dark:text-emerald-300'
                : 'text-rose-700 dark:text-rose-300'
            }`}
          >
            {summary.netBalance >= 0 ? '+' : ''}
            {formatCurrency(summary.netBalance, config.currency)}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {summary.netBalance >= 0 ? 'Excédent' : 'Déficit'} · Marge {summary.surplusRate.toFixed(1)}%
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-amber-700 dark:text-amber-400">
            <span>Trésorerie cumulée</span>
            <Wallet className="w-4 h-4" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {formatCurrency(summary.cumulativeBalance, config.currency)}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Solde global net disponible
          </p>
        </div>
      </div>

      {/* Sub-view Switcher */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setDetailTab('overview')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            detailTab === 'overview'
              ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950'
              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          Synthèse & Graphiques
        </button>
        <button
          type="button"
          onClick={() => setDetailTab('incomes')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
            detailTab === 'incomes'
              ? 'bg-emerald-600 text-white'
              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <ArrowUpRight className="w-3.5 h-3.5" />
          <span className="tabular-nums">Entrées ({periodIncomes.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setDetailTab('expenses')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
            detailTab === 'expenses'
              ? 'bg-rose-600 text-white'
              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <ArrowDownRight className="w-3.5 h-3.5" />
          <span className="tabular-nums">Sorties ({periodExpenses.length})</span>
        </button>
      </div>

      {detailTab === 'overview' && (
        <div className="space-y-6">
          {/* Evolution Chart */}
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Évolution comparative Recettes vs Dépenses
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Flux financiers enregistrés sur la période sélectionnée
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {formatDate(range.startDate)} → {formatDate(range.endDate)}
              </span>
            </div>

            {chartData.length === 0 ? (
              <div className="py-12 text-center space-y-2 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                  Aucun mouvement financier sur cette période.
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Modifiez la période ou enregistrez une recette/dépense en Trésorerie pour générer les graphiques.
                </p>
              </div>
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 16, left: 4, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.22} />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip
                      formatter={(value: unknown) =>
                        formatCurrency(Number(value) || 0, config.currency)
                      }
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="Recettes" fill="#10b981" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="Dépenses" fill="#e11d48" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Category Tables */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Recettes par Type */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Recettes par nature
                </h3>
                <span className="text-xs font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
                  +{formatCurrency(summary.totalIncome, config.currency)}
                </span>
              </div>

              {summary.incomeByType.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">
                  Aucune recette sur la période.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-left text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800">
                        <th className="py-2 font-semibold">Nature</th>
                        <th className="py-2 font-semibold text-right">Opérations</th>
                        <th className="py-2 font-semibold text-right">Part</th>
                        <th className="py-2 font-semibold text-right">Montant</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {summary.incomeByType.map((row) => (
                        <tr key={row.name} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                          <td className="py-2.5 font-medium text-slate-800 dark:text-slate-200">
                            {row.name}
                          </td>
                          <td className="py-2.5 text-right tabular-nums text-slate-500">
                            {row.count}
                          </td>
                          <td className="py-2.5 text-right tabular-nums text-slate-600 dark:text-slate-300">
                            {row.pct.toFixed(1)}%
                          </td>
                          <td className="py-2.5 text-right font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
                            {formatCurrency(row.amount, config.currency)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Dépenses par Catégorie */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Dépenses par catégorie
                </h3>
                <span className="text-xs font-mono tabular-nums font-bold text-rose-700 dark:text-rose-400">
                  -{formatCurrency(summary.totalExpense, config.currency)}
                </span>
              </div>

              {summary.expensesByCategory.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">
                  Aucune dépense sur la période.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-left text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800">
                        <th className="py-2 font-semibold">Catégorie</th>
                        <th className="py-2 font-semibold text-right">Pièces</th>
                        <th className="py-2 font-semibold text-right">Part</th>
                        <th className="py-2 font-semibold text-right">Montant</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {summary.expensesByCategory.map((row) => (
                        <tr key={row.name} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                          <td className="py-2.5 font-medium text-slate-800 dark:text-slate-200 max-w-[220px] truncate">
                            {row.name}
                          </td>
                          <td className="py-2.5 text-right tabular-nums text-slate-500">
                            {row.count}
                          </td>
                          <td className="py-2.5 text-right tabular-nums text-slate-600 dark:text-slate-300">
                            {row.pct.toFixed(1)}%
                          </td>
                          <td className="py-2.5 text-right font-mono tabular-nums font-bold text-rose-700 dark:text-rose-400">
                            {formatCurrency(row.amount, config.currency)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Payment Channels & Services Reconciliation */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800">
                Rapprochement par mode de règlement
              </h3>
              {summary.channels.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">
                  Aucun flux enregistré par mode de règlement.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-left text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800">
                        <th className="py-2 font-semibold">Canal</th>
                        <th className="py-2 font-semibold text-right">Entrées</th>
                        <th className="py-2 font-semibold text-right">Sorties</th>
                        <th className="py-2 font-semibold text-right">Solde net</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {summary.channels.map((ch) => (
                        <tr key={ch.method} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                          <td className="py-2.5 font-semibold text-slate-800 dark:text-slate-200">
                            {ch.method}
                          </td>
                          <td className="py-2.5 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                            +{formatCurrency(ch.income, config.currency)}
                          </td>
                          <td className="py-2.5 text-right font-mono tabular-nums text-rose-700 dark:text-rose-400">
                            -{formatCurrency(ch.expense, config.currency)}
                          </td>
                          <td
                            className={`py-2.5 text-right font-mono tabular-nums font-bold ${
                              ch.net >= 0
                                ? 'text-slate-900 dark:text-white'
                                : 'text-rose-700 dark:text-rose-400'
                            }`}
                          >
                            {formatCurrency(ch.net, config.currency)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800">
                Recettes par culte ou occasion
              </h3>
              {summary.services.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">
                  Aucune recette rattachée à un culte sur la période.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-left text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800">
                        <th className="py-2 font-semibold">Culte / Occasion</th>
                        <th className="py-2 font-semibold text-right">Versements</th>
                        <th className="py-2 font-semibold text-right">Part</th>
                        <th className="py-2 font-semibold text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {summary.services.map((srv) => (
                        <tr key={srv.service} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                          <td className="py-2.5 font-medium text-slate-800 dark:text-slate-200">
                            {srv.service}
                          </td>
                          <td className="py-2.5 text-right tabular-nums text-slate-500">
                            {srv.count}
                          </td>
                          <td className="py-2.5 text-right tabular-nums text-slate-600 dark:text-slate-300">
                            {srv.pct.toFixed(1)}%
                          </td>
                          <td className="py-2.5 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                            {formatCurrency(srv.income, config.currency)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {detailTab === 'incomes' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          {periodIncomes.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Aucune entrée financière enregistrée pour cette sélection.
              </p>
              {onNavigateToTreasury && (
                <button
                  type="button"
                  onClick={onNavigateToTreasury}
                  className="text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                >
                  Aller en Trésorerie →
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 text-left">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Date</th>
                    <th className="px-4 py-3 font-semibold">N° Reçu</th>
                    <th className="px-4 py-3 font-semibold">Donateur</th>
                    <th className="px-4 py-3 font-semibold">Nature</th>
                    <th className="px-4 py-3 font-semibold">Règlement</th>
                    <th className="px-4 py-3 font-semibold text-right">Montant</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {periodIncomes.map((c) => (
                    <tr
                      key={c.id}
                      onClick={() => onViewReceipt?.(c)}
                      className={`hover:bg-slate-50 dark:hover:bg-slate-800/50 ${
                        onViewReceipt ? 'cursor-pointer' : ''
                      }`}
                    >
                      <td className="px-4 py-2.5 tabular-nums whitespace-nowrap text-slate-600 dark:text-slate-300">
                        {formatDate(c.date)}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {c.receiptNumber}
                      </td>
                      <td className="px-4 py-2.5 font-semibold text-slate-900 dark:text-slate-100">
                        {c.donorName}
                      </td>
                      <td className="px-4 py-2.5 text-slate-700 dark:text-slate-300">{c.type}</td>
                      <td className="px-4 py-2.5 text-slate-600 dark:text-slate-400">
                        {c.paymentMethod}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                        +{formatCurrency(c.amount, c.currency || config.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {detailTab === 'expenses' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          {periodExpenses.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Aucune dépense enregistrée pour cette sélection.
              </p>
              {onNavigateToTreasury && (
                <button
                  type="button"
                  onClick={onNavigateToTreasury}
                  className="text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                >
                  Aller en Trésorerie →
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 text-left">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Date</th>
                    <th className="px-4 py-3 font-semibold">N° Pièce</th>
                    <th className="px-4 py-3 font-semibold">Motif</th>
                    <th className="px-4 py-3 font-semibold">Catégorie</th>
                    <th className="px-4 py-3 font-semibold">Bénéficiaire</th>
                    <th className="px-4 py-3 font-semibold text-right">Montant</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {periodExpenses.map((e) => (
                    <tr key={e.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="px-4 py-2.5 tabular-nums whitespace-nowrap text-slate-600 dark:text-slate-300">
                        {formatDate(e.date)}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {e.expenseNumber}
                      </td>
                      <td className="px-4 py-2.5 font-semibold text-slate-900 dark:text-slate-100">
                        {e.title}
                      </td>
                      <td className="px-4 py-2.5 text-slate-700 dark:text-slate-300">
                        {e.category}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600 dark:text-slate-400">
                        {e.beneficiary || '—'}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums font-bold text-rose-700 dark:text-rose-400 whitespace-nowrap">
                        -{formatCurrency(e.amount, e.currency || config.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Official Printable A4 Financial Report */}
      {showPrintPreview && (
        <PrintPreviewModal
          isOpen={showPrintPreview}
          onClose={() => setShowPrintPreview(false)}
          title={`Rapport Financier - ${range.label}`}
          subtitle={`${config.churchName} (${config.acronym}) · Devise : ${config.currency}`}
          config={config}
        >
          <div className="space-y-6 text-slate-900">
            <div className="text-center border-b border-slate-300 pb-3">
              <p className="text-[11px] font-mono uppercase tracking-widest text-slate-500">
                TRÉSORERIE GÉNÉRALE & COMPTABILITÉ ECCLÉSIASTIQUE
              </p>
              <h2 className="text-lg font-bold uppercase tracking-tight mt-1">
                RAPPORT FINANCIER OFFICIEL
              </h2>
              <p className="text-xs text-slate-600 font-semibold mt-0.5">
                {range.label} (du {formatDate(range.startDate)} au {formatDate(range.endDate)})
              </p>
            </div>

            <div className="grid grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-300 text-center">
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase block">
                  Total Recettes
                </span>
                <span className="text-sm font-black font-mono tabular-nums text-emerald-700">
                  +{formatCurrency(summary.totalIncome, config.currency)}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase block">
                  Total Dépenses
                </span>
                <span className="text-sm font-black font-mono tabular-nums text-rose-700">
                  -{formatCurrency(summary.totalExpense, config.currency)}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase block">
                  Solde Période
                </span>
                <span
                  className={`text-sm font-black font-mono tabular-nums ${
                    summary.netBalance >= 0 ? 'text-emerald-800' : 'text-rose-800'
                  }`}
                >
                  {formatCurrency(summary.netBalance, config.currency)}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase block">
                  Trésorerie Cumulée
                </span>
                <span className="text-sm font-black font-mono tabular-nums text-slate-900">
                  {formatCurrency(summary.cumulativeBalance, config.currency)}
                </span>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-2 border-b border-slate-200 pb-1">
                1. Rapprochement par mode de règlement
              </h4>
              <table className="w-full text-[11px] border border-slate-200">
                <thead className="bg-slate-100 text-slate-700 text-left font-semibold">
                  <tr>
                    <th className="p-1.5 border border-slate-200">Mode de règlement</th>
                    <th className="p-1.5 border border-slate-200 text-right">Entrées</th>
                    <th className="p-1.5 border border-slate-200 text-right">Sorties</th>
                    <th className="p-1.5 border border-slate-200 text-right">Solde net</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.channels.map((ch) => (
                    <tr key={ch.method}>
                      <td className="p-1.5 border border-slate-200 font-semibold">{ch.method}</td>
                      <td className="p-1.5 border border-slate-200 text-right font-mono tabular-nums text-emerald-700">
                        +{formatCurrency(ch.income, config.currency)}
                      </td>
                      <td className="p-1.5 border border-slate-200 text-right font-mono tabular-nums text-rose-700">
                        -{formatCurrency(ch.expense, config.currency)}
                      </td>
                      <td className="p-1.5 border border-slate-200 text-right font-mono tabular-nums font-bold">
                        {formatCurrency(ch.net, config.currency)}
                      </td>
                    </tr>
                  ))}
                  {summary.channels.length === 0 && (
                    <tr>
                      <td colSpan={4} className="p-2 text-center text-slate-400">
                        Aucun mouvement sur cette période
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-800 mb-2 border-b border-emerald-200 pb-1">
                2. Journal des recettes ({periodIncomes.length})
              </h4>
              <table className="w-full text-[11px] border border-slate-200">
                <thead className="bg-slate-100 text-slate-700 text-left font-semibold">
                  <tr>
                    <th className="p-1.5 border border-slate-200">Date</th>
                    <th className="p-1.5 border border-slate-200">N° Reçu</th>
                    <th className="p-1.5 border border-slate-200">Donateur</th>
                    <th className="p-1.5 border border-slate-200">Nature</th>
                    <th className="p-1.5 border border-slate-200">Mode</th>
                    <th className="p-1.5 border border-slate-200 text-right">Montant</th>
                  </tr>
                </thead>
                <tbody>
                  {periodIncomes.map((c) => (
                    <tr key={c.id}>
                      <td className="p-1.5 border border-slate-200 tabular-nums whitespace-nowrap">
                        {formatDate(c.date)}
                      </td>
                      <td className="p-1.5 border border-slate-200 font-mono">{c.receiptNumber}</td>
                      <td className="p-1.5 border border-slate-200 font-semibold">{c.donorName}</td>
                      <td className="p-1.5 border border-slate-200">{c.type}</td>
                      <td className="p-1.5 border border-slate-200">{c.paymentMethod}</td>
                      <td className="p-1.5 border border-slate-200 text-right font-mono tabular-nums font-bold text-emerald-700">
                        +{formatCurrency(c.amount, c.currency || config.currency)}
                      </td>
                    </tr>
                  ))}
                  {periodIncomes.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-2 text-center text-slate-400">
                        Aucune recette enregistrée sur cette période
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-rose-800 mb-2 border-b border-rose-200 pb-1">
                3. Journal des dépenses ({periodExpenses.length})
              </h4>
              <table className="w-full text-[11px] border border-slate-200">
                <thead className="bg-slate-100 text-slate-700 text-left font-semibold">
                  <tr>
                    <th className="p-1.5 border border-slate-200">Date</th>
                    <th className="p-1.5 border border-slate-200">N° Pièce</th>
                    <th className="p-1.5 border border-slate-200">Motif</th>
                    <th className="p-1.5 border border-slate-200">Catégorie</th>
                    <th className="p-1.5 border border-slate-200">Bénéficiaire</th>
                    <th className="p-1.5 border border-slate-200 text-right">Montant</th>
                  </tr>
                </thead>
                <tbody>
                  {periodExpenses.map((e) => (
                    <tr key={e.id}>
                      <td className="p-1.5 border border-slate-200 tabular-nums whitespace-nowrap">
                        {formatDate(e.date)}
                      </td>
                      <td className="p-1.5 border border-slate-200 font-mono">{e.expenseNumber}</td>
                      <td className="p-1.5 border border-slate-200 font-semibold">{e.title}</td>
                      <td className="p-1.5 border border-slate-200">{e.category}</td>
                      <td className="p-1.5 border border-slate-200">{e.beneficiary || '—'}</td>
                      <td className="p-1.5 border border-slate-200 text-right font-mono tabular-nums font-bold text-rose-700">
                        -{formatCurrency(e.amount, e.currency || config.currency)}
                      </td>
                    </tr>
                  ))}
                  {periodExpenses.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-2 text-center text-slate-400">
                        Aucune dépense enregistrée sur cette période
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </PrintPreviewModal>
      )}
    </div>
  );
};
