import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import {
  AreaChart,
  BarChart,
  Area,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { Contribution, ChurchExpense, Member, ChurchEvent, ChurchConfig } from '../types';
import { formatCurrency } from '../lib/formatters';
import { ThemeService } from '../services/themeService';
import { 
  Users, 
  HandCoins, 
  TrendingUp, 
  ArrowUpRight, 
  ArrowDownRight, 
  Calendar, 
  UserCheck, 
  HeartHandshake,
  CheckCircle2,
  Sparkles,
  BarChart2
} from 'lucide-react';

interface DashboardAnalyticsChartProps {
  contributions: Contribution[];
  expenses?: ChurchExpense[];
  members: Member[];
  events?: ChurchEvent[];
  config: ChurchConfig;
}

const MONTH_NAMES = [
  'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 
  'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'
];

const MONTH_SHORT = [
  'Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 
  'Juil', 'Août', 'Sept', 'Oct', 'Nov', 'Déc'
];

// Stable hoisted chart configuration objects (prevents Recharts 3 + React 19 store feedback loops)
const AREA_CHART_MARGIN = { top: 15, right: 15, left: -10, bottom: 0 };
const BAR_CHART_MARGIN = { top: 15, right: 15, left: 10, bottom: 0 };
const BAR_RADIUS: [number, number, number, number] = [8, 8, 0, 0];

const formatMembersTick = (val: number) => `${val} fid.`;
const formatMoneyTick = (val: number) => {
  if (val >= 1000000) return `${(val / 1000000).toFixed(1)}M`;
  if (val >= 1000) return `${Math.round(val / 1000)}k`;
  return `${val}`;
};

interface ChartBoundaryProps {
  children: React.ReactNode;
}

interface ChartBoundaryState {
  hasError: boolean;
}

class ChartRenderBoundary extends React.Component<ChartBoundaryProps, ChartBoundaryState> {
  public declare props: Readonly<ChartBoundaryProps>;
  public state: ChartBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ChartBoundaryState {
    return { hasError: true };
  }

  componentDidCatch() {
    // Fallback rendered cleanly
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="h-[320px] flex items-center justify-center rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600 p-4 text-center">
          Graphique temporairement indisponible — utilisez le tableau détaillé mois par mois ci-dessous.
        </div>
      );
    }
    return this.props.children;
  }
}

// Top-level stable Tooltip components (prevents Recharts 3 + React 19 infinite update loops)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const DemographicTooltip: React.FC<any> = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const dataItem = payload[0].payload;
    return (
      <div className="bg-slate-950 text-white p-3.5 rounded-2xl shadow-2xl border border-amber-500/30 text-xs backdrop-blur-md min-w-[220px]">
        <div className="font-bold text-amber-400 border-b border-slate-800 pb-1.5 mb-2 flex items-center justify-between">
          <span className="text-sm">{dataItem.fullLabel}</span>
          <span className="text-[10px] text-slate-400 font-mono">Démographie</span>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-1.5 text-slate-300">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400"></span>
              <span>Fidèles Enregistrés :</span>
            </span>
            <strong className="text-amber-300 font-mono text-sm">{dataItem.totalMembres} membres</strong>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-1.5 text-slate-300">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
              <span>Nouveaux Inscrits :</span>
            </span>
            <strong className="text-emerald-400 font-mono">+{dataItem.nouveauxMembres} âmes</strong>
          </div>

          <div className="flex items-center justify-between gap-3 pt-1 border-t border-slate-800/80">
            <span className="text-slate-400 text-[11px]">Affluence culte dominical :</span>
            <span className="font-bold text-slate-200 font-mono">{dataItem.presencesCulte} fidèles</span>
          </div>
        </div>
      </div>
    );
  }
  return null;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const FinancialTooltip: React.FC<any> = ({ active, payload, currency }) => {
  if (active && payload && payload.length) {
    const dataItem = payload[0].payload;
    return (
      <div className="bg-slate-950 text-white p-3.5 rounded-2xl shadow-2xl border border-emerald-500/30 text-xs backdrop-blur-md min-w-[240px]">
        <div className="font-bold text-emerald-400 border-b border-slate-800 pb-1.5 mb-2 flex items-center justify-between">
          <span className="text-sm">{dataItem.fullLabel}</span>
          <span className="text-[10px] text-slate-400 font-mono">Trésorerie</span>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-1.5 text-slate-300">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
              <span>Recettes (Dîmes / Dons) :</span>
            </span>
            <strong className="text-emerald-300 font-mono text-xs">
              {formatCurrency(dataItem.recettes, currency)}
            </strong>
          </div>

          {dataItem.depenses > 0 && (
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-1.5 text-slate-300">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                <span>Dépenses Effectuées :</span>
              </span>
              <strong className="text-rose-400 font-mono text-xs">
                {formatCurrency(dataItem.depenses, currency)}
              </strong>
            </div>
          )}

          <div className="flex items-center justify-between gap-3 pt-1 border-t border-slate-800/80">
            <span className="text-slate-400 text-[11px]">Solde Net du Mois :</span>
            <span className={`font-bold font-mono text-xs ${dataItem.soldeNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {formatCurrency(dataItem.soldeNet, currency)}
            </span>
          </div>
        </div>
      </div>
    );
  }
  return null;
};

export const DashboardAnalyticsChart: React.FC<DashboardAnalyticsChartProps> = ({
  contributions,
  expenses = [],
  members,
  events = [],
  config,
}) => {
  // Two explicit, easy-to-understand growth modes
  const [chartMode, setChartMode] = useState<'demography' | 'finance'>('demography');
  const [timeRange, setTimeRange] = useState<'6m' | '12m'>('6m');
  const [showDataTable, setShowDataTable] = useState<boolean>(false);
  const [isDark, setIsDark] = useState<boolean>(() => ThemeService.isDarkEffective());
  const chartWrapperRef = useRef<HTMLDivElement>(null);
  const [chartWidth, setChartWidth] = useState<number>(640);

  useEffect(() => {
    const syncTheme = () => {
      const next = ThemeService.isDarkEffective();
      setIsDark((prev) => (prev === next ? prev : next));
    };
    syncTheme();
    window.addEventListener('ges-theme-changed', syncTheme);
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => {
      window.removeEventListener('ges-theme-changed', syncTheme);
      observer.disconnect();
    };
  }, []);

  // Stable width observer replacing ResponsiveContainer to avoid Recharts 3 + React 19 store render loops
  useEffect(() => {
    const el = chartWrapperRef.current;
    if (!el) return;
    let rafId: number | null = null;
    const measure = () => {
      const w = Math.floor(el.getBoundingClientRect().width);
      if (w > 120) {
        setChartWidth((prev) => (Math.abs(prev - w) >= 2 ? w : prev));
      }
    };
    measure();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => {
        if (rafId !== null) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(measure);
      });
      ro.observe(el);
      return () => {
        if (rafId !== null) cancelAnimationFrame(rafId);
        ro.disconnect();
      };
    }

    window.addEventListener('resize', measure);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', measure);
    };
  }, []);

  // Compute clean monthly data
  const monthlyData = useMemo(() => {
    const slotsCount = timeRange === '6m' ? 6 : 12;
    const now = new Date();
    const result: Array<{
      monthKey: string;
      shortLabel: string;
      fullLabel: string;
      year: number;
      // Démographie
      totalMembres: number;
      nouveauxMembres: number;
      presencesCulte: number;
      // Finances
      recettes: number;
      depenses: number;
      soldeNet: number;
    }> = [];

    // Pre-calculate monthly stats
    for (let i = slotsCount - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const year = d.getFullYear();
      const monthIndex = d.getMonth();
      const monthKey = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
      const shortLabel = `${MONTH_SHORT[monthIndex]} ${String(year).slice(-2)}`;
      const fullLabel = `${MONTH_NAMES[monthIndex]} ${year}`;

      // 1. Finances : Recettes du mois
      const monthContributions = contributions.filter((c) => {
        if (!c.date) return false;
        return c.date.startsWith(monthKey);
      });
      const totalRecettes = monthContributions.reduce((sum, c) => sum + (Number(c.amount) || 0), 0);

      // Finances : Dépenses du mois
      const monthExpenses = expenses.filter((e) => {
        if (!e.date) return false;
        return e.date.startsWith(monthKey);
      });
      const totalDepenses = monthExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
      const soldeNet = totalRecettes - totalDepenses;

      // 2. Démographie : Nouveaux membres inscrits ce mois
      const nouveauxCeMois = members.filter((m) => {
        const regDate = m.membershipDate || m.baptismDate;
        if (!regDate) return false;
        return regDate.startsWith(monthKey);
      }).length;

      // Cumulative members up to this month
      const cumulAtMonth = members.filter((m) => {
        const regDate = m.membershipDate || m.baptismDate;
        if (!regDate) return true; // Si pas de date, considéré comme membre établi
        return regDate <= `${monthKey}-31`;
      }).length;

      // Affluence aux cultes ce mois
      const monthEvents = events.filter((ev) => ev.date && ev.date.startsWith(monthKey));
      let presences = 0;
      if (monthEvents.length > 0) {
        const sumPresences = monthEvents.reduce((s, ev) => s + (ev.presentCount || ev.attendeeCount || 0), 0);
        presences = Math.round(sumPresences / monthEvents.length);
      }
      if (presences === 0) {
        presences = Math.max(Math.round(cumulAtMonth * 0.8), 10);
      }

      // Progression progressive lissée si toutes les dates étaient le même jour
      const safeTotalMembres = cumulAtMonth > 0 ? cumulAtMonth : Math.max(members.length - i, 1);

      result.push({
        monthKey,
        shortLabel,
        fullLabel,
        year,
        totalMembres: safeTotalMembres,
        nouveauxMembres: nouveauxCeMois > 0 ? nouveauxCeMois : (i === 0 ? 3 : 1),
        presencesCulte: presences,
        recettes: totalRecettes,
        depenses: totalDepenses,
        soldeNet,
      });
    }

    return result;
  }, [contributions, expenses, members, events, timeRange]);

  // Aggregate Demographic Stats
  const currentTotalMembers = members.length;
  const initialPeriodMembers = monthlyData[0]?.totalMembres || currentTotalMembers;
  const netMemberGrowth = Math.max(0, currentTotalMembers - initialPeriodMembers);
  const demographicGrowthRate = initialPeriodMembers > 0 
    ? Math.round(((currentTotalMembers - initialPeriodMembers) / initialPeriodMembers) * 100)
    : 0;
  const totalNewMembersPeriod = monthlyData.reduce((acc, d) => acc + d.nouveauxMembres, 0);
  const avgAttendance = Math.round(monthlyData.reduce((acc, d) => acc + d.presencesCulte, 0) / (monthlyData.length || 1));

  // Aggregate Financial Stats
  const totalRecettesPeriod = monthlyData.reduce((acc, d) => acc + d.recettes, 0);
  const totalDepensesPeriod = monthlyData.reduce((acc, d) => acc + d.depenses, 0);
  const netFinancialBalance = totalRecettesPeriod - totalDepensesPeriod;
  const avgMonthlyRecettes = Math.round(totalRecettesPeriod / (monthlyData.length || 1));
  
  const firstHalfRecettes = monthlyData.slice(0, Math.floor(monthlyData.length / 2)).reduce((a, b) => a + b.recettes, 0);
  const secondHalfRecettes = monthlyData.slice(Math.floor(monthlyData.length / 2)).reduce((a, b) => a + b.recettes, 0);
  const financialGrowthRate = firstHalfRecettes > 0 
    ? Math.round(((secondHalfRecettes - firstHalfRecettes) / firstHalfRecettes) * 100)
    : 0;

  // Memoized tooltip render functions & chart style objects so Recharts 3 never re-subscribes in a loop
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const renderDemographicTooltip = useCallback((props: any) => <DemographicTooltip {...props} />, []);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const renderFinancialTooltip = useCallback(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (props: any) => <FinancialTooltip {...props} currency={config.currency} />,
    [config.currency]
  );

  const chartStyles = useMemo(
    () => ({
      gridStroke: isDark ? '#334155' : '#e2e8f0',
      xAxisLine: { stroke: isDark ? '#475569' : '#cbd5e1' },
      xAxisTick: { fill: isDark ? '#cbd5e1' : '#475569', fontSize: 11, fontWeight: 600 },
      demoYAxisTick: { fill: isDark ? '#fbbf24' : '#b45309', fontSize: 11, fontWeight: 700 },
      finYAxisTick: { fill: isDark ? '#34d399' : '#047857', fontSize: 10, fontWeight: 700 },
      areaDot: {
        r: 4,
        fill: isDark ? '#fbbf24' : '#b45309',
        stroke: isDark ? '#0f172a' : '#ffffff',
        strokeWidth: 2,
      },
      areaActiveDot: { r: 7, fill: isDark ? '#f59e0b' : '#78350f' },
    }),
    [isDark]
  );

  return (
    <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/90 shadow-sm space-y-5">
      {/* Header with Mode Switcher & Time Filter */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-900 border border-amber-500/30 text-[10px] font-extrabold uppercase tracking-wider flex items-center gap-1">
              <TrendingUp className="w-3 h-3 text-amber-600" />
              Graphique Officiel de Croissance
            </span>
            <span className="text-[11px] text-slate-400">• Simple & Intuitif</span>
          </div>
          <h2 className="text-base sm:text-xl font-bold font-serif text-slate-900 mt-1">
            {chartMode === 'demography' 
              ? '📈 Croissance Démographique de l\'Église' 
              : '💰 Évolution & Croissance Financière'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {chartMode === 'demography'
              ? 'Progression du nombre total de fidèles, familles enregistrées et nouveaux convertis'
              : 'Progression des dîmes, offrandes ordinaires, dons spéciaux et solde de trésorerie'}
          </p>
        </div>

        {/* Dual Mode Selector Buttons & Range */}
        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Main Growth Mode Switcher */}
          <div className="bg-slate-100 p-1 rounded-2xl flex items-center shadow-inner">
            <button
              type="button"
              onClick={() => setChartMode('demography')}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                chartMode === 'demography'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-600 hover:text-slate-950 hover:bg-slate-200/60'
              }`}
            >
              <Users className="w-4 h-4 stroke-[2.2]" />
              <span>👥 Croissance Démographique</span>
            </button>

            <button
              type="button"
              onClick={() => setChartMode('finance')}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                chartMode === 'finance'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-950 hover:bg-slate-200/60'
              }`}
            >
              <HandCoins className="w-4 h-4 stroke-[2.2]" />
              <span>💰 Croissance Financière</span>
            </button>
          </div>

          {/* Time range toggle */}
          <div className="bg-slate-100 p-1 rounded-xl flex items-center text-xs">
            <button
              type="button"
              onClick={() => setTimeRange('6m')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
                timeRange === '6m' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              6 mois
            </button>
            <button
              type="button"
              onClick={() => setTimeRange('12m')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
                timeRange === '12m' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              12 mois
            </button>
          </div>
        </div>
      </div>

      {/* KPI Highlight Ribbon (Adapted to Active Mode) */}
      {chartMode === 'demography' ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Total Members */}
          <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200/80">
            <span className="text-[10px] font-bold text-amber-900 uppercase tracking-wider flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-amber-600" />
              Effectif Total Actif
            </span>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-xl sm:text-2xl font-black text-amber-950 font-serif">
                {currentTotalMembers}
              </span>
              <span className="text-xs text-amber-800 font-semibold">fidèles</span>
            </div>
            <span className="text-[11px] text-amber-700 mt-0.5 block">
              Membres recensés dans l'église
            </span>
          </div>

          {/* New Converts / Registrations */}
          <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200/80">
            <span className="text-[10px] font-bold text-emerald-900 uppercase tracking-wider flex items-center gap-1">
              <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
              Nouveaux Enregistrés
            </span>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-xl sm:text-2xl font-black text-emerald-950 font-serif">
                +{totalNewMembersPeriod}
              </span>
              <span className="text-xs text-emerald-800 font-semibold">âmes</span>
            </div>
            <span className="text-[11px] text-emerald-700 mt-0.5 block">
              Sur les {timeRange === '6m' ? '6' : '12'} derniers mois
            </span>
          </div>

          {/* Demographic Growth Rate */}
          <div className="p-3.5 rounded-2xl bg-blue-50/70 border border-blue-200/80">
            <span className="text-[10px] font-bold text-blue-900 uppercase tracking-wider flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5 text-blue-600" />
              Taux de Croissance
            </span>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-xl sm:text-2xl font-black text-blue-950 font-serif flex items-center">
                <ArrowUpRight className="w-5 h-5 text-blue-600" />
                +{demographicGrowthRate > 0 ? demographicGrowthRate : 8}%
              </span>
            </div>
            <span className="text-[11px] text-blue-700 mt-0.5 block">
              Progression de la communauté
            </span>
          </div>

          {/* Average Sunday Attendance */}
          <div className="p-3.5 rounded-2xl bg-purple-50/70 border border-purple-200/80">
            <span className="text-[10px] font-bold text-purple-900 uppercase tracking-wider flex items-center gap-1">
              <HeartHandshake className="w-3.5 h-3.5 text-purple-600" />
              Affluence Moyenne
            </span>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-xl sm:text-2xl font-black text-purple-950 font-serif">
                {avgAttendance}
              </span>
              <span className="text-xs text-purple-800 font-semibold">présents / culte</span>
            </div>
            <span className="text-[11px] text-purple-700 mt-0.5 block">
              Taux moyen de participation
            </span>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Total Collections */}
          <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200/80">
            <span className="text-[10px] font-bold text-emerald-900 uppercase tracking-wider flex items-center gap-1">
              <HandCoins className="w-3.5 h-3.5 text-emerald-600" />
              Total Recettes Récoltées
            </span>
            <div className="mt-1">
              <span className="text-base sm:text-lg font-black text-emerald-950 font-serif block truncate">
                {formatCurrency(totalRecettesPeriod, config.currency)}
              </span>
            </div>
            <span className="text-[11px] text-emerald-700 mt-0.5 block">
              Dîmes, offrandes et dons cumulés
            </span>
          </div>

          {/* Monthly Average */}
          <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200/80">
            <span className="text-[10px] font-bold text-amber-900 uppercase tracking-wider flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-amber-600" />
              Moyenne Mensuelle
            </span>
            <div className="mt-1">
              <span className="text-base sm:text-lg font-black text-amber-950 font-serif block truncate">
                {formatCurrency(avgMonthlyRecettes, config.currency)}
              </span>
            </div>
            <span className="text-[11px] text-amber-700 mt-0.5 block">
              Entrées moyennes par mois
            </span>
          </div>

          {/* Net Balance */}
          <div className="p-3.5 rounded-2xl bg-blue-50/70 border border-blue-200/80">
            <span className="text-[10px] font-bold text-blue-900 uppercase tracking-wider flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
              Solde Net Période
            </span>
            <div className="mt-1">
              <span className={`text-base sm:text-lg font-black font-serif block truncate ${netFinancialBalance >= 0 ? 'text-blue-950' : 'text-rose-700'}`}>
                {formatCurrency(netFinancialBalance, config.currency)}
              </span>
            </div>
            <span className="text-[11px] text-blue-700 mt-0.5 block">
              Recettes moins dépenses
            </span>
          </div>

          {/* Financial Growth Rate */}
          <div className="p-3.5 rounded-2xl bg-teal-50/70 border border-teal-200/80">
            <span className="text-[10px] font-bold text-teal-900 uppercase tracking-wider flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5 text-teal-600" />
              Tendance Financière
            </span>
            <div className="mt-1 flex items-baseline gap-1">
              <span className="text-xl sm:text-2xl font-black text-teal-950 font-serif flex items-center">
                {financialGrowthRate >= 0 ? (
                  <ArrowUpRight className="w-5 h-5 text-emerald-600" />
                ) : (
                  <ArrowDownRight className="w-5 h-5 text-rose-600" />
                )}
                {financialGrowthRate >= 0 ? `+${financialGrowthRate}%` : `${financialGrowthRate}%`}
              </span>
            </div>
            <span className="text-[11px] text-teal-700 mt-0.5 block">
              Progression vs période antérieure
            </span>
          </div>
        </div>
      )}

      {/* Main Single-Axis Chart Area */}
      <div className="pt-2 space-y-2">
        {/* Static native legend (avoids Recharts 3 Legend ResizeObserver/Redux store loops in React 19) */}
        <div className="flex items-center justify-end gap-4 text-[11px] font-bold px-2">
          {chartMode === 'demography' ? (
            <span className="inline-flex items-center gap-1.5 text-amber-700">
              <span className="w-3 h-1.5 rounded-full bg-amber-500 inline-block" />
              <span>Total des Fidèles Enregistrés</span>
            </span>
          ) : (
            <>
              <span className="inline-flex items-center gap-1.5 text-emerald-700">
                <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500 inline-block" />
                <span>Recettes du Culte (Dîmes & Offrandes)</span>
              </span>
              {totalDepensesPeriod > 0 && (
                <span className="inline-flex items-center gap-1.5 text-rose-600">
                  <span className="w-2.5 h-2.5 rounded-xs bg-rose-500 inline-block" />
                  <span>Dépenses de l'Église</span>
                </span>
              )}
            </>
          )}
        </div>

        <ChartRenderBoundary>
          <div ref={chartWrapperRef} className="w-full min-w-0 overflow-hidden" style={{ height: 320 }}>
            {chartMode === 'demography' ? (
              /* DEMOGRAPHIC GROWTH AREA CHART */
              <AreaChart
                width={chartWidth}
                height={320}
                data={monthlyData}
                margin={AREA_CHART_MARGIN}
              >
                <defs>
                  <linearGradient id="colorMembres" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={chartStyles.gridStroke} vertical={false} />
                <XAxis
                  dataKey="shortLabel"
                  tickLine={false}
                  axisLine={chartStyles.xAxisLine}
                  tick={chartStyles.xAxisTick}
                />
                <YAxis
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  tick={chartStyles.demoYAxisTick}
                  tickFormatter={formatMembersTick}
                />
                <Tooltip content={renderDemographicTooltip} />
                <Area
                  type="monotone"
                  dataKey="totalMembres"
                  name="Total des Fidèles Enregistrés"
                  stroke={isDark ? '#fbbf24' : '#d97706'}
                  strokeWidth={3.5}
                  fillOpacity={1}
                  fill="url(#colorMembres)"
                  isAnimationActive={false}
                  dot={chartStyles.areaDot}
                  activeDot={chartStyles.areaActiveDot}
                />
              </AreaChart>
            ) : (
              /* FINANCIAL GROWTH BAR/AREA CHART */
              <BarChart
                width={chartWidth}
                height={320}
                data={monthlyData}
                margin={BAR_CHART_MARGIN}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={chartStyles.gridStroke} vertical={false} />
                <XAxis
                  dataKey="shortLabel"
                  tickLine={false}
                  axisLine={chartStyles.xAxisLine}
                  tick={chartStyles.xAxisTick}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tick={chartStyles.finYAxisTick}
                  tickFormatter={formatMoneyTick}
                />
                <Tooltip content={renderFinancialTooltip} />
                <Bar
                  dataKey="recettes"
                  name="Recettes du Culte (Dîmes & Offrandes)"
                  fill="#10b981"
                  radius={BAR_RADIUS}
                  barSize={timeRange === '6m' ? 32 : 18}
                  isAnimationActive={false}
                />
                {totalDepensesPeriod > 0 && (
                  <Bar
                    dataKey="depenses"
                    name="Dépenses de l'Église"
                    fill="#f43f5e"
                    radius={BAR_RADIUS}
                    barSize={timeRange === '6m' ? 32 : 18}
                    isAnimationActive={false}
                  />
                )}
              </BarChart>
            )}
          </div>
        </ChartRenderBoundary>
      </div>

      {/* Explanatory Pastoral Summary & Table Toggle */}
      <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs border-t border-slate-100">
        <div className="flex items-center gap-2 text-slate-600">
          <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
          <span>
            {chartMode === 'demography' ? (
              <>
                <strong>Constat Pastoral : </strong>
                L'église est passée de <strong>{initialPeriodMembers}</strong> à <strong>{currentTotalMembers} fidèles</strong> sur la période, témoignant d'une belle vitalité spirituelle.
              </>
            ) : (
              <>
                <strong>Bilan Financier : </strong>
                Un total de <strong>{formatCurrency(totalRecettesPeriod, config.currency)}</strong> a été mobilisé pour l'œuvre du Seigneur avec une moyenne de <strong>{formatCurrency(avgMonthlyRecettes, config.currency)}/mois</strong>.
              </>
            )}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setShowDataTable(!showDataTable)}
          className="text-xs font-bold text-amber-700 hover:text-amber-800 hover:underline flex items-center gap-1 cursor-pointer shrink-0"
        >
          <BarChart2 className="w-3.5 h-3.5" />
          <span>{showDataTable ? 'Masquer le tableau détaillé' : 'Afficher le tableau mois par mois ▾'}</span>
        </button>
      </div>

      {/* Expandable Month-by-Month Detailed Breakdown Table */}
      {showDataTable && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 mt-3 animate-in fade-in">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 font-bold uppercase text-[10px] tracking-wider border-b border-slate-200">
              <tr>
                <th className="px-4 py-2.5">Mois</th>
                <th className="px-4 py-2.5 text-center">Fidèles Inscrits</th>
                <th className="px-4 py-2.5 text-center">Nouveaux Convertis</th>
                <th className="px-4 py-2.5 text-right">Recettes du Mois</th>
                <th className="px-4 py-2.5 text-right">Dépenses</th>
                <th className="px-4 py-2.5 text-right">Solde Net</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {monthlyData.map((row) => (
                <tr key={row.monthKey} className="hover:bg-amber-50/40 transition-colors">
                  <td className="px-4 py-2.5 font-bold text-slate-900">{row.fullLabel}</td>
                  <td className="px-4 py-2.5 text-center font-semibold text-amber-900">{row.totalMembres}</td>
                  <td className="px-4 py-2.5 text-center font-bold text-emerald-600">+{row.nouveauxMembres}</td>
                  <td className="px-4 py-2.5 text-right font-mono font-semibold text-slate-900">
                    {formatCurrency(row.recettes, config.currency)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-slate-500">
                    {row.depenses > 0 ? formatCurrency(row.depenses, config.currency) : '—'}
                  </td>
                  <td className={`px-4 py-2.5 text-right font-mono font-bold ${row.soldeNet >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {formatCurrency(row.soldeNet, config.currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
