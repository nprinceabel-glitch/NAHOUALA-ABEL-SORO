import { StorageService } from './storage';
import { ChurchTeamSync } from './churchTeamSyncService';
import { SecurityService, ROLE_DEFINITIONS } from '../lib/permissions';
import { AlarmSound } from './alarmSound';
import { appUpdateService } from './appUpdateService';
import { CreatorLicenseService } from './creatorLicenseService';
import { LicenseService } from './licenseService';
import { Member, Contribution, ChurchExpense, ServiceAttendance, ChurchEvent, TrainingProgram, PastoralCareRecord, HomeCell, ChurchConfig } from '../types';

export type SyncStatus = 'connected' | 'connecting' | 'offline' | 'synced';

export interface PastorNotificationDetail {
  id: string;
  title: string;
  description: string;
  actorName: string;
  actorRole: string;
  timestamp: string;
  dataSnippet?: string;
}

class CloudSyncServiceManager {
  private eventSource: EventSource | null = null;
  private status: SyncStatus = 'connecting';
  private connectedDevices: number = 1;
  private lastSyncTime: Date | null = null;
  private reconnectTimeout: any = null;
  private pollInterval: any = null;
  private isInitialSyncDone: boolean = false;
  private isPushingMutation: boolean = false;
  private clientId: string = `cli-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  constructor() {
    // Auto-start when in browser
    if (typeof window !== 'undefined') {
      // Defer slightly to allow storage initialization
      setTimeout(() => {
        this.startSync();
      }, 500);
    }
  }

  public getStatus(): { status: SyncStatus; connectedDevices: number; lastSyncTime: Date | null } {
    return {
      status: this.status,
      connectedDevices: this.connectedDevices,
      lastSyncTime: this.lastSyncTime,
    };
  }

  public startSync(): void {
    if (typeof window === 'undefined') return;

    this.connectSse();
    this.startPeriodicSyncCheck();

    window.addEventListener('online', () => {
      this.connectSse();
      this.flushPendingMutations();
      this.pullServerState();
    });

    // When an installed mobile/desktop PWA resumes from background, immediately re-sync
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        if (!this.eventSource || this.eventSource.readyState === EventSource.CLOSED) {
          this.connectSse();
        }
        this.flushPendingMutations();
        this.pullServerState(true);
      }
    });

    window.addEventListener('focus', () => {
      if (navigator.onLine) {
        this.pullServerState(true);
      }
    });

    window.addEventListener('ges-push-team-sync', (e: any) => {
      if (e?.detail) {
        this.pushMutation('save_team_sync_config', e.detail);
      }
    });
  }

  private connectSse(): void {
    if (this.eventSource) {
      try {
        this.eventSource.close();
      } catch {}
      this.eventSource = null;
    }

    try {
      this.status = 'connecting';
      this.notifyStatusChange();

      const deviceId = encodeURIComponent(LicenseService.getOrCreateDeviceId());
      const accountId = encodeURIComponent(LicenseService.getOrCreateAccountId());
      const es = new EventSource(`/api/sync/stream?deviceId=${deviceId}&accountId=${accountId}`);
      this.eventSource = es;

      es.onopen = () => {
        this.status = 'connected';
        this.notifyStatusChange();
      };

      es.onmessage = (event) => {
        try {
          if (!event.data || event.data.startsWith(':')) return; // Ignore heartbeats
          const message = JSON.parse(event.data);
          this.handleIncomingServerMessage(message);
        } catch (err) {
          console.error('[CloudSync] Error parsing SSE message:', err);
        }
      };

      es.onerror = () => {
        this.status = 'offline';
        this.notifyStatusChange();
        try {
          es.close();
        } catch {}
        this.eventSource = null;

        // Auto-reconnect after 4s
        if (this.reconnectTimeout) clearTimeout(this.reconnectTimeout);
        this.reconnectTimeout = setTimeout(() => {
          this.connectSse();
          this.pullServerState();
        }, 4000);
      };
    } catch (err) {
      this.status = 'offline';
      this.notifyStatusChange();
    }
  }

  private startPeriodicSyncCheck(): void {
    if (this.pollInterval) clearInterval(this.pollInterval);
    // Periodically verify with server every 8 seconds (acts as resilient fallback)
    this.pollInterval = setInterval(() => {
      this.pullServerState(true);
    }, 8000);
  }

  private notifyStatusChange(): void {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('ges-cloud-sync-status', {
          detail: {
            status: this.status,
            connectedDevices: this.connectedDevices,
            lastSyncTime: this.lastSyncTime,
          },
        })
      );
    }
  }

  // --- Handle Incoming Messages from Server (SSE) ---
  private handleIncomingServerMessage(message: any): void {
    if (!message || !message.type) return;

    if (message.type === 'presence') {
      this.connectedDevices = message.connectedDevices || 1;
      this.notifyStatusChange();
      return;
    }

    if (message.type === 'init') {
      if (message.appVersionInfo) {
        appUpdateService.handleServerVersionHint(message.appVersionInfo);
      }
      this.handleServerInit(message.store);
      return;
    }

    if (message.type === 'alarm_stopped') {
      AlarmSound.stopAll();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('ges-all-alarms-stopped'));
      }
      return;
    }

    if (message.type === 'license_registry_updated') {
      const myDeviceId = LicenseService.getOrCreateDeviceId();
      const myAccountId = LicenseService.getOrCreateAccountId();

      if (message.registry) {
        CreatorLicenseService.applyServerRegistry(message.registry);
      } else {
        if (
          (message.deletedDeviceId && message.deletedDeviceId === myDeviceId) ||
          (message.deletedAccountId && message.deletedAccountId === myAccountId)
        ) {
          const localLic = LicenseService.getLicenseInfo();
          if (!localLic.isCreatorMaster) {
            LicenseService.setAccountDeleted(
              true,
              "Cet appareil ou compte a été désactivé à distance par le concepteur."
            );
          }
        } else if (
          typeof window !== 'undefined' &&
          (!message.targetDeviceId ||
            message.targetDeviceId === myDeviceId ||
            message.targetAccountId === myAccountId ||
            message.restoredDeviceId === myDeviceId)
        ) {
          window.dispatchEvent(new CustomEvent('ges-force-license-heartbeat'));
        }
      }

      if (CreatorLicenseService.hasValidCreatorSession()) {
        CreatorLicenseService.fetchServerRegistry().catch(() => {});
      }
      return;
    }

    if (message.type === 'creator_config_updated' && message.config) {
      try {
        localStorage.setItem('ges_creator_payment_config_v1', JSON.stringify(message.config));
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('ges-creator-config-updated'));
        }
      } catch {}
      return;
    }

    if (message.type === 'mutation') {
      this.handleServerMutation(message.mutation);
      return;
    }
  }

  private isDifferentLocalChurchAccount(serverStore: any): boolean {
    if (typeof window === 'undefined' || !serverStore) return false;
    if (!ChurchTeamSync.hasExistingAccountOrSavedData()) return false;

    const norm = (val?: string) => (val || '').replace(/[\s\-_]/g, '').toUpperCase();
    const localSync = ChurchTeamSync.getConnectionConfig();
    const localLink = ChurchTeamSync.getDeviceChurchLink();
    const localCode = norm(localLink.churchCode || localSync.churchCommunityCode);
    const serverCode = norm(serverStore?.teamSyncConfig?.churchCommunityCode);

    return Boolean(localCode && serverCode && localCode !== serverCode);
  }

  private handleServerInit(serverStore: any): void {
    if (!serverStore) return;

    // Never allow a remote store from a different church code to overwrite an existing installed account's data
    if (this.isDifferentLocalChurchAccount(serverStore)) {
      this.isInitialSyncDone = true;
      this.lastSyncTime = new Date();
      this.notifyStatusChange();
      return;
    }

    const hasServerData =
      (typeof serverStore.version === 'number' && serverStore.version > 1) ||
      Boolean(serverStore.config) ||
      (serverStore.members && serverStore.members.length > 0) ||
      (serverStore.contributions && serverStore.contributions.length > 0) ||
      (serverStore.attendances && serverStore.attendances.length > 0) ||
      (serverStore.events && serverStore.events.length > 0) ||
      (serverStore.trainings && serverStore.trainings.length > 0) ||
      (serverStore.collaborators && serverStore.collaborators.length > 0);

    const localMembers = StorageService.getMembers();
    const hasLocalData = localMembers && localMembers.length > 0;

    // If server is fresh but local client has existing data (e.g. pastor first connects), seed server
    if (!hasServerData && hasLocalData && !this.isInitialSyncDone) {
      this.pushFullSync();
      this.isInitialSyncDone = true;
      return;
    }

    // Merge server data into local storage
    if (hasServerData) {
      this.mergeServerStoreLocally(serverStore);
    }

    this.isInitialSyncDone = true;
    this.lastSyncTime = new Date();
    this.notifyStatusChange();
  }

  private handleServerMutation(mutation: any): void {
    if (!mutation || !mutation.type) return;

    // If this mutation originated from this exact browser tab/session, skip re-applying
    const activeCollab = ChurchTeamSync.getActiveCollaboratorSession();
    const isSelfClient = Boolean(mutation.actor?.clientId && mutation.actor.clientId === this.clientId);
    const isSelfMutation =
      isSelfClient ||
      (activeCollab &&
        mutation.actor &&
        mutation.actor.id === activeCollab.id &&
        Date.now() - new Date(mutation.timestamp || 0).getTime() < 3000);

    if (isSelfMutation) return;

    const { type, data, actor, activity } = mutation;

    switch (type) {
      case 'add_member':
      case 'update_member': {
        if (data && data.id) {
          const members = StorageService.getMembers();
          const index = members.findIndex((m) => m.id === data.id);
          if (index >= 0) {
            members[index] = { ...members[index], ...data };
          } else {
            members.unshift(data);
          }
          StorageService.saveMembers(members);
        }
        break;
      }

      case 'delete_member': {
        if (data && data.id) {
          const members = StorageService.getMembers().filter((m) => m.id !== data.id);
          StorageService.saveMembers(members);
        }
        break;
      }

      case 'add_contribution': {
        if (data && data.id) {
          const contribs = StorageService.getContributions();
          const index = contribs.findIndex((c) => c.id === data.id);
          if (index >= 0) {
            contribs[index] = data;
          } else {
            contribs.unshift(data);
          }
          StorageService.saveContributions(contribs);
        }
        break;
      }

      case 'update_contribution': {
        if (data && data.id) {
          const contribs = StorageService.getContributions();
          const index = contribs.findIndex((c) => c.id === data.id);
          if (index >= 0) {
            contribs[index] = { ...contribs[index], ...data };
            StorageService.saveContributions(contribs);
          }
        }
        break;
      }

      case 'delete_contribution': {
        if (data && data.id) {
          const contribs = StorageService.getContributions().filter((c) => c.id !== data.id);
          StorageService.saveContributions(contribs);
        }
        break;
      }

      case 'add_expense': {
        if (data && data.id) {
          const expenses = StorageService.getExpenses();
          const index = expenses.findIndex((e) => e.id === data.id);
          if (index >= 0) {
            expenses[index] = data;
          } else {
            expenses.unshift(data);
          }
          StorageService.saveExpenses(expenses);
        }
        break;
      }

      case 'save_attendance': {
        if (data && data.id) {
          const list = StorageService.getAttendances();
          const index = list.findIndex((a) => a.id === data.id);
          if (index >= 0) {
            list[index] = data;
          } else {
            list.unshift(data);
          }
          StorageService.saveAttendances(list);
        } else if (Array.isArray(data)) {
          StorageService.saveAttendances(data);
        }
        break;
      }

      case 'add_event':
      case 'update_event': {
        if (data && data.id) {
          const events = StorageService.getEvents();
          const index = events.findIndex((e) => e.id === data.id);
          if (index >= 0) {
            events[index] = { ...events[index], ...data };
          } else {
            events.unshift(data);
          }
          StorageService.saveEvents(events);
        }
        break;
      }

      case 'delete_event': {
        if (data && data.id) {
          const events = StorageService.getEvents().filter((e) => e.id !== data.id);
          StorageService.saveEvents(events);
        }
        break;
      }

      case 'add_pastoral': {
        if (data && data.id) {
          const list = StorageService.getPastoralCareRecords();
          const index = list.findIndex((p) => p.id === data.id);
          if (index >= 0) {
            list[index] = data;
          } else {
            list.unshift(data);
          }
          StorageService.savePastoralCareRecords(list);
        }
        break;
      }

      case 'save_home_cells': {
        if (Array.isArray(data)) {
          StorageService.saveHomeCells(data);
        }
        break;
      }

      case 'save_trainings': {
        if (Array.isArray(data)) {
          const local = StorageService.getTrainings();
          const merged = this.mergeCollections(local, data);
          StorageService.saveTrainings(merged, true);
        }
        break;
      }

      case 'save_branches': {
        if (Array.isArray(data)) {
          StorageService.saveBranches(data);
        }
        break;
      }

      case 'save_pastoral_visits': {
        if (Array.isArray(data)) {
          StorageService.savePastoralVisits(data);
        }
        break;
      }

      case 'save_communion': {
        if (Array.isArray(data)) {
          StorageService.saveCommunionRecords(data);
        }
        break;
      }

      case 'save_child_dedications': {
        if (Array.isArray(data)) {
          StorageService.saveChildDedications(data);
        }
        break;
      }

      case 'save_attendance_sessions': {
        if (Array.isArray(data)) {
          StorageService.saveAttendanceSessions(data, true);
        }
        break;
      }

      case 'save_absent_followups': {
        if (Array.isArray(data)) {
          StorageService.saveAbsentFollowUps(data, true);
        }
        break;
      }

      case 'save_whatsapp_groups': {
        if (Array.isArray(data)) {
          StorageService.saveWhatsAppGroups(data, true);
        }
        break;
      }

      case 'save_whatsapp_broadcasts': {
        if (Array.isArray(data)) {
          StorageService.saveWhatsAppBroadcasts(data, true);
        }
        break;
      }

      case 'save_config': {
        if (data && typeof data === 'object') {
          this.applyRemoteConfigLocally(data);
        }
        break;
      }

      case 'save_collaborators': {
        if (Array.isArray(data)) {
          const cfg = ChurchTeamSync.getConnectionConfig();
          cfg.collaborators = this.mergeCollections(cfg.collaborators || [], data, true);
          ChurchTeamSync.saveConnectionConfig(cfg, true);
        }
        break;
      }

      case 'save_team_sync_config': {
        if (data && typeof data === 'object') {
          const current = ChurchTeamSync.getConnectionConfig();
          const currentTime = current.updatedAt ? new Date(current.updatedAt).getTime() : 0;
          const remoteTime = data.updatedAt ? new Date(data.updatedAt).getTime() : 0;
          const keepLocalIdentity =
            ChurchTeamSync.hasExistingAccountOrSavedData() &&
            (!data.updatedAt || (!Number.isNaN(currentTime) && currentTime > remoteTime));

          const merged = {
            ...current,
            ...data,
            churchMasterPhone: keepLocalIdentity
              ? current.churchMasterPhone || data.churchMasterPhone
              : data.churchMasterPhone || current.churchMasterPhone,
            churchMasterGoogleEmail: keepLocalIdentity
              ? current.churchMasterGoogleEmail || data.churchMasterGoogleEmail
              : data.churchMasterGoogleEmail || current.churchMasterGoogleEmail,
            churchCommunityCode: keepLocalIdentity
              ? current.churchCommunityCode || data.churchCommunityCode
              : data.churchCommunityCode || current.churchCommunityCode,
            sharingRules: { ...current.sharingRules, ...(data.sharingRules || {}) },
            collaborators: Array.isArray(data.collaborators)
              ? this.mergeCollections(current.collaborators || [], data.collaborators, true)
              : current.collaborators,
          };
          ChurchTeamSync.saveConnectionConfig(merged, true);
        }
        break;
      }

      case 'full_sync': {
        this.mergeServerStoreLocally(data);
        break;
      }
    }

    // Also record in activity log
    if (activity) {
      ChurchTeamSync.logActivity({
        collaboratorId: actor?.id,
        collaboratorName: actor?.name || 'Collaborateur',
        role: actor?.role || 'collaborator',
        actionType: activity.actionType as any || 'sync_update',
        title: activity.title,
        description: activity.description,
        dataSnippet: activity.dataSnippet,
      });

      // Dispatch Pastor Real-Time Notification Event!
      this.dispatchPastorNotification({
        id: `notif-${Date.now()}`,
        title: activity.title,
        description: activity.description,
        actorName: actor?.name || 'Collaborateur',
        actorRole: actor?.role || 'collaborateur',
        timestamp: mutation.timestamp || new Date().toISOString(),
        dataSnippet: activity.dataSnippet,
      });
    }

    this.lastSyncTime = new Date();
    this.notifyStatusChange();

    // Trigger UI updates across components
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('ges-church-data-synced'));
    }
  }

  private dispatchPastorNotification(detail: PastorNotificationDetail): void {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('ges-pastor-instant-notification', {
          detail,
        })
      );
    }
  }

  private applyRemoteConfigLocally(remoteConfig: Partial<ChurchConfig>): void {
    if (!remoteConfig || typeof remoteConfig !== 'object') return;
    try {
      const hasExistingLocalConfig = Boolean(localStorage.getItem('midf_config_v1'));
      const current = StorageService.getConfig();
      const mergedSigsMap = new Map<string, any>();
      for (const s of current.savedSignatures || []) {
        if (s && (s.id || s.dataUrl)) mergedSigsMap.set(s.id || s.dataUrl, s);
      }
      for (const s of remoteConfig.savedSignatures || []) {
        if (s && (s.id || s.dataUrl)) mergedSigsMap.set(s.id || s.dataUrl, s);
      }

      const mergedSignatures =
        mergedSigsMap.size > 0 ? Array.from(mergedSigsMap.values()) : current.savedSignatures;

      const localTime = current.updatedAt ? new Date(current.updatedAt).getTime() : 0;
      const remoteTime = remoteConfig.updatedAt ? new Date(remoteConfig.updatedAt).getTime() : 0;
      const shouldKeepLocalConfig =
        hasExistingLocalConfig &&
        (!remoteConfig.updatedAt || (!Number.isNaN(localTime) && localTime >= remoteTime));

      const mergedConfig: ChurchConfig = shouldKeepLocalConfig
        ? {
            ...current,
            savedSignatures: mergedSignatures,
          }
        : {
            ...current,
            ...remoteConfig,
            churchName: remoteConfig.churchName || current.churchName,
            acronym: remoteConfig.acronym || current.acronym,
            phone: remoteConfig.phone || current.phone,
            email: remoteConfig.email || current.email,
            savedSignatures: mergedSignatures,
          };

      localStorage.setItem('midf_config_v1', JSON.stringify(mergedConfig));
      if (Array.isArray(mergedConfig.savedSignatures)) {
        localStorage.setItem(
          'ges_saved_signatures_vault_v1',
          JSON.stringify(mergedConfig.savedSignatures)
        );
      }
    } catch {
      // ignore storage errors
    }
  }

  private mergeServerStoreLocally(store: any): void {
    if (!store) return;

    const deletedMembers = new Set<string>(store.deletedIds?.members || []);
    const deletedContribs = new Set<string>(store.deletedIds?.contributions || []);
    const deletedEvents = new Set<string>(store.deletedIds?.events || []);

    if (store.config && typeof store.config === 'object') {
      this.applyRemoteConfigLocally(store.config);
    }

    if (Array.isArray(store.members) && (store.members.length > 0 || deletedMembers.size > 0)) {
      const local = StorageService.getMembers();
      const merged = this.mergeCollections(local, store.members).filter((m) => !deletedMembers.has(m.id));
      StorageService.saveMembers(merged);
    }

    if (Array.isArray(store.contributions) && (store.contributions.length > 0 || deletedContribs.size > 0)) {
      const local = StorageService.getContributions();
      const merged = this.mergeCollections(local, store.contributions).filter((c) => !deletedContribs.has(c.id));
      StorageService.saveContributions(merged);
    }

    if (Array.isArray(store.expenses) && store.expenses.length > 0) {
      const local = StorageService.getExpenses();
      const merged = this.mergeCollections(local, store.expenses);
      StorageService.saveExpenses(merged);
    }

    if (Array.isArray(store.attendances) && store.attendances.length > 0) {
      const local = StorageService.getAttendances();
      const merged = this.mergeCollections(local, store.attendances);
      StorageService.saveAttendances(merged);
    }

    if (Array.isArray(store.events) && (store.events.length > 0 || deletedEvents.size > 0)) {
      const local = StorageService.getEvents();
      const merged = this.mergeCollections(local, store.events).filter((e) => !deletedEvents.has(e.id));
      StorageService.saveEvents(merged);
    }

    if (Array.isArray(store.trainings) && store.trainings.length > 0) {
      const local = StorageService.getTrainings();
      const merged = this.mergeCollections(local, store.trainings);
      StorageService.saveTrainings(merged, true);
    }

    if (Array.isArray(store.homeCells) && store.homeCells.length > 0) {
      const local = StorageService.getHomeCells();
      const merged = this.mergeCollections(local, store.homeCells);
      StorageService.saveHomeCells(merged);
    }

    if (Array.isArray(store.branches) && store.branches.length > 0) {
      const local = StorageService.getBranches();
      const merged = this.mergeCollections(local, store.branches);
      StorageService.saveBranches(merged);
    }

    if (Array.isArray(store.pastoralVisits) && store.pastoralVisits.length > 0) {
      const local = StorageService.getPastoralVisits();
      const merged = this.mergeCollections(local, store.pastoralVisits);
      StorageService.savePastoralVisits(merged);
    }

    if (Array.isArray(store.communionRecords) && store.communionRecords.length > 0) {
      const local = StorageService.getCommunionRecords();
      const merged = this.mergeCollections(local, store.communionRecords);
      StorageService.saveCommunionRecords(merged);
    }

    if (Array.isArray(store.childDedications) && store.childDedications.length > 0) {
      const local = StorageService.getChildDedications();
      const merged = this.mergeCollections(local, store.childDedications);
      StorageService.saveChildDedications(merged);
    }

    if (Array.isArray(store.attendanceSessions) && store.attendanceSessions.length > 0) {
      const local = StorageService.getAttendanceSessions();
      const merged = this.mergeCollections(local, store.attendanceSessions);
      StorageService.saveAttendanceSessions(merged, true);
    }

    if (Array.isArray(store.absentFollowUps) && store.absentFollowUps.length > 0) {
      const local = StorageService.getAbsentFollowUps();
      const merged = this.mergeCollections(local, store.absentFollowUps);
      StorageService.saveAbsentFollowUps(merged, true);
    }

    if (Array.isArray(store.whatsappGroups) && store.whatsappGroups.length > 0) {
      const local = StorageService.getWhatsAppGroups();
      const merged = this.mergeCollections(local, store.whatsappGroups);
      StorageService.saveWhatsAppGroups(merged, true);
    }

    if (Array.isArray(store.whatsappBroadcasts) && store.whatsappBroadcasts.length > 0) {
      const local = StorageService.getWhatsAppBroadcasts();
      const merged = this.mergeCollections(local, store.whatsappBroadcasts);
      StorageService.saveWhatsAppBroadcasts(merged, true);
    }

    if (Array.isArray(store.pastoralRecords) && store.pastoralRecords.length > 0) {
      const local = StorageService.getPastoralCareRecords();
      const merged = this.mergeCollections(local, store.pastoralRecords);
      StorageService.savePastoralCareRecords(merged);
    }

    if (store.teamSyncConfig || (Array.isArray(store.collaborators) && store.collaborators.length > 0)) {
      const cfg = ChurchTeamSync.getConnectionConfig();
      const serverTeam = store.teamSyncConfig || {};
      const localTeamTime = cfg.updatedAt ? new Date(cfg.updatedAt).getTime() : 0;
      const serverTeamTime = serverTeam.updatedAt ? new Date(serverTeam.updatedAt).getTime() : 0;
      const keepLocalTeamIdentity =
        ChurchTeamSync.hasExistingAccountOrSavedData() &&
        (!serverTeam.updatedAt || (!Number.isNaN(localTeamTime) && localTeamTime >= serverTeamTime));

      const mergedCollabs =
        Array.isArray(store.collaborators) && store.collaborators.length > 0
          ? this.mergeCollections(cfg.collaborators || [], store.collaborators, true)
          : cfg.collaborators;
      const nextCfg = {
        ...cfg,
        ...serverTeam,
        churchMasterPhone: keepLocalTeamIdentity
          ? cfg.churchMasterPhone || serverTeam.churchMasterPhone
          : serverTeam.churchMasterPhone || cfg.churchMasterPhone,
        churchMasterGoogleEmail: keepLocalTeamIdentity
          ? cfg.churchMasterGoogleEmail || serverTeam.churchMasterGoogleEmail
          : serverTeam.churchMasterGoogleEmail || cfg.churchMasterGoogleEmail,
        churchCommunityCode: keepLocalTeamIdentity
          ? cfg.churchCommunityCode || serverTeam.churchCommunityCode
          : serverTeam.churchCommunityCode || cfg.churchCommunityCode,
        sharingRules: { ...cfg.sharingRules, ...(serverTeam.sharingRules || {}) },
        collaborators: mergedCollabs,
      };
      if (JSON.stringify(nextCfg) !== JSON.stringify(cfg)) {
        ChurchTeamSync.saveConnectionConfig(nextCfg, true);
      }
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('ges-church-data-synced'));
    }
  }

  private mergeCollections(localList: any[], serverList: any[], preferLocalOnUnstamped: boolean = false): any[] {
    const map = new Map<string, any>();
    // Put local items first
    for (const item of localList) {
      if (item && item.id) map.set(item.id, item);
    }
    // Server items overwrite or append unless local item is newer or legacy unstamped account should be preserved
    for (const item of serverList) {
      if (!item || !item.id) continue;
      const localItem = map.get(item.id);
      if (localItem) {
        if (preferLocalOnUnstamped && !item.updatedAt) {
          continue;
        }
        if (localItem.updatedAt) {
          const localTime = new Date(localItem.updatedAt).getTime();
          const serverTime = item.updatedAt ? new Date(item.updatedAt).getTime() : 0;
          if (!Number.isNaN(localTime) && localTime > serverTime) {
            continue;
          }
        }
      }
      map.set(item.id, item);
    }
    return Array.from(map.values());
  }

  // --- Offline Queue Handling ---
  private queuePendingMutation(payload: any): void {
    try {
      const raw = localStorage.getItem('ges_pending_offline_mutations_v1');
      const list = raw ? JSON.parse(raw) : [];
      list.push(payload);
      localStorage.setItem('ges_pending_offline_mutations_v1', JSON.stringify(list));
    } catch {}
  }

  public async flushPendingMutations(): Promise<void> {
    try {
      const raw = localStorage.getItem('ges_pending_offline_mutations_v1');
      if (!raw) return;
      const list = JSON.parse(raw);
      if (!Array.isArray(list) || list.length === 0) return;

      localStorage.removeItem('ges_pending_offline_mutations_v1');
      for (const item of list) {
        try {
          await fetch('/api/sync/mutate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(item),
          });
        } catch {}
      }
    } catch {}
  }

  // --- Push Mutation to Server ---
  public async pushMutation(
    type: string,
    data: any,
    activity?: {
      title: string;
      description: string;
      actionType: string;
      dataSnippet?: string;
    }
  ): Promise<boolean> {
    const activeCollab = ChurchTeamSync.getActiveCollaboratorSession();
    let actor: { id: string; name: string; role: string; phone?: string } | null = activeCollab
      ? {
          id: activeCollab.id,
          name: activeCollab.name,
          role: activeCollab.role,
          phone: activeCollab.phone,
        }
      : null;

    if (!actor) {
      try {
        const secConfig = SecurityService.getSecurityConfig();
        const role = secConfig.activeRole;
        if (role && !SecurityService.isPastorRole(role)) {
          const roleDef = ROLE_DEFINITIONS[role];
          actor = {
            id: `collab-${role}`,
            name: roleDef?.title || `Collaborateur (${role})`,
            role: role,
          };
        }
      } catch {}
    }

    if (!actor) {
      actor = {
        id: 'pastor-master',
        name: 'Pasteur Principal',
        role: 'pasteur',
      };
    }

    const mutationPayload = {
      type,
      data,
      actor: { ...actor, clientId: this.clientId },
      activity,
      timestamp: new Date().toISOString(),
    };

    try {
      this.isPushingMutation = true;
      const res = await fetch('/api/sync/mutate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mutationPayload),
      });

      if (res.ok) {
        this.status = 'connected';
        this.lastSyncTime = new Date();
        this.notifyStatusChange();
        // Flush any previous offline items if any
        this.flushPendingMutations();
        return true;
      } else {
        this.queuePendingMutation(mutationPayload);
      }
    } catch (err) {
      console.warn('[CloudSync] Network offline, stored mutation in local offline queue:', err);
      this.queuePendingMutation(mutationPayload);
    } finally {
      this.isPushingMutation = false;
    }

    return false;
  }

  // --- Pull State from Server ---
  public async pullServerState(silent: boolean = false): Promise<void> {
    if (this.isPushingMutation) return;
    try {
      await this.flushPendingMutations();
      if (this.isPushingMutation) return;

      const res = await fetch(`/api/sync/state?t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok || this.isPushingMutation) return;

      const json = await res.json();
      if (json.appVersionInfo) {
        appUpdateService.handleServerVersionHint(json.appVersionInfo);
      }
      if (json.success && json.data) {
        this.connectedDevices = json.connectedDevices || 1;
        this.status = 'connected';
        this.lastSyncTime = new Date();

        if (!this.isInitialSyncDone) {
          this.handleServerInit(json.data);
        } else if (!this.isDifferentLocalChurchAccount(json.data)) {
          this.mergeServerStoreLocally(json.data);
        }

        if (!silent) {
          this.notifyStatusChange();
        }
      }
    } catch {
      if (!silent) {
        this.status = 'offline';
        this.notifyStatusChange();
      }
    }
  }

  // --- Push Full Local State to Server ---
  public async pushFullSync(): Promise<boolean> {
    const fullData = {
      members: StorageService.getMembers(),
      contributions: StorageService.getContributions(),
      expenses: StorageService.getExpenses(),
      attendances: StorageService.getAttendances(),
      events: StorageService.getEvents(),
      trainings: StorageService.getTrainings(),
      pastoralRecords: StorageService.getPastoralCareRecords(),
      homeCells: StorageService.getHomeCells(),
      branches: StorageService.getBranches(),
      pastoralVisits: StorageService.getPastoralVisits(),
      communionRecords: StorageService.getCommunionRecords(),
      childDedications: StorageService.getChildDedications(),
      attendanceSessions: StorageService.getAttendanceSessions(),
      absentFollowUps: StorageService.getAbsentFollowUps(),
      whatsappGroups: StorageService.getWhatsAppGroups(),
      whatsappBroadcasts: StorageService.getWhatsAppBroadcasts(),
      collaborators: ChurchTeamSync.getCollaborators(),
      teamSyncConfig: ChurchTeamSync.getConnectionConfig(),
      config: StorageService.getConfig(),
    };

    return this.pushMutation('full_sync', fullData, {
      title: 'Synchronisation Globale de l\'Église',
      description: 'L\'ensemble de la base de données de l\'église a été synchronisé avec le serveur cloud.',
      actionType: 'sync_update',
    });
  }
}

export const cloudSyncService = new CloudSyncServiceManager();
