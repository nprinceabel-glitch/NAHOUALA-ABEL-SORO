import React, { useState, useMemo } from 'react';
import {
  X,
  Wine,
  Search,
  CheckCircle2,
  Calendar,
  Users,
  QrCode,
  Download,
  Printer,
  Sparkles,
  ShieldCheck,
  Check,
  AlertCircle
} from 'lucide-react';
import { Member, ChurchConfig, CommunionAttendanceRecord } from '../types';
import { StorageService } from '../services/storage';
import { formatDate } from '../lib/formatters';

interface CommunionTrackingModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: ChurchConfig;
  members: Member[];
}

const MONTH_NAMES = [
  'Janvier', 'Février', 'Mars', 'Avril',
  'Mai', 'Juin', 'Juillet', 'Août',
  'Septembre', 'Octobre', 'Novembre', 'Décembre'
];

export const CommunionTrackingModal: React.FC<CommunionTrackingModalProps> = ({
  isOpen,
  onClose,
  config,
  members,
}) => {
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1; // 1 to 12
  const todayIso = new Date().toISOString().split('T')[0];

  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [selectedMonth, setSelectedMonth] = useState<number>(currentMonth);
  const [serviceDate, setServiceDate] = useState<string>(todayIso);
  const [officiantName, setOfficiantName] = useState<string>(config.leadPastor || 'Pasteur Principal');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterView, setFilterView] = useState<'all' | 'checked' | 'unchecked'>('all');

  // Load records from storage
  const [communionRecords, setCommunionRecords] = useState<CommunionAttendanceRecord[]>(() => {
    return StorageService.getCommunionRecords();
  });

  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Filter baptized members only
  const baptizedMembers = members.filter((m) => m.isBaptized);

  // Set of member IDs checked for the selected year and month
  const checkedMap = useMemo(() => {
    const map = new Map<string, CommunionAttendanceRecord>();
    communionRecords
      .filter((r) => r.year === selectedYear && r.month === selectedMonth)
      .forEach((r) => map.set(r.memberId, r));
    return map;
  }, [communionRecords, selectedYear, selectedMonth]);

  // Overall attendance for this service
  const attendeesThisMonth = checkedMap.size;
  const totalBaptized = baptizedMembers.length;
  const attendanceRate = totalBaptized > 0 ? Math.round((attendeesThisMonth / totalBaptized) * 100) : 0;

  // Toggle communion attendance for a member
  const handleToggleAttendance = (member: Member) => {
    const existing = checkedMap.get(member.id);
    if (existing) {
      // Remove
      StorageService.deleteCommunionAttendance(existing.id);
      setCommunionRecords(StorageService.getCommunionRecords());
    } else {
      // Add
      StorageService.recordCommunionAttendance({
        memberId: member.id,
        memberName: `${member.firstName} ${member.lastName}`,
        matricule: member.matricule,
        year: selectedYear,
        month: selectedMonth,
        date: serviceDate,
        officiantName,
      });
      setCommunionRecords(StorageService.getCommunionRecords());
    }
  };

  // Filtered members list
  const filteredList = baptizedMembers.filter((m) => {
    const name = `${m.firstName} ${m.lastName} ${m.matricule} ${m.cellGroup}`.toLowerCase();
    const matchesSearch = name.includes(searchQuery.toLowerCase());
    const isChecked = checkedMap.has(m.id);
    if (filterView === 'checked') return matchesSearch && isChecked;
    if (filterView === 'unchecked') return matchesSearch && !isChecked;
    return matchesSearch;
  });

  // Calculate annual score for a member (e.g. 8/12 months)
  const getAnnualMonthsForMember = (memberId: string): Set<number> => {
    const set = new Set<number>();
    communionRecords
      .filter((r) => r.memberId === memberId && r.year === selectedYear)
      .forEach((r) => set.add(r.month));
    return set;
  };

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 animate-in fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl w-full max-w-5xl max-h-[92vh] my-auto flex flex-col overflow-hidden text-slate-100"
      >
        
        {/* Header Bar */}
        <div className="px-5 py-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-4 flex-wrap shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center">
              <Wine className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                <span>Émargement & Suivi de la Sainte Cène</span>
                <span className="text-[10px] bg-amber-500/20 text-amber-300 font-bold px-2.5 py-0.5 rounded-full border border-amber-500/30">
                  {MONTH_NAMES[selectedMonth - 1]} {selectedYear}
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Pointage des fidèles ayant pris part à la fraction du pain et registre annuel des 12 mois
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

        {/* Body: Controls + Metrics + Filter Bar + Member List */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
          {/* Culte Session Controls & Metrics */}
          <div className="p-3.5 sm:p-4 bg-slate-950/60 border border-slate-800 rounded-2xl space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Mois du Culte</label>
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(Number(e.target.value))}
                  className="w-full px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-white font-semibold cursor-pointer"
                >
                  {MONTH_NAMES.map((name, i) => (
                    <option key={i + 1} value={i + 1}>{i + 1}. {name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Année</label>
                <input
                  type="number"
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="w-full px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Date exacte du culte</label>
                <input
                  type="date"
                  value={serviceDate}
                  onChange={(e) => setServiceDate(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-white"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Pasteur / Célébrant</label>
                <input
                  type="text"
                  value={officiantName}
                  onChange={(e) => setOfficiantName(e.target.value)}
                  placeholder="Ex: Pasteur Kouassi"
                  className="w-full px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-white"
                />
              </div>
            </div>

            {/* Quick Metrics Cards */}
            <div className="grid grid-cols-1 xs:grid-cols-3 gap-2.5 pt-1">
              <div className="bg-slate-900/90 border border-slate-800 p-2.5 rounded-2xl flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-400 block font-medium">Communiants ce culte</span>
                  <span className="text-lg font-black text-amber-400">{attendeesThisMonth}</span>
                </div>
                <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center shrink-0">
                  <Wine className="w-4 h-4" />
                </div>
              </div>

              <div className="bg-slate-900/90 border border-slate-800 p-2.5 rounded-2xl flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-400 block font-medium">Fidèles baptisés</span>
                  <span className="text-lg font-black text-white">{totalBaptized}</span>
                </div>
                <div className="w-8 h-8 rounded-xl bg-sky-500/10 text-sky-400 flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4" />
                </div>
              </div>

              <div className="bg-slate-900/90 border border-slate-800 p-2.5 rounded-2xl flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-400 block font-medium">Taux de participation</span>
                  <span className="text-lg font-black text-teal-400">{attendanceRate}%</span>
                </div>
                <div className="w-8 h-8 rounded-xl bg-teal-500/10 text-teal-400 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              </div>
            </div>
          </div>

          {/* Search & Filter Bar */}
          <div className="px-4 py-3 bg-slate-950/50 border border-slate-800 rounded-2xl flex items-center justify-between gap-3 flex-wrap text-xs">
            <div className="flex items-center gap-2 flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher un fidèle par nom ou matricule..."
                className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 text-xs"
              />
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                onClick={() => setFilterView('all')}
                className={`px-3 py-1 rounded-lg border font-semibold cursor-pointer ${
                  filterView === 'all' ? 'bg-amber-500 text-slate-950 border-amber-400' : 'bg-slate-950 text-slate-300 border-slate-800'
                }`}
              >
                Tous ({baptizedMembers.length})
              </button>
              <button
                onClick={() => setFilterView('checked')}
                className={`px-3 py-1 rounded-lg border font-semibold cursor-pointer ${
                  filterView === 'checked' ? 'bg-teal-500 text-slate-950 border-teal-400' : 'bg-slate-950 text-slate-300 border-slate-800'
                }`}
              >
                Émargés ({attendeesThisMonth})
              </button>
              <button
                onClick={() => setFilterView('unchecked')}
                className={`px-3 py-1 rounded-lg border font-semibold cursor-pointer ${
                  filterView === 'unchecked' ? 'bg-rose-500 text-slate-950 border-rose-400' : 'bg-slate-950 text-slate-300 border-slate-800'
                }`}
              >
                Absents ({totalBaptized - attendeesThisMonth})
              </button>
            </div>
          </div>

          {/* Member List with 1-Click Check & 12-Month Badges */}
          <div className="divide-y divide-slate-800/80">
            {filteredList.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-xs">
                Aucun fidèle ne correspond à votre filtre.
              </div>
            ) : (
              filteredList.map((member) => {
                const isChecked = checkedMap.has(member.id);
                const memberAnnualMonths = getAnnualMonthsForMember(member.id);

                return (
                  <div
                    key={member.id}
                    className="py-3 px-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-800/40 rounded-2xl transition-colors"
                  >
                    {/* Left: Member Info */}
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 overflow-hidden shrink-0 flex items-center justify-center font-bold text-amber-400">
                        {member.photoUrl ? (
                          <img src={member.photoUrl} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <span>{member.firstName.charAt(0)}{member.lastName.charAt(0)}</span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-bold text-sm text-white truncate">
                          {member.firstName} {member.lastName}
                        </h4>
                        <div className="flex items-center gap-2 text-[11px] text-slate-400">
                          <span className="font-mono text-amber-400/90">{member.matricule}</span>
                          <span>•</span>
                          <span className="truncate">{member.cellGroup.split(' - ')[0]}</span>
                        </div>
                      </div>
                    </div>

                    {/* Middle: 12-Month Visual Badges (always visible on all screen sizes!) */}
                    <div className="flex items-center gap-1 flex-wrap">
                      {MONTH_NAMES.map((mName, mIdx) => {
                        const mNum = mIdx + 1;
                        const hasAttended = memberAnnualMonths.has(mNum);
                        const isCurrent = mNum === selectedMonth;
                        return (
                          <div
                            key={mNum}
                            title={`${mName} ${selectedYear} : ${hasAttended ? 'Présent' : 'Non émargé'}`}
                            className={`w-5 h-5 rounded-md text-[9px] font-bold flex items-center justify-center border transition-all ${
                              hasAttended
                                ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                                : isCurrent
                                ? 'bg-slate-800 border-amber-500/40 text-slate-400'
                                : 'bg-slate-900 border-slate-800 text-slate-600'
                            }`}
                          >
                            {mName.charAt(0)}
                          </div>
                        );
                      })}
                      <span className="text-[10px] font-bold text-amber-400 ml-1.5 font-mono">
                        {memberAnnualMonths.size}/12
                      </span>
                    </div>

                    {/* Right: 1-Click Action Button */}
                    <div className="self-start sm:self-center shrink-0">
                      <button
                        onClick={() => handleToggleAttendance(member)}
                        className={`px-3.5 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer ${
                          isChecked
                            ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40 hover:bg-rose-500/20 hover:text-rose-300 hover:border-rose-500/40'
                            : 'bg-slate-800 text-slate-200 border border-slate-700 hover:bg-amber-500 hover:text-slate-950 hover:border-amber-400'
                        }`}
                      >
                        {isChecked ? (
                          <>
                            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                            <span>Émargé ✓</span>
                          </>
                        ) : (
                          <>
                            <Wine className="w-3.5 h-3.5" />
                            <span>Pointer Cène</span>
                          </>
                        )}
                      </button>
                  </div>
                </div>
              );
            })
          )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400 flex-wrap gap-2 shrink-0">
          <span>
            « Car toutes les fois que vous mangez ce pain et que vous buvez cette coupe, vous annoncez la mort du Seigneur » — 1 Cor. 11:26
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition-colors cursor-pointer"
          >
            Fermer
          </button>
        </div>

      </div>
    </div>
  );
};
