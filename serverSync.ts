import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, 'server-data');
const STORE_FILE = path.join(DATA_DIR, 'church-store.json');

export interface ServerSyncMutation {
  type:
    | 'add_member'
    | 'update_member'
    | 'delete_member'
    | 'add_contribution'
    | 'update_contribution'
    | 'delete_contribution'
    | 'add_expense'
    | 'save_attendance'
    | 'add_event'
    | 'update_event'
    | 'delete_event'
    | 'add_pastoral'
    | 'save_home_cells'
    | 'save_trainings'
    | 'save_config'
    | 'save_collaborators'
    | 'save_team_sync_config'
    | 'save_branches'
    | 'save_pastoral_visits'
    | 'save_communion'
    | 'save_child_dedications'
    | 'save_attendance_sessions'
    | 'save_absent_followups'
    | 'save_whatsapp_groups'
    | 'save_whatsapp_broadcasts'
    | 'full_sync';
  data: any;
  actor?: {
    id?: string;
    name?: string;
    role?: string;
    phone?: string;
  };
  activity?: {
    title: string;
    description: string;
    actionType: string;
    dataSnippet?: string;
  };
  timestamp?: string;
}

export interface ChurchCloudStore {
  version: number;
  lastUpdatedAt: string;
  members: any[];
  contributions: any[];
  expenses: any[];
  attendances: any[];
  events: any[];
  trainings: any[];
  pastoralRecords: any[];
  homeCells: any[];
  branches: any[];
  pastoralVisits: any[];
  communionRecords: any[];
  childDedications: any[];
  attendanceSessions?: any[];
  absentFollowUps?: any[];
  whatsappGroups?: any[];
  whatsappBroadcasts?: any[];
  config: any;
  teamSyncConfig: any;
  teamActivities: any[];
  collaborators: any[];
  deletedIds?: {
    members?: string[];
    contributions?: string[];
    events?: string[];
  };
}

export interface SseClientMeta {
  deviceId?: string;
  accountId?: string;
  connectedAt: string;
}

class ServerSyncManager {
  private store: ChurchCloudStore;
  private sseClients: Set<Response> = new Set();
  private sseClientMeta: Map<Response, SseClientMeta> = new Map();

  constructor() {
    this.store = this.loadStoreFromDisk();
  }

  private loadStoreFromDisk(): ChurchCloudStore {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }

      if (fs.existsSync(STORE_FILE)) {
        const raw = fs.readFileSync(STORE_FILE, 'utf-8');
        const parsed = JSON.parse(raw);
        return {
          version: parsed.version || 1,
          lastUpdatedAt: parsed.lastUpdatedAt || new Date().toISOString(),
          members: Array.isArray(parsed.members) ? parsed.members : [],
          contributions: Array.isArray(parsed.contributions) ? parsed.contributions : [],
          expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
          attendances: Array.isArray(parsed.attendances) ? parsed.attendances : [],
          events: Array.isArray(parsed.events) ? parsed.events : [],
          trainings: Array.isArray(parsed.trainings) ? parsed.trainings : [],
          pastoralRecords: Array.isArray(parsed.pastoralRecords) ? parsed.pastoralRecords : [],
          homeCells: Array.isArray(parsed.homeCells) ? parsed.homeCells : [],
          branches: Array.isArray(parsed.branches) ? parsed.branches : [],
          pastoralVisits: Array.isArray(parsed.pastoralVisits) ? parsed.pastoralVisits : [],
          communionRecords: Array.isArray(parsed.communionRecords) ? parsed.communionRecords : [],
          childDedications: Array.isArray(parsed.childDedications) ? parsed.childDedications : [],
          attendanceSessions: Array.isArray(parsed.attendanceSessions) ? parsed.attendanceSessions : [],
          absentFollowUps: Array.isArray(parsed.absentFollowUps) ? parsed.absentFollowUps : [],
          whatsappGroups: Array.isArray(parsed.whatsappGroups) ? parsed.whatsappGroups : [],
          whatsappBroadcasts: Array.isArray(parsed.whatsappBroadcasts) ? parsed.whatsappBroadcasts : [],
          config: parsed.config || null,
          teamSyncConfig: parsed.teamSyncConfig || null,
          teamActivities: Array.isArray(parsed.teamActivities) ? parsed.teamActivities : [],
          collaborators: Array.isArray(parsed.collaborators) ? parsed.collaborators : [],
          deletedIds: parsed.deletedIds && typeof parsed.deletedIds === 'object' ? parsed.deletedIds : {},
        };
      }
    } catch (err) {
      console.error('[ServerSync] Error loading store from disk:', err);
    }

    return {
      version: 1,
      lastUpdatedAt: new Date().toISOString(),
      members: [],
      contributions: [],
      expenses: [],
      attendances: [],
      events: [],
      trainings: [],
      pastoralRecords: [],
      homeCells: [],
      branches: [],
      pastoralVisits: [],
      communionRecords: [],
      childDedications: [],
      attendanceSessions: [],
      absentFollowUps: [],
      whatsappGroups: [],
      whatsappBroadcasts: [],
      config: null,
      teamSyncConfig: null,
      teamActivities: [],
      collaborators: [],
    };
  }

  private saveStoreToDisk(): void {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(STORE_FILE, JSON.stringify(this.store, null, 2), 'utf-8');
    } catch (err) {
      console.error('[ServerSync] Error saving store to disk:', err);
    }
  }

  public getStore(): ChurchCloudStore {
    return this.store;
  }

  public getConnectedClientsCount(): number {
    return this.sseClients.size;
  }

  public getOnlineDeviceIds(): string[] {
    const ids = new Set<string>();
    for (const meta of this.sseClientMeta.values()) {
      if (meta.deviceId) ids.add(meta.deviceId);
    }
    return Array.from(ids);
  }

  public registerSseClient(
    res: Response,
    appVersionInfo?: any,
    clientMeta?: { deviceId?: string; accountId?: string }
  ): () => void {
    this.sseClients.add(res);
    this.sseClientMeta.set(res, {
      deviceId: clientMeta?.deviceId,
      accountId: clientMeta?.accountId,
      connectedAt: new Date().toISOString(),
    });

    // Initial message
    res.write(`data: ${JSON.stringify({
      type: 'init',
      version: this.store.version,
      lastUpdatedAt: this.store.lastUpdatedAt,
      appVersionInfo: appVersionInfo || null,
      store: this.store,
      connectedDevices: this.sseClients.size,
    })}\n\n`);

    const cleanup = () => {
      this.sseClients.delete(res);
      this.sseClientMeta.delete(res);
      this.broadcastConnectedCount();
    };

    this.broadcastConnectedCount();
    return cleanup;
  }

  private broadcastConnectedCount(): void {
    const payload = JSON.stringify({
      type: 'presence',
      connectedDevices: this.sseClients.size,
      timestamp: new Date().toISOString(),
    });
    for (const client of this.sseClients) {
      try {
        client.write(`data: ${payload}\n\n`);
      } catch {
        this.sseClients.delete(client);
        this.sseClientMeta.delete(client);
      }
    }
  }

  public broadcastMutation(mutation: ServerSyncMutation, fullStore: ChurchCloudStore): void {
    const payload = JSON.stringify({
      type: 'mutation',
      mutation,
      version: fullStore.version,
      lastUpdatedAt: fullStore.lastUpdatedAt,
      connectedDevices: this.sseClients.size,
    });

    for (const client of this.sseClients) {
      try {
        client.write(`data: ${payload}\n\n`);
      } catch {
        this.sseClients.delete(client);
        this.sseClientMeta.delete(client);
      }
    }
  }

  public broadcastEvent(eventData: any): void {
    const payload = JSON.stringify(eventData);
    for (const client of this.sseClients) {
      try {
        client.write(`data: ${payload}\n\n`);
      } catch {
        this.sseClients.delete(client);
        this.sseClientMeta.delete(client);
      }
    }
  }

  public applyMutation(mutation: ServerSyncMutation): ChurchCloudStore {
    const now = new Date().toISOString();
    this.store.version += 1;
    this.store.lastUpdatedAt = now;

    const { type, data, actor, activity } = mutation;

    switch (type) {
      case 'add_member': {
        if (data && data.id) {
          if (this.store.deletedIds?.members) {
            this.store.deletedIds.members = this.store.deletedIds.members.filter((id) => id !== data.id);
          }
          const index = this.store.members.findIndex((m) => m.id === data.id);
          if (index >= 0) {
            this.store.members[index] = data;
          } else {
            this.store.members.unshift(data);
          }
        }
        break;
      }

      case 'update_member': {
        if (data && data.id) {
          if (this.store.deletedIds?.members) {
            this.store.deletedIds.members = this.store.deletedIds.members.filter((id) => id !== data.id);
          }
          const index = this.store.members.findIndex((m) => m.id === data.id);
          if (index >= 0) {
            this.store.members[index] = { ...this.store.members[index], ...data };
          } else {
            this.store.members.unshift(data);
          }
        }
        break;
      }

      case 'delete_member': {
        if (data && data.id) {
          this.store.members = this.store.members.filter((m) => m.id !== data.id);
          this.store.deletedIds = this.store.deletedIds || {};
          const list = new Set(this.store.deletedIds.members || []);
          list.add(data.id);
          this.store.deletedIds.members = Array.from(list).slice(-300);
        }
        break;
      }

      case 'add_contribution': {
        if (data && data.id) {
          const index = this.store.contributions.findIndex((c) => c.id === data.id);
          if (index >= 0) {
            this.store.contributions[index] = data;
          } else {
            this.store.contributions.unshift(data);
          }
        }
        break;
      }

      case 'update_contribution': {
        if (data && data.id) {
          const index = this.store.contributions.findIndex((c) => c.id === data.id);
          if (index >= 0) {
            this.store.contributions[index] = { ...this.store.contributions[index], ...data };
          }
        }
        break;
      }

      case 'delete_contribution': {
        if (data && data.id) {
          this.store.contributions = this.store.contributions.filter((c) => c.id !== data.id);
          this.store.deletedIds = this.store.deletedIds || {};
          const list = new Set(this.store.deletedIds.contributions || []);
          list.add(data.id);
          this.store.deletedIds.contributions = Array.from(list).slice(-300);
        }
        break;
      }

      case 'add_expense': {
        if (data && data.id) {
          const index = this.store.expenses.findIndex((e) => e.id === data.id);
          if (index >= 0) {
            this.store.expenses[index] = data;
          } else {
            this.store.expenses.unshift(data);
          }
        }
        break;
      }

      case 'save_attendance': {
        if (data && data.id) {
          const index = this.store.attendances.findIndex((a) => a.id === data.id);
          if (index >= 0) {
            this.store.attendances[index] = data;
          } else {
            this.store.attendances.unshift(data);
          }
        } else if (Array.isArray(data)) {
          this.store.attendances = data;
        }
        break;
      }

      case 'add_event': {
        if (data && data.id) {
          const index = this.store.events.findIndex((e) => e.id === data.id);
          if (index >= 0) {
            this.store.events[index] = data;
          } else {
            this.store.events.unshift(data);
          }
        }
        break;
      }

      case 'update_event': {
        if (data && data.id) {
          const index = this.store.events.findIndex((e) => e.id === data.id);
          if (index >= 0) {
            this.store.events[index] = { ...this.store.events[index], ...data };
          }
        }
        break;
      }

      case 'delete_event': {
        if (data && data.id) {
          this.store.events = this.store.events.filter((e) => e.id !== data.id);
          this.store.deletedIds = this.store.deletedIds || {};
          const list = new Set(this.store.deletedIds.events || []);
          list.add(data.id);
          this.store.deletedIds.events = Array.from(list).slice(-300);
        }
        break;
      }

      case 'add_pastoral': {
        if (data && data.id) {
          this.store.pastoralRecords.unshift(data);
        }
        break;
      }

      case 'save_home_cells': {
        if (Array.isArray(data)) {
          this.store.homeCells = data;
        }
        break;
      }

      case 'save_trainings': {
        if (Array.isArray(data)) {
          this.store.trainings = data;
        }
        break;
      }

      case 'save_config': {
        if (data) {
          this.store.config = { ...this.store.config, ...data };
        }
        break;
      }

      case 'save_collaborators': {
        if (Array.isArray(data)) {
          this.store.collaborators = data;
        }
        break;
      }

      case 'save_team_sync_config': {
        if (data && typeof data === 'object') {
          const { collaborators: incomingCollabs, ...rest } = data;
          this.store.teamSyncConfig = { ...(this.store.teamSyncConfig || {}), ...rest };
          if (Array.isArray(incomingCollabs)) {
            this.store.collaborators = incomingCollabs;
          }
        }
        break;
      }

      case 'save_branches': {
        if (Array.isArray(data)) {
          this.store.branches = data;
        }
        break;
      }

      case 'save_pastoral_visits': {
        if (Array.isArray(data)) {
          this.store.pastoralVisits = data;
        }
        break;
      }

      case 'save_communion': {
        if (Array.isArray(data)) {
          this.store.communionRecords = data;
        }
        break;
      }

      case 'save_child_dedications': {
        if (Array.isArray(data)) {
          this.store.childDedications = data;
        }
        break;
      }

      case 'save_attendance_sessions': {
        if (Array.isArray(data)) {
          this.store.attendanceSessions = data;
        }
        break;
      }

      case 'save_absent_followups': {
        if (Array.isArray(data)) {
          this.store.absentFollowUps = data;
        }
        break;
      }

      case 'save_whatsapp_groups': {
        if (Array.isArray(data)) {
          this.store.whatsappGroups = data;
        }
        break;
      }

      case 'save_whatsapp_broadcasts': {
        if (Array.isArray(data)) {
          this.store.whatsappBroadcasts = data;
        }
        break;
      }

      case 'full_sync': {
        if (data) {
          const delMembers = new Set(this.store.deletedIds?.members || []);
          const delContribs = new Set(this.store.deletedIds?.contributions || []);
          const delEvents = new Set(this.store.deletedIds?.events || []);

          if (Array.isArray(data.members) && data.members.length > 0) {
            this.store.members = this.mergeById(this.store.members, data.members).filter((m) => !delMembers.has(m.id));
          }
          if (Array.isArray(data.contributions) && data.contributions.length > 0) {
            this.store.contributions = this.mergeById(this.store.contributions, data.contributions).filter((c) => !delContribs.has(c.id));
          }
          if (Array.isArray(data.expenses) && data.expenses.length > 0) {
            this.store.expenses = this.mergeById(this.store.expenses, data.expenses);
          }
          if (Array.isArray(data.attendances) && data.attendances.length > 0) {
            this.store.attendances = this.mergeById(this.store.attendances, data.attendances);
          }
          if (Array.isArray(data.events) && data.events.length > 0) {
            this.store.events = this.mergeById(this.store.events, data.events).filter((e) => !delEvents.has(e.id));
          }
          if (Array.isArray(data.trainings) && data.trainings.length > 0) {
            this.store.trainings = this.mergeById(this.store.trainings, data.trainings);
          }
          if (Array.isArray(data.pastoralRecords) && data.pastoralRecords.length > 0) {
            this.store.pastoralRecords = this.mergeById(this.store.pastoralRecords, data.pastoralRecords);
          }
          if (Array.isArray(data.homeCells) && data.homeCells.length > 0) {
            this.store.homeCells = this.mergeById(this.store.homeCells, data.homeCells);
          }
          if (Array.isArray(data.branches) && data.branches.length > 0) {
            this.store.branches = this.mergeById(this.store.branches, data.branches);
          }
          if (Array.isArray(data.pastoralVisits) && data.pastoralVisits.length > 0) {
            this.store.pastoralVisits = this.mergeById(this.store.pastoralVisits, data.pastoralVisits);
          }
          if (Array.isArray(data.communionRecords) && data.communionRecords.length > 0) {
            this.store.communionRecords = this.mergeById(this.store.communionRecords, data.communionRecords);
          }
          if (Array.isArray(data.childDedications) && data.childDedications.length > 0) {
            this.store.childDedications = this.mergeById(this.store.childDedications, data.childDedications);
          }
          if (Array.isArray(data.attendanceSessions) && data.attendanceSessions.length > 0) {
            this.store.attendanceSessions = this.mergeById(this.store.attendanceSessions || [], data.attendanceSessions);
          }
          if (Array.isArray(data.absentFollowUps) && data.absentFollowUps.length > 0) {
            this.store.absentFollowUps = this.mergeById(this.store.absentFollowUps || [], data.absentFollowUps);
          }
          if (Array.isArray(data.whatsappGroups) && data.whatsappGroups.length > 0) {
            this.store.whatsappGroups = this.mergeById(this.store.whatsappGroups || [], data.whatsappGroups);
          }
          if (Array.isArray(data.whatsappBroadcasts) && data.whatsappBroadcasts.length > 0) {
            this.store.whatsappBroadcasts = this.mergeById(this.store.whatsappBroadcasts || [], data.whatsappBroadcasts);
          }
          if (Array.isArray(data.collaborators) && data.collaborators.length > 0) {
            this.store.collaborators = this.mergeById(this.store.collaborators, data.collaborators);
          }
          if (data.teamSyncConfig && typeof data.teamSyncConfig === 'object') {
            const { collaborators: incomingCollabs, ...rest } = data.teamSyncConfig;
            this.store.teamSyncConfig = { ...(this.store.teamSyncConfig || {}), ...rest };
            if (Array.isArray(incomingCollabs) && incomingCollabs.length > 0) {
              this.store.collaborators = this.mergeById(this.store.collaborators, incomingCollabs);
            }
          }
          if (data.config) {
            this.store.config = { ...this.store.config, ...data.config };
          }
        }
        break;
      }
    }

    // Record activity for pastor review
    if (activity) {
      const activityRecord = {
        id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        collaboratorId: actor?.id,
        collaboratorName: actor?.name || 'Collaborateur',
        role: actor?.role || 'collaborator',
        title: activity.title,
        description: activity.description,
        actionType: activity.actionType || 'sync_update',
        dataSnippet: activity.dataSnippet,
        timestamp: now,
      };

      this.store.teamActivities.unshift(activityRecord);
      if (this.store.teamActivities.length > 200) {
        this.store.teamActivities = this.store.teamActivities.slice(0, 200);
      }
    }

    this.saveStoreToDisk();
    this.broadcastMutation(mutation, this.store);
    return this.store;
  }

  private mergeById(existingList: any[], incomingList: any[]): any[] {
    const map = new Map<string, any>();
    for (const item of existingList) {
      if (item && item.id) map.set(item.id, item);
    }
    for (const item of incomingList) {
      if (!item || !item.id) continue;
      const existing = map.get(item.id);
      if (existing && existing.updatedAt) {
        const existingTime = new Date(existing.updatedAt).getTime();
        const incomingTime = item.updatedAt ? new Date(item.updatedAt).getTime() : 0;
        if (!Number.isNaN(existingTime) && existingTime > incomingTime) {
          continue;
        }
      }
      map.set(item.id, item);
    }
    return Array.from(map.values());
  }

  private normalizeDigits(val: string): string {
    return (val || '').replace(/[^\d]/g, '');
  }

  private normalizeText(val: string): string {
    return (val || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  private getEffectiveChurchMeta() {
    const cfg = this.store.config || {};
    const teamCfg = this.store.teamSyncConfig || {};
    const phone = teamCfg.churchMasterPhone || cfg.phone || '+225 07 00 12 34 56';
    const cleanPhoneDigits = this.normalizeDigits(phone);
    const derivedCode = `GES-${cleanPhoneDigits.slice(-4) || '7749'}`;

    return {
      churchName: cfg.churchName || 'Grande Mission Évangélique et Réveil',
      acronym: cfg.acronym || 'GES',
      leadPastor: cfg.leadPastor || 'Pasteur Principal & Fondateur',
      address: cfg.address || '',
      logoUrl: cfg.logoUrl || '/church-logo.svg',
      churchMasterPhone: phone,
      churchMasterGoogleEmail: teamCfg.churchMasterGoogleEmail || cfg.email || 'contact@eglise-pro.org',
      churchCommunityCode: (teamCfg.churchCommunityCode || derivedCode).toUpperCase(),
    };
  }

  private getEffectiveCollaborators(): any[] {
    const defaults: any[] = [
      {
        id: 'collab-region-1',
        name: 'Pasteur Principal de Région',
        phone: '+225 07 00 00 10',
        role: 'pasteur_region',
        password: '1111',
        churchIdentifier: 'GES-7749',
        isActive: true,
        createdAt: new Date().toISOString(),
        reportsToRole: 'fondateur',
        reportsToName: 'Pasteur Fondateur / Présidence',
        assignedRegionOrBranch: 'Région Principale',
        liaisonCode: 'PRES-REG-1111',
        parentLiaisonCode: 'PRES-7749',
        leaderMasterCode: 'REG-7749',
        generatedByRole: 'fondateur',
        generatedByName: 'Pasteur Fondateur / Présidence',
        notes: 'Supervision des pasteurs locaux, églises annexes et missionnaires de la région',
      },
      {
        id: 'collab-sec-1',
        name: 'Secrétariat Général',
        phone: '+225 07 00 00 01',
        role: 'secretariat',
        password: '2345',
        churchIdentifier: 'GES-7749',
        isActive: true,
        createdAt: new Date().toISOString(),
        reportsToRole: 'fondateur',
        reportsToName: 'Pasteur Fondateur / Présidence',
        liaisonCode: 'PRES-SEC-2345',
        parentLiaisonCode: 'PRES-7749',
        generatedByRole: 'fondateur',
        generatedByName: 'Pasteur Fondateur / Présidence',
        notes: 'Administration générale, enregistrement des membres, fiches de baptême et rapports',
      },
      {
        id: 'collab-tresor-1',
        name: 'Trésorerie Générale',
        phone: '+225 07 00 00 02',
        role: 'tresorier',
        password: '3456',
        churchIdentifier: 'GES-7749',
        isActive: true,
        createdAt: new Date().toISOString(),
        reportsToRole: 'fondateur',
        reportsToName: 'Pasteur Fondateur / Présidence',
        liaisonCode: 'PRES-TRES-3456',
        parentLiaisonCode: 'PRES-7749',
        generatedByRole: 'fondateur',
        generatedByName: 'Pasteur Fondateur / Présidence',
        notes: 'Gestion financière générale : dîmes, offrandes de culte, dons et dépenses',
      },
      {
        id: 'collab-pasteur-1',
        name: 'Pasteur Principal Local',
        phone: '+225 07 00 00 11',
        role: 'pasteur',
        password: '1234',
        churchIdentifier: 'GES-7749',
        isActive: true,
        createdAt: new Date().toISOString(),
        reportsToRole: 'pasteur_region',
        reportsToCollaboratorId: 'collab-region-1',
        reportsToName: 'Pasteur Principal de Région',
        assignedRegionOrBranch: 'Église Principale',
        liaisonCode: 'REG-LOC-1234',
        parentLiaisonCode: 'REG-7749',
        leaderMasterCode: 'LOC-7749',
        generatedByRole: 'pasteur_region',
        generatedByName: 'Pasteur Principal de Région',
        notes: 'Direction pastorale locale complète sans restriction',
      },
      {
        id: 'collab-annexe-1',
        name: 'Pasteur Église Annexe',
        phone: '+225 07 00 00 06',
        role: 'pasteur_annexe',
        password: '1122',
        churchIdentifier: 'GES-7749',
        isActive: true,
        createdAt: new Date().toISOString(),
        reportsToRole: 'pasteur_region',
        reportsToCollaboratorId: 'collab-region-1',
        reportsToName: 'Pasteur Principal de Région',
        assignedRegionOrBranch: 'Église Annexe 1',
        liaisonCode: 'REG-ANN-1122',
        parentLiaisonCode: 'REG-7749',
        leaderMasterCode: 'ANN-7749',
        generatedByRole: 'pasteur_region',
        generatedByName: 'Pasteur Principal de Région',
        notes: 'Fonctionnement pastoral complet sans restriction pour son église annexe',
      },
      {
        id: 'collab-mission-1',
        name: 'Corps Missionnaire',
        phone: '+225 07 00 00 05',
        role: 'missionnaire',
        password: '7890',
        churchIdentifier: 'GES-7749',
        isActive: true,
        createdAt: new Date().toISOString(),
        reportsToRole: 'pasteur_region',
        reportsToCollaboratorId: 'collab-region-1',
        reportsToName: 'Pasteur Principal de Région',
        assignedRegionOrBranch: 'Champ Missionnaire',
        liaisonCode: 'REG-MISS-7890',
        parentLiaisonCode: 'REG-7749',
        leaderMasterCode: 'MISS-7749',
        generatedByRole: 'pasteur_region',
        generatedByName: 'Pasteur Principal de Région',
        notes: 'Fonctionnement pastoral complet sans restriction sur les champs missionnaires',
      },
      {
        id: 'collab-proto-1',
        name: 'Protocole & Accueil',
        phone: '+225 07 00 00 03',
        role: 'protocole',
        password: '4567',
        churchIdentifier: 'GES-7749',
        isActive: true,
        createdAt: new Date().toISOString(),
        reportsToRole: 'pasteur',
        reportsToCollaboratorId: 'collab-pasteur-1',
        reportsToName: 'Pasteur Principal / Direction Locale',
        liaisonCode: 'LOC-PROT-4567',
        parentLiaisonCode: 'LOC-7749',
        generatedByRole: 'pasteur',
        generatedByName: 'Pasteur Principal Local',
        notes: 'Comptage des présences aux cultes et accueil des nouveaux convertis',
      },
      {
        id: 'collab-comm-1',
        name: 'Service Communication & Suivi',
        phone: '+225 07 00 00 07',
        role: 'communication',
        password: '5678',
        churchIdentifier: 'GES-7749',
        isActive: true,
        createdAt: new Date().toISOString(),
        reportsToRole: 'pasteur',
        reportsToCollaboratorId: 'collab-pasteur-1',
        reportsToName: 'Pasteur Principal / Direction Locale',
        liaisonCode: 'LOC-COMM-5678',
        parentLiaisonCode: 'LOC-7749',
        generatedByRole: 'pasteur',
        generatedByName: 'Pasteur Principal Local',
        notes: 'Suivi des absences, appels pastoraux et communication communautaire',
      },
      {
        id: 'collab-biens-1',
        name: 'Gestion des Biens & Patrimoine',
        phone: '+225 07 00 00 04',
        role: 'gestionnaire_biens',
        password: '6789',
        churchIdentifier: 'GES-7749',
        isActive: true,
        createdAt: new Date().toISOString(),
        reportsToRole: 'pasteur',
        reportsToCollaboratorId: 'collab-pasteur-1',
        reportsToName: 'Pasteur Principal / Direction Locale',
        liaisonCode: 'LOC-BIEN-6789',
        parentLiaisonCode: 'LOC-7749',
        generatedByRole: 'pasteur',
        generatedByName: 'Pasteur Principal Local',
        notes: 'Inventaire du patrimoine, achats, dons volontaires, sorties, prêts et suivi des retours',
      },
    ];

    if (!Array.isArray(this.store.collaborators) || this.store.collaborators.length === 0) {
      return defaults;
    }

    const defaultById = new Map(defaults.map((d) => [d.id, d]));
    const shortTagByRole: Record<string, string> = {
      fondateur: 'PRES',
      pasteur_region: 'REG',
      secretariat: 'SEC',
      tresorier: 'TRES',
      pasteur: 'LOC',
      pasteur_annexe: 'ANN',
      missionnaire: 'MISS',
      protocole: 'PROT',
      communication: 'COMM',
      gestionnaire_biens: 'BIEN',
    };

    const hydrated = this.store.collaborators.map((c: any) => {
      const def = defaultById.get(c.id);
      const reportsTo =
        c.reportsToRole ||
        def?.reportsToRole ||
        (['pasteur_region', 'secretariat', 'tresorier'].includes(c.role)
          ? 'fondateur'
          : ['pasteur', 'pasteur_annexe', 'missionnaire'].includes(c.role)
            ? 'pasteur_region'
            : 'pasteur');
      const prefix =
        reportsTo === 'fondateur' ? 'PRES' : reportsTo === 'pasteur_region' ? 'REG' : 'LOC';
      const parentLiaisonCode =
        c.parentLiaisonCode ||
        def?.parentLiaisonCode ||
        (prefix === 'PRES'
          ? this.store.teamSyncConfig?.hierarchyLiaisonCodes?.fondateurCode || 'PRES-7749'
          : prefix === 'REG'
            ? this.store.teamSyncConfig?.hierarchyLiaisonCodes?.regionCode || 'REG-7749'
            : this.store.teamSyncConfig?.hierarchyLiaisonCodes?.localCode || 'LOC-7749');
      const shortTag = shortTagByRole[c.role] || 'COL';
      const pwdTail = String(c.password || '0000').replace(/[^A-Z0-9]/gi, '').slice(-4).toUpperCase() || '0000';
      const liaisonCode = c.liaisonCode || def?.liaisonCode || `${prefix}-${shortTag}-${pwdTail}`;

      return {
        ...(def || {}),
        ...c,
        reportsToRole: reportsTo,
        reportsToName: c.reportsToName || def?.reportsToName,
        parentLiaisonCode,
        liaisonCode,
        leaderMasterCode: c.leaderMasterCode || def?.leaderMasterCode,
      };
    });

    // Also include any newly introduced default hierarchical accounts (e.g., annexe, missionnaire, region) if not yet synced
    const existingIds = new Set(hydrated.map((c: any) => c.id));
    for (const def of defaults) {
      if (!existingIds.has(def.id)) {
        hydrated.push(def);
      }
    }

    return hydrated;
  }

  public verifyChurchIdentifier(rawIdentifier: string): {
    matched: boolean;
    matchedBy?: 'code' | 'phone' | 'google' | 'branch';
    church?: ReturnType<ServerSyncManager['getEffectiveChurchMeta']>;
  } {
    const input = (rawIdentifier || '').trim();
    if (!input) return { matched: false };

    const meta = this.getEffectiveChurchMeta();
    const normInput = this.normalizeText(input);
    const inputNoDash = normInput.replace(/[\s\-_.]/g, '');
    const inputDigits = this.normalizeDigits(input);

    // Build known codes / phones / emails for primary church (including hierarchical liaison codes)
    const teamLiaison = this.store.teamSyncConfig?.hierarchyLiaisonCodes || {};
    const collabCodes = this.getEffectiveCollaborators()
      .flatMap((c: any) => [c.churchIdentifier, c.liaisonCode, c.parentLiaisonCode, c.leaderMasterCode])
      .filter(Boolean)
      .map((val: string) => this.normalizeText(String(val)).replace(/[\s\-_.]/g, ''));

    const candidateCodes = new Set<string>([
      this.normalizeText(meta.churchCommunityCode).replace(/[\s\-_.]/g, ''),
      this.normalizeText(teamLiaison.fondateurCode || '').replace(/[\s\-_.]/g, ''),
      this.normalizeText(teamLiaison.regionCode || '').replace(/[\s\-_.]/g, ''),
      this.normalizeText(teamLiaison.localCode || '').replace(/[\s\-_.]/g, ''),
      ...collabCodes,
      'ges7749',
      'pres7749',
      'reg7749',
      'loc7749',
      'ges3456',
    ].filter(Boolean));

    const candidatePhones = new Set<string>(
      [
        meta.churchMasterPhone,
        this.store.config?.phone,
        '+2250700123456',
        '+22507000000',
      ]
        .filter(Boolean)
        .map((p) => this.normalizeDigits(String(p)))
        .filter((d) => d.length >= 6)
    );

    const candidateEmails = new Set<string>(
      [
        meta.churchMasterGoogleEmail,
        this.store.config?.email,
        'contact@eglise-pro.org',
        'eglise.gespro@gmail.com',
      ]
        .filter(Boolean)
        .map((e) => this.normalizeText(String(e)))
    );

    // 1. Check Email / Google Account
    if (normInput.includes('@')) {
      if (candidateEmails.has(normInput)) {
        return { matched: true, matchedBy: 'google', church: meta };
      }
    }

    // 2. Check Community Code
    if (candidateCodes.has(inputNoDash)) {
      return { matched: true, matchedBy: 'code', church: meta };
    }

    // 3. Check Phone (exact digits or trailing 8 digits)
    if (inputDigits.length >= 6) {
      for (const knownPhone of candidatePhones) {
        if (
          knownPhone === inputDigits ||
          (inputDigits.length >= 8 && knownPhone.endsWith(inputDigits.slice(-8))) ||
          (knownPhone.length >= 8 && inputDigits.endsWith(knownPhone.slice(-8)))
        ) {
          return { matched: true, matchedBy: 'phone', church: meta };
        }
      }
    }

    // 4. Check Branches / Parishes
    for (const b of this.store.branches || []) {
      const bPhoneDigits = this.normalizeDigits(b.pastorPhone || '');
      const bEmail = this.normalizeText(b.pastorEmail || '');
      const bName = this.normalizeText(b.name || '');
      if (normInput.includes('@') && bEmail && bEmail === normInput) {
        return {
          matched: true,
          matchedBy: 'branch',
          church: {
            ...meta,
            churchName: b.name || meta.churchName,
            churchMasterPhone: b.pastorPhone || meta.churchMasterPhone,
            churchMasterGoogleEmail: b.pastorEmail || meta.churchMasterGoogleEmail,
            leadPastor: b.pastorName || meta.leadPastor,
          },
        };
      }
      if (
        inputDigits.length >= 8 &&
        bPhoneDigits.length >= 8 &&
        bPhoneDigits.slice(-8) === inputDigits.slice(-8)
      ) {
        return {
          matched: true,
          matchedBy: 'branch',
          church: {
            ...meta,
            churchName: b.name || meta.churchName,
            churchMasterPhone: b.pastorPhone || meta.churchMasterPhone,
            churchMasterGoogleEmail: b.pastorEmail || meta.churchMasterGoogleEmail,
            leadPastor: b.pastorName || meta.leadPastor,
          },
        };
      }
      if (bName && normInput.length >= 5 && bName.includes(normInput)) {
        return { matched: true, matchedBy: 'branch', church: meta };
      }
    }

    return { matched: false };
  }

  public retrieveCollaboratorAccess(
    churchIdentifier: string,
    collaboratorQuery: string
  ): {
    success: boolean;
    suspended?: boolean;
    error?: string;
    church?: ReturnType<ServerSyncManager['getEffectiveChurchMeta']>;
    collaborator?: any;
  } {
    const verification = this.verifyChurchIdentifier(churchIdentifier);
    if (!verification.matched || !verification.church) {
      return {
        success: false,
        error: "Code église, numéro officiel ou compte Google introuvable. Vérifiez l'identifiant communiqué par votre Pasteur.",
      };
    }

    const q = (collaboratorQuery || '').trim();
    if (!q) {
      return {
        success: false,
        error: 'Veuillez saisir votre numéro de téléphone WhatsApp ou votre nom complet enregistré par le Pasteur.',
      };
    }

    const qNorm = this.normalizeText(q);
    const qNoDash = qNorm.replace(/[\s\-_.]/g, '');
    const qDigits = this.normalizeDigits(q);
    const collabs = this.getEffectiveCollaborators();

    const matched = collabs.find((c) => {
      const cPhoneDigits = this.normalizeDigits(c.phone || '');
      const cNameNorm = this.normalizeText(c.name || '');
      const cEmailNorm = this.normalizeText(c.email || '');
      const cLiaisonNoDash = this.normalizeText(c.liaisonCode || '').replace(/[\s\-_.]/g, '');
      const cPassNoDash = this.normalizeText(c.password || '').replace(/[\s\-_.]/g, '');

      if (cLiaisonNoDash && qNoDash && cLiaisonNoDash === qNoDash) {
        return true;
      }
      if (cPassNoDash && qNoDash.length >= 4 && cPassNoDash === qNoDash) {
        return true;
      }
      if (qNorm.includes('@') && cEmailNorm && cEmailNorm === qNorm) {
        return true;
      }
      if (qDigits.length >= 6 && cPhoneDigits.length >= 6) {
        if (
          cPhoneDigits === qDigits ||
          (qDigits.length >= 8 && cPhoneDigits.endsWith(qDigits.slice(-8))) ||
          (cPhoneDigits.length >= 8 && qDigits.endsWith(cPhoneDigits.slice(-8)))
        ) {
          return true;
        }
      }
      if (qNorm.length >= 3 && cNameNorm) {
        if (cNameNorm === qNorm || cNameNorm.includes(qNorm) || qNorm.includes(cNameNorm)) {
          return true;
        }
      }
      return false;
    });

    if (!matched) {
      return {
        success: false,
        error: "Aucun accès attribué pour ce code de liaison, nom ou numéro dans cette église.",
      };
    }

    if (!matched.isActive) {
      return {
        success: false,
        suspended: true,
        error: "Votre accès collaborateur est actuellement suspendu par le Pasteur Principal.",
      };
    }

    return {
      success: true,
      church: verification.church,
      collaborator: {
        id: matched.id,
        name: matched.name,
        phone: matched.phone,
        email: matched.email,
        role: matched.role,
        password: matched.password,
        churchIdentifier: matched.churchIdentifier || verification.church.churchCommunityCode,
        notes: matched.notes,
        isActive: matched.isActive,
        createdAt: matched.createdAt,
        reportsToRole: matched.reportsToRole,
        reportsToName: matched.reportsToName,
        assignedRegionOrBranch: matched.assignedRegionOrBranch,
        liaisonCode: matched.liaisonCode,
        parentLiaisonCode: matched.parentLiaisonCode,
        leaderMasterCode: matched.leaderMasterCode,
        generatedByRole: matched.generatedByRole,
        generatedByName: matched.generatedByName,
      },
    };
  }
}

export const serverSync = new ServerSyncManager();
