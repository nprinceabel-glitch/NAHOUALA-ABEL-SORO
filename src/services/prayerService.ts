import { PrayerReminderTime, PrayerSession, PrayerTopic } from '../types';

const PRAYER_REMINDERS_KEY = 'ges_prayer_reminders_v1';
const PRAYER_SESSIONS_KEY = 'ges_prayer_sessions_v1';
const PRAYER_TOPICS_KEY = 'ges_prayer_topics_v1';

const DEFAULT_REMINDERS: PrayerReminderTime[] = [
  {
    id: 'rem-night',
    name: 'Veille de Nuit & Combat Spirituel',
    time: '00:00',
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    isActive: true,
    scriptureReference: 'Psaume 119:62 • Vers minuit, je me lève pour te louer',
    description: 'Intercession stratégique, brisement des jougs et proclamation pour l\'église',
    soundEnabled: true,
    prayerTopics: [
      'Combat spirituel contre les puissances des ténèbres et réclamation des âmes',
      'Protection des familles et des fidèles de l\'église contre les attaques nocturnes',
      'Révélation divine, visions et songes prophétiques pour l\'église',
    ],
  },
  {
    id: 'rem-morning',
    name: 'Rosée du Matin & Autel de Prière',
    time: '05:00',
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    isActive: true,
    scriptureReference: 'Psaume 5:4 • Éternel, dès le matin tu entends ma voix',
    description: 'Consécration de la journée, actions de grâce et déversement du Saint-Esprit',
    soundEnabled: true,
    prayerTopics: [
      'Consécration intégrale de la journée et de ses activités entre les mains de Dieu',
      'Recherche fervente de la présence et de la plénitude du Saint-Esprit',
      'Bénédiction divine du travail, des études, des commerces et des projets',
    ],
  },
  {
    id: 'rem-noon',
    name: 'Intercession de Midi & Jeûne',
    time: '12:00',
    daysOfWeek: [1, 2, 3, 4, 5],
    isActive: true,
    scriptureReference: 'Actes 10:9 • Pierre monta sur le toit pour prier vers la sixième heure',
    description: 'Soutien aux malades, conversion des âmes et sanctification',
    soundEnabled: true,
    prayerTopics: [
      'Guérison divine miraculeuse des malades hospitalisés et convalescents',
      'Force, onction et persévérance dans les temps de jeûne et d\'intercession',
      'Conversion des cœurs endurcis et salut des membres de nos familles',
    ],
  },
  {
    id: 'rem-evening',
    name: 'Prière du Soir & Clôture de Journée',
    time: '18:30',
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    isActive: true,
    scriptureReference: 'Psaume 141:2 • Que ma prière soit devant ta face comme l\'encens',
    description: 'Bénédiction des familles, paix dans les foyers et protection nocturne',
    soundEnabled: true,
    prayerTopics: [
      'Action de grâce et louange pour toutes les victoires et bienfaits de la journée',
      'Paix, harmonie et sanctification dans tous les foyers chrétiens',
      'Couverture par le Sang de Jésus pour un sommeil paisible et réparateur',
    ],
  },
];

const DEFAULT_TOPICS: PrayerTopic[] = [
  {
    id: 'top-1',
    title: 'Guérison divine des malades et convalescents',
    category: 'malades',
    description: 'Prière pour les frères et sœurs hospitalisés et souffrants dans leurs corps',
    bibleVerse: 'Jacques 5:15 • La prière de la foi sauvera le malade',
    leaderMemberName: 'Comité d\'Intercession',
    isUrgent: true,
    isAnswered: false,
    dateAdded: new Date().toISOString(),
  },
  {
    id: 'top-2',
    title: 'Croissance spirituelle et réveil de la jeunesse',
    category: 'jeunesse',
    description: 'Pour que la jeunesse s\'attache au Seigneur et soit délivrée des pièges du monde',
    bibleVerse: '1 Timothée 4:12 • Que personne ne méprise ta jeunesse',
    leaderMemberName: 'Responsable Jeunesse',
    isUrgent: false,
    isAnswered: false,
    dateAdded: new Date().toISOString(),
  },
  {
    id: 'top-3',
    title: 'Projet d\'acquisition de terrain et temple',
    category: 'eglise',
    description: 'Intercession pour les finances et la faveur divine auprès des autorités',
    bibleVerse: 'Aggée 2:8 • L\'argent est à moi, l\'or est à moi, dit l\'Éternel',
    leaderMemberName: 'Collège Pastoral',
    isUrgent: false,
    isAnswered: false,
    dateAdded: new Date().toISOString(),
  },
];

export const PrayerService = {
  // --- Reminders Management ---
  getReminders(): PrayerReminderTime[] {
    try {
      const data = localStorage.getItem(PRAYER_REMINDERS_KEY);
      if (data) return JSON.parse(data);
    } catch {}
    this.saveReminders(DEFAULT_REMINDERS);
    return DEFAULT_REMINDERS;
  },

  saveReminders(reminders: PrayerReminderTime[]): void {
    try {
      localStorage.setItem(PRAYER_REMINDERS_KEY, JSON.stringify(reminders));
      window.dispatchEvent(new CustomEvent('ges-prayer-reminders-updated'));
    } catch {}
  },

  toggleReminder(id: string): void {
    const list = this.getReminders();
    const updated = list.map((r) => (r.id === id ? { ...r, isActive: !r.isActive } : r));
    this.saveReminders(updated);
  },

  saveReminder(reminder: PrayerReminderTime): void {
    const list = this.getReminders();
    const idx = list.findIndex((r) => r.id === reminder.id);
    if (idx >= 0) {
      list[idx] = reminder;
    } else {
      list.push(reminder);
    }
    this.saveReminders(list);
  },

  deleteReminder(id: string): void {
    const list = this.getReminders().filter((r) => r.id !== id);
    this.saveReminders(list);
  },

  disableAllPrayerAlarms(): PrayerReminderTime[] {
    const list = this.getReminders().map((r) => ({
      ...r,
      isActive: false,
    }));
    this.saveReminders(list);
    return list;
  },

  enableAllPrayerAlarms(): PrayerReminderTime[] {
    const list = this.getReminders().map((r) => ({
      ...r,
      isActive: true,
    }));
    this.saveReminders(list);
    return list;
  },

  deleteAllPrayerAlarms(): void {
    this.saveReminders([]);
  },

  // --- Prayer Calendar Sessions ---
  getSessions(): PrayerSession[] {
    try {
      const data = localStorage.getItem(PRAYER_SESSIONS_KEY);
      if (data) return JSON.parse(data);
    } catch {}
    return [];
  },

  saveSessions(sessions: PrayerSession[]): void {
    try {
      localStorage.setItem(PRAYER_SESSIONS_KEY, JSON.stringify(sessions));
      window.dispatchEvent(new CustomEvent('ges-prayer-sessions-updated'));
    } catch {}
  },

  addSession(sessionData: Omit<PrayerSession, 'id'>): PrayerSession {
    const sessions = this.getSessions();
    const newSession: PrayerSession = {
      ...sessionData,
      id: `psess-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    sessions.unshift(newSession);
    this.saveSessions(sessions);
    return newSession;
  },

  deleteSession(id: string): void {
    const sessions = this.getSessions().filter((s) => s.id !== id);
    this.saveSessions(sessions);
  },

  // --- Prayer Topics ---
  getTopics(): PrayerTopic[] {
    try {
      const data = localStorage.getItem(PRAYER_TOPICS_KEY);
      if (data) return JSON.parse(data);
    } catch {}
    this.saveTopics(DEFAULT_TOPICS);
    return DEFAULT_TOPICS;
  },

  saveTopics(topics: PrayerTopic[]): void {
    try {
      localStorage.setItem(PRAYER_TOPICS_KEY, JSON.stringify(topics));
      window.dispatchEvent(new CustomEvent('ges-prayer-topics-updated'));
    } catch {}
  },

  addTopic(topicData: Omit<PrayerTopic, 'id' | 'dateAdded'>): PrayerTopic {
    const list = this.getTopics();
    const newTopic: PrayerTopic = {
      ...topicData,
      id: `ptop-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      dateAdded: new Date().toISOString(),
    };
    list.unshift(newTopic);
    this.saveTopics(list);
    return newTopic;
  },

  toggleTopicAnswered(id: string): void {
    const list = this.getTopics();
    const updated = list.map((t) => (t.id === id ? { ...t, isAnswered: !t.isAnswered } : t));
    this.saveTopics(updated);
  },

  deleteTopic(id: string): void {
    const list = this.getTopics().filter((t) => t.id !== id);
    this.saveTopics(list);
  },

  updateTopic(updatedTopic: PrayerTopic): void {
    const list = this.getTopics();
    const updated = list.map((t) => (t.id === updatedTopic.id ? updatedTopic : t));
    this.saveTopics(updated);
  },

  // --- Neutralized Alarm Watchers ---
  checkDueReminders(): void {
    // Alarms have been permanently removed
  },

  markAllDueAsTriggeredToday(): void {
    // Alarms have been permanently removed
  },

  triggerTestAlarm(_reminder?: PrayerReminderTime): void {
    // Alarms have been permanently removed
  },

  startPrayerAlarmDaemon(): () => void {
    return () => {};
  },
};
