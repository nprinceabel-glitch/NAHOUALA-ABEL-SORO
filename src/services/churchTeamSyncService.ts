import { 
  CollaboratorAccount, 
  ChurchTeamSyncConfig, 
  ChurchSharingRules, 
  HierarchyLiaisonCodes,
  TeamActivityRecord, 
  UserRole,
  ChurchConfig
} from '../types';
import {
  SecurityService,
  getDefaultSupervisorRole,
  getDefaultSupervisorLabel,
  getSupervisorCodePrefix,
} from '../lib/permissions';
import { StorageService } from './storage';

const CHURCH_SYNC_KEY = 'ges_church_team_sync_v1';
const TEAM_ACTIVITY_KEY = 'ges_team_activity_log_v1';
const ACTIVE_COLLABORATOR_KEY = 'ges_active_collaborator_session_v1';
const DEVICE_CHURCH_LINK_KEY = 'ges_device_church_linked_v1';

export interface DeviceChurchLinkInfo {
  linked: boolean;
  identifier?: string;
  matchedBy?: 'code' | 'phone' | 'google' | 'pastor_setup' | 'branch' | 'legacy_migration';
  churchCode?: string;
  churchName?: string;
  linkedAt?: string;
}

const DEFAULT_SHARING_RULES: ChurchSharingRules = {
  shareMembersDirectory: true,
  shareChurchEvents: true,
  sharePrayerTopics: true,
  shareHomeCells: true,
  receiveProtocolAttendance: true,
  receiveTreasuryEntries: true,
  protectPastoralPrivateNotes: true,
};

const HIERARCHY_SEED_KEY = 'ges_hierarchy_seeded_v4';

const ROLE_SHORT_CODES: Record<UserRole, string> = {
  fondateur: 'FOND',
  pasteur_region: 'REG',
  pasteur: 'LOC',
  pasteur_annexe: 'ANN',
  missionnaire: 'MISS',
  secretariat: 'SEC',
  tresorier: 'TRES',
  protocole: 'PROT',
  communication: 'COMM',
  gestionnaire_biens: 'BIEN',
};

// Default initial users & collaborators organized by hierarchical reporting lines and liaison codes
const DEFAULT_COLLABORATORS: CollaboratorAccount[] = [
  // --- Collaborateurs rattachés au Pasteur Fondateur / Présidence (Code PRES-7749) ---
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
  // --- Collaborateurs rattachés au Pasteur Principal de Région (Code REG-7749) ---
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
  // --- Collaborateurs de service rattachés au Pasteur Principal Local (Code LOC-7749) ---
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

class ChurchTeamSyncManager {
  private syncChannel: BroadcastChannel | null = null;

  constructor() {
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      try {
        this.syncChannel = new BroadcastChannel('ges_church_collaboration_v1');
        this.syncChannel.onmessage = (event) => {
          this.handleIncomingSyncMessage(event.data);
        };
      } catch {
        this.syncChannel = null;
      }
    }
  }

  private buildDefaultHierarchyLiaisonCodes(communityCode?: string): HierarchyLiaisonCodes {
    const suffixMatch = (communityCode || 'GES-7749').replace(/[^\d]/g, '').slice(-4);
    const suffix = suffixMatch || '7749';
    return {
      fondateurCode: `PRES-${suffix}`,
      regionCode: `REG-${suffix}`,
      localCode: `LOC-${suffix}`,
    };
  }

  private getLiaisonCodeForLevel(
    codes: HierarchyLiaisonCodes,
    supervisorRole?: UserRole | null
  ): string {
    switch (supervisorRole) {
      case 'fondateur':
        return codes.fondateurCode;
      case 'pasteur_region':
        return codes.regionCode;
      case 'pasteur':
      case 'pasteur_annexe':
      case 'missionnaire':
        return codes.localCode;
      default:
        return codes.fondateurCode;
    }
  }

  private hydrateHierarchy(
    collabs: CollaboratorAccount[],
    liaisonCodes: HierarchyLiaisonCodes
  ): CollaboratorAccount[] {
    return (collabs || [])
      .filter((c) => Boolean(c && typeof c === 'object' && c.role))
      .map((c) => {
        const supRole = c.reportsToRole !== undefined ? c.reportsToRole : getDefaultSupervisorRole(c.role) || undefined;
        const supName = c.reportsToName || (supRole ? getDefaultSupervisorLabel(supRole) : 'Présidence / Vision Mondiale');
        const prefix = getSupervisorCodePrefix(supRole || 'fondateur');
        const shortRole = ROLE_SHORT_CODES[c.role] || 'USER';
        const digits = String(c.password || '').replace(/[^\d]/g, '').slice(-4) || Math.floor(1000 + Math.random() * 9000).toString();
      const parentCode = c.parentLiaisonCode || this.getLiaisonCodeForLevel(liaisonCodes, supRole);
      const personalCode = c.liaisonCode || `${prefix}-${shortRole}-${digits}`;
      const isLeaderRole = SecurityService.isPastorRole(c.role);
      const leaderCode =
        c.leaderMasterCode ||
        (c.role === 'pasteur_region'
          ? liaisonCodes.regionCode
          : c.role === 'pasteur'
          ? liaisonCodes.localCode
          : c.role === 'pasteur_annexe'
          ? `ANN-${digits}`
          : c.role === 'missionnaire'
          ? `MISS-${digits}`
          : c.role === 'fondateur'
          ? liaisonCodes.fondateurCode
          : undefined);

      return {
        ...c,
        reportsToRole: supRole,
        reportsToName: supName,
        parentLiaisonCode: parentCode,
        liaisonCode: personalCode,
        leaderMasterCode: isLeaderRole ? leaderCode : c.leaderMasterCode,
        generatedByRole: c.generatedByRole || supRole,
        generatedByName: c.generatedByName || supName,
      };
    });
  }

  // --- Church Connection Configuration ---
  getConnectionConfig(churchConfig?: ChurchConfig): ChurchTeamSyncConfig {
    try {
      const raw = localStorage.getItem(CHURCH_SYNC_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const defaultCodes = this.buildDefaultHierarchyLiaisonCodes(parsed.churchCommunityCode);
        const liaisonCodes: HierarchyLiaisonCodes = {
          ...defaultCodes,
          ...(parsed.hierarchyLiaisonCodes || {}),
        };

        let list: CollaboratorAccount[] = Array.isArray(parsed.collaborators)
          ? parsed.collaborators
          : [...DEFAULT_COLLABORATORS];

        let changed = !parsed.hierarchyLiaisonCodes;

        // One-time seed so existing installations immediately get the newly created hierarchical users & liaison codes
        if (!localStorage.getItem(HIERARCHY_SEED_KEY)) {
          const existingRoles = new Set(list.map((c) => c.role));
          const toAdd = DEFAULT_COLLABORATORS.filter((d) => !existingRoles.has(d.role)).map((d) => ({
            ...d,
            churchIdentifier: parsed.churchCommunityCode || d.churchIdentifier,
          }));
          if (toAdd.length > 0) {
            list = [...list, ...toAdd];
            changed = true;
          }
          try {
            localStorage.setItem(HIERARCHY_SEED_KEY, '1');
          } catch {}
        }

        const hydrated = this.hydrateHierarchy(list, liaisonCodes);
        if (
          changed ||
          hydrated.some(
            (c, idx) =>
              c.reportsToRole !== list[idx]?.reportsToRole ||
              c.reportsToName !== list[idx]?.reportsToName ||
              c.liaisonCode !== list[idx]?.liaisonCode ||
              c.parentLiaisonCode !== list[idx]?.parentLiaisonCode
          )
        ) {
          const updatedConfig: ChurchTeamSyncConfig = {
            ...parsed,
            hierarchyLiaisonCodes: liaisonCodes,
            sharingRules: { ...DEFAULT_SHARING_RULES, ...(parsed.sharingRules || {}) },
            collaborators: hydrated,
          };
          try {
            localStorage.setItem(CHURCH_SYNC_KEY, JSON.stringify(updatedConfig));
          } catch {}
          return updatedConfig;
        }

        return {
          ...parsed,
          hierarchyLiaisonCodes: liaisonCodes,
          sharingRules: { ...DEFAULT_SHARING_RULES, ...(parsed.sharingRules || {}) },
          collaborators: hydrated,
        };
      }
    } catch {}

    const cfg = churchConfig || StorageService.getConfig();
    const cleanPhone = (cfg.phone || '+22507000000').replace(/\s+/g, '');
    const defaultCode = `GES-${cleanPhone.slice(-4) || '7749'}`;
    const defaultCodes = this.buildDefaultHierarchyLiaisonCodes(defaultCode);

    const initialConfig: ChurchTeamSyncConfig = {
      churchMasterPhone: cfg.phone || '+225 07 00 00 00',
      churchMasterGoogleEmail: cfg.email || 'eglise.gespro@gmail.com',
      churchCommunityCode: defaultCode,
      hierarchyLiaisonCodes: defaultCodes,
      sharingRules: DEFAULT_SHARING_RULES,
      collaborators: this.hydrateHierarchy(
        DEFAULT_COLLABORATORS.map((d) => ({ ...d, churchIdentifier: defaultCode })),
        defaultCodes
      ),
      lastSyncTimestamp: new Date().toISOString(),
    };

    try {
      localStorage.setItem(CHURCH_SYNC_KEY, JSON.stringify(initialConfig));
      localStorage.setItem(HIERARCHY_SEED_KEY, '1');
    } catch {}
    return initialConfig;
  }

  saveConnectionConfig(config: ChurchTeamSyncConfig, skipRemotePush: boolean = false): void {
    try {
      const stamped: ChurchTeamSyncConfig = {
        ...config,
        updatedAt: new Date().toISOString(),
      };
      localStorage.setItem(CHURCH_SYNC_KEY, JSON.stringify(stamped));
      this.broadcast('connection_updated', stamped);
      window.dispatchEvent(new CustomEvent('ges-church-collab-updated', { detail: stamped }));
      if (!skipRemotePush) {
        window.dispatchEvent(new CustomEvent('ges-push-team-sync', { detail: stamped }));
      }
    } catch {}
  }

  // --- Legacy Install Detection & Data Preservation ---
  hasExistingAccountOrSavedData(): boolean {
    if (typeof window === 'undefined') return false;
    try {
      const legacyAccountOrDataKeys = [
        'midf_members_v1',
        'midf_contributions_v1',
        'midf_expenses_v1',
        'midf_events_v1',
        'midf_trainings_v1',
        'midf_home_cells_v1',
        'midf_config_v1',
        'ges_church_team_sync_v1',
        'midf_app_security_v1',
        'ges_active_collaborator_session_v1',
        'ges_app_password_v1',
        'ges_saved_signatures_vault_v1',
      ];
      return legacyAccountOrDataKeys.some((key) => {
        const val = localStorage.getItem(key);
        return Boolean(val && val !== '[]' && val !== '{}');
      });
    } catch {
      return false;
    }
  }

  // --- Installed Device Linking Helpers ---
  getDeviceChurchLink(): DeviceChurchLinkInfo {
    try {
      const raw = localStorage.getItem(DEVICE_CHURCH_LINK_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.linked) return parsed;
      }

      // Auto-preserve formerly installed apps that already have an account, code, or saved data
      if (this.hasExistingAccountOrSavedData()) {
        let existingCode = '';
        let existingPhone = '';
        let existingName = '';
        try {
          const syncRaw = localStorage.getItem(CHURCH_SYNC_KEY);
          if (syncRaw) {
            const syncParsed = JSON.parse(syncRaw);
            existingCode = syncParsed?.churchCommunityCode || '';
            existingPhone = syncParsed?.churchMasterPhone || '';
          }
          const cfgRaw = localStorage.getItem('midf_config_v1');
          if (cfgRaw) {
            const cfgParsed = JSON.parse(cfgRaw);
            existingName = cfgParsed?.churchName || '';
            if (!existingPhone) existingPhone = cfgParsed?.phone || '';
          }
        } catch {}

        const migrated: DeviceChurchLinkInfo = {
          linked: true,
          matchedBy: 'legacy_migration',
          identifier: existingCode || existingPhone || 'LEGACY-ACCOUNT',
          churchCode: existingCode || undefined,
          churchName: existingName || undefined,
          linkedAt: new Date().toISOString(),
        };
        try {
          localStorage.setItem(DEVICE_CHURCH_LINK_KEY, JSON.stringify(migrated));
        } catch {}
        return migrated;
      }
    } catch {}
    return { linked: false };
  }

  markDeviceChurchLinked(details: Omit<DeviceChurchLinkInfo, 'linked' | 'linkedAt'>): DeviceChurchLinkInfo {
    const payload: DeviceChurchLinkInfo = {
      ...details,
      linked: true,
      linkedAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem(DEVICE_CHURCH_LINK_KEY, JSON.stringify(payload));
      window.dispatchEvent(new CustomEvent('ges-device-church-linked', { detail: payload }));
    } catch {}
    return payload;
  }

  clearDeviceChurchLink(): void {
    try {
      localStorage.removeItem(DEVICE_CHURCH_LINK_KEY);
      window.dispatchEvent(new CustomEvent('ges-device-church-linked', { detail: { linked: false } }));
    } catch {}
  }

  verifyChurchLocally(rawIdentifier: string, churchConfig?: ChurchConfig): {
    matched: boolean;
    matchedBy?: 'code' | 'phone' | 'google' | 'branch';
    church?: {
      churchName: string;
      acronym: string;
      churchMasterPhone: string;
      churchMasterGoogleEmail: string;
      churchCommunityCode: string;
    };
  } {
    const input = (rawIdentifier || '').trim();
    if (!input) return { matched: false };

    const cfg = churchConfig || StorageService.getConfig();
    const syncCfg = this.getConnectionConfig(cfg);
    const existingLink = this.getDeviceChurchLink();
    const norm = (s: string) =>
      (s || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
    const digits = (s: string) => (s || '').replace(/[^\d]/g, '');

    const inputNorm = norm(input);
    const inputNoDash = inputNorm.replace(/[\s\-_.]/g, '');
    const inputDigits = digits(input);

    const churchMeta = {
      churchName: cfg.churchName || existingLink.churchName || 'GES-E-PRO Église',
      acronym: cfg.acronym || 'GES',
      churchMasterPhone: syncCfg.churchMasterPhone || cfg.phone || '+225 07 00 12 34 56',
      churchMasterGoogleEmail: syncCfg.churchMasterGoogleEmail || cfg.email || 'contact@eglise-pro.org',
      churchCommunityCode: (syncCfg.churchCommunityCode || existingLink.churchCode || 'GES-7749').toUpperCase(),
    };

    const collabEmails = (syncCfg.collaborators || []).map((c) => c.email).filter(Boolean);
    const emails = [
      churchMeta.churchMasterGoogleEmail,
      cfg.email,
      existingLink.identifier && existingLink.identifier.includes('@') ? existingLink.identifier : '',
      ...collabEmails,
      'contact@eglise-pro.org',
      'eglise.gespro@gmail.com',
    ]
      .filter(Boolean)
      .map((e) => norm(String(e)));

    if (inputNorm.includes('@') && emails.includes(inputNorm)) {
      return { matched: true, matchedBy: 'google', church: churchMeta };
    }

    const collabCodes = (syncCfg.collaborators || [])
      .flatMap((c) => [c.churchIdentifier, c.liaisonCode, c.parentLiaisonCode, c.leaderMasterCode])
      .map((val) => norm(val || '').replace(/[\s\-_.]/g, ''))
      .filter(Boolean);
    const levelCodes = syncCfg.hierarchyLiaisonCodes
      ? [
          syncCfg.hierarchyLiaisonCodes.fondateurCode,
          syncCfg.hierarchyLiaisonCodes.regionCode,
          syncCfg.hierarchyLiaisonCodes.localCode,
        ]
          .map((val) => norm(val || '').replace(/[\s\-_.]/g, ''))
          .filter(Boolean)
      : [];
    const codes = [
      norm(churchMeta.churchCommunityCode).replace(/[\s\-_.]/g, ''),
      norm(existingLink.churchCode || '').replace(/[\s\-_.]/g, ''),
      norm(existingLink.identifier || '').replace(/[\s\-_.]/g, ''),
      ...levelCodes,
      ...collabCodes,
      'ges7749',
      'ges3456',
    ].filter(Boolean);
    if (codes.includes(inputNoDash)) {
      return { matched: true, matchedBy: 'code', church: churchMeta };
    }

    const collabPhones = (syncCfg.collaborators || []).map((c) => c.phone).filter(Boolean);
    const phones = [
      churchMeta.churchMasterPhone,
      cfg.phone,
      ...collabPhones,
      '+2250700123456',
      '+22507000000',
    ]
      .filter(Boolean)
      .map((p) => digits(String(p)))
      .filter((d) => d.length >= 6);

    if (
      inputDigits.length >= 6 &&
      phones.some(
        (kp) =>
          kp === inputDigits ||
          (inputDigits.length >= 8 && kp.endsWith(inputDigits.slice(-8))) ||
          (kp.length >= 8 && inputDigits.endsWith(kp.slice(-8)))
      )
    ) {
      return { matched: true, matchedBy: 'phone', church: churchMeta };
    }

    // Check local branches too
    try {
      const branches = StorageService.getBranches();
      for (const b of branches) {
        const bPhoneDigits = digits(b.pastorPhone || '');
        const bName = norm(b.name || '');
        if (inputDigits.length >= 8 && bPhoneDigits.length >= 8 && bPhoneDigits.slice(-8) === inputDigits.slice(-8)) {
          return {
            matched: true,
            matchedBy: 'branch',
            church: {
              ...churchMeta,
              churchName: b.name || churchMeta.churchName,
              churchMasterPhone: b.pastorPhone || churchMeta.churchMasterPhone,
            },
          };
        }
        if (bName && inputNorm.length >= 5 && bName.includes(inputNorm)) {
          return { matched: true, matchedBy: 'branch', church: churchMeta };
        }
      }
    } catch {}

    return { matched: false };
  }

  retrieveCollaboratorLocally(
    churchIdentifier: string,
    collaboratorQuery: string,
    churchConfig?: ChurchConfig
  ): {
    success: boolean;
    suspended?: boolean;
    error?: string;
    collaborator?: CollaboratorAccount;
  } {
    const churchCheck = this.verifyChurchLocally(churchIdentifier, churchConfig);
    if (!churchCheck.matched) {
      return {
        success: false,
        error: "Code église, numéro ou compte Google introuvable.",
      };
    }

    const q = (collaboratorQuery || '').trim();
    if (!q) {
      return {
        success: false,
        error: "Veuillez indiquer votre numéro de téléphone ou votre nom complet.",
      };
    }

    const norm = (s: string) =>
      (s || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
    const digits = (s: string) => (s || '').replace(/[^\d]/g, '');

    const qNorm = norm(q);
    const qNoDash = qNorm.replace(/[\s\-_.]/g, '');
    const qDigits = digits(q);
    const collabs = this.getCollaborators();

    const matched = collabs.find((c) => {
      const cPhone = digits(c.phone || '');
      const cName = norm(c.name || '');
      const cEmail = norm(c.email || '');
      const cLiaison = norm(c.liaisonCode || '').replace(/[\s\-_.]/g, '');
      const cPass = norm(c.password || '').replace(/[\s\-_.]/g, '');
      if (cLiaison && qNoDash && cLiaison === qNoDash) return true;
      if (cPass && qNoDash && qNoDash.length >= 4 && cPass === qNoDash) return true;
      if (qNorm.includes('@') && cEmail && cEmail === qNorm) return true;
      if (
        qDigits.length >= 6 &&
        cPhone.length >= 6 &&
        (cPhone === qDigits ||
          (qDigits.length >= 8 && cPhone.endsWith(qDigits.slice(-8))) ||
          (cPhone.length >= 8 && qDigits.endsWith(cPhone.slice(-8))))
      ) {
        return true;
      }
      if (qNorm.length >= 3 && cName && (cName === qNorm || cName.includes(qNorm) || qNorm.includes(cName))) {
        return true;
      }
      return false;
    });

    if (!matched) {
      return {
        success: false,
        error: "Aucun accès collaborateur trouvé pour ce numéro ou nom dans cette église.",
      };
    }
    if (!matched.isActive) {
      return {
        success: false,
        suspended: true,
        error: "Votre accès collaborateur est actuellement suspendu par le Pasteur.",
      };
    }
    return { success: true, collaborator: matched };
  }

  updateSharingRules(rules: Partial<ChurchSharingRules>): void {
    const config = this.getConnectionConfig();
    config.sharingRules = {
      ...config.sharingRules,
      ...rules,
    };
    this.saveConnectionConfig(config);
  }

  // --- Collaborators Management ---
  getCollaborators(): CollaboratorAccount[] {
    return this.getConnectionConfig().collaborators || [];
  }

  addCollaborator(data: Omit<CollaboratorAccount, 'id' | 'createdAt'>): CollaboratorAccount {
    const config = this.getConnectionConfig();
    const now = new Date().toISOString();
    const newCollab: CollaboratorAccount = {
      ...data,
      id: `collab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: now,
      updatedAt: now,
    };

    config.collaborators = [newCollab, ...(config.collaborators || [])];
    this.saveConnectionConfig(config);

    // Sync role password with AppSecurityConfig if applicable
    SecurityService.updatePassword(newCollab.role, newCollab.password);

    this.logActivity({
      collaboratorName: 'Pasteur Principal',
      role: 'pasteur',
      actionType: 'sync_update',
      title: 'Nouveau collaborateur créé',
      description: `Le Pasteur a créé le compte de ${newCollab.name} (${newCollab.role}) avec mot de passe généré.`,
    });

    return newCollab;
  }

  updateCollaborator(updated: CollaboratorAccount): void {
    const config = this.getConnectionConfig();
    const stamped = { ...updated, updatedAt: new Date().toISOString() };
    config.collaborators = (config.collaborators || []).map((c) =>
      c.id === stamped.id ? stamped : c
    );
    this.saveConnectionConfig(config);

    // Keep active collaborator session synced if currently logged in as this account
    const active = this.getActiveCollaboratorSession();
    if (active && active.id === stamped.id) {
      this.setActiveCollaboratorSession(stamped);
    }

    SecurityService.updatePassword(stamped.role, stamped.password);
  }

  deleteCollaborator(id: string): void {
    const config = this.getConnectionConfig();
    config.collaborators = (config.collaborators || []).filter((c) => c.id !== id);
    this.saveConnectionConfig(config);
  }

  // Hierarchical Liaison Code & Password Generators
  generateRandomPassword(role?: UserRole): string {
    const prefix = role ? ROLE_SHORT_CODES[role] || 'CODE' : 'PASS';
    const num = Math.floor(1000 + Math.random() * 9000);
    return `${prefix}-${num}`;
  }

  generateSimplePin(): string {
    return Math.floor(1000 + Math.random() * 9000).toString();
  }

  /**
   * Génère un code de liaison structuré par le responsable émetteur pour son collaborateur :
   * - Pasteur Fondateur -> PRES-{ROLE}-XXXX (lié au code PRES-...)
   * - Pasteur de Région -> REG-{ROLE}-XXXX (lié au code REG-...)
   * - Pasteur Principal / Local -> LOC-{ROLE}-XXXX (lié au code LOC-...)
   */
  generateHierarchicalLiaisonCode(
    supervisorRole: UserRole,
    targetRole: UserRole,
    customParentCode?: string
  ): {
    liaisonCode: string;
    parentLiaisonCode: string;
    password: string;
  } {
    const cfg = this.getConnectionConfig();
    const codes = cfg.hierarchyLiaisonCodes || this.buildDefaultHierarchyLiaisonCodes(cfg.churchCommunityCode);
    const supPrefix = getSupervisorCodePrefix(supervisorRole);
    const targetPrefix = ROLE_SHORT_CODES[targetRole] || 'USER';
    const num = Math.floor(1000 + Math.random() * 9000);
    const parentLiaisonCode = customParentCode || this.getLiaisonCodeForLevel(codes, supervisorRole);
    const liaisonCode = `${supPrefix}-${targetPrefix}-${num}`;
    return {
      liaisonCode,
      parentLiaisonCode,
      password: num.toString(),
    };
  }

  /**
   * Régénère le code maître de liaison d'un palier (Fondateur, Pasteur de Région, Pasteur Principal/Local)
   * et met à jour les rattachements correspondants.
   */
  regenerateHierarchyLevelCode(level: 'fondateur' | 'pasteur_region' | 'pasteur'): string {
    const config = this.getConnectionConfig();
    const codes = config.hierarchyLiaisonCodes || this.buildDefaultHierarchyLiaisonCodes(config.churchCommunityCode);
    const num = Math.floor(1000 + Math.random() * 9000);
    const prefix = getSupervisorCodePrefix(level);
    const newCode = `${prefix}-${num}`;

    if (level === 'fondateur') {
      codes.fondateurCode = newCode;
    } else if (level === 'pasteur_region') {
      codes.regionCode = newCode;
    } else {
      codes.localCode = newCode;
    }

    config.hierarchyLiaisonCodes = codes;
    config.collaborators = (config.collaborators || []).map((c) => {
      const updated = { ...c };
      if (c.reportsToRole === level || (level === 'pasteur' && (c.reportsToRole === 'pasteur_annexe' || c.reportsToRole === 'missionnaire'))) {
        updated.parentLiaisonCode = newCode;
      }
      if (c.role === level) {
        updated.leaderMasterCode = newCode;
      }
      return updated;
    });

    this.saveConnectionConfig(config);
    this.logActivity({
      collaboratorName: getDefaultSupervisorLabel(level),
      role: level,
      actionType: 'sync_update',
      title: 'Code de liaison hiérarchique régénéré',
      description: `Nouveau code de liaison généré par ${getDefaultSupervisorLabel(level)} : ${newCode}.`,
      dataSnippet: `Code : ${newCode}`,
    });
    return newCode;
  }

  /**
   * Génère un nouveau code de liaison + code d'accès personnel pour un collaborateur précis,
   * émis par son responsable (Fondateur, Pasteur de Région ou Pasteur Principal/Local).
   */
  generateCodeForCollaborator(
    collabId: string,
    issuerRole: UserRole,
    issuerName?: string
  ): CollaboratorAccount | null {
    const config = this.getConnectionConfig();
    const target = (config.collaborators || []).find((c) => c.id === collabId);
    if (!target) return null;

    const issuerUser = (config.collaborators || []).find(
      (c) => c.role === issuerRole && c.id !== collabId
    );
    const effectiveSupRole =
      target.reportsToRole || getDefaultSupervisorRole(target.role) || issuerRole;
    const issuerForCode =
      issuerRole === 'fondateur' && effectiveSupRole !== 'fondateur'
        ? effectiveSupRole
        : issuerRole;
    const parentCode =
      issuerUser?.leaderMasterCode ||
      this.getLiaisonCodeForLevel(
        config.hierarchyLiaisonCodes || this.buildDefaultHierarchyLiaisonCodes(config.churchCommunityCode),
        issuerForCode
      );

    const generated = this.generateHierarchicalLiaisonCode(issuerForCode, target.role, parentCode);
    const updated: CollaboratorAccount = {
      ...target,
      liaisonCode: generated.liaisonCode,
      parentLiaisonCode: generated.parentLiaisonCode,
      password: generated.password,
      generatedByRole: issuerRole,
      generatedByName: issuerName || getDefaultSupervisorLabel(issuerRole),
      reportsToRole: target.reportsToRole || issuerForCode,
      reportsToName: target.reportsToName || getDefaultSupervisorLabel(issuerForCode),
      updatedAt: new Date().toISOString(),
    };

    this.updateCollaborator(updated);
    this.logActivity({
      collaboratorName: issuerName || getDefaultSupervisorLabel(issuerRole),
      role: issuerRole,
      actionType: 'sync_update',
      title: 'Code généré pour un collaborateur',
      description: `Nouveau code de liaison (${updated.liaisonCode}) et accès (${updated.password}) générés pour ${updated.name}.`,
      dataSnippet: `${updated.name} • Liaison: ${updated.liaisonCode} • Lien parent: ${updated.parentLiaisonCode}`,
    });
    return updated;
  }

  /**
   * Résout un code de liaison saisi (ex: PRES-7749, REG-7749, LOC-7749, ANN-1122...)
   * pour lier automatiquement un nouvel utilisateur ou appareil au bon responsable.
   */
  resolveSupervisorByLiaisonCode(rawCode: string): {
    matched: boolean;
    supervisorRole?: UserRole;
    supervisorCollabId?: string;
    supervisorName?: string;
    parentLiaisonCode?: string;
  } {
    const clean = (rawCode || '').trim().toUpperCase();
    if (!clean) return { matched: false };
    const cleanCompact = clean.replace(/[\s\-_.]/g, '');

    const config = this.getConnectionConfig();
    const codes = config.hierarchyLiaisonCodes || this.buildDefaultHierarchyLiaisonCodes(config.churchCommunityCode);

    // 1. Check specific leader account master codes or personal liaisonCode
    for (const c of config.collaborators || []) {
      const masterCompact = (c.leaderMasterCode || '').toUpperCase().replace(/[\s\-_.]/g, '');
      if (masterCompact && masterCompact === cleanCompact && SecurityService.isPastorRole(c.role)) {
        return {
          matched: true,
          supervisorRole: c.role,
          supervisorCollabId: c.id,
          supervisorName: `${c.name} (${getDefaultSupervisorLabel(c.role)})`,
          parentLiaisonCode: c.leaderMasterCode,
        };
      }
    }

    // 2. Check tier master codes
    if (codes.fondateurCode.toUpperCase().replace(/[\s\-_.]/g, '') === cleanCompact || clean.startsWith('PRES-')) {
      return {
        matched: true,
        supervisorRole: 'fondateur',
        supervisorName: 'Pasteur Fondateur / Présidence',
        parentLiaisonCode: codes.fondateurCode,
      };
    }
    if (codes.regionCode.toUpperCase().replace(/[\s\-_.]/g, '') === cleanCompact || clean.startsWith('REG-')) {
      const regCollab = (config.collaborators || []).find((c) => c.role === 'pasteur_region');
      return {
        matched: true,
        supervisorRole: 'pasteur_region',
        supervisorCollabId: regCollab?.id,
        supervisorName: regCollab?.name || 'Pasteur Principal de Région',
        parentLiaisonCode: codes.regionCode,
      };
    }
    if (codes.localCode.toUpperCase().replace(/[\s\-_.]/g, '') === cleanCompact || clean.startsWith('LOC-')) {
      const locCollab = (config.collaborators || []).find((c) => c.role === 'pasteur');
      return {
        matched: true,
        supervisorRole: 'pasteur',
        supervisorCollabId: locCollab?.id,
        supervisorName: locCollab?.name || 'Pasteur Principal / Direction Locale',
        parentLiaisonCode: codes.localCode,
      };
    }

    return { matched: false };
  }

  // Verify and authenticate collaborator login
  authenticate(identifier: string, passwordOrPin: string): {
    success: boolean;
    collaborator?: CollaboratorAccount;
    role?: UserRole;
    error?: string;
  } {
    const cleanId = identifier.trim().toLowerCase().replace(/[\s\-_.]/g, '');
    const cleanPass = passwordOrPin.trim();

    const config = this.getConnectionConfig();
    const churchPhone = (config.churchMasterPhone || '').toLowerCase().replace(/[\s\-_.]/g, '');
    const churchEmail = (config.churchMasterGoogleEmail || '').toLowerCase().trim();
    const churchCode = (config.churchCommunityCode || '').toLowerCase().replace(/[\s\-_.]/g, '');

    // Check if identifier matches this church (including legacy / branch / local matching)
    const localVerified = identifier.trim() ? this.verifyChurchLocally(identifier.trim()) : { matched: true };
    const isMatchingChurch =
      !cleanId ||
      localVerified.matched ||
      cleanId === churchPhone ||
      cleanId === churchEmail ||
      cleanId === churchCode ||
      (churchPhone && churchPhone.includes(cleanId)) ||
      (churchCode && cleanId.includes(churchCode));

    if (!isMatchingChurch) {
      return {
        success: false,
        error: 'Identifiant d\'église introuvable. Veuillez vérifier le numéro ou code de l\'église.',
      };
    }

    // Match collaborator password OR personal liaisonCode
    const cleanPassUpper = cleanPass.toUpperCase();
    const collab = config.collaborators.find(
      (c) =>
        c.isActive &&
        (c.password === cleanPass ||
          (c.liaisonCode && c.liaisonCode.trim().toUpperCase() === cleanPassUpper))
    );
    if (collab) {
      // Record login
      collab.lastLoginAt = new Date().toISOString();
      this.updateCollaborator(collab);
      this.setActiveCollaboratorSession(collab);

      this.logActivity({
        collaboratorId: collab.id,
        collaboratorName: collab.name,
        role: collab.role,
        actionType: 'sync_update',
        title: 'Connexion collaborateur',
        description: `${collab.name} s'est connecté(e) avec succès avec son mot de passe dédié.`,
      });

      return {
        success: true,
        collaborator: collab,
        role: collab.role,
      };
    }

    // Fallback: check master role passwords in SecurityService
    const secConfig = SecurityService.getSecurityConfig();
    for (const [roleKey, pass] of Object.entries(secConfig.passwords || {})) {
      if (pass === cleanPass) {
        return {
          success: true,
          role: roleKey as UserRole,
        };
      }
    }

    return {
      success: false,
      error: 'Mot de passe ou code d\'accès incorrect.',
    };
  }

  // Active Session
  setActiveCollaboratorSession(collab: CollaboratorAccount | null): void {
    if (!collab) {
      sessionStorage.removeItem(ACTIVE_COLLABORATOR_KEY);
    } else {
      sessionStorage.setItem(ACTIVE_COLLABORATOR_KEY, JSON.stringify(collab));
    }
    window.dispatchEvent(new CustomEvent('ges-active-collaborator-changed', { detail: collab }));
  }

  getActiveCollaboratorSession(): CollaboratorAccount | null {
    try {
      const raw = sessionStorage.getItem(ACTIVE_COLLABORATOR_KEY);
      if (raw) return JSON.parse(raw);
    } catch {}
    return null;
  }

  // --- Team Activity Log (Received by Pastor) ---
  getActivityLog(): TeamActivityRecord[] {
    try {
      const raw = localStorage.getItem(TEAM_ACTIVITY_KEY);
      if (raw) return JSON.parse(raw);
    } catch {}
    return [];
  }

  logActivity(record: Omit<TeamActivityRecord, 'id' | 'timestamp'>): void {
    const list = this.getActivityLog();
    const newRecord: TeamActivityRecord = {
      ...record,
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
    };

    list.unshift(newRecord);
    // Keep last 100 activities
    const trimmed = list.slice(0, 100);
    try {
      localStorage.setItem(TEAM_ACTIVITY_KEY, JSON.stringify(trimmed));
      this.broadcast('activity_logged', newRecord);
      window.dispatchEvent(new CustomEvent('ges-team-activity-updated', { detail: newRecord }));
    } catch {}
  }

  clearActivityLog(): void {
    try {
      localStorage.removeItem(TEAM_ACTIVITY_KEY);
      window.dispatchEvent(new CustomEvent('ges-team-activity-updated'));
    } catch {}
  }

  // --- Instant Sharing Helpers (WhatsApp, SMS, Clipboard) ---
  getPublicChurchUrl(churchConfig?: ChurchConfig): string {
    const config = this.getConnectionConfig(churchConfig);
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://ais-pre-qstfdar7dtzerau7p47faa-45880270374.europe-west2.run.app';
    const cleanOrigin = origin.replace('ais-dev-', 'ais-pre-');
    return `${cleanOrigin}/?church=${encodeURIComponent(config.churchCommunityCode)}`;
  }

  getCollaboratorDomainUrl(churchConfig?: ChurchConfig): string {
    const config = this.getConnectionConfig(churchConfig);
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://ais-pre-qstfdar7dtzerau7p47faa-45880270374.europe-west2.run.app';
    const cleanOrigin = origin.replace('ais-dev-', 'ais-pre-');
    return `${cleanOrigin}/collaborateurs?church=${encodeURIComponent(config.churchCommunityCode)}`;
  }

  generateWhatsAppInvitation(collaborator: CollaboratorAccount, churchName: string, roleTitle: string): string {
    const url = this.getPublicChurchUrl();
    const collabDomainUrl = this.getCollaboratorDomainUrl();
    const config = this.getConnectionConfig();
    const safeChurchName = (churchName || 'GES-E-PRO Église').trim() || 'GES-E-PRO Église';
    const safePhone = String(collaborator?.phone || '').replace(/[\s-]/g, '');

    const text = 
`🕊️ *APPLICATION DE GESTION ECCLÉSIASTIQUE : ${safeChurchName.toUpperCase()}*

Bonjour cher(e) *${collaborator.name}*,

Votre responsable hiérarchique (*${collaborator.reportsToName || 'Direction Pastorale'}*) a généré votre code de liaison et votre accès sur l'application :

🏛️ *Église :* ${safeChurchName}
📌 *Votre Rôle :* ${roleTitle}
🔗 *Code de Liaison Personnel :* \`${collaborator.liaisonCode || collaborator.password}\`
🧭 *Rattaché au Code Responsable :* \`${collaborator.parentLiaisonCode || config.churchCommunityCode}\` (${collaborator.reportsToName || 'Direction Pastorale'})
🔑 *Mot de Passe / PIN d'Accès :* \`${collaborator.password}\`
📱 *Code Église :* ${config.churchCommunityCode}

🌐 *Domaine Collaborateurs (pour recevoir votre accès à tout moment) :*
${collabDomainUrl}

📲 *Lien Direct Application :*
${url}&role=${collaborator.role}

👉 *Consignes d'utilisation :*
1. Cliquez sur le lien du Domaine Collaborateurs ci-dessus.
2. Indiquez le Code Église (${config.churchCommunityCode}) ou le Code de Liaison (${collaborator.parentLiaisonCode || config.churchCommunityCode}) et votre code personnel : *${collaborator.liaisonCode || collaborator.password}* (PIN : *${collaborator.password}*).
3. Ajoutez l'application à votre écran d'accueil pour travailler même hors-ligne.`;

    return `https://api.whatsapp.com/send?phone=${encodeURIComponent(safePhone)}&text=${encodeURIComponent(text)}`;
  }

  generateAccessCardText(collaborator: CollaboratorAccount, churchName: string, roleTitle: string): string {
    const url = this.getPublicChurchUrl();
    const collabDomainUrl = this.getCollaboratorDomainUrl();
    const config = this.getConnectionConfig();
    const safeChurchName = (churchName || 'GES-E-PRO Église').trim() || 'GES-E-PRO Église';

    return `FICHE D'ACCÈS & LIAISON HIÉRARCHIQUE • ${safeChurchName}
--------------------------------------------------
Utilisateur : ${collaborator.name}
Rôle Attribué : ${roleTitle}
Rend compte à : ${collaborator.reportsToName || 'Direction Pastorale'}
Code Liaison Personnel : ${collaborator.liaisonCode || collaborator.password}
Lié au Code Responsable : ${collaborator.parentLiaisonCode || config.churchCommunityCode}
${collaborator.leaderMasterCode ? `Code pour ses collaborateurs : ${collaborator.leaderMasterCode}\n` : ''}Mot de passe / PIN d'accès : ${collaborator.password}
Téléphone : ${collaborator.phone || ''}
Code Église : ${config.churchCommunityCode}

Domaine Collaborateurs (Réception accès) :
${collabDomainUrl}

Lien direct d'accès :
${url}&role=${collaborator.role}
--------------------------------------------------`;
  }

  // --- Real-time Local & Network Broadcast ---
  private broadcast(type: string, payload: any): void {
    if (this.syncChannel) {
      try {
        this.syncChannel.postMessage({ type, payload, timestamp: Date.now() });
      } catch {}
    }
  }

  private handleIncomingSyncMessage(data: any): void {
    if (!data || !data.type) return;

    if (data.type === 'activity_logged') {
      window.dispatchEvent(new CustomEvent('ges-team-activity-updated', { detail: data.payload }));
      window.dispatchEvent(new CustomEvent('ges-church-data-synced', { detail: data }));
    } else if (data.type === 'connection_updated') {
      window.dispatchEvent(new CustomEvent('ges-church-collab-updated', { detail: data.payload }));
    }
  }
}

export const ChurchTeamSync = new ChurchTeamSyncManager();
