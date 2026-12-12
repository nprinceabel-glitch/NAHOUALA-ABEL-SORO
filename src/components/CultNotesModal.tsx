import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Edit3,
  Plus,
  Save,
  StickyNote,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { ChurchEvent, CultNote, UserRole } from '../types';
import { ChurchTeamSync } from '../services/churchTeamSyncService';
import { ROLE_DEFINITIONS } from '../lib/permissions';

interface CultNotesModalProps {
  event: ChurchEvent | null;
  activeRole?: UserRole;
  canEditNotes?: boolean;
  onClose: () => void;
  onSaveNotes: (eventId: string, notes: string, cultNotes: CultNote[]) => void;
}

const NOTE_CATEGORIES: Array<NonNullable<CultNote['category']>> = [
  'Prédication',
  'Prière',
  'Logistique',
  'Témoignage',
  'Décision',
  'Autre',
];

export const CultNotesModal: React.FC<CultNotesModalProps> = ({
  event,
  activeRole = 'pasteur' as UserRole,
  canEditNotes = true,
  onClose,
  onSaveNotes,
}) => {
  const [summaryNote, setSummaryNote] = useState('');
  const [notesList, setNotesList] = useState<CultNote[]>([]);
  const [newNoteText, setNewNoteText] = useState('');
  const [newCategory, setNewCategory] = useState<NonNullable<CultNote['category']>>('Prédication');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [savedFeedback, setSavedFeedback] = useState(false);

  useEffect(() => {
    if (!event) return;
    setSummaryNote(event.notes || '');
    setNotesList(Array.isArray(event.cultNotes) ? event.cultNotes : []);
    setNewNoteText('');
    setEditingId(null);
    setEditingText('');
    setSavedFeedback(false);
  }, [event]);

  useEffect(() => {
    if (!event) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [event, onClose]);

  const activeCollab = ChurchTeamSync.getActiveCollaboratorSession();
  const currentAuthorName =
    activeCollab?.name || ROLE_DEFINITIONS[activeRole]?.title.split('/')[0].trim() || 'Pasteur';

  const commitChanges = (nextSummary: string, nextList: CultNote[]) => {
    if (!event) return;
    onSaveNotes(event.id, nextSummary, nextList);
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 2000);
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!event || !newNoteText.trim()) return;
    const created: CultNote = {
      id: `cnote-${Date.now()}`,
      content: newNoteText.trim(),
      category: newCategory,
      authorName: currentAuthorName,
      authorRole: activeRole,
      createdAt: new Date().toISOString(),
    };
    const nextList = [created, ...notesList];
    setNotesList(nextList);
    setNewNoteText('');
    commitChanges(summaryNote, nextList);
  };

  const handleSaveEdit = (id: string) => {
    if (!editingText.trim()) return;
    const nextList = notesList.map((n) =>
      n.id === id
        ? { ...n, content: editingText.trim(), updatedAt: new Date().toISOString() }
        : n
    );
    setNotesList(nextList);
    setEditingId(null);
    setEditingText('');
    commitChanges(summaryNote, nextList);
  };

  const handleDeleteNote = (id: string) => {
    const nextList = notesList.filter((n) => n.id !== id);
    setNotesList(nextList);
    commitChanges(summaryNote, nextList);
  };

  const handleSaveSummary = () => {
    commitChanges(summaryNote, notesList);
  };

  return (
    <AnimatePresence>
      {event && (
        <motion.div
          key="cult-notes-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
          onClick={onClose}
        >
          <motion.div
            key="cult-notes-dialog"
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="ges-app-header px-5 py-4 text-white flex items-center justify-between border-b shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                  <StickyNote className="w-5 h-5 text-amber-300" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-bold truncate">
                    Notes du culte · {event.title}
                  </h2>
                  <p className="text-xs text-slate-300 truncate">
                    {event.dayOfWeek || event.date} · {event.startTime}–{event.endTime} · {event.preacherOrHost}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fermer"
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-5">
              {savedFeedback && (
                <div className="px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-700/60 text-xs font-medium text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>Notes du culte enregistrées.</span>
                </div>
              )}

              {/* General Cult Note */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Note générale / Résumé du culte
                  </label>
                  {canEditNotes && (
                    <button
                      type="button"
                      onClick={handleSaveSummary}
                      className="ges-accent-btn px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Enregistrer</span>
                    </button>
                  )}
                </div>
                <textarea
                  rows={3}
                  disabled={!canEditNotes}
                  value={summaryNote}
                  onChange={(e) => setSummaryNote(e.target.value)}
                  placeholder="Consignes générales, déroulement particulier, observations du responsable..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-amber-500/40 disabled:opacity-75"
                />
              </div>

              {/* Add Timestamped Note */}
              {canEditNotes && (
                <form
                  onSubmit={handleAddNote}
                  className="space-y-2.5 pt-4 border-t border-slate-200 dark:border-slate-800"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      Ajouter une note datée
                    </span>
                    <select
                      aria-label="Catégorie de la note"
                      value={newCategory}
                      onChange={(e) =>
                        setNewCategory(e.target.value as NonNullable<CultNote['category']>)
                      }
                      className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100"
                    >
                      {NOTE_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <textarea
                      rows={2}
                      value={newNoteText}
                      onChange={(e) => setNewNoteText(e.target.value)}
                      placeholder="Ex : Passage clé de la prédication, décision pastorale, besoin matériel constaté..."
                      className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-amber-500/40"
                    />
                    <button
                      type="submit"
                      disabled={!newNoteText.trim()}
                      className="ges-accent-btn px-4 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 shrink-0 self-end sm:self-stretch"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Ajouter</span>
                    </button>
                  </div>
                </form>
              )}

              {/* Notes List */}
              <div className="space-y-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Journal des notes ({notesList.length})
                </div>

                {notesList.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                    Aucune note datée enregistrée pour ce culte pour le moment.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {notesList.map((note) => {
                      const isEditing = editingId === note.id;
                      const formattedDate = new Intl.DateTimeFormat('fr-FR', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      }).format(new Date(note.createdAt));

                      return (
                        <div
                          key={note.id}
                          className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-semibold text-slate-800 dark:text-slate-200">
                                {note.category || 'Note'}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="flex items-center gap-1 truncate">
                                <User className="w-3 h-3 shrink-0" />
                                {note.authorName || 'Équipe'}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums shrink-0">{formattedDate}</span>
                            </div>

                            {canEditNotes && !isEditing && (
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingId(note.id);
                                    setEditingText(note.content);
                                  }}
                                  title="Modifier cette note"
                                  className="p-1 rounded text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteNote(note.id)}
                                  title="Supprimer cette note"
                                  className="p-1 rounded text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>

                          {isEditing ? (
                            <div className="space-y-2">
                              <textarea
                                rows={2}
                                value={editingText}
                                onChange={(e) => setEditingText(e.target.value)}
                                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                              />
                              <div className="flex justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => setEditingId(null)}
                                  className="px-2.5 py-1 rounded-lg text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700 cursor-pointer"
                                >
                                  Annuler
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSaveEdit(note.id)}
                                  className="ges-accent-btn px-3 py-1 rounded-lg text-xs font-bold cursor-pointer"
                                >
                                  Enregistrer
                                </button>
                              </div>
                            </div>
                          ) : (
                            <p className="text-xs text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                              {note.content}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
