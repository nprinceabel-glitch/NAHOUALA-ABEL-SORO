import React, { useState, useMemo } from 'react';
import { ChurchEvent, CultNote, ChurchConfig, UserRole } from '../types';
import { useTranslation } from '../lib/i18n';
import { CultNotesModal } from './CultNotesModal';
import { GroupedActionMenu } from './GroupedActionMenu';
import { 
  Calendar, 
  Clock, 
  MapPin, 
  User, 
  Radio, 
  Plus, 
  Search, 
  Edit3, 
  Trash2, 
  Sparkles,
  Share2,
  Printer,
  Flame,
  FileText,
  Download,
  Upload,
  QrCode,
  Lock,
  StickyNote,
  Layers,
  AlertCircle
} from 'lucide-react';

interface EventsViewProps {
  events: ChurchEvent[];
  config: ChurchConfig;
  activeRole?: UserRole;
  onAddEvent: () => void;
  onEditEvent: (event: ChurchEvent) => void;
  onDeleteEvent: (id: string) => void;
  onSaveEventNotes?: (eventId: string, notes: string, cultNotes: CultNote[]) => void;
  onNavigateToReport?: () => void;
  onOpenExport?: () => void;
  onOpenImport?: () => void;
  onOpenQrScanner?: () => void;
  canManageEvents?: boolean;
}

const CATEGORY_COLORS: Record<string, { bg: string; text: string; border: string; iconBg: string }> = {
  'Culte Dominical': { bg: 'bg-amber-50', text: 'text-amber-800', border: 'border-amber-200', iconBg: 'bg-amber-500 text-slate-950' },
  'Prière & Délivrance': { bg: 'bg-rose-50', text: 'text-rose-800', border: 'border-rose-200', iconBg: 'bg-rose-600 text-white' },
  'Veillée de Prière': { bg: 'bg-indigo-50', text: 'text-indigo-800', border: 'border-indigo-200', iconBg: 'bg-indigo-700 text-white' },
  'Étude Biblique & Enseignement': { bg: 'bg-blue-50', text: 'text-blue-800', border: 'border-blue-200', iconBg: 'bg-blue-600 text-white' },
  'Réunion de Cellule': { bg: 'bg-teal-50', text: 'text-teal-800', border: 'border-teal-200', iconBg: 'bg-teal-600 text-white' },
  'Jeunesse (Impact)': { bg: 'bg-emerald-50', text: 'text-emerald-800', border: 'border-emerald-200', iconBg: 'bg-emerald-600 text-white' },
  'Département des Femmes': { bg: 'bg-purple-50', text: 'text-purple-800', border: 'border-purple-200', iconBg: 'bg-purple-600 text-white' },
  'Département des Hommes': { bg: 'bg-cyan-50', text: 'text-cyan-800', border: 'border-cyan-200', iconBg: 'bg-cyan-700 text-white' },
  'Séminaire & Conférence': { bg: 'bg-orange-50', text: 'text-orange-800', border: 'border-orange-200', iconBg: 'bg-orange-600 text-white' },
};

const DAY_ORDER: Record<string, number> = {
  'Dimanche': 0,
  'Lundi': 1,
  'Mardi': 2,
  'Mercredi': 3,
  'Jeudi': 4,
  'Vendredi': 5,
  'Samedi': 6,
};

export const EventsView: React.FC<EventsViewProps> = ({
  events,
  config,
  activeRole = 'pasteur',
  onAddEvent,
  onEditEvent,
  onDeleteEvent,
  onSaveEventNotes,
  onNavigateToReport,
  onOpenExport,
  onOpenImport,
  onOpenQrScanner,
  canManageEvents = true,
}) => {
  const { t } = useTranslation();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedRecurrence, setSelectedRecurrence] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'weekly'>('weekly');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [notesEventId, setNotesEventId] = useState<string | null>(null);
  const [eventToDelete, setEventToDelete] = useState<ChurchEvent | null>(null);

  const selectedEventForNotes = useMemo(
    () => events.find((e) => e.id === notesEventId) || null,
    [events, notesEventId]
  );

  // Filtered
  const filteredEvents = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return events.filter((e) => {
      const matchSearch =
        e.title.toLowerCase().includes(q) ||
        e.description.toLowerCase().includes(q) ||
        (e.preacherOrHost && e.preacherOrHost.toLowerCase().includes(q)) ||
        (e.location && e.location.toLowerCase().includes(q)) ||
        (e.theme && e.theme.toLowerCase().includes(q)) ||
        (e.biblePassage && e.biblePassage.toLowerCase().includes(q)) ||
        (e.notes && e.notes.toLowerCase().includes(q)) ||
        (e.cultNotes && e.cultNotes.some((n) => n.content.toLowerCase().includes(q)));

      const matchCategory = selectedCategory === 'all' || e.category === selectedCategory;
      const matchRecurrence = selectedRecurrence === 'all' || e.recurrence === selectedRecurrence;

      return matchSearch && matchCategory && matchRecurrence;
    });
  }, [events, searchTerm, selectedCategory, selectedRecurrence]);

  // Group events by day of week for weekly bulletin
  const weeklySchedule = useMemo(() => {
    const days: Array<'Dimanche' | 'Lundi' | 'Mardi' | 'Mercredi' | 'Jeudi' | 'Vendredi' | 'Samedi'> = [
      'Dimanche',
      'Lundi',
      'Mardi',
      'Mercredi',
      'Jeudi',
      'Vendredi',
      'Samedi',
    ];

    return days.map((day) => {
      const dayEvents = filteredEvents
        .filter((e) => e.dayOfWeek === day && e.isActive)
        .sort((a, b) => a.startTime.localeCompare(b.startTime));
      return { day, events: dayEvents };
    });
  }, [filteredEvents]);

  // Handle share or copy announcement
  const handleShare = (event: ChurchEvent) => {
    const text = `⛪ ${config.acronym} - ${event.title}\n📅 ${event.dayOfWeek || event.date} de ${event.startTime} à ${event.endTime}\n📍 Lieu: ${event.location}\n🎙️ Orateur: ${event.preacherOrHost}${event.theme ? `\n📖 Thème: "${event.theme}"` : ''}${event.biblePassage ? ` (${event.biblePassage})` : ''}\n${event.isOnlineStreamed && event.streamUrl ? `🔴 Direct: ${event.streamUrl}\n` : ''}Que Dieu vous bénisse !`;

    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedId(event.id);
      setTimeout(() => setCopiedId(null), 2500);
    }
  };

  const handlePrintBulletin = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-serif text-slate-900 flex items-center gap-2.5">
            <Calendar className="w-6 h-6 text-amber-600" />
            {t('events_title')}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {t('events_desc')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <GroupedActionMenu
            buttonId="events-toolbar-menu-btn"
            label="Outils & Données"
            icon={<Layers className="w-4 h-4 text-amber-600 dark:text-amber-400" />}
            menuWidthClass="w-72"
            sections={[
              {
                title: 'Suivi & Éditions',
                items: [
                  {
                    id: 'events-qr-scanner',
                    label: 'Scanner QR Présences',
                    description: 'Pointer les présences et suivre les absents',
                    icon: <QrCode className="w-4 h-4 text-emerald-600" />,
                    onClick: () => onOpenQrScanner?.(),
                    hidden: !onOpenQrScanner,
                  },
                  {
                    id: 'events-weekly-report',
                    label: t('weekly_report'),
                    description: 'Effectifs, synthèses et présences de la semaine',
                    icon: <FileText className="w-4 h-4 text-purple-600" />,
                    onClick: () => onNavigateToReport?.(),
                    hidden: !onNavigateToReport,
                  },
                  {
                    id: 'events-print-bulletin',
                    label: t('print_bulletin'),
                    description: 'Imprimer le bulletin paroissial hebdomadaire',
                    icon: <Printer className="w-4 h-4 text-slate-600 dark:text-slate-300" />,
                    onClick: handlePrintBulletin,
                  },
                ],
              },
              {
                title: 'Import / Export',
                items: [
                  {
                    id: 'events-import-universal',
                    label: t('import'),
                    description: 'Importer des cultes ou programmes',
                    icon: <Upload className="w-4 h-4 text-emerald-600" />,
                    onClick: () => onOpenImport?.(),
                    hidden: !canManageEvents || !onOpenImport,
                  },
                  {
                    id: 'events-export-universal',
                    label: onOpenExport ? t('export') : `${t('export')} JSON`,
                    description: onOpenExport
                      ? 'Exporter en Excel, Word, PDF ou JSON'
                      : 'Télécharger le programme au format JSON',
                    icon: <Download className="w-4 h-4 text-amber-600" />,
                    onClick: () => {
                      if (onOpenExport) {
                        onOpenExport();
                      } else {
                        const dataStr =
                          'data:text/json;charset=utf-8,' +
                          encodeURIComponent(JSON.stringify(events, null, 2));
                        const downloadAnchor = document.createElement('a');
                        downloadAnchor.setAttribute('href', dataStr);
                        downloadAnchor.setAttribute(
                          'download',
                          `cultes_evenements_ges_epro_${new Date().toISOString().slice(0, 10)}.json`
                        );
                        document.body.appendChild(downloadAnchor);
                        downloadAnchor.click();
                        downloadAnchor.remove();
                      }
                    },
                  },
                ],
              },
            ]}
          />

          {canManageEvents ? (
            <button
              id="add-event-btn"
              type="button"
              onClick={onAddEvent}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>{t('new_event')}</span>
            </button>
          ) : (
            <span className="px-3 py-2 rounded-xl bg-slate-100 border border-slate-200 text-slate-500 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0">
              <Lock className="w-3.5 h-3.5 text-slate-400" />
              <span>Consultation seule</span>
            </span>
          )}
        </div>
      </div>

      {/* Quick stats & upcoming banner */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
            Cultes de la Semaine
          </span>
          <div className="text-2xl font-bold font-serif text-slate-900 mt-1">
            {events.filter((e) => e.recurrence === 'hebdomadaire' && e.isActive).length}
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">Rassemblements réguliers</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
            Prière & Délivrance
          </span>
          <div className="text-2xl font-bold font-serif text-rose-700 mt-1 flex items-center gap-2">
            <Flame className="w-5 h-5 text-rose-600" />
            <span>
              {events.filter((e) => e.category === 'Prière & Délivrance' || e.category === 'Veillée de Prière').length}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">Veillées et combats d'intercession</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
            Diffusés en Ligne
          </span>
          <div className="text-2xl font-bold font-serif text-blue-700 mt-1 flex items-center gap-2">
            <Radio className="w-5 h-5 text-rose-500 animate-pulse" />
            <span>{events.filter((e) => e.isOnlineStreamed).length}</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">Facebook & YouTube Live</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
            Cultes de Jeunesse & Femmes
          </span>
          <div className="text-2xl font-bold font-serif text-purple-700 mt-1">
            {events.filter((e) => e.targetAudience === 'Jeunes' || e.targetAudience === 'Femmes').length}
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">Départements spécialisés</p>
        </div>
      </div>

      {/* Filter & View Switcher */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3 no-print">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Chercher culte, orateur, passage biblique..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/40"
              />
            </div>

            {/* Filter Category */}
            <div>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full py-2 px-3 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/40"
              >
                <option value="all">Toutes les Catégories de Culte</option>
                <option value="Culte Dominical">Culte Dominical</option>
                <option value="Prière & Délivrance">Prière & Délivrance</option>
                <option value="Veillée de Prière">Veillée de Prière</option>
                <option value="Étude Biblique & Enseignement">Étude Biblique & Enseignement</option>
                <option value="Réunion de Cellule">Réunion de Cellule</option>
                <option value="Jeunesse (Impact)">Jeunesse (Impact)</option>
                <option value="Département des Femmes">Département des Femmes</option>
                <option value="Département des Hommes">Département des Hommes</option>
              </select>
            </div>

            {/* Filter Recurrence */}
            <div>
              <select
                value={selectedRecurrence}
                onChange={(e) => setSelectedRecurrence(e.target.value)}
                className="w-full py-2 px-3 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/40"
              >
                <option value="all">Toutes les Fréquences</option>
                <option value="hebdomadaire">Hebdomadaire (Chaque semaine)</option>
                <option value="mensuel">Mensuel</option>
                <option value="ponctuel">Événements Ponctuels</option>
              </select>
            </div>
          </div>

          {/* Switch View */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl self-start sm:self-auto">
            <button
              onClick={() => setViewMode('weekly')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                viewMode === 'weekly'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Programme Semaine
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tous les Événements ({filteredEvents.length})
            </button>
          </div>
        </div>
      </div>

      {/* VIEW 1: Weekly Bulletin Layout (Structured Sunday to Saturday) */}
      {viewMode === 'weekly' && (
        <div className="space-y-6">
          {/* Printable Bulletin Header */}
          <div className="hidden print:block p-4 border-b-2 border-slate-800 text-center">
            <h2 className="font-serif text-2xl font-black">{config.churchName} ({config.acronym})</h2>
            <p className="text-xs uppercase font-bold text-slate-600">Bulletin Officiel des Cultes de la Semaine</p>
            <p className="text-[11px] text-slate-500">{config.address} • {config.phone}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {weeklySchedule.map(({ day, events: dayEvents }) => (
              <div
                key={day}
                className={`rounded-2xl border transition-all ${
                  day === 'Dimanche'
                    ? 'bg-gradient-to-b from-amber-50/80 to-white dark:from-amber-950/35 dark:to-slate-900 border-amber-300/80 dark:border-amber-600/50 shadow-sm'
                    : dayEvents.length > 0
                    ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 shadow-xs'
                    : 'bg-slate-50/60 dark:bg-slate-800/60 border-slate-200/60 dark:border-slate-700/60 opacity-75'
                }`}
              >
                {/* Day Header */}
                <div
                  className={`p-3.5 border-b flex items-center justify-between ${
                    day === 'Dimanche'
                      ? 'bg-amber-500 text-slate-950 font-bold border-amber-400'
                      : 'bg-slate-900 text-white border-slate-800 font-semibold'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    <span className="font-serif tracking-wide text-sm">{day}</span>
                  </div>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                    day === 'Dimanche' ? 'bg-slate-950/15 text-slate-900' : 'bg-slate-800 text-amber-300'
                  }`}>
                    {dayEvents.length} culte{dayEvents.length > 1 ? 's' : ''}
                  </span>
                </div>

                {/* Day Events Body */}
                <div className="p-4 space-y-4">
                  {dayEvents.length === 0 ? (
                    <div className="text-center py-6 text-xs text-slate-400 italic">
                      Aucun culte public programmé ce jour.
                    </div>
                  ) : (
                    dayEvents.map((evt) => {
                      const color = CATEGORY_COLORS[evt.category] || {
                        bg: 'bg-slate-50',
                        text: 'text-slate-800',
                        border: 'border-slate-200',
                        iconBg: 'bg-slate-800 text-white',
                      };
                      return (
                        <div
                          key={evt.id}
                          className="bg-white rounded-xl p-3.5 border border-slate-200/90 shadow-xs hover:border-amber-400 transition-all space-y-2.5"
                        >
                          {/* Badge + Time */}
                          <div className="flex items-start justify-between gap-2">
                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${color.bg} ${color.text} ${color.border}`}>
                              {evt.category}
                            </span>
                            <div className="flex items-center gap-1 text-[11px] font-mono font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md shrink-0">
                              <Clock className="w-3 h-3 text-slate-500" />
                              <span>{evt.startTime} - {evt.endTime}</span>
                            </div>
                          </div>

                          {/* Event Title */}
                          <h3 className="font-bold text-slate-900 text-xs leading-snug font-serif">
                            {evt.title}
                          </h3>

                          {/* Theme and Bible Passage */}
                          {evt.theme && (
                            <div className="p-2 rounded-lg bg-amber-50/70 border border-amber-200/50 text-[11px] text-amber-950">
                              <div className="flex items-center gap-1 font-semibold text-amber-900 text-[10px] uppercase tracking-wider">
                                <Sparkles className="w-3 h-3 text-amber-600" />
                                <span>Thème :</span>
                              </div>
                              <p className="italic mt-0.5 font-serif">« {evt.theme} »</p>
                              {evt.biblePassage && (
                                <span className="font-sans font-bold text-[10px] text-amber-800 block mt-0.5">
                                  📖 {evt.biblePassage}
                                </span>
                              )}
                            </div>
                          )}

                          {/* Meta: Location & Preacher */}
                          <div className="space-y-1 text-[11px] text-slate-600">
                            <div className="flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span className="truncate">{evt.location}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span className="font-medium text-slate-800 truncate">{evt.preacherOrHost}</span>
                            </div>
                          </div>

                          {/* Description snippet */}
                          <p className="text-[11px] text-slate-500 line-clamp-2">
                            {evt.description}
                          </p>

                          {/* Notes Preview if available */}
                          {(evt.notes || (evt.cultNotes && evt.cultNotes.length > 0)) && (
                            <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 text-[11px] text-slate-700 dark:text-slate-200 space-y-0.5">
                              <div className="flex items-center justify-between gap-2 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                                <span className="flex items-center gap-1">
                                  <StickyNote className="w-3 h-3 text-amber-500" />
                                  <span>Notes du culte</span>
                                </span>
                                {evt.cultNotes && evt.cultNotes.length > 0 && (
                                  <span className="tabular-nums">{evt.cultNotes.length} entrée{evt.cultNotes.length > 1 ? 's' : ''}</span>
                                )}
                              </div>
                              <p className="line-clamp-2">
                                {evt.cultNotes?.[0]?.content || evt.notes}
                              </p>
                            </div>
                          )}

                          {/* Live & Actions Footer */}
                          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] no-print">
                            <div className="flex items-center gap-2">
                              {evt.isOnlineStreamed ? (
                                <span className="flex items-center gap-1 text-rose-600 font-bold">
                                  <Radio className="w-3 h-3" />
                                  <span>En Direct</span>
                                </span>
                              ) : (
                                <span className="text-slate-400">Présentiel</span>
                              )}
                              <span className="text-slate-300">•</span>
                              <span className="text-slate-500 font-medium">Pour: {evt.targetAudience}</span>
                            </div>

                            <div className="flex items-center gap-1">
                              {onSaveEventNotes && (
                                <button
                                  type="button"
                                  onClick={() => setNotesEventId(evt.id)}
                                  title="Voir ou ajouter des notes à ce culte"
                                  className="px-2 py-1 rounded-lg text-slate-600 dark:text-slate-300 hover:text-amber-600 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1 font-semibold cursor-pointer whitespace-nowrap"
                                >
                                  <StickyNote className="w-3.5 h-3.5 text-amber-500" />
                                  <span>
                                    Notes
                                    {(evt.cultNotes?.length || 0) > 0 ? ` (${evt.cultNotes?.length})` : ''}
                                  </span>
                                </button>
                              )}
                              <GroupedActionMenu
                                label="Actions du culte"
                                triggerVariant="icon"
                                placement="top-right"
                                menuWidthClass="w-52"
                                sections={[
                                  {
                                    items: [
                                      {
                                        id: `evt-share-${evt.id}`,
                                        label: 'Partager / WhatsApp',
                                        icon: <Share2 className="w-4 h-4 text-amber-600" />,
                                        onClick: () => handleShare(evt),
                                      },
                                      {
                                        id: `evt-edit-${evt.id}`,
                                        label: 'Modifier ce culte',
                                        icon: <Edit3 className="w-4 h-4 text-blue-600" />,
                                        onClick: () => onEditEvent(evt),
                                        hidden: !canManageEvents,
                                      },
                                      {
                                        id: `evt-del-${evt.id}`,
                                        label: 'Supprimer',
                                        icon: <Trash2 className="w-4 h-4" />,
                                        tone: 'danger',
                                        onClick: () => setEventToDelete(evt),
                                        hidden: !canManageEvents,
                                      },
                                    ],
                                  },
                                ]}
                              />
                            </div>
                          </div>

                          {copiedId === evt.id && (
                            <div className="text-[10px] text-center font-bold text-emerald-600 bg-emerald-50 py-1 rounded border border-emerald-200 animate-in fade-in">
                              ✓ Annonce copiée dans le presse-papier !
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* VIEW 2: Complete List / Grid View */}
      {viewMode === 'grid' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredEvents.length === 0 ? (
            <div className="col-span-full p-12 bg-white rounded-2xl border border-slate-200 text-center space-y-3">
              <Calendar className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-slate-600 font-medium">Aucun culte ou événement ne correspond à votre recherche.</p>
              {canManageEvents && (
                <button
                  onClick={onAddEvent}
                  className="px-4 py-2 bg-amber-500 text-slate-950 font-bold rounded-xl text-xs inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4 stroke-[3]" />
                  <span>Créer un nouvel événement</span>
                </button>
              )}
            </div>
          ) : (
            filteredEvents.map((evt) => {
              const color = CATEGORY_COLORS[evt.category] || {
                bg: 'bg-slate-50',
                text: 'text-slate-800',
                border: 'border-slate-200',
                iconBg: 'bg-slate-800 text-white',
              };

              return (
                <div
                  key={evt.id}
                  className="bg-white rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition-all overflow-hidden flex flex-col justify-between"
                >
                  <div className="p-5 space-y-3">
                    {/* Header line */}
                    <div className="flex items-start justify-between gap-2">
                      <span className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${color.bg} ${color.text} ${color.border}`}>
                        {evt.category}
                      </span>
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-700 font-mono font-bold text-xs rounded-md">
                        {evt.dayOfWeek || evt.date}
                      </span>
                    </div>

                    {/* Title */}
                    <div>
                      <h3 className="font-bold text-slate-900 text-base font-serif leading-tight">
                        {evt.title}
                      </h3>
                      <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-1 font-mono">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>{evt.startTime} à {evt.endTime}</span>
                      </div>
                    </div>

                    {/* Theme */}
                    {evt.theme && (
                      <div className="p-3 bg-amber-50/60 rounded-xl border border-amber-200/50 space-y-1">
                        <span className="text-[10px] uppercase font-bold text-amber-900 tracking-wider flex items-center gap-1">
                          <Sparkles className="w-3 h-3 text-amber-600" />
                          Thème Spirituel
                        </span>
                        <p className="font-serif italic text-xs text-amber-950 font-medium">« {evt.theme} »</p>
                        {evt.biblePassage && (
                          <p className="text-[10px] text-amber-800 font-sans font-semibold">
                            Réf: {evt.biblePassage}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Location & Host */}
                    <div className="space-y-1.5 text-xs text-slate-600">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                        <span className="truncate">{evt.location}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-slate-400 shrink-0" />
                        <span className="font-medium text-slate-800 truncate">{evt.preacherOrHost}</span>
                      </div>
                    </div>

                    {/* Description */}
                    <p className="text-xs text-slate-500 line-clamp-3">
                      {evt.description}
                    </p>

                    {/* Notes Preview */}
                    {(evt.notes || (evt.cultNotes && evt.cultNotes.length > 0)) && (
                      <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200 space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          <span className="flex items-center gap-1">
                            <StickyNote className="w-3.5 h-3.5 text-amber-500" />
                            <span>Notes du culte</span>
                          </span>
                          {evt.cultNotes && evt.cultNotes.length > 0 && (
                            <span className="tabular-nums">{evt.cultNotes.length}</span>
                          )}
                        </div>
                        <p className="line-clamp-2 text-[11px]">
                          {evt.cultNotes?.[0]?.content || evt.notes}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Footer */}
                  <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      {evt.isOnlineStreamed && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 font-bold text-[10px] border border-rose-200">
                          <Radio className="w-3 h-3" />
                          Live Stream
                        </span>
                      )}
                      <span className="text-[11px] text-slate-500">Public : {evt.targetAudience}</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {onSaveEventNotes && (
                        <button
                          type="button"
                          onClick={() => setNotesEventId(evt.id)}
                          title="Ajouter ou lire les notes du culte"
                          className="px-2 py-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:text-amber-600 hover:bg-white dark:hover:bg-slate-800 transition-colors cursor-pointer flex items-center gap-1 font-semibold text-xs whitespace-nowrap"
                        >
                          <StickyNote className="w-3.5 h-3.5 text-amber-500" />
                          <span>
                            Notes{(evt.cultNotes?.length || 0) > 0 ? ` (${evt.cultNotes?.length})` : ''}
                          </span>
                        </button>
                      )}
                      <GroupedActionMenu
                        label="Actions du culte"
                        triggerVariant="icon"
                        placement="top-right"
                        menuWidthClass="w-52"
                        sections={[
                          {
                            items: [
                              {
                                id: `grid-evt-share-${evt.id}`,
                                label: 'Partager / WhatsApp',
                                icon: <Share2 className="w-4 h-4 text-amber-600" />,
                                onClick: () => handleShare(evt),
                              },
                              {
                                id: `grid-evt-edit-${evt.id}`,
                                label: 'Modifier ce culte',
                                icon: <Edit3 className="w-4 h-4 text-blue-600" />,
                                onClick: () => onEditEvent(evt),
                                hidden: !canManageEvents,
                              },
                              {
                                id: `grid-evt-del-${evt.id}`,
                                label: 'Supprimer',
                                icon: <Trash2 className="w-4 h-4" />,
                                tone: 'danger',
                                onClick: () => setEventToDelete(evt),
                                hidden: !canManageEvents,
                              },
                            ],
                          },
                        ]}
                      />
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {eventToDelete && (
        <div
          onClick={() => setEventToDelete(null)}
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-sm w-full p-5 space-y-4"
          >
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold">Supprimer le culte</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                  Voulez-vous supprimer « {eventToDelete.title} » du programme ?
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setEventToDelete(null)}
                className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteEvent(eventToDelete.id);
                  setEventToDelete(null);
                }}
                className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
              >
                Supprimer
              </button>
            </div>
          </div>
        </div>
      )}

      {onSaveEventNotes && (
        <CultNotesModal
          event={selectedEventForNotes}
          activeRole={activeRole}
          canEditNotes={true}
          onClose={() => setNotesEventId(null)}
          onSaveNotes={onSaveEventNotes}
        />
      )}
    </div>
  );
};
