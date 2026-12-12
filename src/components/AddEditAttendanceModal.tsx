import React, { useState, useEffect } from 'react';
import { ServiceAttendance, ChurchEvent, EventCategory } from '../types';
import { X, Users, Calendar, Save, Sparkles, UserCheck } from 'lucide-react';

interface AddEditAttendanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (attendanceData: Omit<ServiceAttendance, 'id'>, id?: string) => void;
  attendanceToEdit?: ServiceAttendance | null;
  events: ChurchEvent[];
  defaultDate?: string;
  defaultEventTitle?: string;
}

export const AddEditAttendanceModal: React.FC<AddEditAttendanceModalProps> = ({
  isOpen,
  onClose,
  onSave,
  attendanceToEdit,
  events,
  defaultDate,
  defaultEventTitle,
}) => {
  const [formData, setFormData] = useState({
    eventId: attendanceToEdit?.eventId || '',
    serviceTitle: attendanceToEdit?.serviceTitle || defaultEventTitle || 'Grand Culte Dominical de Célébration',
    category: (attendanceToEdit?.category || 'Culte Dominical') as EventCategory | 'Autre Culte',
    date: attendanceToEdit?.date || defaultDate || new Date().toISOString().split('T')[0],
    dayOfWeek: attendanceToEdit?.dayOfWeek || 'Dimanche',
    menCount: attendanceToEdit?.menCount ?? 0,
    womenCount: attendanceToEdit?.womenCount ?? 0,
    youthCount: attendanceToEdit?.youthCount ?? 0,
    childrenCount: attendanceToEdit?.childrenCount ?? 0,
    visitorsCount: attendanceToEdit?.visitorsCount ?? 0,
    conversionsCount: attendanceToEdit?.conversionsCount ?? 0,
    officiant: attendanceToEdit?.officiant || 'Dr. Emmanuel Kouassi',
    notes: attendanceToEdit?.notes || '',
    recordedBy: attendanceToEdit?.recordedBy || 'Service Protocole & Accueil',
  });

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

  const totalCalculated =
    Number(formData.menCount || 0) +
    Number(formData.womenCount || 0) +
    Number(formData.youthCount || 0) +
    Number(formData.childrenCount || 0);

  const handleSelectPredefinedEvent = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedId = e.target.value;
    if (!selectedId) return;
    const ev = events.find((item) => item.id === selectedId);
    if (ev) {
      setFormData((prev) => ({
        ...prev,
        eventId: ev.id,
        serviceTitle: ev.title,
        category: ev.category,
        dayOfWeek: ev.dayOfWeek || 'Dimanche',
        officiant: ev.preacherOrHost || prev.officiant,
      }));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(
      {
        eventId: formData.eventId || undefined,
        serviceTitle: formData.serviceTitle.trim() || 'Culte de la Semaine',
        category: formData.category,
        date: formData.date,
        dayOfWeek: formData.dayOfWeek,
        menCount: Number(formData.menCount) || 0,
        womenCount: Number(formData.womenCount) || 0,
        youthCount: Number(formData.youthCount) || 0,
        childrenCount: Number(formData.childrenCount) || 0,
        visitorsCount: Number(formData.visitorsCount) || 0,
        conversionsCount: Number(formData.conversionsCount) || 0,
        totalAttendance: totalCalculated,
        officiant: formData.officiant.trim(),
        notes: formData.notes.trim(),
        recordedBy: formData.recordedBy.trim(),
      },
      attendanceToEdit ? attendanceToEdit.id : undefined
    );
    onClose();
  };

  return (
    <div 
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div 
        className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl max-w-xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-auto animate-in fade-in zoom-in-95"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-slate-900 text-white px-5 sm:px-6 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">
                {attendanceToEdit ? "Modifier l'effectif du culte" : "Saisir l'effectif d'un culte / réunion"}
              </h2>
              <p className="text-xs text-slate-400">
                Protocole, dénombrement de l'assemblée & conversions
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1 min-h-0">
          {/* Pick from existing events */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Rattacher à un Culte de la liste (Optionnel)
            </label>
            <select
              value={formData.eventId}
              onChange={handleSelectPredefinedEvent}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 bg-white"
            >
              <option value="">-- Choisir un culte / événement --</option>
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.dayOfWeek ? `${ev.dayOfWeek} : ` : ''}{ev.title} ({ev.category})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Intitulé du Culte *
              </label>
              <input
                type="text"
                required
                value={formData.serviceTitle}
                onChange={(e) => setFormData({ ...formData, serviceTitle: e.target.value })}
                placeholder="Ex: Culte Dominical de Louange & Sainte Cène"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Catégorie de Culte
              </label>
              <select
                value={formData.category}
                onChange={(e) =>
                  setFormData({ ...formData, category: e.target.value as EventCategory })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 bg-white"
              >
                <option value="Culte Dominical">Culte Dominical</option>
                <option value="Prière & Délivrance">Prière & Délivrance</option>
                <option value="Veillée de Prière">Veillée de Prière</option>
                <option value="Étude Biblique & Enseignement">Étude Biblique & Enseignement</option>
                <option value="Réunion de Cellule">Réunion de Cellule</option>
                <option value="Jeunesse (Impact)">Jeunesse (Impact)</option>
                <option value="Département des Femmes">Département des Femmes</option>
                <option value="Département des Hommes">Département des Hommes</option>
                <option value="Séminaire & Conférence">Séminaire & Conférence</option>
                <option value="Baptême & Fête Chrétienne">Baptême & Fête Chrétienne</option>
                <option value="Autre Culte">Autre Culte</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Date de tenue *
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="date"
                  required
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Prédicateur / Hôte
              </label>
              <input
                type="text"
                value={formData.officiant}
                onChange={(e) => setFormData({ ...formData, officiant: e.target.value })}
                placeholder="Ex: Dr. Emmanuel Kouassi"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          {/* Dénombrement Card */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3 border-b border-slate-200 pb-2">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-amber-600" />
                Dénombrement par catégorie
              </h3>
              <span className="text-xs font-bold text-amber-700 bg-amber-100 border border-amber-300/60 px-2.5 py-0.5 rounded-full">
                Total : {totalCalculated} présents
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Hommes
                </label>
                <input
                  type="number"
                  min="0"
                  value={formData.menCount}
                  onChange={(e) =>
                    setFormData({ ...formData, menCount: Math.max(0, parseInt(e.target.value) || 0) })
                  }
                  className="w-full px-2.5 py-1.5 text-sm font-semibold border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 bg-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Femmes
                </label>
                <input
                  type="number"
                  min="0"
                  value={formData.womenCount}
                  onChange={(e) =>
                    setFormData({ ...formData, womenCount: Math.max(0, parseInt(e.target.value) || 0) })
                  }
                  className="w-full px-2.5 py-1.5 text-sm font-semibold border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 bg-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Jeunes
                </label>
                <input
                  type="number"
                  min="0"
                  value={formData.youthCount}
                  onChange={(e) =>
                    setFormData({ ...formData, youthCount: Math.max(0, parseInt(e.target.value) || 0) })
                  }
                  className="w-full px-2.5 py-1.5 text-sm font-semibold border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 bg-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Enfants (ECODIM)
                </label>
                <input
                  type="number"
                  min="0"
                  value={formData.childrenCount}
                  onChange={(e) =>
                    setFormData({ ...formData, childrenCount: Math.max(0, parseInt(e.target.value) || 0) })
                  }
                  className="w-full px-2.5 py-1.5 text-sm font-semibold border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 bg-white"
                />
              </div>
            </div>

            {/* Special Impact: Visitors and Conversions */}
            <div className="mt-4 pt-3 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-emerald-50/70 border border-emerald-200 rounded-lg p-2.5">
                <label className="block text-xs font-semibold text-emerald-900 mb-1 flex items-center gap-1">
                  <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                  Nouveaux Venus / Visiteurs
                </label>
                <input
                  type="number"
                  min="0"
                  value={formData.visitorsCount}
                  onChange={(e) =>
                    setFormData({ ...formData, visitorsCount: Math.max(0, parseInt(e.target.value) || 0) })
                  }
                  placeholder="0"
                  className="w-full px-2.5 py-1 text-sm font-bold text-emerald-800 border border-emerald-300 rounded-md focus:ring-2 focus:ring-emerald-500 bg-white"
                />
                <span className="text-[10px] text-emerald-700 block mt-1">
                  Visiteurs accueillis pour la 1ère fois
                </span>
              </div>

              <div className="bg-amber-50/70 border border-amber-200 rounded-lg p-2.5">
                <label className="block text-xs font-semibold text-amber-900 mb-1 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                  Âmes Gagnées / Décisions pour Christ
                </label>
                <input
                  type="number"
                  min="0"
                  value={formData.conversionsCount}
                  onChange={(e) =>
                    setFormData({ ...formData, conversionsCount: Math.max(0, parseInt(e.target.value) || 0) })
                  }
                  placeholder="0"
                  className="w-full px-2.5 py-1 text-sm font-bold text-amber-800 border border-amber-300 rounded-md focus:ring-2 focus:ring-amber-500 bg-white"
                />
                <span className="text-[10px] text-amber-700 block mt-1">
                  Conversions et réconciliations à l'appel pastoral
                </span>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Remarques Pastorales / Témoignages
            </label>
            <textarea
              rows={2}
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Ex: Manifestation de l'onction, guérisons constatées, bonne mobilisation du département accueil..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Dénombrement Enregistré par
            </label>
            <input
              type="text"
              value={formData.recordedBy}
              onChange={(e) => setFormData({ ...formData, recordedBy: e.target.value })}
              placeholder="Service Protocole / Diaconat"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500"
            />
          </div>

          {/* Action Buttons */}
          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="flex items-center gap-2 px-5 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-sm rounded-lg shadow-sm transition-colors"
            >
              <Save className="w-4 h-4" />
              <span>Enregistrer l'Effectif</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
