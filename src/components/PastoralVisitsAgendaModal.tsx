import React, { useState, useMemo } from 'react';
import { PastoralVisit, Member, ChurchConfig, VisitType, VisitLocationType, VisitStatus, AbsenceReasonCode, AbsenceVisitDecision, VisitUrgencyLevel } from '../types';
import { StorageService } from '../services/storage';
import { formatDate } from '../lib/formatters';
import {
  ABSENCE_REASONS,
  VISIT_DECISIONS,
  getAbsenceReasonDef,
  getVisitDecisionDef,
} from '../lib/absenceReasons';
import {
  X,
  Calendar,
  Clock,
  Plus,
  Search,
  CheckCircle2,
  AlertCircle,
  MapPin,
  Phone,
  User,
  HeartHandshake,
  Stethoscope,
  Church,
  FileText,
  Trash2,
  Edit2,
  Filter,
  Printer,
  Sparkles,
  ShieldCheck,
  ChevronRight,
  Megaphone,
  Zap,
  BellRing,
} from 'lucide-react';

interface PastoralVisitsAgendaModalProps {
  isOpen: boolean;
  onClose: () => void;
  members: Member[];
  config: ChurchConfig;
  preselectedMember?: Member | null;
  onVisitSaved?: () => void;
}

const VISIT_TYPES: Record<VisitType, { key: VisitType; label: string; icon: any; color: string; bg: string }> = {
  encouragement: { key: 'encouragement', label: 'Encouragement & Suivi', icon: HeartHandshake, color: 'text-amber-600', bg: 'bg-amber-50 border-amber-200' },
  maladie: { key: 'maladie', label: 'Maladie & Hôpital', icon: Stethoscope, color: 'text-rose-600', bg: 'bg-rose-50 border-rose-200' },
  deuil: { key: 'deuil', label: 'Deuil & Consolation', icon: Church, color: 'text-purple-600', bg: 'bg-purple-50 border-purple-200' },
  nouveau_converti: { key: 'nouveau_converti', label: 'Nouveau Converti', icon: Sparkles, color: 'text-emerald-600', bg: 'bg-emerald-50 border-emerald-200' },
  mariage: { key: 'mariage', label: 'Foyer & Bénédiction', icon: HeartHandshake, color: 'text-pink-600', bg: 'bg-pink-50 border-pink-200' },
  priere: { key: 'priere', label: 'Prière & Délivrance', icon: Church, color: 'text-blue-600', bg: 'bg-blue-50 border-blue-200' },
  regularisation: { key: 'regularisation', label: 'Régularisation & Affermissement', icon: ShieldCheck, color: 'text-indigo-600', bg: 'bg-indigo-50 border-indigo-200' },
  autre: { key: 'autre', label: 'Autre Visite Pastorale', icon: FileText, color: 'text-slate-600', bg: 'bg-slate-50 border-slate-200' },
};

const STATUS_CONFIG: Record<VisitStatus, { label: string; color: string; bg: string }> = {
  planifiee: { label: 'Planifiée', color: 'text-blue-700', bg: 'bg-blue-50 border-blue-200' },
  en_cours: { label: 'En Cours', color: 'text-amber-700', bg: 'bg-amber-50 border-amber-200' },
  effectuee: { label: 'Effectuée', color: 'text-emerald-700', bg: 'bg-emerald-50 border-emerald-200' },
  reportee: { label: 'Reportée', color: 'text-orange-700', bg: 'bg-orange-50 border-orange-200' },
  annulee: { label: 'Annulée', color: 'text-slate-600', bg: 'bg-slate-100 border-slate-200' },
};

export const PastoralVisitsAgendaModal: React.FC<PastoralVisitsAgendaModalProps> = ({
  isOpen,
  onClose,
  members,
  config,
  preselectedMember,
  onVisitSaved,
}) => {
  const [visits, setVisits] = useState<PastoralVisit[]>(() => StorageService.getPastoralVisits());
  const [viewFilter, setViewFilter] = useState<'all' | 'urgent' | 'today' | 'upcoming' | 'completed'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>('all');
  const [isFormOpen, setIsFormOpen] = useState<boolean>(!!preselectedMember);
  const [editingVisit, setEditingVisit] = useState<PastoralVisit | null>(null);

  // Form State
  const [selectedMemberId, setSelectedMemberId] = useState<string>(preselectedMember?.id || '');
  const [memberName, setMemberName] = useState<string>(
    preselectedMember ? `${preselectedMember.lastName} ${preselectedMember.firstName}` : ''
  );
  const [memberPhone, setMemberPhone] = useState<string>(preselectedMember?.phone || '');
  const [memberAddress, setMemberAddress] = useState<string>(preselectedMember?.address || '');
  const [date, setDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState<string>('15:00');
  const [locationType, setLocationType] = useState<VisitLocationType>('domicile');
  const [address, setAddress] = useState<string>(preselectedMember?.address || '');
  const [visitType, setVisitType] = useState<VisitType>('encouragement');
  const [visitorName, setVisitorName] = useState<string>(config.leadPastor || 'Pasteur Principal');
  const [status, setStatus] = useState<VisitStatus>('planifiee');
  const [notes, setNotes] = useState<string>('');
  const [report, setReport] = useState<string>('');
  const [absenceReason, setAbsenceReason] = useState<AbsenceReasonCode | ''>('');
  const [absenceReasonDetail, setAbsenceReasonDetail] = useState<string>('');
  const [visitDecision, setVisitDecision] = useState<AbsenceVisitDecision>('visite_recommandee');
  const [communicationReportedBy, setCommunicationReportedBy] = useState<string>('');
  const [urgencyLevel, setUrgencyLevel] = useState<VisitUrgencyLevel>('moyenne');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [confirmDeleteVisitId, setConfirmDeleteVisitId] = useState<string | null>(null);

  const reloadVisits = () => {
    const list = StorageService.getPastoralVisits();
    setVisits(list);
    if (onVisitSaved) onVisitSaved();
  };

  const handleMemberSelect = (mId: string) => {
    setSelectedMemberId(mId);
    const m = members.find((x) => x.id === mId);
    if (m) {
      setMemberName(`${m.lastName.toUpperCase()} ${m.firstName}`);
      setMemberPhone(m.phone || '');
      setMemberAddress(m.address || '');
      setAddress(m.address || '');
    }
  };

  const handleOpenAdd = () => {
    setEditingVisit(null);
    setSelectedMemberId(preselectedMember?.id || '');
    setMemberName(preselectedMember ? `${preselectedMember.lastName} ${preselectedMember.firstName}` : '');
    setMemberPhone(preselectedMember?.phone || '');
    setMemberAddress(preselectedMember?.address || '');
    setAddress(preselectedMember?.address || '');
    setDate(new Date().toISOString().slice(0, 10));
    setTime('15:00');
    setLocationType('domicile');
    setVisitType('encouragement');
    setVisitorName(config.leadPastor || 'Pasteur Principal');
    setStatus('planifiee');
    setNotes('');
    setReport('');
    setAbsenceReason('');
    setAbsenceReasonDetail('');
    setVisitDecision('visite_recommandee');
    setCommunicationReportedBy('Service Communication');
    setUrgencyLevel('moyenne');
    setIsFormOpen(true);
  };

  const handleOpenEdit = (v: PastoralVisit) => {
    setEditingVisit(v);
    setSelectedMemberId(v.memberId || '');
    setMemberName(v.memberName);
    setMemberPhone(v.memberPhone || '');
    setMemberAddress(v.memberAddress || '');
    setDate(v.date);
    setTime(v.time);
    setLocationType(v.locationType);
    setAddress(v.address || '');
    setVisitType(v.visitType);
    setVisitorName(v.visitorName);
    setStatus(v.status);
    setNotes(v.notes || '');
    setReport(v.report || '');
    setAbsenceReason(v.absenceReason || '');
    setAbsenceReasonDetail(v.absenceReasonDetail || '');
    setVisitDecision(v.visitDecision || 'visite_recommandee');
    setCommunicationReportedBy(v.communicationReportedBy || 'Service Communication');
    setUrgencyLevel(v.urgencyLevel || 'moyenne');
    setIsFormOpen(true);
  };

  const handleSaveVisit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberName.trim()) {
      setFeedbackError('Veuillez spécifier le nom du membre à visiter.');
      setTimeout(() => setFeedbackError(null), 4000);
      return;
    }

    const reasonPayload = {
      absenceReason: absenceReason || undefined,
      absenceReasonDetail: absenceReasonDetail.trim() || undefined,
      visitDecision: absenceReason ? visitDecision : undefined,
      communicationReportedBy: absenceReason
        ? communicationReportedBy.trim() || 'Service Communication'
        : undefined,
      urgencyLevel,
    };

    if (editingVisit) {
      const updated: PastoralVisit = {
        ...editingVisit,
        memberId: selectedMemberId || undefined,
        memberName: memberName.trim(),
        memberPhone: memberPhone.trim(),
        memberAddress: memberAddress.trim(),
        date,
        time,
        locationType,
        address: address.trim(),
        visitType,
        visitorName: visitorName.trim(),
        status,
        notes: notes.trim(),
        report: report.trim(),
        ...reasonPayload,
        alarmEnabled: false,
      };
      StorageService.updatePastoralVisit(updated);
      setFeedback('Visite pastorale modifiée avec succès.');
    } else {
      StorageService.addPastoralVisit({
        memberId: selectedMemberId || undefined,
        memberName: memberName.trim(),
        memberPhone: memberPhone.trim(),
        memberAddress: memberAddress.trim(),
        date,
        time,
        locationType,
        address: address.trim(),
        visitType,
        visitorName: visitorName.trim(),
        status,
        notes: notes.trim(),
        report: report.trim(),
        ...reasonPayload,
        alarmEnabled: false,
      });
      setFeedback('Visite pastorale enregistrée avec succès.');
    }

    setTimeout(() => setFeedback(null), 3000);
    setIsFormOpen(false);
    setEditingVisit(null);
    reloadVisits();
  };

  const handleDelete = (id: string) => {
    StorageService.deletePastoralVisit(id);
    setConfirmDeleteVisitId(null);
    reloadVisits();
  };

  const handleMarkAsCompleted = (v: PastoralVisit) => {
    const updated: PastoralVisit = {
      ...v,
      status: 'effectuee',
    };
    StorageService.updatePastoralVisit(updated);
    reloadVisits();
  };

  const todayStr = new Date().toISOString().slice(0, 10);

  // Filtered visits
  const filteredVisits = useMemo(() => {
    return visits.filter((v) => {
      // Search
      const matchSearch =
        v.memberName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (v.memberPhone && v.memberPhone.includes(searchTerm)) ||
        (v.visitorName && v.visitorName.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (v.address && v.address.toLowerCase().includes(searchTerm.toLowerCase()));

      if (!matchSearch) return false;

      // Type filter
      if (selectedTypeFilter !== 'all' && v.visitType !== selectedTypeFilter) {
        return false;
      }

      // Tab filter
      if (viewFilter === 'urgent') {
        return (
          (v.urgencyLevel === 'critique' || v.urgencyLevel === 'haute') &&
          v.status !== 'effectuee' &&
          v.status !== 'annulee'
        );
      }
      if (viewFilter === 'today') {
        return v.date === todayStr;
      }
      if (viewFilter === 'upcoming') {
        return v.date >= todayStr && v.status !== 'effectuee' && v.status !== 'annulee';
      }
      if (viewFilter === 'completed') {
        return v.status === 'effectuee';
      }
      return true;
    }).sort((a, b) => {
      const dateTimeA = `${a.date}T${a.time}`;
      const dateTimeB = `${b.date}T${b.time}`;
      return dateTimeA.localeCompare(dateTimeB);
    });
  }, [visits, searchTerm, selectedTypeFilter, viewFilter, todayStr]);

  const urgentCount = visits.filter(
    (v) =>
      (v.urgencyLevel === 'critique' || v.urgencyLevel === 'haute') &&
      v.status !== 'effectuee' &&
      v.status !== 'annulee'
  ).length;
  const todayCount = visits.filter((v) => v.date === todayStr && v.status !== 'annulee').length;
  const upcomingCount = visits.filter((v) => v.date >= todayStr && v.status === 'planifiee').length;

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in overflow-y-auto"
      onClick={onClose}
    >
      <div 
        className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-4xl overflow-hidden flex flex-col max-h-[92vh] my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white flex items-center justify-between gap-2 flex-wrap border-b border-slate-700 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-bold text-white">Agenda des Visites Pastorales</h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-slate-950">
                  {visits.length} Visite{visits.length > 1 ? 's' : ''}
                </span>
              </div>
              <p className="text-xs text-slate-300 hidden sm:block">
                Planification des visites aux membres, malades et nouveaux convertis
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleOpenAdd}
              className="px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Planifier une Visite</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Feedback message */}
        {feedback && (
          <div className="px-5 py-2 bg-emerald-50 dark:bg-emerald-950/60 border-b border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-semibold flex items-center gap-2 shrink-0 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}
        {feedbackError && (
          <div className="px-5 py-2 bg-rose-50 dark:bg-rose-950/60 border-b border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-semibold flex items-center gap-2 shrink-0 animate-in fade-in">
            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>{feedbackError}</span>
          </div>
        )}

        {/* Content Area: Filters + Form Modal or Visits List */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
          {/* Quick Filters & Search */}
          <div className="p-3 bg-slate-50 dark:bg-slate-800/70 rounded-2xl border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            {/* Quick Filters */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
              <button
                type="button"
                onClick={() => setViewFilter('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  viewFilter === 'all'
                    ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 shadow-xs'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700'
                }`}
              >
                Toutes ({visits.length})
              </button>

              <button
                type="button"
                onClick={() => setViewFilter('urgent')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                  viewFilter === 'urgent'
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'bg-white dark:bg-slate-900 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-slate-800 border border-rose-300 dark:border-rose-700'
                }`}
              >
                <BellRing className="w-3.5 h-3.5" />
                <span>Urgentes ({urgentCount})</span>
              </button>

              <button
                type="button"
                onClick={() => setViewFilter('today')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                  viewFilter === 'today'
                    ? 'bg-amber-500 text-slate-950 shadow-xs'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Aujourd'hui ({todayCount})</span>
              </button>

              <button
                type="button"
                onClick={() => setViewFilter('upcoming')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                  viewFilter === 'upcoming'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>À Venir ({upcomingCount})</span>
              </button>

              <button
                type="button"
                onClick={() => setViewFilter('completed')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                  viewFilter === 'completed'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Effectuées</span>
              </button>
            </div>

            {/* Search & Category Filter */}
            <div className="flex items-center gap-2">
              <div className="relative flex-1 sm:w-48">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Membre, lieu..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-hidden focus:border-amber-500"
                />
              </div>

              <select
                value={selectedTypeFilter}
                onChange={(e) => setSelectedTypeFilter(e.target.value)}
                className="px-2.5 py-1.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-medium text-slate-700 dark:text-slate-200 focus:outline-hidden"
              >
                <option value="all">Tous motifs</option>
                {Object.entries(VISIT_TYPES).map(([k, t]) => (
                  <option key={k} value={k}>{t.label}</option>
                ))}
              </select>
            </div>
          </div>

          {isFormOpen ? (
            /* Visit Edit / Add Form */
            <form onSubmit={handleSaveVisit} className="p-4 sm:p-6 rounded-2xl bg-slate-50 border border-slate-200 space-y-4 animate-in fade-in">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-700 flex items-center justify-center font-bold">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      {editingVisit ? 'Modifier la Visite Pastorale' : 'Planifier une Nouvelle Visite Pastorale'}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Définissez la date, l'horaire, le lieu et le motif de la visite
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsFormOpen(false);
                    setEditingVisit(null);
                  }}
                  className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-500 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Member Selection */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Sélectionner un Membre Enregistré :
                  </label>
                  <select
                    value={selectedMemberId}
                    onChange={(e) => handleMemberSelect(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white font-medium focus:outline-hidden focus:border-amber-500"
                  >
                    <option value="">-- Choisir un membre ou saisie libre ci-dessous --</option>
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.lastName.toUpperCase()} {m.firstName} ({m.cellGroup || m.city || 'Membre'})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Member Name */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nom & Prénom(s) du Membre ou Visiteur * :
                  </label>
                  <input
                    type="text"
                    required
                    value={memberName}
                    onChange={(e) => setMemberName(e.target.value)}
                    placeholder="Ex: Bakayoko Fatou Rebecca"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-hidden focus:border-amber-500"
                  />
                </div>

                {/* Phone */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Numéro de Téléphone :
                  </label>
                  <input
                    type="tel"
                    value={memberPhone}
                    onChange={(e) => setMemberPhone(e.target.value)}
                    placeholder="+225 07 00 00 00 00"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-hidden focus:border-amber-500"
                  />
                </div>

                {/* Location Type */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Lieu de la Visite :
                  </label>
                  <select
                    value={locationType}
                    onChange={(e) => setLocationType(e.target.value as VisitLocationType)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white font-medium focus:outline-hidden focus:border-amber-500"
                  >
                    <option value="domicile">À Domicile</option>
                    <option value="hopital">À l'Hôpital / Clinique</option>
                    <option value="lieu_travail">Au Lieu de Travail / Bureau</option>
                    <option value="eglise">Au Temple / Bureau Pastoral</option>
                    <option value="telephone">Visite & Prière Téléphonique</option>
                    <option value="autre">Autre Lieu</option>
                  </select>
                </div>

                {/* Address */}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Adresse Complète ou Repère Géographique :
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Ex: Yopougon Maroc, carrefour Bel Air, près de la pharmacie"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-hidden focus:border-amber-500"
                  />
                </div>

                {/* Date */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Date de la Visite * :
                  </label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-hidden focus:border-amber-500"
                  />
                </div>

                {/* Time */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Heure du Rendez-vous * :
                  </label>
                  <input
                    type="time"
                    required
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-hidden focus:border-amber-500"
                  />
                </div>

                {/* Motif / Type */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Motif & Type de Visite Pastorale :
                  </label>
                  <select
                    value={visitType}
                    onChange={(e) => setVisitType(e.target.value as VisitType)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white font-medium focus:outline-hidden focus:border-amber-500"
                  >
                    {Object.entries(VISIT_TYPES).map(([k, t]) => (
                      <option key={k} value={k}>{t.label}</option>
                    ))}
                  </select>
                </div>

                {/* Visitor Name */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Responsable de Visite (Pasteur / Diacre) :
                  </label>
                  <input
                    type="text"
                    value={visitorName}
                    onChange={(e) => setVisitorName(e.target.value)}
                    placeholder="Ex: Dr. Emmanuel Kouassi"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-hidden focus:border-amber-500"
                  />
                </div>
              </div>

              {/* Service Communication: Motif d'absence & Décision */}
              <div className="p-3.5 rounded-2xl bg-cyan-50/70 border border-cyan-300 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-cyan-950">
                  <Megaphone className="w-4 h-4 text-cyan-700" />
                  <span>Motif d'Absence Renseigné (Service Communication) & Décision</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Motif d'absence du membre :
                    </label>
                    <select
                      value={absenceReason}
                      onChange={(e) => {
                        const code = e.target.value as AbsenceReasonCode | '';
                        setAbsenceReason(code);
                        if (code) {
                          const def = getAbsenceReasonDef(code);
                          if (def) {
                            setVisitDecision(def.defaultDecision);
                            setVisitType(def.suggestedVisitType);
                            setLocationType(def.suggestedLocationType);
                            setUrgencyLevel(
                              code === 'hospitalisation' || code === 'deuil' || code === 'conflit_malentendu'
                                ? 'critique'
                                : code === 'malade' || code === 'fatigue_decouragement'
                                ? 'haute'
                                : def.urgency === 'moyenne'
                                ? 'moyenne'
                                : 'basse'
                            );
                          }
                        }
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-medium text-slate-900"
                    >
                      <option value="">-- Visite régulière (sans motif d'absence) --</option>
                      {ABSENCE_REASONS.map((r) => (
                        <option key={r.code} value={r.code}>
                          {r.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Décision recommandée :
                    </label>
                    <select
                      value={visitDecision}
                      onChange={(e) => setVisitDecision(e.target.value as AbsenceVisitDecision)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-medium text-slate-900"
                    >
                      {VISIT_DECISIONS.map((d) => (
                        <option key={d.code} value={d.code}>
                          {d.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                {absenceReason && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <input
                      type="text"
                      value={absenceReasonDetail}
                      onChange={(e) => setAbsenceReasonDetail(e.target.value)}
                      placeholder="Précision (ex: hôpital, ville de voyage, situation...)"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-900"
                    />
                    <input
                      type="text"
                      value={communicationReportedBy}
                      onChange={(e) => setCommunicationReportedBy(e.target.value)}
                      placeholder="Renseigné par (Service Communication...)"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-900"
                    />
                  </div>
                )}

                <div className="text-xs">
                  <label className="block font-bold text-slate-700 mb-1">
                    Niveau d'Urgence de la Visite :
                  </label>
                  <select
                    value={urgencyLevel}
                    onChange={(e) => setUrgencyLevel(e.target.value as VisitUrgencyLevel)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold text-slate-900"
                  >
                    <option value="critique">Urgence Critique (Intervention Immédiate / Aujourd'hui)</option>
                    <option value="haute">Urgence Haute (Sous 24h / Demain)</option>
                    <option value="moyenne">Priorité Modérée (Sous 48h)</option>
                    <option value="basse">Suivi Régulier (Selon disponibilité)</option>
                  </select>
                </div>
              </div>



              {/* Status */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Statut de la Visite :
                </label>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(STATUS_CONFIG).map(([k, s]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setStatus(k as VisitStatus)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        status === k
                          ? `${s.bg} ${s.color} ring-2 ring-amber-500/50`
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Notes & Sujets de Prière */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Notes Pastorales Préalables & Sujets de Prière :
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Besoins de la famille, requêtes de prière, antécédents, passages bibliques prévus..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-hidden focus:border-amber-500"
                />
              </div>

              {/* Compte-rendu spirituel après la visite */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Compte-Rendu Après Visite (Si déjà effectuée) :
                </label>
                <textarea
                  rows={2}
                  value={report}
                  onChange={(e) => setReport(e.target.value)}
                  placeholder="Déroulement de la visite, foi manifestée, délivrance, engagements pris..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-hidden focus:border-amber-500"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsFormOpen(false);
                    setEditingVisit(null);
                  }}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-100 transition-colors"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shadow-sm transition-all"
                >
                  {editingVisit ? 'Enregistrer les Modifications' : 'Enregistrer la Visite'}
                </button>
              </div>
            </form>
          ) : (
            /* Visits List View */
            <div className="space-y-3">
              {filteredVisits.length === 0 ? (
                <div className="p-12 text-center rounded-2xl border-2 border-dashed border-slate-200">
                  <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                  <h4 className="text-sm font-bold text-slate-700">Aucune visite pastorale trouvée</h4>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1 mb-4">
                    {searchTerm ? 'Aucune visite ne correspond à votre recherche.' : 'Aucune visite n\'est enregistrée pour ce filtre.'}
                  </p>
                  <button
                    type="button"
                    onClick={handleOpenAdd}
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Planifier une Visite</span>
                  </button>
                </div>
              ) : (
                filteredVisits.map((v) => {
                  const typeDef = VISIT_TYPES[v.visitType] || VISIT_TYPES.autre;
                  const statusDef = STATUS_CONFIG[v.status] || STATUS_CONFIG.planifiee;
                  const reasonDef = v.absenceReason ? getAbsenceReasonDef(v.absenceReason) : null;
                  const decisionDef = v.visitDecision ? getVisitDecisionDef(v.visitDecision) : null;
                  const TypeIcon = typeDef.icon;
                  const isToday = v.date === todayStr;

                  return (
                    <div
                      key={v.id}
                      className={`p-4 rounded-2xl border transition-all ${
                        isToday
                          ? 'bg-amber-50/40 border-amber-300/80 shadow-xs'
                          : 'bg-white border-slate-200 hover:border-slate-300 shadow-xs'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                        {/* Member & Type Info */}
                        <div className="flex items-start gap-3">
                          <div className={`w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0 ${typeDef.bg} ${typeDef.color}`}>
                            <TypeIcon className="w-5 h-5" />
                          </div>

                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="text-sm font-bold text-slate-900">{v.memberName}</h4>
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusDef.bg} ${statusDef.color}`}>
                                {statusDef.label}
                              </span>
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${typeDef.bg} ${typeDef.color}`}>
                                {typeDef.label}
                              </span>
                              {v.urgencyLevel && (
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                                    v.urgencyLevel === 'critique'
                                      ? 'bg-rose-600 text-white'
                                      : v.urgencyLevel === 'haute'
                                      ? 'bg-orange-600 text-white'
                                      : v.urgencyLevel === 'moyenne'
                                      ? 'bg-amber-500 text-slate-950'
                                      : 'bg-sky-600 text-white'
                                  }`}
                                >
                                  {v.urgencyLevel === 'critique'
                                    ? 'Urgence Critique'
                                    : v.urgencyLevel === 'haute'
                                    ? 'Urgence Haute'
                                    : v.urgencyLevel === 'moyenne'
                                    ? 'Priorité Modérée'
                                    : 'Suivi Léger'}
                                </span>
                              )}
                              {v.isAutoScheduled && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-600 text-white inline-flex items-center gap-1">
                                  <Zap className="w-3 h-3" />
                                  Programme Auto
                                </span>
                              )}
                              {reasonDef && (
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${reasonDef.badgeClass}`}>
                                  Absence : {reasonDef.shortLabel}
                                </span>
                              )}
                              {decisionDef && v.visitDecision && (
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${decisionDef.badgeClass}`}>
                                  {decisionDef.shortLabel}
                                </span>
                              )}
                              {isToday && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-slate-950 animate-pulse">
                                  Aujourd'hui
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-4 text-xs text-slate-500 flex-wrap">
                              <span className="flex items-center gap-1 font-semibold text-slate-700">
                                <Calendar className="w-3.5 h-3.5 text-amber-600" />
                                {formatDate(v.date)}
                              </span>
                              <span className="flex items-center gap-1 font-semibold text-slate-700">
                                <Clock className="w-3.5 h-3.5 text-blue-600" />
                                {v.time}
                              </span>
                              {v.memberPhone && (
                                <span className="flex items-center gap-1">
                                  <Phone className="w-3.5 h-3.5 text-emerald-600" />
                                  <a href={`tel:${v.memberPhone}`} className="hover:underline">{v.memberPhone}</a>
                                </span>
                              )}
                              {v.address && (
                                <span className="flex items-center gap-1">
                                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                                  <span className="truncate max-w-xs">{v.address}</span>
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-1.5 self-end sm:self-center">
                          {v.status !== 'effectuee' && (
                            <button
                              type="button"
                              onClick={() => handleMarkAsCompleted(v)}
                              title="Marquer la visite comme effectuée"
                              className="px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Effectuée</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleOpenEdit(v)}
                            title="Modifier"
                            className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>

                          {confirmDeleteVisitId === v.id ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleDelete(v.id)}
                                className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer"
                              >
                                Confirmer
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteVisitId(null)}
                                className="px-2 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 text-[11px] font-semibold cursor-pointer"
                              >
                                Annuler
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteVisitId(v.id)}
                              title="Supprimer"
                              className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Notes / Communication Info / Report preview */}
                      {(v.notes || v.report || v.absenceReasonDetail || v.communicationReportedBy) && (
                        <div className="mt-3 pt-3 border-t border-slate-100 text-xs space-y-1.5">
                          {(v.absenceReasonDetail || v.communicationReportedBy) && (
                            <p className="text-cyan-900 bg-cyan-50/70 px-2.5 py-1.5 rounded-lg border border-cyan-200 flex items-center gap-1.5 flex-wrap">
                              <Megaphone className="w-3.5 h-3.5 text-cyan-700 shrink-0" />
                              <strong>{v.communicationReportedBy || 'Service Communication'} :</strong>
                              <span>{v.absenceReasonDetail || reasonDef?.decisionSummary}</span>
                            </p>
                          )}
                          {v.notes && (
                            <p className="text-slate-600">
                              <strong className="text-slate-800">Sujets de prière & Notes :</strong> {v.notes}
                            </p>
                          )}
                          {v.report && (
                            <p className="text-emerald-800 bg-emerald-50/60 p-2 rounded-lg border border-emerald-100">
                              <strong className="text-emerald-950">Compte-Rendu :</strong> {v.report}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end text-xs text-slate-500 gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-colors cursor-pointer"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};
