import React, { useState } from 'react';
import { Contribution, ChurchExpense, ChurchConfig } from '../types';
import { 
  buildPeriodicTreasuryReport, 
  exportPeriodicTreasuryCSV, 
  TreasuryPeriodType,
  PeriodicTreasuryReport 
} from '../lib/treasuryHelpers';
import { formatCurrency, formatDate } from '../lib/formatters';
import { 
  Calendar, 
  Printer, 
  Download, 
  TrendingUp, 
  TrendingDown, 
  Scale, 
  ArrowUpRight, 
  ArrowDownRight, 
  CheckCircle2, 
  Clock, 
  Layers, 
  Sparkles,
  FileSpreadsheet,
  Building
} from 'lucide-react';
import { PrintPreviewModal } from './PrintPreviewModal';

interface PeriodicTreasuryReportViewProps {
  contributions: Contribution[];
  expenses: ChurchExpense[];
  config: ChurchConfig;
  onOpenManageTypes?: () => void;
}

export const PeriodicTreasuryReportView: React.FC<PeriodicTreasuryReportViewProps> = ({
  contributions,
  expenses,
  config,
  onOpenManageTypes,
}) => {
  const [periodType, setPeriodType] = useState<TreasuryPeriodType>('monthly');
  const [referenceDate, setReferenceDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [showPrintPreview, setShowPrintPreview] = useState(false);

  // Compute the report based on period and date
  const report: PeriodicTreasuryReport = buildPeriodicTreasuryReport(
    contributions,
    expenses,
    periodType,
    referenceDate
  );

  const handleExportCSV = () => {
    exportPeriodicTreasuryCSV(report, config);
  };

  return (
    <div className="space-y-6">
      {/* Period Selection Control Bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs uppercase tracking-wider font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
              États Financiers Périodiques
            </span>
          </div>
          <h2 className="text-lg font-bold text-slate-900 mt-1">
            {report.periodLabel}
          </h2>
          <p className="text-xs text-slate-500">
            Du {formatDate(report.startDate)} au {formatDate(report.endDate)} • {report.contributionsCount} recette(s) & {report.expensesCount} dépense(s)
          </p>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Period selector */}
          <div className="flex bg-slate-100 rounded-xl p-1 border border-slate-200 text-xs">
            <button
              onClick={() => setPeriodType('daily')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                periodType === 'daily' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Journalier
            </button>
            <button
              onClick={() => setPeriodType('weekly')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                periodType === 'weekly' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Hebdomadaire
            </button>
            <button
              onClick={() => setPeriodType('monthly')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                periodType === 'monthly' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Mensuel
            </button>
            <button
              onClick={() => setPeriodType('yearly')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                periodType === 'yearly' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Annuel
            </button>
          </div>

          {/* Reference Date Picker */}
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs">
            <Calendar className="w-3.5 h-3.5 text-slate-500" />
            <input
              type="date"
              value={referenceDate}
              onChange={(e) => setReferenceDate(e.target.value)}
              className="bg-transparent text-slate-800 font-semibold focus:outline-hidden text-xs cursor-pointer"
            />
          </div>

          {/* Export CSV */}
          <button
            onClick={handleExportCSV}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            title="Exporter ce rapport au format CSV Excel"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>CSV Excel</span>
          </button>

          {/* Print Preview Button */}
          <button
            onClick={() => setShowPrintPreview(true)}
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            title="Aperçu avant impression et impression A4"
          >
            <Printer className="w-4 h-4 stroke-[2.5]" />
            <span>Aperçu Avant Impression</span>
          </button>
        </div>
      </div>

      {/* Financial KPIs for this period */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Entrées */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider flex items-center gap-1.5">
              <ArrowUpRight className="w-4 h-4 text-emerald-600" />
              Recettes Périodiques
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-slate-900">
            +{formatCurrency(report.totalIncome, config.currency)}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {report.contributionsCount} versement(s) comptabilisé(s)
          </p>
        </div>

        {/* Sorties */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-rose-700 uppercase tracking-wider flex items-center gap-1.5">
              <ArrowDownRight className="w-4 h-4 text-rose-600" />
              Dépenses Périodiques
            </span>
            <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <TrendingDown className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-slate-900">
            -{formatCurrency(report.totalExpenses, config.currency)}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {report.expensesCount} décaissement(s) exécuté(s)
          </p>
        </div>

        {/* Solde Net */}
        <div className={`p-5 rounded-2xl border shadow-xs relative overflow-hidden ${
          report.netBalance >= 0 
            ? 'bg-emerald-50/60 border-emerald-200' 
            : 'bg-rose-50/60 border-rose-200'
        }`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${
              report.netBalance >= 0 ? 'text-emerald-800' : 'text-rose-800'
            }`}>
              <Scale className="w-4 h-4" />
              Solde Net de Période
            </span>
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold ${
              report.netBalance >= 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
            }`}>
              {report.netBalance >= 0 ? '+' : '-'}
            </div>
          </div>
          <div className={`mt-2 text-2xl font-black ${
            report.netBalance >= 0 ? 'text-emerald-800' : 'text-rose-800'
          }`}>
            {formatCurrency(report.netBalance, config.currency)}
          </div>
          <p className="text-xs text-slate-600 mt-1">
            {report.netBalance >= 0 ? 'Excédent budgétaire en caisse' : 'Déficit périodique sur la période'}
          </p>
        </div>
      </div>

      {/* Breakdown by Types & Categories */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recettes par Type */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              Ventilation des Recettes par Type
            </h3>
            <span className="text-xs text-slate-500 font-medium">
              Total: {formatCurrency(report.totalIncome, config.currency)}
            </span>
          </div>

          {Object.keys(report.incomeByType).length === 0 ? (
            <p className="text-xs text-slate-400 italic py-4 text-center">
              Aucune recette enregistrée sur cette période.
            </p>
          ) : (
            <div className="space-y-3">
              {Object.entries(report.incomeByType)
                .sort((a, b) => b[1] - a[1])
                .map(([type, amount]) => {
                  const pct = report.totalIncome > 0 ? (amount / report.totalIncome) * 100 : 0;
                  return (
                    <div key={type} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-700">{type}</span>
                        <span className="font-bold text-slate-900">
                          {formatCurrency(amount, config.currency)} ({pct.toFixed(1)}%)
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div 
                          className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>

        {/* Dépenses par Catégorie */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
              Ventilation des Dépenses par Catégorie
            </h3>
            <span className="text-xs text-slate-500 font-medium">
              Total: {formatCurrency(report.totalExpenses, config.currency)}
            </span>
          </div>

          {Object.keys(report.expensesByCategory).length === 0 ? (
            <p className="text-xs text-slate-400 italic py-4 text-center">
              Aucune dépense enregistrée sur cette période.
            </p>
          ) : (
            <div className="space-y-3">
              {Object.entries(report.expensesByCategory)
                .sort((a, b) => Number(b[1]) - Number(a[1]))
                .map(([cat, rawAmount]) => {
                  const amount = Number(rawAmount) || 0;
                  const pct = report.totalExpense > 0 ? (amount / report.totalExpense) * 100 : 0;
                  return (
                    <div key={cat} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-700 truncate max-w-[200px]">{cat}</span>
                        <span className="font-bold text-slate-900">
                          {formatCurrency(amount, config.currency)} ({pct.toFixed(1)}%)
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div 
                          className="h-full bg-rose-500 rounded-full transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      </div>

      {/* PRINT PREVIEW MODAL */}
      {showPrintPreview && (
        <PrintPreviewModal
          isOpen={showPrintPreview}
          onClose={() => setShowPrintPreview(false)}
          title={`État Périodique de Trésorerie - ${report.periodLabel}`}
          config={config}
        >
          <div className="space-y-6">
            <div className="text-center border-b border-slate-200 pb-3">
              <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400 block">
                DIRECTION DE LA TRÉSORERIE & COMPTABILITÉ ECCLÉSIASTIQUE
              </span>
              <h2 className="text-lg font-bold uppercase tracking-tight text-slate-900 mt-1">
                FICHE RÉCAPITULATIVE PÉRIODIQUE DE TRÉSORERIE
              </h2>
              <p className="text-xs text-slate-600 font-semibold mt-0.5">
                {report.periodLabel} (du {formatDate(report.startDate)} au {formatDate(report.endDate)})
              </p>
            </div>

            {/* Financial Summary Box */}
            <div className="grid grid-cols-3 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-300 text-center">
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  Total Recettes (Entrées)
                </span>
                <span className="text-base font-black text-emerald-700">
                  +{formatCurrency(report.totalIncome, config.currency)}
                </span>
                <span className="text-[10px] text-slate-400 block mt-0.5">{report.contributionsCount} opération(s)</span>
              </div>

              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  Total Dépenses (Sorties)
                </span>
                <span className="text-base font-black text-rose-700">
                  -{formatCurrency(report.totalExpenses, config.currency)}
                </span>
                <span className="text-[10px] text-slate-400 block mt-0.5">{report.expensesCount} décaissement(s)</span>
              </div>

              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  Solde Net en Caisse
                </span>
                <span className={`text-base font-black ${report.netBalance >= 0 ? 'text-emerald-800' : 'text-rose-800'}`}>
                  {formatCurrency(report.netBalance, config.currency)}
                </span>
                <span className="text-[10px] text-slate-400 block mt-0.5">
                  {report.netBalance >= 0 ? 'Excédent' : 'Déficit'}
                </span>
              </div>
            </div>

            {/* Detailed Inflows Table */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-800 mb-2 border-b border-emerald-200 pb-1 flex items-center justify-between">
                <span>1. Détail des Recettes & Contributions ({report.contributionsCount})</span>
                <span>Total: {formatCurrency(report.totalIncome, config.currency)}</span>
              </h4>
              <table className="w-full text-[11px] border border-slate-200">
                <thead className="bg-slate-100 text-slate-700 text-left font-semibold">
                  <tr>
                    <th className="p-1.5 border border-slate-200">Date</th>
                    <th className="p-1.5 border border-slate-200">Donateur / Membre</th>
                    <th className="p-1.5 border border-slate-200">Type</th>
                    <th className="p-1.5 border border-slate-200">Mode</th>
                    <th className="p-1.5 border border-slate-200 text-right">Montant</th>
                  </tr>
                </thead>
                <tbody>
                  {report.contributions.map((c) => (
                    <tr key={c.id} className="border-b border-slate-200">
                      <td className="p-1.5 border border-slate-200 whitespace-nowrap">{formatDate(c.date)}</td>
                      <td className="p-1.5 border border-slate-200 font-semibold">{c.donorName}</td>
                      <td className="p-1.5 border border-slate-200">{c.type}</td>
                      <td className="p-1.5 border border-slate-200">{c.paymentMethod}</td>
                      <td className="p-1.5 border border-slate-200 text-right font-bold text-emerald-700">
                        +{formatCurrency(c.amount, c.currency)}
                      </td>
                    </tr>
                  ))}
                  {report.contributions.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-2 text-center text-slate-400 italic">
                        Aucune recette sur cette période
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Detailed Outflows Table */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-rose-800 mb-2 border-b border-rose-200 pb-1 flex items-center justify-between">
                <span>2. Détail des Dépenses & Décaissements ({report.expensesCount})</span>
                <span>Total: {formatCurrency(report.totalExpenses, config.currency)}</span>
              </h4>
              <table className="w-full text-[11px] border border-slate-200">
                <thead className="bg-slate-100 text-slate-700 text-left font-semibold">
                  <tr>
                    <th className="p-1.5 border border-slate-200">Date</th>
                    <th className="p-1.5 border border-slate-200">Libellé / Motif</th>
                    <th className="p-1.5 border border-slate-200">Catégorie</th>
                    <th className="p-1.5 border border-slate-200">Bénéficiaire</th>
                    <th className="p-1.5 border border-slate-200 text-right">Montant</th>
                  </tr>
                </thead>
                <tbody>
                  {report.expenses.map((e) => (
                    <tr key={e.id} className="border-b border-slate-200">
                      <td className="p-1.5 border border-slate-200 whitespace-nowrap">{formatDate(e.date)}</td>
                      <td className="p-1.5 border border-slate-200 font-semibold">{e.title}</td>
                      <td className="p-1.5 border border-slate-200">{e.category}</td>
                      <td className="p-1.5 border border-slate-200">{e.beneficiary || 'Non spécifié'}</td>
                      <td className="p-1.5 border border-slate-200 text-right font-bold text-rose-700">
                        -{formatCurrency(e.amount, config.currency)}
                      </td>
                    </tr>
                  ))}
                  {report.expenses.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-2 text-center text-slate-400 italic">
                        Aucune dépense sur cette période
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
