import React, { useState, useEffect } from 'react';
import { ChurchEvent, EventCategory, EventRecurrence } from '../types';
import { X, Calendar, Clock, MapPin, User, BookOpen, Radio, Save, AlertCircle, Sparkles, StickyNote } from 'lucide-react';

interface AddEditEventModalProps {
  isOpen: boolean;
  eventToEdit?: ChurchEvent | null;
  onClose: () => void;
  onSave: (eventData: Omit<ChurchEvent, 'id'>, id?: string) => void;
}

const EVENT_CATEGORIES: EventCategory[] = [
  'Culte Dominical',
  'Prière & Délivrance',
  'Veillée de Prière',
  'Étude Biblique & Enseignement',
  'Réunion de Cellule',
  'Jeunesse (Impact)',
  'Département des Femmes',
  'Département des Hommes',
  'Séminaire & Conférence',
  'Baptême & Fête Chrétienne',
  'Autre Culte',
];

const DAYS_OF_WEEK: Array<NonNullable<ChurchEvent['dayOfWeek']>> = [
  'Dimanche',
  'Lundi',
  'Mardi',
  'Mercredi',
  'Jeudi',
  'Vendredi',
  'Samedi',
];

export const AddEditEventModal: React.FC<AddEditEventModalProps> = ({
  isOpen,
  eventToEdit,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<EventCategory>('Culte Dominical');
  const [recurrence, setRecurrence] = useState<EventRecurrence>('hebdomadaire');
  const [dayOfWeek, setDayOfWeek] = useState<ChurchEvent['dayOfWeek']>('Dimanche');
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('12:00');
  const [location, setLocation] = useState('Temple Central Béthel');
  const [preacherOrHost, setPreacherOrHost] = useState('Pasteur Dr. Emmanuel Kouassi');
  const [theme, setTheme] = useState('');
  const [biblePassage, setBiblePassage] = useState('');
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [targetAudience, setTargetAudience] = useState<ChurchEvent['targetAudience']>('Tous');
  const [isOnlineStreamed, setIsOnlineStreamed] = useState(true);
  const [streamUrl, setStreamUrl] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (eventToEdit) {
      setTitle(eventToEdit.title);
      setCategory(eventToEdit.category);
      setRecurrence(eventToEdit.recurrence);
      setDayOfWeek(eventToEdit.dayOfWeek || 'Dimanche');
      setDate(eventToEdit.date || '');
      setStartTime(eventToEdit.startTime);
      setEndTime(eventToEdit.endTime);
      setLocation(eventToEdit.location);
      setPreacherOrHost(eventToEdit.preacherOrHost);
      setTheme(eventToEdit.theme || '');
      setBiblePassage(eventToEdit.biblePassage || '');
      setDescription(eventToEdit.description);
      setNotes(eventToEdit.notes || '');
      setTargetAudience(eventToEdit.targetAudience);
      setIsOnlineStreamed(eventToEdit.isOnlineStreamed);
      setStreamUrl(eventToEdit.streamUrl || '');
      setIsActive(eventToEdit.isActive);
    } else {
      // Default reset
      setTitle('');
      setCategory('Culte Dominical');
      setRecurrence('hebdomadaire');
      setDayOfWeek('Dimanche');
      setDate('');
      setStartTime('08:30');
      setEndTime('11:30');
      setLocation('Temple Central Béthel, Riviera Palmeraie');
      setPreacherOrHost('Pasteur Dr. Emmanuel Kouassi');
      setTheme('');
      setBiblePassage('');
      setDescription('');
      setNotes('');
      setTargetAudience('Tous');
      setIsOnlineStreamed(true);
      setStreamUrl('https://facebook.com/midf.eglise');
      setIsActive(true);
    }
    setError('');
  }, [eventToEdit, isOpen]);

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Veuillez renseigner l\'intitulé du culte ou de l\'événement.');
      return;
    }
    if (!startTime || !endTime) {
      setError('Veuillez indiquer les horaires de début et de fin.');
      return;
    }
    if (recurrence === 'ponctuel' && !date) {
      setError('Pour un événement ponctuel ou date précise, veuillez renseigner la date.');
      return;
    }

    onSave(
      {
        title: title.trim(),
        category,
        recurrence,
        dayOfWeek: recurrence === 'ponctuel' ? undefined : dayOfWeek,
        date: date || undefined,
        startTime,
        endTime,
        location: location.trim() || 'Temple Central GES-E-PRO',
        preacherOrHost: preacherOrHost.trim() || 'Ministère Pastoral GES-E-PRO',
        theme: theme.trim() || undefined,
        biblePassage: biblePassage.trim() || undefined,
        description: description.trim() || 'Rassemblement saint du peuple de Dieu pour la gloire de Jésus-Christ.',
        notes: notes.trim() || undefined,
        cultNotes: eventToEdit?.cultNotes,
        targetAudience,
        isOnlineStreamed,
        streamUrl: isOnlineStreamed ? streamUrl.trim() : undefined,
        isActive,
      },
      eventToEdit?.id
    );
  };

  return (
    <div 
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      <div 
        className="relative bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-slate-900 px-6 py-4 text-white flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-base text-white font-serif">
                {eventToEdit ? 'Modifier le Culte / Événement' : 'Programmer un Nouveau Culte ou Événement'}
              </h2>
              <p className="text-xs text-slate-400">
                Agenda de la semaine, veillées de prière et grands rendez-vous spirituels GES-E-PRO
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1 min-h-0 text-xs">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
              <span>{error}</span>
            </div>
          )}

          {/* Intitulé de l'événement */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Nom du Culte / Événement *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Culte Dominical de Louange & Sainte Cène, Prière de Délivrance du Mercredi..."
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/40 text-slate-900"
            />
          </div>

          {/* Catégorie & Récurrence */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Catégorie Ecclésiale *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as EventCategory)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/40"
              >
                {EVENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Fréquence / Récurrence *
              </label>
              <select
                value={recurrence}
                onChange={(e) => setRecurrence(e.target.value as EventRecurrence)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/40"
              >
                <option value="hebdomadaire">Hebdomadaire (Chaque semaine)</option>
                <option value="mensuel">Mensuel (Une fois par mois)</option>
                <option value="ponctuel">Ponctuel (Date spécifique)</option>
                <option value="quotidien">Quotidien (Tous les jours)</option>
              </select>
            </div>
          </div>

          {/* Jour de la semaine vs Date ponctuelle */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            {recurrence !== 'ponctuel' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Jour Fixe de la Semaine
                </label>
                <select
                  value={dayOfWeek}
                  onChange={(e) => setDayOfWeek(e.target.value as ChurchEvent['dayOfWeek'])}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/40 font-medium"
                >
                  {DAYS_OF_WEEK.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {recurrence === 'ponctuel' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Date Précise *
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/40 font-medium"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Heure Début *
              </label>
              <div className="relative">
                <Clock className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full pl-8 pr-2 py-2 text-xs rounded-lg border border-slate-200 bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/40 font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Heure Fin *
              </label>
              <div className="relative">
                <Clock className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="time"
                  required
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full pl-8 pr-2 py-2 text-xs rounded-lg border border-slate-200 bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/40 font-mono"
                />
              </div>
            </div>
          </div>

          {/* Lieu & Orateur / Pasteur */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Lieu du Culte / Sanctuaire
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Temple Béthel, Salle Haute, Zoom..."
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/40"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Orateur / Modérateur / Conduite
              </label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={preacherOrHost}
                  onChange={(e) => setPreacherOrHost(e.target.value)}
                  placeholder="Ex: Pasteur Dr. Emmanuel Kouassi"
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/40"
                />
              </div>
            </div>
          </div>

          {/* Thème spirituel & Passage biblique */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Thème Spirituel / Message du Jour
              </label>
              <div className="relative">
                <Sparkles className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-amber-500" />
                <input
                  type="text"
                  value={theme}
                  onChange={(e) => setTheme(e.target.value)}
                  placeholder="Ex: La puissance du sang de l'agneau"
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/40 italic"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Passage Biblique Clé
              </label>
              <div className="relative">
                <BookOpen className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={biblePassage}
                  onChange={(e) => setBiblePassage(e.target.value)}
                  placeholder="Ex: Psaumes 91:1-2 ou Ésaïe 61:1"
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/40 font-serif"
                />
              </div>
            </div>
          </div>

          {/* Description / Déroulement */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Description & Déroulement
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Louange, adoration, ministère de délivrance, Sainte Cène, accueil des nouvelles âmes..."
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/40 text-slate-800"
            />
          </div>

          {/* Notes du culte */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1 flex items-center gap-1.5">
              <StickyNote className="w-3.5 h-3.5 text-amber-500" />
              <span>Notes du culte (consignes, points de prière, observations)</span>
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ajoutez ici des notes de préparation, annonces spéciales, points d'intercession ou observations de culte..."
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/40 text-slate-800"
            />
          </div>

          {/* Public Cible & Diffusion en direct */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Public Invité
              </label>
              <select
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value as ChurchEvent['targetAudience'])}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/40"
              >
                <option value="Tous">Tous les Fidèles & Nouveaux Venus</option>
                <option value="Jeunes">Jeunesse (Impact)</option>
                <option value="Femmes">Femmes Vertueuses</option>
                <option value="Hommes">Hommes de Valeur</option>
                <option value="Serviteurs">Serviteurs & Ouvriers</option>
                <option value="Enfants">École du Dimanche (Enfants)</option>
              </select>
            </div>

            <div className="flex flex-col justify-end space-y-2">
              <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={isOnlineStreamed}
                  onChange={(e) => setIsOnlineStreamed(e.target.checked)}
                  className="rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                />
                <span className="flex items-center gap-1.5">
                  <Radio className="w-3.5 h-3.5 text-rose-500" />
                  Diffusé en direct (Facebook Live / YouTube / Zoom)
                </span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                />
                <span>Actif dans l'agenda paroissial</span>
              </label>
            </div>
          </div>

          {/* Lien de streaming si activé */}
          {isOnlineStreamed && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Lien de la retransmission vidéo en direct
              </label>
              <input
                type="url"
                value={streamUrl}
                onChange={(e) => setStreamUrl(e.target.value)}
                placeholder="https://facebook.com/midf.eglise/live ou https://youtube.com/..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/40 font-mono"
              />
            </div>
          )}

          {/* Buttons Footer */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-medium text-xs transition-colors cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-sm transition-all cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{eventToEdit ? 'Enregistrer les Modifications' : 'Programmer ce Culte'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
