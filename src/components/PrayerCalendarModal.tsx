import React, { useState, useEffect } from 'react';
import { 
  X, 
  Flame, 
  Bell, 
  Clock, 
  Calendar, 
  Plus, 
  Check, 
  Volume2, 
  Trash2, 
  Heart, 
  Sparkles, 
  BookOpen, 
  Share2, 
  Send,
  AlertCircle,
  Play,
  CalendarDays,
  ListTodo,
  CheckCircle2,
  Edit2,
  Save,
  Square,
  Radio,
  BellOff,
} from 'lucide-react';
import { PrayerReminderTime, PrayerSession, PrayerTopic, ChurchConfig, Member } from '../types';
import { PrayerService } from '../services/prayerService';
import { FileStorageService } from '../services/fileStorageService';

interface PrayerCalendarModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: ChurchConfig;
  members?: Member[];
  onOpenStorageFolder?: () => void;
}

export const PrayerCalendarModal: React.FC<PrayerCalendarModalProps> = ({
  isOpen,
  onClose,
  config,
  members = [],
  onOpenStorageFolder,
}) => {
  const [activeTab, setActiveTab] = useState<'reminders' | 'calendar' | 'topics'>('reminders');
  const [reminders, setReminders] = useState<PrayerReminderTime[]>(() => PrayerService.getReminders());
  const [sessions, setSessions] = useState<PrayerSession[]>(() => PrayerService.getSessions());
  const [topics, setTopics] = useState<PrayerTopic[]>(() => PrayerService.getTopics());

  // Form states
  const [showAddReminder, setShowAddReminder] = useState(false);
  const [newReminderName, setNewReminderName] = useState('');
  const [newReminderTime, setNewReminderTime] = useState('06:00');
  const [newReminderScripture, setNewReminderScripture] = useState('');
  const [newReminderDesc, setNewReminderDesc] = useState('');
  const [newReminderTopics, setNewReminderTopics] = useState<string[]>([]);
  const [newTopicInputForReminder, setNewTopicInputForReminder] = useState('');

  // Edit Reminder state
  const [editingReminder, setEditingReminder] = useState<PrayerReminderTime | null>(null);
  const [editReminderName, setEditReminderName] = useState('');
  const [editReminderTime, setEditReminderTime] = useState('06:00');
  const [editReminderScripture, setEditReminderScripture] = useState('');
  const [editReminderDesc, setEditReminderDesc] = useState('');
  const [editReminderTopics, setEditReminderTopics] = useState<string[]>([]);
  const [editTopicInput, setEditTopicInput] = useState('');

  const [showAddSession, setShowAddSession] = useState(false);
  const [newSessionTitle, setNewSessionTitle] = useState('');
  const [newSessionDate, setNewSessionDate] = useState(new Date().toISOString().slice(0, 10));
  const [newSessionStart, setNewSessionStart] = useState('05:00');
  const [newSessionEnd, setNewSessionEnd] = useState('06:30');
  const [newSessionWatch, setNewSessionWatch] = useState<'matin' | 'midi' | 'soir' | 'nuit' | 'special'>('matin');
  const [newSessionMod, setNewSessionMod] = useState('');

  const [showAddTopic, setShowAddTopic] = useState(false);
  const [editingTopic, setEditingTopic] = useState<PrayerTopic | null>(null);
  const [newTopicTitle, setNewTopicTitle] = useState('');
  const [newTopicCategory, setNewTopicCategory] = useState<PrayerTopic['category']>('malades');
  const [newTopicDesc, setNewTopicDesc] = useState('');
  const [newTopicVerse, setNewTopicVerse] = useState('');
  const [newTopicLeader, setNewTopicLeader] = useState('');
  const [newTopicUrgent, setNewTopicUrgent] = useState(false);

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const handleUpdate = () => {
      setReminders(PrayerService.getReminders());
      setSessions(PrayerService.getSessions());
      setTopics(PrayerService.getTopics());
    };

    window.addEventListener('ges-prayer-reminders-updated', handleUpdate);
    window.addEventListener('ges-prayer-sessions-updated', handleUpdate);
    window.addEventListener('ges-prayer-topics-updated', handleUpdate);

    return () => {
      window.removeEventListener('ges-prayer-reminders-updated', handleUpdate);
      window.removeEventListener('ges-prayer-sessions-updated', handleUpdate);
      window.removeEventListener('ges-prayer-topics-updated', handleUpdate);
    };
  }, []);

  if (!isOpen) return null;

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleToggleReminder = (id: string) => {
    PrayerService.toggleReminder(id);
    setReminders(PrayerService.getReminders());
    showToast('Statut du temps de prière mis à jour.');
  };

  const handleStartEditReminder = (rem: PrayerReminderTime) => {
    setEditingReminder(rem);
    setEditReminderName(rem.name);
    setEditReminderTime(rem.time);
    setEditReminderScripture(rem.scriptureReference || '');
    setEditReminderDesc(rem.description || '');
    setEditReminderTopics(rem.prayerTopics || []);
    setEditTopicInput('');
    setShowAddReminder(false);
  };

  const handleSaveEditReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReminder || !editReminderName.trim() || !editReminderTime) return;

    const updated: PrayerReminderTime = {
      ...editingReminder,
      name: editReminderName.trim(),
      time: editReminderTime,
      scriptureReference: editReminderScripture.trim() || undefined,
      description: editReminderDesc.trim() || undefined,
      prayerTopics: editReminderTopics,
    };

    PrayerService.saveReminder(updated);
    setReminders(PrayerService.getReminders());
    setEditingReminder(null);
    showToast(`Heure de prière « ${updated.name} » mise à jour avec succès.`);
  };

  const handleAddTopicToEdit = () => {
    if (!editTopicInput.trim()) return;
    setEditReminderTopics((prev) => [...prev, editTopicInput.trim()]);
    setEditTopicInput('');
  };

  const handleRemoveTopicFromEdit = (index: number) => {
    setEditReminderTopics((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleAddTopicToNew = () => {
    if (!newTopicInputForReminder.trim()) return;
    setNewReminderTopics((prev) => [...prev, newTopicInputForReminder.trim()]);
    setNewTopicInputForReminder('');
  };

  const handleRemoveTopicFromNew = (index: number) => {
    setNewReminderTopics((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleCreateReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReminderName.trim() || !newReminderTime) return;

    PrayerService.saveReminder({
      id: `rem-${Date.now()}`,
      name: newReminderName.trim(),
      time: newReminderTime,
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
      isActive: true,
      scriptureReference: newReminderScripture.trim() || undefined,
      description: newReminderDesc.trim() || undefined,
      prayerTopics: newReminderTopics,
    });

    setReminders(PrayerService.getReminders());
    setShowAddReminder(false);
    setNewReminderName('');
    setNewReminderScripture('');
    setNewReminderDesc('');
    setNewReminderTopics([]);
    setNewTopicInputForReminder('');
    showToast('Nouvelle heure de prière enregistrée au calendrier.');
  };

  const handleDeleteReminder = (id: string) => {
    if (confirm('Supprimer cette heure de prière ?')) {
      PrayerService.deleteReminder(id);
      setReminders(PrayerService.getReminders());
      showToast('Heure de prière supprimée.');
    }
  };

  const handleCreateSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSessionTitle.trim()) return;

    PrayerService.addSession({
      title: newSessionTitle.trim(),
      date: newSessionDate,
      startTime: newSessionStart,
      endTime: newSessionEnd,
      watchType: newSessionWatch,
      topics: [],
      moderator: newSessionMod.trim() || 'Comité d\'Intercession',
    });

    setSessions(PrayerService.getSessions());
    setShowAddSession(false);
    setNewSessionTitle('');
    showToast('Séance de prière planifiée au calendrier.');
  };

  const handleCreateTopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTopicTitle.trim()) return;

    PrayerService.addTopic({
      title: newTopicTitle.trim(),
      category: newTopicCategory,
      description: newTopicDesc.trim(),
      bibleVerse: newTopicVerse.trim() || undefined,
      leaderMemberName: newTopicLeader.trim() || undefined,
      isUrgent: newTopicUrgent,
      isAnswered: false,
    });

    setTopics(PrayerService.getTopics());
    setShowAddTopic(false);
    setNewTopicTitle('');
    setNewTopicDesc('');
    setNewTopicVerse('');
    showToast('Sujet d\'intercession ajouté au mur de prière.');
  };

  const handleExportPrayerReport = () => {
    const lines = [
      `CALENDRIER & HEURES DE PRIÈRE - ${config.churchName.toUpperCase()}`,
      `Date du rapport : ${new Date().toLocaleDateString('fr-FR')}`,
      `\n--- HEURES DE PRIÈRE PROGRAMMÉES ---`,
      ...reminders.map((r) => `• [${r.time}] ${r.name} - ${r.scriptureReference || ''} (${r.isActive ? 'ACTIF' : 'INACTIF'})`),
      `\n--- SUJETS D'INTERCESSION ---`,
      ...topics.map((t) => `• [${t.category.toUpperCase()}] ${t.title} : ${t.description} (Verset: ${t.bibleVerse || 'N/A'})`),
    ];

    const content = lines.join('\n');
    FileStorageService.downloadAndArchive({
      fileName: `Calendrier_Priere_${config.churchName.replace(/\s+/g, '_')}.txt`,
      content,
      mimeType: 'text/plain;charset=utf-8',
      format: 'word',
      recordCount: reminders.length + topics.length,
      description: `Calendrier officiel et sujets de prière pour ${config.churchName}`,
    });

    showToast('Calendrier de prière exporté et enregistré dans la Boîte de Stockage.');
  };

  const handleSaveEditTopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTopic || !editingTopic.title.trim()) return;
    PrayerService.updateTopic(editingTopic);
    setTopics(PrayerService.getTopics());
    setEditingTopic(null);
    showToast('Sujet de prière mis à jour avec succès.');
  };

  return (
    <>
      <div 
        className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 animate-in fade-in"
        onClick={onClose}
      >
        <div 
          className="relative bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-4xl overflow-hidden my-auto flex flex-col max-h-[92vh]"
          onClick={(e) => e.stopPropagation()}
        >
        {/* Header */}
        <div className="bg-gradient-to-r from-amber-600 via-orange-600 to-amber-700 text-white p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 shrink-0 shadow-md">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-white/15 border border-white/30 text-amber-100 flex items-center justify-center shadow-inner shrink-0">
              <Flame className="w-5 h-5 sm:w-6 sm:h-6 text-amber-200 animate-pulse" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-black font-serif">Heures & Calendrier de Prière</h2>
                <span className="bg-white/20 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                  {config.churchName}
                </span>
              </div>
              <p className="text-xs text-amber-100/90">
                Horaires sacrés, calendrier des veilles et mur d'intercession spirituelle
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportPrayerReport}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-xs font-bold text-white transition-all cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Exporter Fiche</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/20 transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Toast */}
        {toastMessage && (
          <div className="bg-emerald-600 text-white text-xs px-4 py-2 font-semibold text-center flex items-center justify-center gap-2 animate-in slide-in-from-top duration-200 shrink-0">
            <Check className="w-4 h-4" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* Tabs */}
        <div className="flex items-center gap-2 px-4 sm:px-6 pt-3 bg-slate-100 border-b border-slate-200 shrink-0 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('reminders')}
            className={`px-4 py-2.5 rounded-t-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === 'reminders'
                ? 'bg-white text-orange-950 border-t-2 border-x border-slate-200 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
          >
            <Bell className="w-4 h-4 text-orange-600" />
            <span>Rappels & Horaires Sonores ({reminders.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('calendar')}
            className={`px-4 py-2.5 rounded-t-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === 'calendar'
                ? 'bg-white text-orange-950 border-t-2 border-x border-slate-200 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
          >
            <CalendarDays className="w-4 h-4 text-amber-600" />
            <span>Calendrier des Veilles ({sessions.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('topics')}
            className={`px-4 py-2.5 rounded-t-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === 'topics'
                ? 'bg-white text-orange-950 border-t-2 border-x border-slate-200 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
          >
            <BookOpen className="w-4 h-4 text-indigo-600" />
            <span>Sujets d'Intercession ({topics.length})</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-6 flex-1 min-h-0 text-xs">
          
          {/* TAB 1: RAPPELS & HEURES DE PRIERE */}
          {activeTab === 'reminders' && (
            <div className="space-y-4">
              <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-orange-500 text-white flex items-center justify-center shrink-0">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">
                      Horaires Sacrés & Veilles de Prière
                    </h3>
                    <p className="text-[11.5px] text-slate-600 mt-0.5">
                      Consultez et organisez les temps d'intercession, méditation biblique et communion fraternelle de l'église.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingReminder(null);
                      setShowAddReminder(!showAddReminder);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold flex items-center gap-1.5 shadow-xs cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{showAddReminder ? 'Fermer' : 'Ajouter une Heure'}</span>
                  </button>
                </div>
              </div>

              {/* Form Edit Reminder */}
              {editingReminder && (
                <form onSubmit={handleSaveEditReminder} className="p-4 rounded-2xl bg-amber-50/80 border-2 border-orange-400 space-y-4 animate-in fade-in">
                  <div className="flex items-center justify-between border-b border-orange-200 pb-2">
                    <h4 className="font-bold text-orange-950 flex items-center gap-2 text-sm">
                      <Edit2 className="w-4 h-4 text-orange-600" />
                      Modifier l'Heure de Prière & Ses Sujets
                    </h4>
                    <span className="text-[11px] font-mono font-bold bg-orange-200 text-orange-900 px-2 py-0.5 rounded-full">
                      {editReminderTime}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Nom du temps de prière *</label>
                      <input
                        type="text"
                        required
                        placeholder="Ex: Rosée du Matin & Autel de Prière"
                        value={editReminderName}
                        onChange={(e) => setEditReminderName(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 focus:ring-2 focus:ring-orange-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Heure de prière (HH:MM) *</label>
                      <input
                        type="time"
                        required
                        value={editReminderTime}
                        onChange={(e) => setEditReminderTime(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 font-mono text-sm focus:ring-2 focus:ring-orange-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Verset biblique d'ancrage</label>
                      <input
                        type="text"
                        placeholder="Ex: Psaume 5:4 • Éternel dès le matin..."
                        value={editReminderScripture}
                        onChange={(e) => setEditReminderScripture(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 focus:ring-2 focus:ring-orange-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Description / Objectif spirituel</label>
                      <input
                        type="text"
                        placeholder="Ex: Consécration de la journée, combat spirituel..."
                        value={editReminderDesc}
                        onChange={(e) => setEditReminderDesc(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 focus:ring-2 focus:ring-orange-500 outline-none"
                      />
                    </div>
                  </div>

                  {/* Multiple Prayer Topics attached to this hour */}
                  <div className="p-3.5 rounded-xl bg-white border border-orange-200 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                        <ListTodo className="w-3.5 h-3.5 text-orange-600" />
                        Sujets de Prière pour cette heure ({editReminderTopics.length})
                      </label>
                      <span className="text-[10px] text-slate-500">Ajoutez autant de sujets que nécessaire</span>
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Saisir un nouveau sujet de prière..."
                        value={editTopicInput}
                        onChange={(e) => setEditTopicInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddTopicToEdit();
                          }
                        }}
                        className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-orange-500 outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleAddTopicToEdit}
                        className="px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Ajouter</span>
                      </button>
                    </div>

                    {editReminderTopics.length > 0 ? (
                      <div className="space-y-1.5 max-h-40 overflow-y-auto pt-1">
                        {editReminderTopics.map((topic, idx) => (
                          <div
                            key={idx}
                            className="p-2 rounded-lg bg-orange-50/70 border border-orange-200 text-xs flex items-center justify-between gap-2 text-slate-800"
                          >
                            <span className="flex items-center gap-2">
                              <span className="w-4 h-4 rounded-full bg-orange-200 text-orange-800 text-[10px] font-bold flex items-center justify-center shrink-0">
                                {idx + 1}
                              </span>
                              <span>{topic}</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveTopicFromEdit(idx)}
                              className="text-slate-400 hover:text-rose-600 p-0.5 cursor-pointer"
                              title="Retirer ce sujet"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[11px] text-slate-400 italic">
                        Aucun sujet spécifique pour cette heure. Saisissez un sujet ci-dessus et cliquez sur « Ajouter ».
                      </p>
                    )}
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setEditingReminder(null)}
                      className="px-3 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold cursor-pointer"
                    >
                      Annuler
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Enregistrer les Modifications</span>
                    </button>
                  </div>
                </form>
              )}

              {/* Form Add Reminder */}
              {showAddReminder && (
                <form onSubmit={handleCreateReminder} className="p-4 rounded-2xl bg-slate-50 border border-orange-200 space-y-4 animate-in fade-in">
                  <h4 className="font-bold text-slate-900 flex items-center gap-1.5">
                    <Plus className="w-4 h-4 text-orange-600" />
                    Programmer une Nouvelle Heure de Prière
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Nom du temps de prière *</label>
                      <input
                        type="text"
                        required
                        placeholder="Ex: Chaîne d'Intercession des Mamans"
                        value={newReminderName}
                        onChange={(e) => setNewReminderName(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 focus:ring-2 focus:ring-orange-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Heure du rappel (HH:MM) *</label>
                      <input
                        type="time"
                        required
                        value={newReminderTime}
                        onChange={(e) => setNewReminderTime(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 font-mono text-sm focus:ring-2 focus:ring-orange-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Verset biblique d'appui</label>
                      <input
                        type="text"
                        placeholder="Ex: Luc 18:1 • Prier sans cesse"
                        value={newReminderScripture}
                        onChange={(e) => setNewReminderScripture(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 focus:ring-2 focus:ring-orange-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Description / Objectif</label>
                      <input
                        type="text"
                        placeholder="Ex: Intercession pour les foyers et les couples"
                        value={newReminderDesc}
                        onChange={(e) => setNewReminderDesc(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 focus:ring-2 focus:ring-orange-500 outline-none"
                      />
                    </div>
                  </div>

                  {/* Add multiple topics for new reminder */}
                  <div className="p-3.5 rounded-xl bg-white border border-orange-200 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                        <ListTodo className="w-3.5 h-3.5 text-orange-600" />
                        Sujets de Prière pour cette heure ({newReminderTopics.length})
                      </label>
                      <span className="text-[10px] text-slate-500">Optionnel</span>
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Ajouter un sujet de prière..."
                        value={newTopicInputForReminder}
                        onChange={(e) => setNewTopicInputForReminder(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddTopicToNew();
                          }
                        }}
                        className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-orange-500 outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleAddTopicToNew}
                        className="px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Ajouter</span>
                      </button>
                    </div>

                    {newReminderTopics.length > 0 && (
                      <div className="space-y-1.5 max-h-36 overflow-y-auto pt-1">
                        {newReminderTopics.map((topic, idx) => (
                          <div
                            key={idx}
                            className="p-2 rounded-lg bg-orange-50 border border-orange-200 text-xs flex items-center justify-between gap-2 text-slate-800"
                          >
                            <span className="flex items-center gap-2">
                              <span className="w-4 h-4 rounded-full bg-orange-200 text-orange-800 text-[10px] font-bold flex items-center justify-center shrink-0">
                                {idx + 1}
                              </span>
                              <span>{topic}</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveTopicFromNew(idx)}
                              className="text-slate-400 hover:text-rose-600 p-0.5 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowAddReminder(false)}
                      className="px-3 py-1.5 rounded-xl bg-slate-200 text-slate-700 font-semibold cursor-pointer"
                    >
                      Annuler
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold cursor-pointer"
                    >
                      Enregistrer le Rappel
                    </button>
                  </div>
                </form>
              )}

              {/* Reminders List */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {reminders.map((rem) => {
                  const topicsList = rem.prayerTopics || [];
                  return (
                    <div
                      key={rem.id}
                      className={`p-4 rounded-2xl border transition-all flex flex-col justify-between ${
                        rem.isActive
                          ? 'bg-white border-orange-200 shadow-xs hover:border-orange-300'
                          : 'bg-slate-50/70 border-slate-200 opacity-60'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div className={`w-12 h-12 rounded-2xl font-mono text-base font-black flex items-center justify-center shrink-0 ${
                              rem.isActive ? 'bg-orange-500 text-white shadow-xs' : 'bg-slate-200 text-slate-600'
                            }`}>
                              {rem.time}
                            </div>
                            <div>
                              <h4 className="font-bold text-slate-900 text-sm">{rem.name}</h4>
                              {rem.scriptureReference && (
                                <p className="text-[11px] text-amber-800 font-medium italic mt-0.5">
                                  {rem.scriptureReference}
                                </p>
                              )}
                              {rem.description && (
                                <p className="text-[11px] text-slate-500 mt-0.5">{rem.description}</p>
                              )}
                            </div>
                          </div>

                          {/* Active toggle */}
                          <label className="relative inline-flex items-center cursor-pointer shrink-0">
                            <input
                              type="checkbox"
                              checked={rem.isActive}
                              onChange={() => handleToggleReminder(rem.id)}
                              className="sr-only peer"
                            />
                            <div className="w-9 h-5 bg-slate-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-orange-500"></div>
                          </label>
                        </div>

                        {/* Prayer Topics attached preview */}
                        {topicsList.length > 0 && (
                          <div className="mt-3 pt-2.5 border-t border-slate-100">
                            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1">
                              <ListTodo className="w-3 h-3 text-orange-500" />
                              <span>Sujets rattachés ({topicsList.length}) :</span>
                            </div>
                            <div className="space-y-1">
                              {topicsList.slice(0, 3).map((top, tIdx) => (
                                <div key={tIdx} className="text-[11px] text-slate-700 flex items-start gap-1.5 leading-snug">
                                  <span className="w-1.5 h-1.5 rounded-full bg-orange-400 mt-1.5 shrink-0" />
                                  <span className="truncate">{top}</span>
                                </div>
                              ))}
                              {topicsList.length > 3 && (
                                <span className="text-[10px] text-orange-600 font-semibold pl-3">
                                  + {topicsList.length - 3} autre(s) sujet(s)...
                                </span>
                              )}
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleStartEditReminder(rem)}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold flex items-center gap-1 cursor-pointer"
                            title="Modifier l'heure et ajouter des sujets"
                          >
                            <Edit2 className="w-3 h-3 text-slate-600" />
                            <span>Modifier</span>
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDeleteReminder(rem.id)}
                          className="text-slate-400 hover:text-rose-600 p-1 transition-colors cursor-pointer"
                          title="Supprimer cette heure"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: CALENDRIER DES VEILLES ET SEANCES */}
          {activeTab === 'calendar' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">
                    Calendrier & Agenda des Prières et Veilles
                  </h3>
                  <p className="text-[11.5px] text-slate-500">
                    Planification des nuits de combat, jeûnes et prières de la communauté
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowAddSession(!showAddSession)}
                  className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{showAddSession ? 'Fermer' : 'Planifier une Séance'}</span>
                </button>
              </div>

              {/* Form Add Session */}
              {showAddSession && (
                <form onSubmit={handleCreateSession} className="p-4 rounded-2xl bg-slate-50 border border-amber-200 space-y-3 animate-in fade-in">
                  <h4 className="font-bold text-slate-900">Planifier une Veille ou Séance Spéciale</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Titre de la veille *</label>
                      <input
                        type="text"
                        required
                        placeholder="Ex: Nuit de Traversée & Miracles"
                        value={newSessionTitle}
                        onChange={(e) => setNewSessionTitle(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Date *</label>
                      <input
                        type="date"
                        required
                        value={newSessionDate}
                        onChange={(e) => setNewSessionDate(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Début</label>
                        <input
                          type="time"
                          value={newSessionStart}
                          onChange={(e) => setNewSessionStart(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Fin</label>
                        <input
                          type="time"
                          value={newSessionEnd}
                          onChange={(e) => setNewSessionEnd(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Modérateur / Responsable</label>
                      <input
                        type="text"
                        placeholder="Ex: Pasteur Principal / Resp. Intercession"
                        value={newSessionMod}
                        onChange={(e) => setNewSessionMod(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowAddSession(false)}
                      className="px-3 py-1.5 rounded-xl bg-slate-200 text-slate-700 font-semibold"
                    >
                      Annuler
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-xl bg-amber-600 text-white font-bold"
                    >
                      Ajouter au Calendrier
                    </button>
                  </div>
                </form>
              )}

              {/* Sessions List */}
              {sessions.length === 0 ? (
                <div className="p-8 text-center text-slate-500 bg-slate-50 rounded-2xl border border-slate-200">
                  <CalendarDays className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                  <p>Aucune veille spécifique planifiée pour le moment.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {sessions.map((sess) => (
                    <div
                      key={sess.id}
                      className="p-3.5 rounded-2xl bg-white border border-slate-200 flex items-center justify-between gap-3 hover:border-amber-300 transition-colors"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-black text-slate-900">{sess.title}</span>
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">
                            {sess.watchType.toUpperCase()}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-3">
                          <span>📅 {new Date(sess.date).toLocaleDateString('fr-FR')}</span>
                          <span>⏰ {sess.startTime} - {sess.endTime}</span>
                          <span>👤 {sess.moderator}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          PrayerService.deleteSession(sess.id);
                          setSessions(PrayerService.getSessions());
                        }}
                        className="text-slate-400 hover:text-rose-600 p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: SUJETS D'INTERCESSION */}
          {activeTab === 'topics' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">
                    Mur d'Intercession & Requêtes de Prière
                  </h3>
                  <p className="text-[11.5px] text-slate-500">
                    Sujets stratégiques pour les malades, les familles, l'église et la nation
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowAddTopic(!showAddTopic)}
                  className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{showAddTopic ? 'Fermer' : 'Nouveau Sujet'}</span>
                </button>
              </div>

              {/* Form Add Topic */}
              {showAddTopic && (
                <form onSubmit={handleCreateTopic} className="p-4 rounded-2xl bg-slate-50 border border-indigo-200 space-y-3 animate-in fade-in">
                  <h4 className="font-bold text-slate-900">Ajouter un Sujet d'Intercession</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Titre de la requête *</label>
                      <input
                        type="text"
                        required
                        placeholder="Ex: Rétablissement complet de Maman Sarah"
                        value={newTopicTitle}
                        onChange={(e) => setNewTopicTitle(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Catégorie</label>
                      <select
                        value={newTopicCategory}
                        onChange={(e) => setNewTopicCategory(e.target.value as any)}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300"
                      >
                        <option value="malades">Malades & Convalescents</option>
                        <option value="familles">Familles & Couples</option>
                        <option value="eglise">Mission & Temple</option>
                        <option value="jeunesse">Jeunesse & Enfants</option>
                        <option value="delivrance">Délivrance & Victoire</option>
                        <option value="nation">Nation & Paix</option>
                        <option value="autre">Autre Requête</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-semibold text-slate-700 mb-1">Détails de la prière</label>
                      <textarea
                        rows={2}
                        placeholder="Explication et points de proclamation..."
                        value={newTopicDesc}
                        onChange={(e) => setNewTopicDesc(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Verset d'ancrage</label>
                      <input
                        type="text"
                        placeholder="Ex: Ésaïe 53:5"
                        value={newTopicVerse}
                        onChange={(e) => setNewTopicVerse(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300"
                      />
                    </div>
                    <div className="flex items-center gap-2 pt-6">
                      <label className="flex items-center gap-2 font-bold text-rose-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={newTopicUrgent}
                          onChange={(e) => setNewTopicUrgent(e.target.checked)}
                          className="w-4 h-4 rounded text-rose-600"
                        />
                        <span>Marquer comme Sujet Urgent</span>
                      </label>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowAddTopic(false)}
                      className="px-3 py-1.5 rounded-xl bg-slate-200 text-slate-700 font-semibold"
                    >
                      Annuler
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-xl bg-indigo-600 text-white font-bold"
                    >
                      Enregistrer le Sujet
                    </button>
                  </div>
                </form>
              )}

              {/* Topics List */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {topics.map((t) => (
                  <div
                    key={t.id}
                    className={`p-4 rounded-2xl border transition-all ${
                      t.isAnswered
                        ? 'bg-emerald-50/70 border-emerald-300'
                        : t.isUrgent
                        ? 'bg-rose-50/70 border-rose-300'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-slate-900 text-xs">{t.title}</span>
                          {t.isUrgent && (
                            <span className="bg-rose-600 text-white text-[9px] font-black px-2 py-0.5 rounded-full">
                              URGENT
                            </span>
                          )}
                          {t.isAnswered && (
                            <span className="bg-emerald-600 text-white text-[9px] font-black px-2 py-0.5 rounded-full">
                              EXAUCÉ !
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-600">{t.description}</p>
                        {t.bibleVerse && (
                          <p className="text-[10.5px] text-indigo-800 italic font-medium">
                            📖 {t.bibleVerse}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          PrayerService.toggleTopicAnswered(t.id);
                          setTopics(PrayerService.getTopics());
                        }}
                        className={`p-1.5 rounded-xl transition-colors shrink-0 ${
                          t.isAnswered ? 'bg-emerald-600 text-white' : 'bg-slate-100 hover:bg-emerald-100 text-slate-600'
                        }`}
                        title={t.isAnswered ? 'Marquer comme en cours' : 'Marquer comme exaucé !'}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                      <span className="capitalize">Catégorie: {t.category}</span>
                      <div className="flex items-center gap-2">
                        <a
                          href={`https://wa.me/?text=${encodeURIComponent(`🙏 Sujet de prière de l'église (${config.churchName}) :\n*${t.title}*\n${t.description}\nVerset: ${t.bibleVerse || 'À méditer'}`)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-emerald-700 hover:text-emerald-800 font-bold flex items-center gap-1"
                        >
                          <Send className="w-3 h-3" />
                          <span>Partager</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => setEditingTopic({ ...t })}
                          className="text-slate-400 hover:text-amber-600 p-1 transition-colors cursor-pointer"
                          title="Modifier ce sujet de prière"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            PrayerService.deleteTopic(t.id);
                            setTopics(PrayerService.getTopics());
                          }}
                          className="text-slate-400 hover:text-rose-600 p-1 transition-colors cursor-pointer"
                          title="Supprimer ce sujet de prière"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 dark:bg-slate-950/70 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
          <div className="text-[11px] text-slate-500">
            GES-E-PRO • Système de Réveil Spirituel & Intercession
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs cursor-pointer"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>

      {/* Modal for Editing a Prayer Topic */}
      {editingTopic && (
        <div
          onClick={() => setEditingTopic(null)}
          className="fixed inset-0 z-[70] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-lg w-full max-h-[92vh] my-auto flex flex-col overflow-hidden animate-in fade-in zoom-in-95"
          >
            <div className="flex items-center justify-between p-4 sm:p-5 pb-3 border-b border-slate-200 dark:border-slate-800 shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-700 flex items-center justify-center">
                  <Edit2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">Modifier le Sujet de Prière</h3>
                  <p className="text-[11px] text-slate-500">Mettez à jour le titre, la catégorie et les détails</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingTopic(null)}
                className="p-1 rounded text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditTopic} className="p-4 sm:p-5 overflow-y-auto min-h-0 flex-1 space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Titre de la requête *</label>
                <input
                  type="text"
                  required
                  value={editingTopic.title}
                  onChange={(e) => setEditingTopic({ ...editingTopic, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 font-medium"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Catégorie</label>
                <select
                  value={editingTopic.category}
                  onChange={(e) => setEditingTopic({ ...editingTopic, category: e.target.value as any })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 font-medium capitalize"
                >
                  <option value="malades">Malades & Convalescents</option>
                  <option value="familles">Familles & Couples</option>
                  <option value="eglise">Mission & Temple</option>
                  <option value="jeunesse">Jeunesse & Enfants</option>
                  <option value="delivrance">Délivrance & Victoire</option>
                  <option value="nation">Nation & Paix</option>
                  <option value="autre">Autre Requête</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Détails & Points de prière</label>
                <textarea
                  rows={3}
                  value={editingTopic.description}
                  onChange={(e) => setEditingTopic({ ...editingTopic, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 font-medium"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Verset d'ancrage biblique</label>
                <input
                  type="text"
                  placeholder="Ex: Ésaïe 53:5"
                  value={editingTopic.bibleVerse || ''}
                  onChange={(e) => setEditingTopic({ ...editingTopic, bibleVerse: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 font-medium"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Responsable ou Intercesseur</label>
                <input
                  type="text"
                  placeholder="Ex: Comité d'Intercession"
                  value={editingTopic.leaderMemberName || ''}
                  onChange={(e) => setEditingTopic({ ...editingTopic, leaderMemberName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 font-medium"
                />
              </div>

              <div className="flex items-center gap-6 pt-2">
                <label className="flex items-center gap-2 cursor-pointer font-bold text-rose-700">
                  <input
                    type="checkbox"
                    checked={Boolean(editingTopic.isUrgent)}
                    onChange={(e) => setEditingTopic({ ...editingTopic, isUrgent: e.target.checked })}
                    className="w-4 h-4 rounded text-rose-600"
                  />
                  <span>Sujet Urgent</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer font-bold text-emerald-700">
                  <input
                    type="checkbox"
                    checked={Boolean(editingTopic.isAnswered)}
                    onChange={(e) => setEditingTopic({ ...editingTopic, isAnswered: e.target.checked })}
                    className="w-4 h-4 rounded text-emerald-600"
                  />
                  <span>Exaucé !</span>
                </label>
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingTopic(null)}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Enregistrer les Modifications</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
