import React, { useState, useEffect } from 'react';
import { TrainingProgram, TrainingModule, ChurchConfig } from '../types';
import { X, GraduationCap, Plus, Trash2, Save, AlertCircle } from 'lucide-react';

interface AddProgramModalProps {
  onClose: () => void;
  onSave: (programData: Omit<TrainingProgram, 'id' | 'code'> & { code?: string }, existingId?: string) => void;
  programToEdit?: TrainingProgram | null;
  existingPrograms?: TrainingProgram[];
  config?: ChurchConfig;
}

const CATEGORIES: TrainingProgram['category'][] = [
  'Fondements de la Foi',
  'Délivrance & Guérison',
  'Discipulat',
  'Leadership & Ministère',
  'Ouvriers de l\'Église',
];

const LEVELS: TrainingProgram['level'][] = [
  'Niveau 1 - Débutant',
  'Niveau 2 - Intermédiaire',
  'Niveau 3 - Avancé',
  'Serviteurs',
];

export const AddProgramModal: React.FC<AddProgramModalProps> = ({
  onClose,
  onSave,
  programToEdit,
  existingPrograms = [],
  config,
}) => {
  const isEditing = Boolean(programToEdit);

  const [code, setCode] = useState(programToEdit?.code || '');
  const [title, setTitle] = useState(programToEdit?.title || '');
  const [category, setCategory] = useState<TrainingProgram['category']>(
    programToEdit?.category || 'Fondements de la Foi'
  );
  const [level, setLevel] = useState<TrainingProgram['level']>(
    programToEdit?.level || 'Niveau 1 - Débutant'
  );
  const [description, setDescription] = useState(programToEdit?.description || '');
  const [instructorName, setInstructorName] = useState(
    programToEdit?.instructorName || `Collège Pastoral ${config?.acronym || 'MIDF'}`
  );
  const [startDate, setStartDate] = useState(
    programToEdit?.startDate || new Date().toISOString().split('T')[0]
  );
  const [endDate, setEndDate] = useState(programToEdit?.endDate || '');
  const [schedule, setSchedule] = useState(programToEdit?.schedule || 'Chaque Samedi : 09h00 - 12h00');
  const [location, setLocation] = useState(programToEdit?.location || 'Salle de Formation Béthel');
  const [maxCapacity, setMaxCapacity] = useState<number>(programToEdit?.maxCapacity || 30);
  const [status, setStatus] = useState<TrainingProgram['status']>(programToEdit?.status || 'planifié');

  // Dynamic modules
  const [modules, setModules] = useState<Array<{ id?: string; title: string; durationHours: number; description: string }>>(() => {
    if (programToEdit?.modules && programToEdit.modules.length > 0) {
      return programToEdit.modules.map((m) => ({
        id: m.id,
        title: m.title,
        durationHours: m.durationHours,
        description: m.description,
      }));
    }
    return [
      { title: 'Introduction & Fondements Théologiques', durationHours: 4, description: 'Bases bibliques et mise en pratique.' },
      { title: 'Application Pratique & Travaux Dirigés', durationHours: 4, description: 'Exercices et études de cas réels.' },
    ];
  });

  const [error, setError] = useState('');

  useEffect(() => {
    setCode(programToEdit?.code || '');
    setTitle(programToEdit?.title || '');
    setError('');
  }, [programToEdit]);

  const handleAddModule = () => {
    setModules([
      ...modules,
      {
        title: `Module ${modules.length + 1}`,
        durationHours: 4,
        description: 'Description du cours...',
      },
    ]);
  };

  const handleRemoveModule = (index: number) => {
    if (modules.length <= 1) return;
    setModules(modules.filter((_, i) => i !== index));
  };

  const handleModuleChange = (index: number, field: string, value: any) => {
    const updated = [...modules];
    updated[index] = { ...updated[index], [field]: value };
    setModules(updated);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!title.trim()) {
      setError('Veuillez renseigner le titre du programme de formation.');
      return;
    }

    const normalizedCode = code.trim().toUpperCase().replace(/\s+/g, '-');
    if (isEditing && !normalizedCode) {
      setError('Veuillez renseigner un code valide pour cette formation (ex : GES-DELIV-101).');
      return;
    }

    if (normalizedCode) {
      const duplicate = existingPrograms.find(
        (p) =>
          p.id !== programToEdit?.id &&
          (p.code || '').trim().toUpperCase() === normalizedCode
      );
      if (duplicate) {
        setError(`Le code « ${normalizedCode} » est déjà utilisé par la formation « ${duplicate.title} ».`);
        return;
      }
    }

    const formattedModules: TrainingModule[] = modules.map((m, idx) => {
      // Retain existing module lessons and files if editing
      const existingMod = programToEdit?.modules?.find((old) => old.id === m.id);
      return {
        id: m.id || `mod-${Date.now()}-${idx}`,
        title: m.title.trim() || `Module ${idx + 1}`,
        durationHours: Number(m.durationHours) || 4,
        description: m.description.trim(),
        order: idx + 1,
        lessons: existingMod?.lessons,
        readingText: existingMod?.readingText,
      };
    });

    const payload: Omit<TrainingProgram, 'id' | 'code'> & { code?: string } = {
      code: normalizedCode || undefined,
      title: title.trim(),
      category,
      level,
      description: description.trim() || `Programme d'édification et de formation biblique ${config?.acronym || 'MIDF'}.`,
      instructorName: instructorName.trim(),
      startDate,
      endDate: endDate || startDate,
      schedule,
      location,
      maxCapacity: Number(maxCapacity) || 30,
      status,
      modules: formattedModules,
      enrollments: programToEdit?.enrollments || [],
      documents: programToEdit?.documents || [],
    };

    onSave(payload, programToEdit?.id);
    onClose();
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 my-auto"
      >
        {/* Header */}
        <div className="bg-slate-900 text-white p-4 sm:p-5 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/30 text-amber-400 flex items-center justify-center">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold font-serif">
                {isEditing ? 'Modifier la Formation' : 'Créer un Programme de Formation'}
              </h2>
              <p className="text-xs text-slate-400">
                Institut Biblique & Discipulat {config?.churchName || 'MIDF'} ({config?.acronym || 'MIDF'})
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="m-4 sm:m-5 mb-0 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2 shrink-0">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 text-xs overflow-y-auto flex-1 min-h-0">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Code de la Formation {isEditing && <span className="text-rose-500">*</span>}
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Ex: GES-DELIV-101"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 dark:bg-slate-800 font-mono font-bold uppercase focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
              />
              <p className="text-[10px] text-slate-400 mt-1">
                {isEditing
                  ? 'Renommez librement le code (ex : GES-DELIV-101)'
                  : 'Optionnel (auto-généré si laissé vide)'}
              </p>
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Intitulé de la Formation <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: École de la Délivrance & Restauration Familiale"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 dark:bg-slate-800 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Catégorie</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Niveau Requis</label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as any)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
              >
                {LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Enseignant / Pasteur Référant</label>
              <input
                type="text"
                value={instructorName}
                onChange={(e) => setInstructorName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Statut Initial</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
              >
                <option value="planifié">Planifié (Inscriptions ouvertes)</option>
                <option value="en_cours">En cours d'enseignement</option>
                <option value="terminé">Terminé / Archivé</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Date de Démarrage</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Date de Clôture Prévisionnelle</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Horaires & Fréquence</label>
              <input
                type="text"
                value={schedule}
                onChange={(e) => setSchedule(e.target.value)}
                placeholder="Ex: Samedis 09h00 - 12h00"
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Lieu de Formation</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Ex: Salle Béthel / En ligne"
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Description & Objectifs Spirituels</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Objectifs du cursus, transformation attendue chez l'apprenant..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300"
            />
          </div>

          {/* Dynamic Modules Section */}
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900">
                Modules / Séances du Programme ({modules.length})
              </span>
              <button
                type="button"
                onClick={handleAddModule}
                className="px-2.5 py-1 rounded bg-amber-100 text-amber-900 hover:bg-amber-200 font-semibold text-[11px] flex items-center gap-1"
              >
                <Plus className="w-3 h-3" /> Ajouter un Module
              </button>
            </div>

            <div className="space-y-2">
              {modules.map((m, idx) => (
                <div key={idx} className="p-2.5 bg-white rounded-lg border border-slate-200 flex items-start gap-2">
                  <span className="w-6 h-6 rounded bg-slate-100 text-slate-600 flex items-center justify-center font-bold text-[11px] shrink-0">
                    {idx + 1}
                  </span>
                  <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={m.title}
                      onChange={(e) => handleModuleChange(idx, 'title', e.target.value)}
                      placeholder="Titre du module"
                      className="px-2 py-1 border rounded text-xs sm:col-span-2"
                    />
                    <input
                      type="number"
                      min={1}
                      value={m.durationHours}
                      onChange={(e) => handleModuleChange(idx, 'durationHours', Number(e.target.value))}
                      placeholder="Heures"
                      className="px-2 py-1 border rounded text-xs"
                    />
                  </div>
                  {modules.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveModule(idx)}
                      className="p-1 text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Buttons */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold transition-all shadow-md flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              <span>Enregistrer le Programme</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
