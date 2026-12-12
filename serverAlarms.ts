import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import webpush from 'web-push';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, 'server-data');
const VAPID_FILE = path.join(DATA_DIR, 'vapid.json');
const SUBSCRIPTIONS_FILE = path.join(DATA_DIR, 'push-subscriptions.json');
const SCHEDULED_ALARMS_FILE = path.join(DATA_DIR, 'scheduled-alarms.json');

export interface PushSubscriptionItem {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  addedAt: string;
}

export interface ScheduledVisitAlarm {
  id: string;
  memberName: string;
  memberPhone?: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  visitType: string;
  address?: string;
  notes?: string;
  alarmMinutes?: number;
  alarmEnabled?: boolean;
  alarmTriggered?: boolean;
  status?: string;
}

export interface ScheduledPrayerAlarm {
  id: string;
  name: string;
  time: string; // HH:mm
  description?: string;
  scriptureReference?: string;
  isActive?: boolean;
  daysOfWeek?: number[];
}

export interface ScheduledAlarmsStore {
  visits: ScheduledVisitAlarm[];
  prayerReminders: ScheduledPrayerAlarm[];
  lastSyncAt: string;
}

class ServerAlarmsManager {
  private vapidKeys: { publicKey: string; privateKey: string };
  private subscriptions: PushSubscriptionItem[] = [];
  private scheduledAlarms: ScheduledAlarmsStore = {
    visits: [],
    prayerReminders: [],
    lastSyncAt: new Date().toISOString(),
  };
  private triggeredHistory: Map<string, number> = new Map();
  private daemonInterval: NodeJS.Timeout | null = null;
  private globalSilenceUntil: number = 0;

  constructor() {
    this.ensureDataDir();
    this.vapidKeys = this.loadOrGenerateVapidKeys();
    this.subscriptions = this.loadSubscriptions();
    this.scheduledAlarms = this.loadScheduledAlarms();

    webpush.setVapidDetails(
      'mailto:pasteur@ges-e-pro.org',
      this.vapidKeys.publicKey,
      this.vapidKeys.privateKey
    );

    this.startBackgroundDaemon();
  }

  private ensureDataDir(): void {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  }

  private loadOrGenerateVapidKeys(): { publicKey: string; privateKey: string } {
    try {
      if (fs.existsSync(VAPID_FILE)) {
        const raw = fs.readFileSync(VAPID_FILE, 'utf-8');
        const parsed = JSON.parse(raw);
        if (parsed.publicKey && parsed.privateKey) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('[Alarms] Error loading VAPID keys, generating new ones:', e);
    }

    const generated = webpush.generateVAPIDKeys();
    try {
      fs.writeFileSync(VAPID_FILE, JSON.stringify(generated, null, 2), 'utf-8');
      console.log('[Alarms] New VAPID keys generated and stored successfully.');
    } catch (e) {
      console.error('[Alarms] Failed to write VAPID keys to disk:', e);
    }
    return generated;
  }

  private loadSubscriptions(): PushSubscriptionItem[] {
    try {
      if (fs.existsSync(SUBSCRIPTIONS_FILE)) {
        const raw = fs.readFileSync(SUBSCRIPTIONS_FILE, 'utf-8');
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      console.warn('[Alarms] Error reading push subscriptions:', e);
    }
    return [];
  }

  private saveSubscriptions(): void {
    try {
      fs.writeFileSync(SUBSCRIPTIONS_FILE, JSON.stringify(this.subscriptions, null, 2), 'utf-8');
    } catch (e) {
      console.error('[Alarms] Error saving push subscriptions:', e);
    }
  }

  private loadScheduledAlarms(): ScheduledAlarmsStore {
    try {
      if (fs.existsSync(SCHEDULED_ALARMS_FILE)) {
        const raw = fs.readFileSync(SCHEDULED_ALARMS_FILE, 'utf-8');
        const parsed = JSON.parse(raw);
        return {
          visits: Array.isArray(parsed.visits) ? parsed.visits : [],
          prayerReminders: Array.isArray(parsed.prayerReminders) ? parsed.prayerReminders : [],
          lastSyncAt: parsed.lastSyncAt || new Date().toISOString(),
        };
      }
    } catch (e) {
      console.warn('[Alarms] Error loading scheduled alarms:', e);
    }
    return {
      visits: [],
      prayerReminders: [],
      lastSyncAt: new Date().toISOString(),
    };
  }

  private saveScheduledAlarms(): void {
    try {
      fs.writeFileSync(SCHEDULED_ALARMS_FILE, JSON.stringify(this.scheduledAlarms, null, 2), 'utf-8');
    } catch (e) {
      console.error('[Alarms] Error saving scheduled alarms:', e);
    }
  }

  // API Methods
  public getVapidPublicKey(): string {
    return this.vapidKeys.publicKey;
  }

  public subscribe(sub: any): { success: boolean; count: number } {
    if (!sub || !sub.endpoint || !sub.keys?.p256dh || !sub.keys?.auth) {
      return { success: false, count: this.subscriptions.length };
    }

    const existingIdx = this.subscriptions.findIndex((s) => s.endpoint === sub.endpoint);
    const item: PushSubscriptionItem = {
      endpoint: sub.endpoint,
      keys: {
        p256dh: sub.keys.p256dh,
        auth: sub.keys.auth,
      },
      addedAt: new Date().toISOString(),
    };

    if (existingIdx >= 0) {
      this.subscriptions[existingIdx] = item;
    } else {
      this.subscriptions.push(item);
    }

    this.saveSubscriptions();
    console.log(`[Alarms] Push subscription registered. Total subscriptions: ${this.subscriptions.length}`);
    return { success: true, count: this.subscriptions.length };
  }

  public unsubscribe(endpoint: string): { success: boolean } {
    if (!endpoint) return { success: false };
    const beforeCount = this.subscriptions.length;
    this.subscriptions = this.subscriptions.filter((s) => s.endpoint !== endpoint);
    if (this.subscriptions.length !== beforeCount) {
      this.saveSubscriptions();
    }
    return { success: true };
  }

  public syncAlarms(visits: ScheduledVisitAlarm[], prayerReminders: ScheduledPrayerAlarm[]): { success: boolean; visitsCount: number; prayerCount: number } {
    this.scheduledAlarms = {
      visits: Array.isArray(visits) ? visits : [],
      prayerReminders: Array.isArray(prayerReminders) ? prayerReminders : [],
      lastSyncAt: new Date().toISOString(),
    };
    this.saveScheduledAlarms();
    console.log(`[Alarms] Synced ${this.scheduledAlarms.visits.length} visits and ${this.scheduledAlarms.prayerReminders.length} prayer times for 24h background alarms.`);
    return {
      success: true,
      visitsCount: this.scheduledAlarms.visits.length,
      prayerCount: this.scheduledAlarms.prayerReminders.length,
    };
  }

  public async broadcastPush(payload: {
    title: string;
    body: string;
    tag?: string;
    alarmType?: 'prayer' | 'visit' | 'test';
    alarmId?: string;
    data?: any;
  }): Promise<{ sent: number; failed: number }> {
    if (this.subscriptions.length === 0) {
      console.log('[Alarms] broadcastPush called but no push subscriptions registered.');
      return { sent: 0, failed: 0 };
    }

    const payloadString = JSON.stringify({
      title: payload.title,
      body: payload.body,
      tag: payload.tag || 'ges-pastoral-alarm',
      alarmType: payload.alarmType || 'general',
      alarmId: payload.alarmId || `alarm-${Date.now()}`,
      data: payload.data || {},
      timestamp: Date.now(),
    });

    let sent = 0;
    let failed = 0;
    const expiredEndpoints: string[] = [];

    await Promise.all(
      this.subscriptions.map(async (sub) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: sub.keys,
            },
            payloadString,
            {
              TTL: 60 * 60, // 1 hour
              urgency: 'high',
            }
          );
          sent++;
        } catch (err: any) {
          failed++;
          console.warn('[Alarms] Web Push error for endpoint:', err?.message || err);
          if (err.statusCode === 404 || err.statusCode === 410) {
            expiredEndpoints.push(sub.endpoint);
          }
        }
      })
    );

    if (expiredEndpoints.length > 0) {
      this.subscriptions = this.subscriptions.filter((s) => !expiredEndpoints.includes(s.endpoint));
      this.saveSubscriptions();
      console.log(`[Alarms] Purged ${expiredEndpoints.length} expired push subscriptions.`);
    }

    console.log(`[Alarms] Push broadcast completed: ${sent} sent, ${failed} failed.`);
    return { sent, failed };
  }

  public async triggerTestBackground(delaySeconds = 5): Promise<void> {
    console.log(`[Alarms] Scheduling test background alarm push in ${delaySeconds} seconds...`);
    setTimeout(async () => {
      await this.broadcastPush({
        title: '🚨 Test Alarme Reçu (Application Fermée)',
        body: 'Le système d\'alarme 24h/24 fonctionne parfaitement même quand l\'application est fermée !',
        tag: 'ges-test-alarm',
        alarmType: 'test',
        alarmId: `test-${Date.now()}`,
      });
    }, Math.max(1, delaySeconds) * 1000);
  }

  public stopAlarm(alarmId?: string): void {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const todayStr = `${year}-${month}-${day}`;

    if (alarmId && alarmId !== 'all') {
      this.triggeredHistory.set(`stopped_${alarmId}_${todayStr}`, Date.now());

      const v = this.scheduledAlarms.visits.find((x) => x.id === alarmId);
      if (v) {
        v.alarmTriggered = true;
        this.saveScheduledAlarms();
      }
    } else {
      this.stopAllAlarms();
    }
  }

  public stopAllAlarms(): void {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const todayStr = `${year}-${month}-${day}`;

    // 2 minutes complete silence for the server push daemon
    this.globalSilenceUntil = Date.now() + 120 * 1000;

    this.scheduledAlarms.prayerReminders.forEach((r) => {
      this.triggeredHistory.set(`stopped_${r.id}_${todayStr}`, Date.now());
      if (r.time) {
        this.triggeredHistory.set(`prayer_${r.id}_${todayStr}_${r.time}`, Date.now());
      }
    });

    this.scheduledAlarms.visits.forEach((v) => {
      v.alarmTriggered = true;
      this.triggeredHistory.set(`stopped_${v.id}_${todayStr}`, Date.now());
    });
    this.saveScheduledAlarms();
  }

  public clearAllAlarms(): void {
    this.stopAllAlarms();
    this.scheduledAlarms = {
      visits: [],
      prayerReminders: [],
      lastSyncAt: new Date().toISOString(),
    };
    this.saveScheduledAlarms();
    this.triggeredHistory.clear();
    console.log('[Alarms] All scheduled alarms completely cleared from server.');
  }

  public getStatus(): any {
    return {
      activeSubscriptions: this.subscriptions.length,
      scheduledVisitsCount: this.scheduledAlarms.visits.length,
      scheduledPrayerRemindersCount: this.scheduledAlarms.prayerReminders.length,
      lastSyncAt: this.scheduledAlarms.lastSyncAt,
      vapidConfigured: !!this.vapidKeys.publicKey,
    };
  }

  // --- Background Daemon Neutralized: All alarms permanently removed ---
  private startBackgroundDaemon(): void {
    if (this.daemonInterval) {
      clearInterval(this.daemonInterval);
      this.daemonInterval = null;
    }
  }

  private checkDueAlarms(): void {
    // Alarms have been permanently removed from the application
  }
}

export const serverAlarms = new ServerAlarmsManager();

