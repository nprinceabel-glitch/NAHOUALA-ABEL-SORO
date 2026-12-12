import React, { useState, useRef, useEffect, useMemo } from 'react';
import { HomeCell, Member } from '../types';
import { StorageService } from '../services/storage';
import {
  buildNeighborhoodStats,
  extractMemberNeighborhood,
  formatHomeCellLabel,
  normalizeNeighborhoodKey,
  suggestNewCellName,
} from '../lib/neighborhoods';
import { 
  X, 
  MapPin, 
  UserCheck, 
  Phone, 
  Calendar, 
  Home, 
  Plus, 
  Edit2, 
  Trash2, 
  Search, 
  CheckCircle2, 
  AlertTriangle,
  Users,
  Compass,
  FileSpreadsheet,
  Sparkles,
  ArrowRight
} from 'lucide-react';

interface HomeCellsModalProps {
  isOpen: boolean;
  onClose: () => void;
  members: Member[];
  onCellsUpdated?: () => void;
  onFilterMemberByCell?: (cellLabel: string) => void;
  onAssignMembersToCell?: (memberIds: string[], cellLabel: string) => void;
  initialTab?: 'cells' | 'neighborhoods';
  prefillNeighborhood?: string | null;
}

export const HomeCellsModal: React.FC<HomeCellsModalProps> = ({
  isOpen,
  onClose,
  members,
  onCellsUpdated,
  onFilterMemberByCell,
  onAssignMembersToCell,
  initialTab = 'cells',
  prefillNeighborhood = null,
}) => {
  const [cells, setCells] = useState<HomeCell[]>(() => StorageService.getHomeCells());
  const [activeTab, setActiveTab] = useState<'cells' | 'neighborhoods'>(initialTab);
  const [nucleusThreshold, setNucleusThreshold] = useState<number>(3);
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const formRef = useRef<HTMLDivElement>(null);

  // Form state for creating / editing a cell
  const [editingCell, setEditingCell] = useState<HomeCell | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [confirmDeleteCellId, setConfirmDeleteCellId] = useState<string | null>(null);

  const [formName, setFormName] = useState('');
  const [formNeighborhood, setFormNeighborhood] = useState('');
  const [formLeader, setFormLeader] = useState('');
  const [formLeaderPhone, setFormLeaderPhone] = useState('');
  const [formAssistantLeader, setFormAssistantLeader] = useState('');
  const [formAddress, setFormAddress] = useState('');
  const [formMeetingDay, setFormMeetingDay] = useState('Mercredi 19h00 - 20h30');
  const [formNotes, setFormNotes] = useState('');
  const [formIsActive, setFormIsActive] = useState(true);
  const [syncMembers, setSyncMembers] = useState(true);
  const [attachNeighborhoodMembers, setAttachNeighborhoodMembers] = useState(true);

  const neighborhoodMetrics = useMemo(
    () => buildNeighborhoodStats(members, cells, nucleusThreshold),
    [members, cells, nucleusThreshold]
  );

  const neighborhoodCandidateMembers = useMemo(() => {
    const normFormNb = normalizeNeighborhoodKey(formNeighborhood);
    if (!normFormNb) return [];
    return members.filter((m) => {
      const nb = normalizeNeighborhoodKey(extractMemberNeighborhood(m, cells));
      return nb === normFormNb || nb.includes(normFormNb) || normFormNb.includes(nb);
    });
  }, [members, cells, formNeighborhood]);

  useEffect(() => {
    if (!isOpen) return;
    setCells(StorageService.getHomeCells());
    if (prefillNeighborhood) {
      setActiveTab('cells');
      const currentCells = StorageService.getHomeCells();
      const normNb = normalizeNeighborhoodKey(prefillNeighborhood);
      const localResidents = members.filter((m) => {
        const mNb = normalizeNeighborhoodKey(extractMemberNeighborhood(m, currentCells));
        return mNb === normNb || mNb.includes(normNb) || normNb.includes(mNb);
      });
      const suggestedLeader = [...localResidents].sort((a, b) => {
        const rank = (m: Member) =>
          (m.status === 'ancien' ? 40 : m.status === 'actif' ? 20 : 0) +
          (m.isBaptized ? 10 : 0);
        return rank(b) - rank(a);
      })[0];

      setEditingCell(null);
      setIsCreating(true);
      setFormName(suggestNewCellName(prefillNeighborhood, currentCells));
      setFormNeighborhood(prefillNeighborhood);
      setFormLeader(suggestedLeader ? `${suggestedLeader.firstName} ${suggestedLeader.lastName}` : '');
      setFormLeaderPhone(suggestedLeader?.phone || '');
      setFormAssistantLeader('');
      setFormAddress(suggestedLeader?.address || prefillNeighborhood);
      setFormMeetingDay('Mercredi 19h00 - 20h30');
      setFormNotes(`Cellule créée pour le noyau du quartier ${prefillNeighborhood}`);
      setFormIsActive(true);
      setAttachNeighborhoodMembers(true);
    } else {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab, prefillNeighborhood]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Refresh cells from storage
  const reloadCells = () => {
    const fresh = StorageService.getHomeCells();
    setCells(fresh);
    if (onCellsUpdated) onCellsUpdated();
  };

  const showNotification = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 4000);
  };

  // Helper to count members affiliated with a cell
  const getCellMemberCount = (cell: HomeCell) => {
    const fullLabel = cell.neighborhood ? `${cell.name} - ${cell.neighborhood}` : cell.name;
    return members.filter(
      (m) => m.cellGroup === fullLabel || m.cellGroup.toLowerCase().includes(cell.name.toLowerCase())
    ).length;
  };

  const startCreate = (targetNeighborhood?: string) => {
    setActiveTab('cells');
    setEditingCell(null);
    setIsCreating(true);
    if (targetNeighborhood) {
      const normNb = normalizeNeighborhoodKey(targetNeighborhood);
      const localResidents = members.filter((m) => {
        const mNb = normalizeNeighborhoodKey(extractMemberNeighborhood(m, cells));
        return mNb === normNb || mNb.includes(normNb) || normNb.includes(mNb);
      });
      const suggestedLeader = [...localResidents].sort((a, b) => {
        const rank = (m: Member) =>
          (m.status === 'ancien' ? 40 : m.status === 'actif' ? 20 : 0) +
          (m.isBaptized ? 10 : 0);
        return rank(b) - rank(a);
      })[0];
      setFormName(suggestNewCellName(targetNeighborhood, cells));
      setFormNeighborhood(targetNeighborhood);
      setFormLeader(suggestedLeader ? `${suggestedLeader.firstName} ${suggestedLeader.lastName}` : '');
      setFormLeaderPhone(suggestedLeader?.phone || '');
      setFormAddress(suggestedLeader?.address || targetNeighborhood);
      setFormNotes(`Nouvelle cellule pour le noyau du quartier ${targetNeighborhood}`);
      setAttachNeighborhoodMembers(true);
    } else {
      setFormName('');
      setFormNeighborhood('');
      setFormLeader('');
      setFormLeaderPhone('');
      setFormAddress('');
      setFormNotes('');
      setAttachNeighborhoodMembers(true);
    }
    setFormAssistantLeader('');
    setFormMeetingDay('Mercredi 19h00 - 20h30');
    setFormIsActive(true);
    setSyncMembers(true);
    setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const startEdit = (cell: HomeCell) => {
    setIsCreating(false);
    setEditingCell(cell);
    setFormName(cell.name);
    setFormNeighborhood(cell.neighborhood);
    setFormLeader(cell.leader);
    setFormLeaderPhone(cell.leaderPhone || '');
    setFormAssistantLeader(cell.assistantLeader || '');
    setFormAddress(cell.address || '');
    setFormMeetingDay(cell.meetingDay || 'Mercredi 19h00 - 20h30');
    setFormNotes(cell.notes || '');
    setFormIsActive(cell.isActive !== false);
    setSyncMembers(true);
    setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const cancelForm = () => {
    setEditingCell(null);
    setIsCreating(false);
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formNeighborhood.trim() || !formLeader.trim()) {
      showNotification('error', 'Le nom de la cellule, le quartier et le responsable sont obligatoires.');
      return;
    }

    if (isCreating) {
      const created = StorageService.addHomeCell({
        name: formName.trim(),
        neighborhood: formNeighborhood.trim(),
        leader: formLeader.trim(),
        leaderPhone: formLeaderPhone.trim() || undefined,
        assistantLeader: formAssistantLeader.trim() || undefined,
        address: formAddress.trim() || undefined,
        meetingDay: formMeetingDay.trim() || undefined,
        notes: formNotes.trim() || undefined,
        isActive: formIsActive,
      });
      const newFullLabel = formatHomeCellLabel(created);
      let attachedCount = 0;
      if (attachNeighborhoodMembers && neighborhoodCandidateMembers.length > 0) {
        const candidateIds = neighborhoodCandidateMembers.map((m) => m.id);
        attachedCount = candidateIds.length;
        if (onAssignMembersToCell) {
          onAssignMembersToCell(candidateIds, newFullLabel);
        } else {
          const all = StorageService.getMembers();
          const updatedAll = all.map((m) =>
            candidateIds.includes(m.id) ? { ...m, cellGroup: newFullLabel } : m
          );
          StorageService.saveMembers(updatedAll);
        }
      }
      showNotification(
        'success',
        attachedCount > 0
          ? `Cellule "${newFullLabel}" créée et ${attachedCount} membre(s) du quartier rattaché(s) !`
          : `La cellule "${newFullLabel}" a été créée avec succès.`
      );
    } else if (editingCell) {
      const oldFullName = editingCell.neighborhood 
        ? `${editingCell.name} - ${editingCell.neighborhood}`
        : editingCell.name;

      const updated: HomeCell = {
        ...editingCell,
        name: formName.trim(),
        neighborhood: formNeighborhood.trim(),
        leader: formLeader.trim(),
        leaderPhone: formLeaderPhone.trim() || undefined,
        assistantLeader: formAssistantLeader.trim() || undefined,
        address: formAddress.trim() || undefined,
        meetingDay: formMeetingDay.trim() || undefined,
        notes: formNotes.trim() || undefined,
        isActive: formIsActive,
      };

      StorageService.updateHomeCell(updated, syncMembers ? oldFullName : undefined);
      showNotification('success', `Informations de la cellule "${updated.name}" mises à jour (Quartier: ${updated.neighborhood}, Responsable: ${updated.leader}).`);
    }

    reloadCells();
    cancelForm();
  };

  const handleDeleteCell = (cell: HomeCell) => {
    StorageService.deleteHomeCell(cell.id);
    setConfirmDeleteCellId(null);
    showNotification('success', `Cellule "${cell.name}" supprimée.`);
    reloadCells();
    if (editingCell?.id === cell.id) {
      cancelForm();
    }
  };

  // Filtered cells list
  const filteredCells = cells.filter((c) => {
    const q = search.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.neighborhood.toLowerCase().includes(q) ||
      c.leader.toLowerCase().includes(q) ||
      (c.leaderPhone && c.leaderPhone.toLowerCase().includes(q)) ||
      (c.address && c.address.toLowerCase().includes(q))
    );
  });

  const uniqueNeighborhoods = new Set(cells.map((c) => c.neighborhood)).size;

  return (
    <div 
      className="fixed inset-0 z-[60] flex items-center justify-center p-2 sm:p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto"
      onClick={onClose}
    >
      <div 
        className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in duration-200 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Header */}
        <div className="p-5 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white flex items-center justify-between shrink-0 border-b border-slate-700">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
              <Home className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                Gestion des Cellules de Prière de Maison
                <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/30 text-amber-300 font-semibold border border-amber-400/30">
                  {cells.length} cellules
                </span>
              </h2>
              <p className="text-xs text-slate-300">
                Modifier le quartier, le nom de la cellule, le responsable et les lieux de rassemblement
              </p>
            </div>
          </div>
          <button
            id="close-home-cells-modal-btn"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Feedback Alert */}
        {feedback && (
          <div
            className={`px-5 py-3 text-xs font-semibold flex items-center gap-2 shrink-0 ${
              feedback.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border-b border-emerald-200'
                : 'bg-rose-50 text-rose-800 border-b border-rose-200'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="px-5 pt-3 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={() => setActiveTab('cells')}
            className={`px-4 py-2 rounded-t-xl text-xs font-bold flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'cells'
                ? 'bg-white dark:bg-slate-900 text-amber-700 dark:text-amber-300 border-amber-500'
                : 'text-slate-600 dark:text-slate-300 border-transparent hover:text-slate-900'
            }`}
          >
            <Home className="w-4 h-4" />
            <span>Cellules Existantes ({cells.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('neighborhoods')}
            className={`px-4 py-2 rounded-t-xl text-xs font-bold flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'neighborhoods'
                ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 border-indigo-500'
                : 'text-slate-600 dark:text-slate-300 border-transparent hover:text-slate-900'
            }`}
          >
            <Compass className="w-4 h-4" />
            <span>Quartiers d'Habitation & Noyaux ({neighborhoodMetrics.totalNeighborhoods})</span>
            {(neighborhoodMetrics.uncoveredNucleusCount > 0 || neighborhoodMetrics.membersToReassignCount > 0) && (
              <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-extrabold">
                {neighborhoodMetrics.uncoveredNucleusCount + neighborhoodMetrics.membersToReassignCount}
              </span>
            )}
          </button>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-5">
          
          {/* Top Quick Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
                <Home className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[11px] text-slate-500 font-medium">Cellules de Prière</div>
                <div className="text-lg font-bold text-slate-900">{cells.length} actives</div>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-sky-100 text-sky-800 flex items-center justify-center font-bold">
                <Compass className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[11px] text-slate-500 font-medium">Quartiers Couverts</div>
                <div className="text-lg font-bold text-slate-900">{uniqueNeighborhoods} quartiers</div>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[11px] text-slate-500 font-medium">Fidèles Rattachés</div>
                <div className="text-lg font-bold text-slate-900">
                  {members.filter((m) => m.cellGroup && m.cellGroup.toLowerCase().includes('cellule')).length} membres
                </div>
              </div>
            </div>
          </div>

          {/* Form Box (When Creating or Editing) */}
          {(isCreating || editingCell) && (
            <div ref={formRef} className="bg-amber-50/80 border-2 border-amber-400 rounded-2xl p-5 space-y-4 shadow-md animate-in fade-in duration-150">
              <div className="flex items-center justify-between border-b border-amber-200 pb-3">
                <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
                  {isCreating ? (
                    <>
                      <Plus className="w-4 h-4 text-amber-600" />
                      <span>Ajouter une Nouvelle Cellule de Maison</span>
                    </>
                  ) : (
                    <>
                      <Edit2 className="w-4 h-4 text-amber-600" />
                      <span>Modifier les informations de la cellule : <span className="text-amber-900 underline">{editingCell?.name}</span></span>
                    </>
                  )}
                </div>
                <button
                  type="button"
                  onClick={cancelForm}
                  className="text-xs px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-slate-600 hover:text-slate-900 font-medium cursor-pointer"
                >
                  Fermer
                </button>
              </div>

              <form onSubmit={handleSaveForm} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  
                  {/* Nom de la cellule */}
                  <div>
                    <label className="block font-bold text-slate-800 mb-1">
                      Nom de la Cellule <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Cellule Béthel, Cellule Victoire"
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/50 font-medium text-slate-900"
                    />
                    <p className="text-[10px] text-slate-500 mt-1">Ex: "Cellule Béthel" ou "Cellule Victoire"</p>
                  </div>

                  {/* Quartier */}
                  <div>
                    <label className="block font-bold text-slate-800 mb-1">
                      Quartier / Secteur <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Riviera Palmeraie, Angré, Yopougon"
                      value={formNeighborhood}
                      onChange={(e) => setFormNeighborhood(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/50 font-medium text-slate-900"
                    />
                    <p className="text-[10px] text-slate-500 mt-1">Le quartier où se réunit la cellule</p>
                  </div>

                  {/* Responsable de la cellule */}
                  <div>
                    <label className="block font-bold text-slate-800 mb-1">
                      Responsable de la Cellule <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Ancien Kouamé Jean-Baptiste"
                      value={formLeader}
                      onChange={(e) => setFormLeader(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/50 font-medium text-slate-900"
                    />
                    <p className="text-[10px] text-slate-500 mt-1">Conducteur ou serviteur responsable</p>
                  </div>

                  {/* Téléphone du Responsable */}
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Téléphone du Responsable
                    </label>
                    <input
                      type="tel"
                      placeholder="Ex: +225 07 11 22 33 44"
                      value={formLeaderPhone}
                      onChange={(e) => setFormLeaderPhone(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                    />
                  </div>

                  {/* Co-responsable / Adjoint */}
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Co-responsable ou Hôte d'accueil
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: Mme Kouamé Solange"
                      value={formAssistantLeader}
                      onChange={(e) => setFormAssistantLeader(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                    />
                  </div>

                  {/* Jour & Heure */}
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Jour & Heure de Réunion
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: Mercredi 19h00 - 20h30"
                      value={formMeetingDay}
                      onChange={(e) => setFormMeetingDay(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                    />
                  </div>

                  {/* Adresse précise */}
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-700 mb-1">
                      Lieu de Rassemblement / Adresse Précise
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: Riviera Palmeraie, Villa 24, face Pharmacie Sainte Anne"
                      value={formAddress}
                      onChange={(e) => setFormAddress(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                    />
                  </div>

                  {/* Statut Actif */}
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Statut de la Cellule
                    </label>
                    <select
                      value={formIsActive ? 'active' : 'inactive'}
                      onChange={(e) => setFormIsActive(e.target.value === 'active')}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                    >
                      <option value="active">Active (En activité)</option>
                      <option value="inactive">Inactive / Suspendue</option>
                    </select>
                  </div>

                  {/* Notes pastorales */}
                  <div className="sm:col-span-3">
                    <label className="block font-semibold text-slate-700 mb-1">
                      Notes Pastorales ou Objectifs Spécifiques
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: Cellule d'intercession et d'évangélisation pour le secteur Est"
                      value={formNotes}
                      onChange={(e) => setFormNotes(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                    />
                  </div>
                </div>

                {/* Sélection rapide d'un responsable parmi les habitants du quartier */}
                {isCreating && neighborhoodCandidateMembers.length > 0 && (
                  <div className="p-3 bg-white rounded-xl border border-amber-200 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">
                        Membres résidant dans « {formNeighborhood} » ({neighborhoodCandidateMembers.length})
                      </span>
                      <select
                        value=""
                        onChange={(e) => {
                          const selected = neighborhoodCandidateMembers.find((m) => m.id === e.target.value);
                          if (selected) {
                            setFormLeader(`${selected.firstName} ${selected.lastName}`);
                            if (selected.phone) setFormLeaderPhone(selected.phone);
                            if (selected.address && !formAddress) setFormAddress(selected.address);
                          }
                        }}
                        className="px-2.5 py-1 rounded-lg border border-amber-300 bg-amber-50/70 text-[11px] font-semibold text-amber-950"
                      >
                        <option value="">-- Choisir un responsable parmi eux --</option>
                        {neighborhoodCandidateMembers.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.firstName} {m.lastName} ({m.status}{m.isBaptized ? ', baptisé' : ''})
                          </option>
                        ))}
                      </select>
                    </div>
                    <label className="flex items-center gap-2 cursor-pointer pt-1 border-t border-slate-100">
                      <input
                        type="checkbox"
                        checked={attachNeighborhoodMembers}
                        onChange={(e) => setAttachNeighborhoodMembers(e.target.checked)}
                        className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500"
                      />
                      <span className="font-semibold text-slate-700 text-[11px]">
                        Rattacher automatiquement les {neighborhoodCandidateMembers.length} membre(s) de ce quartier à cette nouvelle cellule
                      </span>
                    </label>
                  </div>
                )}

                {/* Option sync members when editing */}
                {editingCell && (
                  <div className="p-3 bg-white rounded-xl border border-amber-200 flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-900 block">
                        Mise à jour automatique des fidèles rattachés
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Si le nom ou le quartier change, synchroniser les {getCellMemberCount(editingCell)} fidèles enregistrés dans cette cellule.
                      </span>
                    </div>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={syncMembers}
                        onChange={(e) => setSyncMembers(e.target.checked)}
                        className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500"
                      />
                      <span className="font-semibold text-slate-700">Synchroniser</span>
                    </label>
                  </div>
                )}

                {/* Form Buttons */}
                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={cancelForm}
                    className="px-4 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 font-semibold cursor-pointer"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold shadow-xs cursor-pointer"
                  >
                    {isCreating ? 'Enregistrer la Nouvelle Cellule' : 'Sauvegarder les Modifications'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {activeTab === 'cells' ? (
            <>
              {/* Search Bar & Add Button */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="relative w-full sm:w-80">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Rechercher par nom, quartier ou responsable..."
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                  />
                </div>

                {!isCreating && !editingCell && (
                  <button
                    id="create-home-cell-btn"
                    onClick={() => startCreate()}
                    className="w-full sm:w-auto px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer"
                  >
                    <Plus className="w-4 h-4 stroke-[2.5]" />
                    <span>Nouvelle Cellule de Maison</span>
                  </button>
                )}
              </div>

              {/* Cells List / Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredCells.map((cell) => {
                  const count = getCellMemberCount(cell);
                  const fullLabel = cell.neighborhood ? `${cell.name} - ${cell.neighborhood}` : cell.name;
                  const isBeingEdited = editingCell?.id === cell.id;

                  return (
                    <div
                      key={cell.id}
                      className={`bg-white rounded-2xl border p-4.5 transition-all shadow-xs space-y-3 flex flex-col justify-between ${
                        isBeingEdited 
                          ? 'border-amber-400 ring-2 ring-amber-400/30' 
                          : 'border-slate-200 hover:border-amber-300'
                      }`}
                    >
                      <div>
                        {/* Top Row: Cell Name & Status Badge */}
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                                <Home className="w-4 h-4 text-amber-600 shrink-0" />
                                <span>{cell.name}</span>
                              </h3>
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                                {cell.neighborhood}
                              </span>
                              {!cell.isActive && (
                                <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 text-slate-500">
                                  Inactive
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              Identifiant d'affiliation : <span className="font-mono text-slate-700 font-semibold">{fullLabel}</span>
                            </p>
                          </div>

                          {/* Action buttons */}
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => startEdit(cell)}
                              title="Modifier les informations de cette cellule"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-amber-700 hover:bg-amber-50 transition-colors cursor-pointer"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            {confirmDeleteCellId === cell.id ? (
                              <div className="flex items-center gap-1 bg-rose-50 border border-rose-200 rounded-lg px-1.5 py-0.5">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteCell(cell)}
                                  className="text-[11px] font-bold text-rose-700 hover:underline cursor-pointer"
                                >
                                  Supprimer{count > 0 ? ` (${count})` : ''}
                                </button>
                                <span className="text-slate-300">|</span>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteCellId(null)}
                                  className="text-[11px] font-semibold text-slate-600 hover:underline cursor-pointer"
                                >
                                  Annuler
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteCellId(cell.id)}
                                title="Supprimer cette cellule"
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Details Box */}
                        <div className="mt-3 bg-slate-50 rounded-xl p-3 space-y-2 text-xs border border-slate-100">
                          
                          {/* Responsable */}
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 text-slate-700">
                              <UserCheck className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                              <span className="text-[11px] text-slate-500">Responsable :</span>
                              <span className="font-semibold text-slate-900">{cell.leader}</span>
                            </div>
                            {cell.leaderPhone && (
                              <a
                                href={`tel:${cell.leaderPhone}`}
                                className="flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200"
                                title="Appeler le responsable"
                              >
                                <Phone className="w-3 h-3" />
                                <span>{cell.leaderPhone}</span>
                              </a>
                            )}
                          </div>

                          {/* Co-responsable */}
                          {cell.assistantLeader && (
                            <div className="flex items-center gap-1.5 text-[11px] text-slate-600">
                              <span className="text-slate-400">Co-responsable / Hôte :</span>
                              <span className="font-medium text-slate-800">{cell.assistantLeader}</span>
                            </div>
                          )}

                          {/* Quartier & Lieu */}
                          <div className="flex items-start gap-1.5 text-[11px] text-slate-600">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                            <div>
                              <span className="font-semibold text-slate-800">Quartier : {cell.neighborhood}</span>
                              {cell.address && <span className="text-slate-500"> • {cell.address}</span>}
                            </div>
                          </div>

                          {/* Jour de réunion */}
                          {cell.meetingDay && (
                            <div className="flex items-center gap-1.5 text-[11px] text-slate-600">
                              <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span className="text-slate-500">Réunion :</span>
                              <span className="font-medium text-slate-700">{cell.meetingDay}</span>
                            </div>
                          )}

                          {/* Notes */}
                          {cell.notes && (
                            <div className="text-[11px] text-slate-500 italic pt-1 border-t border-slate-200/60">
                              "{cell.notes}"
                            </div>
                          )}
                        </div>

                        {/* Quick Edit Action Bar */}
                        <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                          <button
                            onClick={() => startEdit(cell)}
                            className="w-full py-1.5 px-3 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                            title="Modifier le nom, le quartier ou le responsable de cette cellule"
                          >
                            <Edit2 className="w-3.5 h-3.5 text-amber-700" />
                            <span>Modifier (Quartier, Nom, Responsable)</span>
                          </button>
                        </div>
                      </div>

                      {/* Bottom Footer: Member count & quick filter */}
                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-slate-400" />
                          <span className="font-bold text-slate-800">{count}</span>
                          <span className="text-slate-500 text-[11px]">membres rattachés</span>
                        </div>

                        {onFilterMemberByCell && count > 0 && (
                          <button
                            onClick={() => {
                              onFilterMemberByCell(fullLabel);
                              onClose();
                            }}
                            className="text-[11px] font-semibold text-amber-700 hover:text-amber-800 hover:underline cursor-pointer"
                          >
                            Voir les fidèles →
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}

                {filteredCells.length === 0 && (
                  <div className="col-span-2 text-center py-10 bg-slate-50 rounded-2xl border border-slate-200 p-6">
                    <Home className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                    <p className="text-slate-700 font-semibold text-sm">Aucune cellule trouvée</p>
                    <p className="text-slate-500 text-xs mt-1">
                      Essayez de modifier votre recherche ou ajoutez une nouvelle cellule de prière de maison.
                    </p>
                    <button
                      onClick={() => startCreate()}
                      className="mt-4 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Ajouter une Cellule</span>
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            /* Tab 2: Quartiers d'Habitation & Noyaux */
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-indigo-50/70 border border-indigo-200 rounded-xl p-3.5 text-xs">
                <div>
                  <div className="font-bold text-indigo-950 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-indigo-600" />
                    <span>Détection des Noyaux & Répartition Géographique</span>
                  </div>
                  <p className="text-[11px] text-indigo-800 mt-0.5">
                    Visualisez les membres par quartier d'habitation, réaffectez ceux rattachés ailleurs et créez de nouvelles cellules là où un noyau existe.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold text-indigo-900">Seuil noyau :</span>
                  <select
                    value={nucleusThreshold}
                    onChange={(e) => setNucleusThreshold(Number(e.target.value))}
                    className="px-2.5 py-1 rounded-lg border border-indigo-300 bg-white text-xs font-bold text-indigo-950"
                  >
                    <option value={2}>2 membres et +</option>
                    <option value={3}>3 membres et +</option>
                    <option value={5}>5 membres et +</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {neighborhoodMetrics.groups
                  .filter((g) => g.coverageStatus !== 'unknown')
                  .map((group) => {
                    const primaryCell = group.matchingCells[0];
                    const isNucleus = group.coverageStatus === 'nucleus_ready';
                    const needsDispatch = group.coverageStatus === 'covered_needs_dispatch';
                    const noCell = group.matchingCells.length === 0;

                    return (
                      <div
                        key={group.normalizedKey}
                        className={`rounded-2xl border p-4 space-y-3 bg-white ${
                          isNucleus
                            ? 'border-amber-400 ring-1 ring-amber-300/60'
                            : needsDispatch
                            ? 'border-indigo-300'
                            : 'border-slate-200'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                              <MapPin className="w-4 h-4 text-amber-600 shrink-0" />
                              <span>{group.neighborhood}</span>
                            </h4>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              {group.cities.join(', ') || 'Ville non précisée'} •{' '}
                              <strong className="text-slate-800">{group.memberCount} membre(s)</strong> ({group.baptizedCount} baptisé(s))
                            </p>
                          </div>

                          {isNucleus && (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300 shrink-0">
                              Noyau prêt !
                            </span>
                          )}
                          {group.coverageStatus === 'emerging_zone' && (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200 shrink-0">
                              Zone sans cellule
                            </span>
                          )}
                          {needsDispatch && (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-200 shrink-0">
                              {group.misalignedMembers.length} à orienter
                            </span>
                          )}
                          {group.coverageStatus === 'covered_aligned' && (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 shrink-0">
                              Couvert
                            </span>
                          )}
                        </div>

                        {primaryCell ? (
                          <div className="text-[11px] px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center justify-between gap-2">
                            <span>
                              Cellule locale : <strong>{formatHomeCellLabel(primaryCell)}</strong>
                            </span>
                            <span className="text-emerald-700 font-medium">{primaryCell.leader}</span>
                          </div>
                        ) : (
                          <div className="text-[11px] px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900">
                            Aucune cellule active dans ce quartier.
                          </div>
                        )}

                        <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
                          {group.members.map((m) => {
                            const aligned = group.alignedMembers.some((am) => am.id === m.id);
                            return (
                              <div
                                key={m.id}
                                className="flex items-center justify-between gap-2 text-[11px] py-1 px-2 rounded-lg bg-slate-50 border border-slate-100"
                              >
                                <span className="font-semibold text-slate-800 truncate">
                                  {m.firstName} {m.lastName}
                                </span>
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-medium truncate max-w-[165px] ${
                                    noCell
                                      ? 'bg-slate-200/70 text-slate-700'
                                      : aligned
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : 'bg-amber-100 text-amber-900'
                                  }`}
                                >
                                  {m.cellGroup || 'Aucune'}
                                </span>
                              </div>
                            );
                          })}
                        </div>

                        <div className="pt-1 flex items-center justify-end gap-2">
                          {primaryCell && group.misalignedMembers.length > 0 && onAssignMembersToCell && (
                            <button
                              type="button"
                              onClick={() => {
                                onAssignMembersToCell(
                                  group.misalignedMembers.map((m) => m.id),
                                  formatHomeCellLabel(primaryCell)
                                );
                                showNotification(
                                  'success',
                                  `${group.misalignedMembers.length} membre(s) de ${group.neighborhood} affecté(s) à ${formatHomeCellLabel(primaryCell)}.`
                                );
                              }}
                              className="w-full py-1.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <ArrowRight className="w-3.5 h-3.5" />
                              <span>
                                Affecter {group.misalignedMembers.length} membre(s) vers {primaryCell.name}
                              </span>
                            </button>
                          )}

                          {noCell && (
                            <button
                              type="button"
                              onClick={() => startCreate(group.neighborhood)}
                              className="w-full py-1.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Créer une cellule à {group.neighborhood}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs shrink-0">
          <div className="text-slate-500 flex items-center gap-1">
            <span>Ces informations sont automatiquement synchronisées dans les fiches membres et les formulaires d'inscription.</span>
          </div>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold cursor-pointer"
          >
            Fermer
          </button>
        </div>

      </div>
    </div>
  );
};
