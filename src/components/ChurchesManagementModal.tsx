import React, { useState, useEffect } from 'react';
import { ChurchBranch, Member } from '../types';
import { StorageService } from '../services/storage';
import { 
  X, 
  Building, 
  MapPin, 
  UserCheck, 
  Phone, 
  Mail, 
  Plus, 
  Edit2, 
  Trash2, 
  CheckCircle2, 
  AlertTriangle,
  Users,
  Check,
  Search,
  Download
} from 'lucide-react';

interface ChurchesManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  members: Member[];
  onBranchesUpdated?: () => void;
  activeBranchId?: string;
  onSelectActiveBranch?: (branchId: string) => void;
}

export const ChurchesManagementModal: React.FC<ChurchesManagementModalProps> = ({
  isOpen,
  onClose,
  members,
  onBranchesUpdated,
  activeBranchId,
  onSelectActiveBranch,
}) => {
  const [branches, setBranches] = useState<ChurchBranch[]>(() => StorageService.getBranches());
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Form state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<ChurchBranch | null>(null);

  const [formName, setFormName] = useState('');
  const [formCity, setFormCity] = useState('');
  const [formRegion, setFormRegion] = useState('');
  const [formPastorName, setFormPastorName] = useState('');
  const [formPastorPhone, setFormPastorPhone] = useState('');
  const [formPastorEmail, setFormPastorEmail] = useState('');
  const [formAddress, setFormAddress] = useState('');
  const [formMemberEstimate, setFormMemberEstimate] = useState<number>(0);
  const [formIsActive, setFormIsActive] = useState(true);
  const [formNotes, setFormNotes] = useState('');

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

  const showNotification = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 3500);
  };

  const reloadBranches = () => {
    const updated = StorageService.getBranches();
    setBranches(updated);
    if (onBranchesUpdated) onBranchesUpdated();
  };

  const getRealMemberCount = (branchId: string) => {
    return members.filter((m) => m.churchId === branchId).length;
  };

  const startCreate = () => {
    setEditingBranch(null);
    setFormName('');
    setFormCity('Abidjan');
    setFormRegion('District d\'Abidjan & Lagunes');
    setFormPastorName('');
    setFormPastorPhone('');
    setFormPastorEmail('');
    setFormAddress('');
    setFormMemberEstimate(0);
    setFormIsActive(true);
    setFormNotes('');
    setIsFormOpen(true);
  };

  const startEdit = (branch: ChurchBranch) => {
    setEditingBranch(branch);
    setFormName(branch.name);
    setFormCity(branch.city);
    setFormRegion(branch.region);
    setFormPastorName(branch.pastorName);
    setFormPastorPhone(branch.pastorPhone || '');
    setFormPastorEmail(branch.pastorEmail || '');
    setFormAddress(branch.address || '');
    setFormMemberEstimate(branch.memberCountEstimate || 0);
    setFormIsActive(branch.isActive);
    setFormNotes(branch.notes || '');
    setIsFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formCity.trim() || !formPastorName.trim()) {
      showNotification('error', 'Veuillez renseigner le nom de l\'église, la ville et le pasteur référent.');
      return;
    }

    if (editingBranch) {
      const updated: ChurchBranch = {
        ...editingBranch,
        name: formName.trim(),
        city: formCity.trim(),
        region: formRegion.trim(),
        pastorName: formPastorName.trim(),
        pastorPhone: formPastorPhone.trim() || undefined,
        pastorEmail: formPastorEmail.trim() || undefined,
        address: formAddress.trim() || undefined,
        memberCountEstimate: Number(formMemberEstimate) || 0,
        isActive: formIsActive,
        notes: formNotes.trim() || undefined,
      };
      StorageService.updateBranch(updated.id, updated);
      showNotification('success', `L'antenne « ${updated.name} » a été modifiée avec succès.`);
    } else {
      const newBranch: ChurchBranch = {
        id: `branch-${Date.now()}`,
        name: formName.trim(),
        city: formCity.trim(),
        region: formRegion.trim(),
        pastorName: formPastorName.trim(),
        pastorPhone: formPastorPhone.trim() || undefined,
        pastorEmail: formPastorEmail.trim() || undefined,
        address: formAddress.trim() || undefined,
        memberCountEstimate: Number(formMemberEstimate) || 0,
        isActive: formIsActive,
        notes: formNotes.trim() || undefined,
      };
      StorageService.addBranch(newBranch);
      showNotification('success', `Nouvelle église « ${newBranch.name} » enregistrée dans la mission.`);
    }

    reloadBranches();
    setIsFormOpen(false);
  };

  const handleDelete = (branch: ChurchBranch) => {
    if (branches.length <= 1) {
      showNotification('error', 'Impossible de supprimer la seule église active.');
      return;
    }
    const affiliated = getRealMemberCount(branch.id);
    const confirmMsg = affiliated > 0 
      ? `Attention : ${affiliated} membre(s) sont rattachés à cette antenne. Voulez-vous vraiment supprimer « ${branch.name} » ?`
      : `Voulez-vous supprimer l'antenne « ${branch.name} » ?`;

    if (confirm(confirmMsg)) {
      StorageService.deleteBranch(branch.id);
      showNotification('success', `L'église « ${branch.name} » a été retirée.`);
      reloadBranches();
    }
  };

  const handleExportBranchesJson = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(branches, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `eglises_ges_epro_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showNotification('success', 'Fichier JSON des églises exporté.');
  };

  const filtered = branches.filter((b) => 
    b.name.toLowerCase().includes(search.toLowerCase()) ||
    b.city.toLowerCase().includes(search.toLowerCase()) ||
    b.region.toLowerCase().includes(search.toLowerCase()) ||
    b.pastorName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div 
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      <div 
        className="relative bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Header */}
        <div className="bg-slate-900 text-white p-5 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/30 text-amber-400 flex items-center justify-center">
              <Building className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold font-serif">Gestion Multi-Églises & Antennes</h2>
              <p className="text-xs text-slate-400">Créer, modifier, superviser et filtrer les différentes assemblées de la mission</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Feedback Alert */}
        {feedback && (
          <div className={`m-5 mb-0 p-3 rounded-xl text-xs flex items-center gap-2 shrink-0 ${
            feedback.type === 'success' 
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' 
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}>
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        <div className="p-4 sm:p-6 space-y-6 overflow-y-auto text-xs flex-1 min-h-0">
          {/* Action bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher une église, ville, région ou pasteur..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-amber-500/50"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportBranchesJson}
                className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Exporter les églises au format JSON"
              >
                <Download className="w-4 h-4 text-indigo-600" />
                <span>Exporter JSON</span>
              </button>

              <button
                type="button"
                onClick={startCreate}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-all shadow-sm cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                <span>Nouvelle Église</span>
              </button>
            </div>
          </div>

          {/* Create / Edit Form Drawer */}
          {isFormOpen && (
            <form onSubmit={handleSave} className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200/80 space-y-3 animate-in fade-in">
              <div className="flex items-center justify-between border-b border-amber-200 pb-2">
                <h3 className="font-bold text-amber-950 text-xs flex items-center gap-2">
                  <Building className="w-4 h-4 text-amber-600" />
                  <span>{editingBranch ? 'Modifier l\'Église / Antenne' : 'Enregistrer une Nouvelle Église'}</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">
                    Nom Officiel de l'Assemblée <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="Ex: Siège Central - Temple Béthel ou Antenne Yopougon"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:ring-2 focus:ring-amber-500/50"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Ville / Commune <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formCity}
                    onChange={(e) => setFormCity(e.target.value)}
                    placeholder="Ex: Abidjan (Riviera)"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:ring-2 focus:ring-amber-500/50"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Région / District Ecclésiastique <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formRegion}
                    onChange={(e) => setFormRegion(e.target.value)}
                    placeholder="Ex: District d'Abidjan & Lagunes ou Région du Gbêkê"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:ring-2 focus:ring-amber-500/50"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Pasteur Responsable / Dirigeant <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formPastorName}
                    onChange={(e) => setFormPastorName(e.target.value)}
                    placeholder="Ex: Pasteur Kouassi Emmanuel"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:ring-2 focus:ring-amber-500/50"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Téléphone Direct du Pasteur</label>
                  <input
                    type="tel"
                    value={formPastorPhone}
                    onChange={(e) => setFormPastorPhone(e.target.value)}
                    placeholder="+225 07 00 00 00 00"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:ring-2 focus:ring-amber-500/50"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Email du Pasteur / Antenne</label>
                  <input
                    type="email"
                    value={formPastorEmail}
                    onChange={(e) => setFormPastorEmail(e.target.value)}
                    placeholder="pasteur@egliseges.org"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:ring-2 focus:ring-amber-500/50"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Estimation Membres Récurrents</label>
                  <input
                    type="number"
                    min="0"
                    value={formMemberEstimate}
                    onChange={(e) => setFormMemberEstimate(parseInt(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:ring-2 focus:ring-amber-500/50"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Adresse Géographique Précise</label>
                  <input
                    type="text"
                    value={formAddress}
                    onChange={(e) => setFormAddress(e.target.value)}
                    placeholder="Ex: Boulevard de la Foi, Carrefour principal, face grande pharmacie"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:ring-2 focus:ring-amber-500/50"
                  />
                </div>

                <div className="sm:col-span-2 flex items-center justify-between pt-1">
                  <label className="flex items-center gap-2 font-semibold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formIsActive}
                      onChange={(e) => setFormIsActive(e.target.checked)}
                      className="rounded text-amber-600 focus:ring-amber-500"
                    />
                    <span>Antenne active & opérationnelle</span>
                  </label>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsFormOpen(false)}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 font-semibold text-xs hover:bg-slate-50 cursor-pointer"
                    >
                      Annuler
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-colors cursor-pointer"
                    >
                      {editingBranch ? 'Enregistrer Modifications' : 'Créer l\'Église'}
                    </button>
                  </div>
                </div>
              </div>
            </form>
          )}

          {/* List of Churches */}
          <div className="space-y-3">
            <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wider flex items-center justify-between">
              <span>Églises Enregistrées ({branches.length})</span>
              <span className="text-[11px] text-slate-500 font-normal">
                {branches.reduce((acc, b) => acc + (getRealMemberCount(b.id) || b.memberCountEstimate || 0), 0)} fidèles dans le réseau
              </span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filtered.map((branch) => {
                const realCount = getRealMemberCount(branch.id);
                const isCurrentActive = activeBranchId === branch.id;

                return (
                  <div
                    key={branch.id}
                    className={`p-4 rounded-2xl border transition-all ${
                      isCurrentActive
                        ? 'border-amber-500 bg-amber-50/50 ring-1 ring-amber-500/50'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-bold text-slate-900 text-sm">{branch.name}</h4>
                          {branch.isActive ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                              Active
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600">
                              Inactive
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 text-slate-500 text-[11px]">
                          <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          <span>{branch.city} • {branch.region}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEdit(branch)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-amber-50 transition-colors"
                          title="Modifier l'église"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(branch)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          title="Supprimer l'église"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 pt-3 border-t border-slate-100 grid grid-cols-2 gap-2 text-[11px]">
                      <div>
                        <span className="text-slate-400 block text-[10px]">Pasteur Dirigeant</span>
                        <div className="font-semibold text-slate-800 flex items-center gap-1 truncate">
                          <UserCheck className="w-3 h-3 text-slate-400 shrink-0" />
                          <span className="truncate">{branch.pastorName}</span>
                        </div>
                        {branch.pastorPhone && (
                          <div className="text-slate-500 text-[10px] flex items-center gap-1 mt-0.5">
                            <Phone className="w-2.5 h-2.5 text-emerald-600" />
                            <span>{branch.pastorPhone}</span>
                          </div>
                        )}
                      </div>

                      <div>
                        <span className="text-slate-400 block text-[10px]">Fidèles Inscrits</span>
                        <div className="font-semibold text-slate-800 flex items-center gap-1">
                          <Users className="w-3 h-3 text-blue-600 shrink-0" />
                          <span>{realCount} fiches ({branch.memberCountEstimate || 0} estimé)</span>
                        </div>
                      </div>
                    </div>

                    {branch.address && (
                      <div className="mt-2 text-[10px] text-slate-500 bg-slate-50 p-1.5 rounded-lg truncate">
                        📍 {branch.address}
                      </div>
                    )}

                    {onSelectActiveBranch && (
                      <div className="mt-3 pt-2 flex justify-end">
                        <button
                          type="button"
                          onClick={() => onSelectActiveBranch(branch.id)}
                          className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all ${
                            isCurrentActive
                              ? 'bg-amber-600 text-white shadow-xs'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          {isCurrentActive ? (
                            <>
                              <Check className="w-3 h-3" />
                              <span>Assemblée Active</span>
                            </>
                          ) : (
                            <span>Filtrer sur cette église</span>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-slate-50 px-6 py-3 border-t border-slate-200 flex items-center justify-between text-xs">
          <span className="text-slate-500 italic text-[11px]">
            GES-E-PRO — Réseau Ecclésial & Multi-Églises
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-semibold transition-colors cursor-pointer"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};
