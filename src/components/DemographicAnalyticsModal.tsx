import React, { useMemo } from 'react';
import {
  X,
  PieChart,
  Users,
  UserCheck,
  TrendingUp,
  MapPin,
  Heart,
  Droplets,
  Calendar,
  Sparkles,
  BarChart3
} from 'lucide-react';
import { Member, ChurchConfig } from '../types';
import { computeAgeGroupsSummary } from '../lib/ageGroups';

interface DemographicAnalyticsModalProps {
  isOpen: boolean;
  onClose: () => void;
  members: Member[];
  config: ChurchConfig;
}

export const DemographicAnalyticsModal: React.FC<DemographicAnalyticsModalProps> = ({
  isOpen,
  onClose,
  members,
  config,
}) => {
  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Exact demographic calculations
  const stats = useMemo(() => {
    let maleTotal = 0;
    let femaleTotal = 0;
    let baptizedCount = 0;
    let marriedCount = 0;
    let singleCount = 0;
    let widowedCount = 0;

    const cellMap: Record<string, number> = {};

    members.forEach((m) => {
      if (m.gender === 'F') femaleTotal++;
      else maleTotal++;

      if (m.isBaptized) baptizedCount++;

      if (m.maritalStatus === 'Marié(e)') marriedCount++;
      else if (m.maritalStatus === 'Veuf/Veuve') widowedCount++;
      else singleCount++;

      const cellName = m.cellGroup ? m.cellGroup.split(' - ')[0] : 'Non assigné';
      cellMap[cellName] = (cellMap[cellName] || 0) + 1;
    });

    const ageSummary = computeAgeGroupsSummary(members);

    return {
      total: members.length,
      maleTotal,
      femaleTotal,
      baptizedCount,
      nonBaptizedCount: members.length - baptizedCount,
      marriedCount,
      singleCount,
      widowedCount,
      averageAge: ageSummary.averageAge,
      knownBirthDateCount: ageSummary.knownBirthDateCount,
      unknownCount: ageSummary.unknownCount,
      ageGroups: ageSummary.groups,
      topCells: Object.entries(cellMap).sort((a, b) => b[1] - a[1]).slice(0, 5),
    };
  }, [members]);

  const displayedBrackets = stats.ageGroups.filter(
    (row) => row.meta.id !== 'non_renseigne' || row.count > 0
  );
  const maxBracketCount = Math.max(...displayedBrackets.map((b) => b.count), 1);

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 animate-in fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl w-full max-w-4xl max-h-[92vh] my-auto flex flex-col overflow-hidden text-slate-100"
      >
        
        {/* Header */}
        <div className="px-5 py-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center">
              <BarChart3 className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                <span>Pyramide des Âges & Effectifs par Tranche d'Âge</span>
                <span className="text-[10px] bg-amber-500/20 text-amber-300 font-bold px-2.5 py-0.5 rounded-full border border-amber-500/30">
                  {stats.total} Fidèles
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Effectifs exacts des enfants, adolescents, jeunesse, adultes et personnes âgées de {config.acronym || 'l\'assemblée'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-6 text-xs">
          
          {/* Top 4 Quick KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 flex flex-col justify-between">
              <span className="text-slate-400 text-[11px] block">Âge Moyen Exact</span>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="text-2xl font-black text-amber-400 font-mono">
                  {stats.averageAge !== null ? stats.averageAge : '—'}
                </span>
                {stats.averageAge !== null && <span className="text-slate-400 text-xs">ans</span>}
              </div>
              <span className="text-[10px] text-slate-500 mt-1">
                Sur {stats.knownBirthDateCount} date(s) renseignée(s)
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 flex flex-col justify-between">
              <span className="text-slate-400 text-[11px] block">Taux de Baptisés</span>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="text-2xl font-black text-teal-400 font-mono">
                  {stats.total > 0 ? Math.round((stats.baptizedCount / stats.total) * 100) : 0}%
                </span>
                <span className="text-slate-400 text-xs">({stats.baptizedCount})</span>
              </div>
              <span className="text-[10px] text-slate-500 mt-1">{stats.nonBaptizedCount} en préparation</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 flex flex-col justify-between">
              <span className="text-slate-400 text-[11px] block">Ratio Femmes</span>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="text-2xl font-black text-rose-400 font-mono">
                  {stats.total > 0 ? Math.round((stats.femaleTotal / stats.total) * 100) : 0}%
                </span>
                <span className="text-slate-400 text-xs">({stats.femaleTotal})</span>
              </div>
              <span className="text-[10px] text-slate-500 mt-1">{stats.maleTotal} hommes</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 flex flex-col justify-between">
              <span className="text-slate-400 text-[11px] block">Foyers & Mariages</span>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="text-2xl font-black text-sky-400 font-mono">{stats.marriedCount}</span>
                <span className="text-slate-400 text-xs">marié(e)s</span>
              </div>
              <span className="text-[10px] text-slate-500 mt-1">{stats.singleCount} célibataires</span>
            </div>
          </div>

          {/* AGE PYRAMID / TRANCHES D'ÂGE EXACTES */}
          <div className="p-5 rounded-3xl bg-slate-950/90 border border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-amber-400" />
                <span>Effectifs Exacts par Tranche d'Âge</span>
              </h3>
              <span className="text-[10px] text-slate-400">
                Répartition Hommes (bleu) / Femmes (rose)
              </span>
            </div>

            <div className="space-y-3">
              {displayedBrackets.map((row) => {
                const barWidth = row.count > 0 ? Math.max(8, Math.round((row.count / maxBracketCount) * 100)) : 0;

                return (
                  <div key={row.meta.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <span className={`w-2.5 h-2.5 rounded-full ${row.meta.dotColorClass}`} />
                        <span className="font-bold text-white">{row.meta.pluralLabel}</span>
                        <span className="text-[10px] text-slate-400 font-mono">({row.meta.rangeLabel})</span>
                        <span className="text-[10px] text-slate-500 hidden sm:inline">• {row.meta.ministryHint}</span>
                      </div>
                      <div className="flex items-center gap-3 text-xs">
                        <span className="text-sky-300 font-mono">{row.maleCount} H</span>
                        <span className="text-rose-300 font-mono">{row.femaleCount} F</span>
                        <strong className="text-white font-mono">{row.count} ({row.percentage}%)</strong>
                      </div>
                    </div>

                    {/* Progress Bar Container */}
                    <div className="h-4 bg-slate-900 rounded-full overflow-hidden flex border border-slate-800">
                      {row.count > 0 && (
                        <>
                          <div
                            className="h-full bg-gradient-to-r from-sky-500 to-indigo-500 transition-all duration-500"
                            style={{ width: `${(row.maleCount / Math.max(row.count, 1)) * barWidth}%` }}
                            title={`${row.maleCount} Hommes / Garçons`}
                          />
                          <div
                            className="h-full bg-gradient-to-r from-rose-500 to-pink-500 transition-all duration-500"
                            style={{ width: `${(row.femaleCount / Math.max(row.count, 1)) * barWidth}%` }}
                            title={`${row.femaleCount} Femmes / Filles`}
                          />
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* BOTTOM TWO COLUMNS: GENDER & STATUS + TOP GEOGRAPHIC CELLS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            {/* Gender & Spiritual Breakdown */}
            <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-3">
              <h4 className="font-bold text-white text-xs uppercase tracking-wider text-slate-400">
                Équilibre Démographique & Spirituel
              </h4>

              {/* Gender ratio bar */}
              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-sky-400">Hommes : {stats.maleTotal}</span>
                  <span className="text-rose-400">Femmes : {stats.femaleTotal}</span>
                </div>
                <div className="h-3 rounded-full overflow-hidden flex bg-slate-900 border border-slate-800">
                  <div className="bg-sky-500 h-full" style={{ width: `${(stats.maleTotal / stats.total) * 100}%` }}></div>
                  <div className="bg-rose-500 h-full" style={{ width: `${(stats.femaleTotal / stats.total) * 100}%` }}></div>
                </div>
              </div>

              {/* Baptism ratio bar */}
              <div className="space-y-1 pt-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-teal-400">Baptisés d'eau : {stats.baptizedCount}</span>
                  <span className="text-amber-400">En préparation : {stats.nonBaptizedCount}</span>
                </div>
                <div className="h-3 rounded-full overflow-hidden flex bg-slate-900 border border-slate-800">
                  <div className="bg-teal-500 h-full" style={{ width: `${(stats.baptizedCount / stats.total) * 100}%` }}></div>
                  <div className="bg-amber-500 h-full" style={{ width: `${(stats.nonBaptizedCount / stats.total) * 100}%` }}></div>
                </div>
              </div>
            </div>

            {/* Top Geographic Cells */}
            <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-3">
              <h4 className="font-bold text-white text-xs uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-amber-400" />
                <span>Principales Cellules de Maison</span>
              </h4>

              <div className="space-y-2">
                {stats.topCells.map(([name, count], idx) => {
                  const p = Math.round((count / stats.total) * 100);
                  return (
                    <div key={idx} className="flex items-center justify-between text-xs bg-slate-900/60 p-2 rounded-xl border border-slate-800/80">
                      <span className="font-semibold text-white truncate max-w-[180px]">{name}</span>
                      <span className="font-mono text-amber-400 font-bold">{count} membres ({p}%)</span>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>

        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400 shrink-0">
          <span>« Connais bien l'état de tes brebis, donne tes soins à tes troupeaux » — Proverbes 27:23</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold transition-colors cursor-pointer"
          >
            Fermer
          </button>
        </div>

      </div>
    </div>
  );
};
