import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  HeartHandshake,
  User,
  Phone,
  MapPin,
  CheckCircle2,
  Trash2,
  Plus,
  Search,
  X,
  FileText,
  Church,
  Lock,
  Sparkles,
  Stethoscope,
  ShieldCheck,
  Flame,
} from 'lucide-react';
import { Member, ChurchConfig, PastoralVisit, VisitType, PastoralCareRecord } from '../types';
import { StorageService } from '../services/storage';
import { PrayerService } from '../services/prayerService';
import { formatDate } from '../lib/formatters';

interface PastoralBoxModalProps {
  isOpen: boolean;
  onClose: () => void;
  members: Member[];
  config: ChurchConfig;
  initialTab?: 'visits' | 'prayers' | 'care';
  onOpenPrayerCalendar?: () => void;
}

const VISIT_TYPES: Record<VisitType, { label: string; icon: any; color: string; bg: string }> = {
  encouragement: { label: 'Encouragement & Suivi', icon: HeartHandshake, color: 'text-amber-600', bg: 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900/50' },
  maladie: { label: 'Maladie & Hôpital', icon: Stethoscope, color: 'text-rose-600', bg: 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900/50' },
  deuil: { label: 'Deuil & Consolation', icon: Church, color: 'text-purple-600', bg: 'bg-purple-50 dark:bg-purple-950/40 border-purple-200 dark:border-purple-900/50' },
  nouveau_converti: { label: 'Nouveau Converti', icon: Sparkles, color: 'text-emerald-600', bg: 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900/50' },
  mariage: { label: 'Foyer & Bénédiction', icon: HeartHandshake, color: 'text-pink-600', bg: 'bg-pink-50 dark:bg-pink-950/40 border-pink-200 dark:border-pink-900/50' },
  priere: { label: 'Prière & Délivrance', icon: Church, color: 'text-blue-600', bg: 'bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-900/50' },
  regularisation: { label: 'Régularisation & Affermissement', icon: ShieldCheck, color: 'text-indigo-600', bg: 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-900/50' },
  autre: { label: 'Autre Visite Pastorale', icon: FileText, color: 'text-slate-600', bg: 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700' },
};

export const PastoralBoxModal: React.FC<PastoralBoxModalProps> = ({
  isOpen,
  onClose,
  members,
  config,
  initialTab = 'visits',
  onOpenPrayerCalendar,
}) => {
  const [activeTab, setActiveTab] = useState<'visits' | 'prayers' | 'care'>(initialTab);
  const [visits, setVisits] = useState<PastoralVisit[]>(() => StorageService.getPastoralVisits());
  const [careRecords, setCareRecords] = useState<PastoralCareRecord[]>(() => StorageService.getPastoralCareRecords());
  const [prayerReminders, setPrayerReminders] = useState(() => PrayerService.getReminders());
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // New Visit Form modal within Pastoral Box
  const [isAddVisitOpen, setIsAddVisitOpen] = useState(false);
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [memberName, setMemberName] = useState('');
  const [memberPhone, setMemberPhone] = useState('');
  const [memberAddress, setMemberAddress] = useState('');
  const [visitDate, setVisitDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [visitTime, setVisitTime] = useState('15:00');
  const [visitType, setVisitType] = useState<VisitType>('encouragement');
  const [visitNotes, setVisitNotes] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setVisits(StorageService.getPastoralVisits());
    setCareRecords(StorageService.getPastoralCareRecords());
    setPrayerReminders(PrayerService.getReminders());

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleCreateVisit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberName.trim()) {
      showToast('Veuillez renseigner le nom du fidèle à visiter.');
      return;
    }

    const newVisit: PastoralVisit = {
      id: `visit-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      memberId: selectedMemberId || undefined,
      memberName: memberName.trim(),
      memberPhone: memberPhone.trim(),
      date: visitDate,
      time: visitTime,
      locationType: 'domicile',
      address: memberAddress.trim(),
      visitType,
      visitorName: config.leadPastor || 'Pasteur Principal',
      status: 'planifiee',
      notes: visitNotes.trim(),
      alarmEnabled: false,
      createdAt: new Date().toISOString(),
    };

    StorageService.addPastoralVisit(newVisit);
    setVisits(StorageService.getPastoralVisits());
    setIsAddVisitOpen(false);
    showToast(`Visite pastorale programmée pour ${newVisit.memberName} (${newVisit.date} à ${newVisit.time}).`);
  };

  const handleMarkCompleted = (v: PastoralVisit) => {
    const updated: PastoralVisit = { ...v, status: 'effectuee' };
    StorageService.updatePastoralVisit(updated);
    setVisits(StorageService.getPastoralVisits());
    showToast(`Visite auprès de ${v.memberName} marquée comme effectuée.`);
  };

  const handleDeleteVisit = (id: string) => {
    if (confirm('Voulez-vous supprimer cette visite pastorale ?')) {
      StorageService.deletePastoralVisit(id);
      setVisits(StorageService.getPastoralVisits());
      showToast('Visite pastorale supprimée.');
    }
  };

  const handleDeletePrayerReminder = (id: string) => {
    if (confirm('Voulez-vous supprimer cette heure de prière ?')) {
      PrayerService.deleteReminder(id);
      setPrayerReminders(PrayerService.getReminders());
      showToast('Heure de prière supprimée.');
    }
  };

  const filteredVisits = visits.filter((v) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      v.memberName?.toLowerCase().includes(term) ||
      v.memberPhone?.toLowerCase().includes(term) ||
      v.address?.toLowerCase().includes(term) ||
      v.notes?.toLowerCase().includes(term)
    );
  });

  return (
    <div
      id="pastoral-box-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto"
      onClick={onClose}
    >
      <div 
        className="bg-white dark:bg-slate-900 border border-amber-500/30 w-full max-w-5xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-amber-700 via-amber-600 to-orange-700 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-xs flex items-center justify-center shadow-inner">
              <HeartHandshake className="w-6 h-6 text-amber-200 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-black tracking-wide">
                  Boîte Pastorale
                </h2>
                <span className="text-[10px] uppercase font-black px-2 py-0.5 rounded-full bg-white/20 text-white border border-white/30 tracking-wider">
                  Ministère Sacerdotal
                </span>
              </div>
              <p className="text-xs text-amber-100">
                Agenda des visites, fiches de cure d'âme, calendrier de prière & suivi pastoral
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/20 transition-colors cursor-pointer"
              title="Fermer la Boîte Pastorale"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Global Toast Alert */}
        {toastMessage && (
          <div className="px-6 py-2.5 bg-emerald-50 dark:bg-emerald-950/50 border-b border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-bold flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="px-6 py-2.5 bg-slate-100 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 overflow-x-auto shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('visits')}
            className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'visits'
                ? 'bg-amber-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Agenda des Visites</span>
            <span className="px-1.5 py-0.5 rounded-full bg-white/20 text-[10px]">
              {visits.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('prayers')}
            className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'prayers'
                ? 'bg-amber-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Flame className="w-4 h-4 text-amber-400" />
            <span>Heures de Prière & Intercession</span>
            <span className="px-1.5 py-0.5 rounded-full bg-white/20 text-[10px]">
              {prayerReminders.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('care')}
            className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'care'
                ? 'bg-amber-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Lock className="w-4 h-4 text-emerald-400" />
            <span>Cure d'Âme Confidentielle</span>
            <span className="px-1.5 py-0.5 rounded-full bg-white/20 text-[10px]">
              {careRecords.length}
            </span>
          </button>
        </div>

        {/* Tab Contents */}
        <div className="flex-1 min-h-0 overflow-y-auto p-6 space-y-6">

          {/* TAB 1: VISITES PASTORALES */}
          {activeTab === 'visits' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Rechercher un fidèle, téléphone, lieu de visite..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium focus:outline-hidden focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setIsAddVisitOpen(!isAddVisitOpen)}
                    className="px-4 py-2.5 rounded-2xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-black flex items-center gap-2 shadow-md shadow-amber-600/20 cursor-pointer transition-all active:scale-95"
                  >
                    <Plus className="w-4 h-4 stroke-[2.5]" />
                    <span>Planifier une Visite</span>
                  </button>
                </div>
              </div>

              {/* Add Visit Form */}
              {isAddVisitOpen && (
                <form onSubmit={handleCreateVisit} className="p-5 rounded-3xl bg-amber-50/70 dark:bg-slate-800/80 border-2 border-amber-300 dark:border-amber-700/60 space-y-4 animate-in slide-in-from-top-2">
                  <div className="flex items-center justify-between border-b border-amber-200 dark:border-slate-700 pb-3">
                    <h3 className="text-sm font-black text-amber-950 dark:text-amber-200 flex items-center gap-2">
                      <Plus className="w-4 h-4" />
                      Planifier une Nouvelle Visite Pastorale
                    </h3>
                    <button
                      type="button"
                      onClick={() => setIsAddVisitOpen(false)}
                      className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                        Sélectionner un fidèle enregistré
                      </label>
                      <select
                        value={selectedMemberId}
                        onChange={(e) => {
                          const mId = e.target.value;
                          setSelectedMemberId(mId);
                          const m = members.find((x) => x.id === mId);
                          if (m) {
                            setMemberName(`${m.firstName} ${m.lastName}`);
                            setMemberPhone(m.phone || '');
                            setMemberAddress(m.address || '');
                          }
                        }}
                        className="w-full p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-medium"
                      >
                        <option value="">-- Choisir dans l'annuaire --</option>
                        {members.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.firstName} {m.lastName} {m.phone ? `(${m.phone})` : ''}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                        Nom complet du fidèle *
                      </label>
                      <input
                        type="text"
                        required
                        value={memberName}
                        onChange={(e) => setMemberName(e.target.value)}
                        placeholder="Ex: Frère Thomas, Sœur Marie..."
                        className="w-full p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-medium"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                        Téléphone
                      </label>
                      <input
                        type="tel"
                        value={memberPhone}
                        onChange={(e) => setMemberPhone(e.target.value)}
                        placeholder="Ex: +243... / 06..."
                        className="w-full p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-medium"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                        Date de visite *
                      </label>
                      <input
                        type="date"
                        required
                        value={visitDate}
                        onChange={(e) => setVisitDate(e.target.value)}
                        className="w-full p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-medium"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                        Heure du rendez-vous *
                      </label>
                      <input
                        type="time"
                        required
                        value={visitTime}
                        onChange={(e) => setVisitTime(e.target.value)}
                        className="w-full p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-medium"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                        Type / Motif de visite
                      </label>
                      <select
                        value={visitType}
                        onChange={(e) => setVisitType(e.target.value as VisitType)}
                        className="w-full p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-medium"
                      >
                        {Object.entries(VISIT_TYPES).map(([k, meta]) => (
                          <option key={k} value={k}>
                            {meta.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-3">
                      <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                        Adresse ou Lieu du rendez-vous
                      </label>
                      <input
                        type="text"
                        value={memberAddress}
                        onChange={(e) => setMemberAddress(e.target.value)}
                        placeholder="Ex: 12 rue de l'Église, Bat B, 3e étage ou Hôpital Sud"
                        className="w-full p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-medium"
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                        Notes pastorales & Sujets de prière pour cette visite
                      </label>
                      <textarea
                        rows={2}
                        value={visitNotes}
                        onChange={(e) => setVisitNotes(e.target.value)}
                        placeholder="Ex: Prier pour la guérison, apporter réconfort suite au deuil..."
                        className="w-full p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-medium resize-none"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsAddVisitOpen(false)}
                      className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold"
                    >
                      Annuler
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-black shadow-md cursor-pointer"
                    >
                      Enregistrer la Visite
                    </button>
                  </div>
                </form>
              )}

              {/* Visits List */}
              {filteredVisits.length === 0 ? (
                <div className="p-12 text-center rounded-3xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-3">
                  <HeartHandshake className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto" />
                  <div className="font-bold text-slate-700 dark:text-slate-300 text-sm">
                    Aucune visite pastorale trouvée
                  </div>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    Planifiez vos visites pastorales, cure d'âme et encouragements pour assurer le suivi spirituel de vos fidèles.
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsAddVisitOpen(true)}
                    className="px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold"
                  >
                    Planifier la première visite
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {filteredVisits.map((v) => {
                    const typeMeta = VISIT_TYPES[v.visitType] || VISIT_TYPES.encouragement;
                    const Icon = typeMeta.icon;
                    const isDone = v.status === 'effectuee';

                    return (
                      <div
                        key={v.id}
                        className={`p-4 rounded-3xl border transition-all ${
                          isDone
                            ? 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 opacity-75'
                            : 'bg-white dark:bg-slate-800 border-amber-200/80 dark:border-amber-900/40 shadow-sm hover:border-amber-400'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <div className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 ${typeMeta.bg}`}>
                              <Icon className={`w-4 h-4 ${typeMeta.color}`} />
                            </div>
                            <div>
                              <div className="font-black text-slate-900 dark:text-white text-sm">
                                {v.memberName}
                              </div>
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${typeMeta.bg} ${typeMeta.color}`}>
                                {typeMeta.label}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                isDone
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                  : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                              }`}
                            >
                              {isDone ? 'Effectuée' : 'Planifiée'}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDeleteVisit(v.id)}
                              className="p-1 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                              title="Supprimer la visite"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-slate-100 dark:border-slate-700/60 text-xs">
                          <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                            <Calendar className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                            <span>{formatDate(v.date)}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400 font-mono font-bold">
                            <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                            <span>{v.time}</span>
                          </div>
                        </div>

                        {v.address && (
                          <div className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1.5 mt-2">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="truncate">{v.address}</span>
                          </div>
                        )}

                        {v.memberPhone && (
                          <div className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1.5 mt-1">
                            <Phone className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                            <span>{v.memberPhone}</span>
                          </div>
                        )}

                        {v.notes && (
                          <div className="text-xs text-slate-500 dark:text-slate-400 italic bg-slate-50 dark:bg-slate-900/60 p-2 rounded-xl mt-2 border border-slate-100 dark:border-slate-800">
                            « {v.notes} »
                          </div>
                        )}

                        {!isDone && (
                          <div className="flex items-center justify-end pt-3 mt-3 border-t border-slate-100 dark:border-slate-700/60 text-xs">
                            <button
                              type="button"
                              onClick={() => handleMarkCompleted(v)}
                              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-black flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Marquer Effectuée</span>
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: HEURES DE PRIÈRE */}
          {activeTab === 'prayers' && (
            <div className="space-y-4">
              <div className="p-4 rounded-3xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
                    <Flame className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-amber-950 dark:text-amber-200">
                      Temps Sacrés de Prière & Intercession
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Horaires d'intercession, méditation biblique et communion fraternelle de l'église.
                    </p>
                  </div>
                </div>

                {onOpenPrayerCalendar && (
                  <button
                    type="button"
                    onClick={onOpenPrayerCalendar}
                    className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-black shadow-md cursor-pointer"
                  >
                    Ouvrir le Calendrier de Prière
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {prayerReminders.map((r) => (
                  <div
                    key={r.id}
                    className="p-4 rounded-3xl bg-white dark:bg-slate-800 border border-amber-200/80 dark:border-amber-900/40 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-black text-sm text-slate-900 dark:text-white block">
                          {r.name}
                        </span>
                        <span className="px-2.5 py-1 rounded-xl bg-amber-100 dark:bg-amber-950/70 text-amber-900 dark:text-amber-300 font-mono text-xs font-black inline-block mt-1">
                          {r.time}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeletePrayerReminder(r.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                        title="Supprimer cette heure de prière"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {r.scriptureReference && (
                      <div className="text-xs text-amber-700 dark:text-amber-400 italic mt-2 font-semibold">
                        « {r.scriptureReference} »
                      </div>
                    )}
                    {r.description && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {r.description}
                      </p>
                    )}

                    {r.prayerTopics && r.prayerTopics.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-700/60 space-y-1">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                          Sujets d'intercession :
                        </span>
                        <ul className="text-xs text-slate-600 dark:text-slate-300 space-y-1 list-disc list-inside">
                          {r.prayerTopics.map((top, idx) => (
                            <li key={idx} className="truncate">{top}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: CURE D'ÂME CONFIDENTIELLE */}
          {activeTab === 'care' && (
            <div className="space-y-4">
              <div className="p-4 rounded-3xl bg-indigo-50/80 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900/50 flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-md">
                    <Lock className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-indigo-950 dark:text-indigo-200">
                      Dossiers Confidentiels de Cure d'Âme
                    </h3>
                    <p className="text-xs text-indigo-700/80 dark:text-indigo-300/80">
                      Suivi spirituel, délivrance, réconciliation, conseils de couple et confessions pastorales protégées.
                    </p>
                  </div>
                </div>
              </div>

              {careRecords.length === 0 ? (
                <div className="p-12 text-center rounded-3xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-3">
                  <Lock className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto" />
                  <div className="font-bold text-slate-700 dark:text-slate-300 text-sm">
                    Aucun dossier de cure d'âme enregistré
                  </div>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    Les fiches de cure d'âme sont strictement confidentielles et réservées au collège pastoral.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {careRecords.map((cr) => (
                    <div
                      key={cr.id}
                      className="p-4 rounded-3xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-2 shadow-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <User className="w-4 h-4 text-indigo-500" />
                          <span className="font-black text-sm text-slate-900 dark:text-white">
                            {cr.memberName}
                          </span>
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                          {cr.sessionType || "Cure d'âme"}
                        </span>
                      </div>

                      <div className="text-xs text-slate-500 flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>{formatDate(cr.date)}</span>
                        {cr.confidentialLevel && (
                          <span className="text-red-500 font-bold uppercase text-[9px] tracking-wider ml-auto">
                            Confidentialité : {cr.confidentialLevel}
                          </span>
                        )}
                      </div>

                      <div className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/60 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
                        {cr.notes || 'Notes pastorales confidentielles...'}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-black shadow-md cursor-pointer transition-all"
          >
            Fermer la Boîte Pastorale
          </button>
        </div>

      </div>
    </div>
  );
};
