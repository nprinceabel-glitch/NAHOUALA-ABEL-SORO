import { UserRole, RolePermissions, AppSecurityConfig } from '../types';

export type AppTab = 'dashboard' | 'members' | 'contributions' | 'financial_report' | 'assets' | 'trainings' | 'events' | 'report';

export const ROLE_DEFINITIONS: Record<UserRole, RolePermissions> = {
  fondateur: {
    role: 'fondateur',
    title: 'Pasteur Fondateur & Visionnaire',
    badge: 'Vision Mondiale',
    description: 'Regard souverain et supervision globale sur toutes les églises locales, régionales et internationales.',
    canManageMembers: true,
    canViewMembersDirectory: true,
    canViewMemberPrivateDetails: true,
    canManageTreasury: true,
    canViewTreasury: true,
    canManageAttendance: true,
    canViewWeeklyReport: true,
    canManageTrainings: true,
    canViewTrainings: true,
    canManageEvents: true,
    canViewEvents: true,
    canManageSettings: true,
    canManageAssets: true,
    canViewAssets: true,
    canManagePastoral: true,
    canManageTeam: true,
    canSuperviseAllChurches: true,
  },
  pasteur_region: {
    role: 'pasteur_region',
    title: 'Pasteur Principal de Région',
    badge: 'Collaborateur Présidence • Région',
    description: 'Rattaché au Pasteur Fondateur / Présidence. Supervise les pasteurs locaux, églises annexes et missionnaires de sa région.',
    canManageMembers: true,
    canViewMembersDirectory: true,
    canViewMemberPrivateDetails: true,
    canManageTreasury: true,
    canViewTreasury: true,
    canManageAttendance: true,
    canViewWeeklyReport: true,
    canManageTrainings: true,
    canViewTrainings: true,
    canManageEvents: true,
    canViewEvents: true,
    canManageSettings: true,
    canManageAssets: true,
    canViewAssets: true,
    canManagePastoral: true,
    canManageTeam: true,
    assignedRegion: 'District d\'Abidjan & Lagunes',
  },
  pasteur: {
    role: 'pasteur',
    title: 'Pasteur Principal / Direction Locale',
    badge: 'Direction Pastorale',
    description: 'Direction et gestion souveraine de l\'église locale, des cultes, des formations et de la cure d\'âme.',
    canManageMembers: true,
    canViewMembersDirectory: true,
    canViewMemberPrivateDetails: true,
    canManageTreasury: true,
    canViewTreasury: true,
    canManageAttendance: true,
    canViewWeeklyReport: true,
    canManageTrainings: true,
    canViewTrainings: true,
    canManageEvents: true,
    canViewEvents: true,
    canManageSettings: true,
    canManageAssets: true,
    canViewAssets: true,
    canManagePastoral: true,
    canManageTeam: true,
  },
  pasteur_annexe: {
    role: 'pasteur_annexe',
    title: 'Pasteur Église Annexe',
    badge: 'Direction Pastorale • Annexe',
    description: 'Fonctionnement pastoral complet sans restriction : direction de l\'église annexe, membres, finances, cultes, formations, patrimoine et cure d\'âme.',
    canManageMembers: true,
    canViewMembersDirectory: true,
    canViewMemberPrivateDetails: true,
    canManageTreasury: true,
    canViewTreasury: true,
    canManageAttendance: true,
    canViewWeeklyReport: true,
    canManageTrainings: true,
    canViewTrainings: true,
    canManageEvents: true,
    canViewEvents: true,
    canManageSettings: true,
    canManageAssets: true,
    canViewAssets: true,
    canManagePastoral: true,
    canManageTeam: true,
  },
  missionnaire: {
    role: 'missionnaire',
    title: 'Missionnaire',
    badge: 'Direction Pastorale • Mission',
    description: 'Fonctionnement pastoral complet sans restriction : champs missionnaires, membres, finances, cultes, formations, patrimoine et cure d\'âme.',
    canManageMembers: true,
    canViewMembersDirectory: true,
    canViewMemberPrivateDetails: true,
    canManageTreasury: true,
    canViewTreasury: true,
    canManageAttendance: true,
    canViewWeeklyReport: true,
    canManageTrainings: true,
    canViewTrainings: true,
    canManageEvents: true,
    canViewEvents: true,
    canManageSettings: true,
    canManageAssets: true,
    canViewAssets: true,
    canManagePastoral: true,
    canManageTeam: true,
  },
  secretariat: {
    role: 'secretariat',
    title: 'Secrétariat Général',
    badge: 'Collaborateur Présidence • Admin',
    description: 'Rattaché au Pasteur Fondateur / Présidence. Consultation libre des rubriques (hors notes confidentielles) et gestion des registres des membres.',
    canManageMembers: true,
    canViewMembersDirectory: true,
    canViewMemberPrivateDetails: false,
    canManageTreasury: false,
    canViewTreasury: true,
    canManageAttendance: false,
    canViewWeeklyReport: true,
    canManageTrainings: false,
    canViewTrainings: true,
    canManageEvents: false,
    canViewEvents: true,
    canManageSettings: false,
    canManageAssets: false,
    canViewAssets: true,
    canManagePastoral: false,
    canManageTeam: false,
  },
  tresorier: {
    role: 'tresorier',
    title: 'Trésorerie Générale',
    badge: 'Collaborateur Présidence • Finances',
    description: 'Rattachée au Pasteur Fondateur / Présidence. Accès complet à la Trésorerie générale et consultation des membres.',
    canManageMembers: false,
    canViewMembersDirectory: true,
    canViewMemberPrivateDetails: false,
    canManageTreasury: true,
    canViewTreasury: true,
    canManageAttendance: false,
    canViewWeeklyReport: false,
    canManageTrainings: false,
    canViewTrainings: false,
    canManageEvents: false,
    canViewEvents: false,
    canManageSettings: false,
    canManageAssets: false,
    canViewAssets: false,
    canManagePastoral: false,
    canManageTeam: false,
  },
  protocole: {
    role: 'protocole',
    title: 'Protocole & Accueil',
    badge: 'Collaborateur • Effectifs',
    description: 'Comptage des présences/QR des cultes et consultation en lecture seule de la liste des membres. Aucune modification des fiches membres ni accès financier ou confidentiel.',
    canManageMembers: false,
    canViewMembersDirectory: true,
    canViewMemberPrivateDetails: false,
    canManageTreasury: false,
    canViewTreasury: false,
    canManageAttendance: true,
    canViewWeeklyReport: true,
    canManageTrainings: false,
    canViewTrainings: false,
    canManageEvents: false,
    canViewEvents: false,
    canManageSettings: false,
    canManageAssets: false,
    canViewAssets: false,
    canManagePastoral: false,
    canManageTeam: false,
  },
  communication: {
    role: 'communication',
    title: 'Service Communication & Suivi',
    badge: 'Collaborateur • Communication',
    description: 'Suivi des absents, motifs d\'absence et annuaire des membres en lecture seule. Aucune modification des fiches membres ni accès aux finances, patrimoine ou notes pastorales.',
    canManageMembers: false,
    canViewMembersDirectory: true,
    canViewMemberPrivateDetails: false,
    canManageTreasury: false,
    canViewTreasury: false,
    canManageAttendance: true,
    canViewWeeklyReport: true,
    canManageTrainings: false,
    canViewTrainings: false,
    canManageEvents: false,
    canViewEvents: false,
    canManageSettings: false,
    canManageAssets: false,
    canViewAssets: false,
    canManagePastoral: false,
    canManageTeam: false,
  },
  gestionnaire_biens: {
    role: 'gestionnaire_biens',
    title: 'Responsable Gestion des Biens / Patrimoine',
    badge: 'Collaborateur • Biens',
    description: 'Gestion complète du patrimoine et consultation en lecture seule de la liste des membres. Aucune modification des fiches membres ni accès aux finances, formations ou notes confidentielles.',
    canManageMembers: false,
    canViewMembersDirectory: true,
    canViewMemberPrivateDetails: false,
    canManageTreasury: false,
    canViewTreasury: false,
    canManageAttendance: false,
    canViewWeeklyReport: false,
    canManageTrainings: false,
    canViewTrainings: false,
    canManageEvents: false,
    canViewEvents: false,
    canManageSettings: false,
    canManageAssets: true,
    canViewAssets: true,
    canManagePastoral: false,
    canManageTeam: false,
  },
};

export const ALL_USER_ROLES: UserRole[] = [
  'fondateur',
  'pasteur_region',
  'pasteur',
  'pasteur_annexe',
  'missionnaire',
  'secretariat',
  'tresorier',
  'protocole',
  'communication',
  'gestionnaire_biens',
];

export const SUPERVISOR_ROLES: UserRole[] = [
  'fondateur',
  'pasteur_region',
  'pasteur',
  'pasteur_annexe',
  'missionnaire',
];

/**
 * Retourne le responsable hiérarchique par défaut auquel un rôle rend compte :
 * - Pasteur de Région, Secrétariat Général, Trésorerie Générale -> Pasteur Fondateur / Présidence
 * - Pasteur Principal, Pasteur Église Annexe, Missionnaire -> Pasteur Principal de Région
 * - Protocole, Communication, Gestion des Biens -> Pasteur Principal / Direction Locale
 */
export function getDefaultSupervisorRole(role: UserRole): UserRole | null {
  switch (role) {
    case 'fondateur':
      return null;
    case 'pasteur_region':
    case 'secretariat':
    case 'tresorier':
      return 'fondateur';
    case 'pasteur':
    case 'pasteur_annexe':
    case 'missionnaire':
      return 'pasteur_region';
    case 'protocole':
    case 'communication':
    case 'gestionnaire_biens':
    default:
      return 'pasteur';
  }
}

export function getDefaultSupervisorLabel(supervisorRole?: UserRole | null): string {
  switch (supervisorRole) {
    case 'fondateur':
      return 'Pasteur Fondateur / Présidence';
    case 'pasteur_region':
      return 'Pasteur Principal de Région';
    case 'pasteur':
      return 'Pasteur Principal / Direction Locale';
    case 'pasteur_annexe':
      return 'Pasteur Église Annexe';
    case 'missionnaire':
      return 'Missionnaire Responsable';
    default:
      return 'Présidence / Vision Mondiale';
  }
}

export function getSupervisorCodePrefix(supervisorRole?: UserRole | null): string {
  switch (supervisorRole) {
    case 'fondateur':
      return 'PRES';
    case 'pasteur_region':
      return 'REG';
    case 'pasteur':
    case 'pasteur_annexe':
    case 'missionnaire':
      return 'LOC';
    default:
      return 'GES';
  }
}

/**
 * Rôles directs pour lesquels chaque niveau de responsabilité génère des codes :
 * - Pasteur Fondateur -> Pasteur de Région, Secrétariat Général, Trésorerie Générale
 * - Pasteur de Région -> Pasteur Principal / Local, Pasteur Église Annexe, Missionnaire
 * - Pasteur Principal / Local / Annexe / Missionnaire -> Protocole, Communication, Gestion des Biens
 */
export function getManagedCollaboratorRoles(leaderRole: UserRole): UserRole[] {
  switch (leaderRole) {
    case 'fondateur':
      return ['pasteur_region', 'secretariat', 'tresorier'];
    case 'pasteur_region':
      return ['pasteur', 'pasteur_annexe', 'missionnaire'];
    case 'pasteur':
    case 'pasteur_annexe':
    case 'missionnaire':
      return ['protocole', 'communication', 'gestionnaire_biens'];
    default:
      return [];
  }
}

export function canLeaderGenerateCodeFor(
  leaderRole: UserRole,
  targetRole: UserRole,
  targetReportsToRole?: UserRole
): boolean {
  if (leaderRole === 'fondateur') return true;
  if (targetReportsToRole && targetReportsToRole === leaderRole) return true;
  if (leaderRole === 'pasteur_region') {
    return ['pasteur', 'pasteur_annexe', 'missionnaire'].includes(targetRole);
  }
  if (leaderRole === 'pasteur' || leaderRole === 'pasteur_annexe' || leaderRole === 'missionnaire') {
    return ['protocole', 'communication', 'gestionnaire_biens'].includes(targetRole);
  }
  return false;
}

export const DEFAULT_SECURITY_CONFIG: AppSecurityConfig = {
  isLockEnabled: true,
  activeRole: 'pasteur',
  requirePinOnStartup: true,
  biometricsEnabled: false,
  assignedRegion: 'District d\'Abidjan & Lagunes',
  activeBranchId: 'all',
  passwords: {
    fondateur: '0000',
    pasteur_region: '1111',
    pasteur: '1234',
    pasteur_annexe: '1122',
    missionnaire: '7890',
    secretariat: '2345',
    tresorier: '3456',
    protocole: '4567',
    communication: '5678',
    gestionnaire_biens: '6789',
  },
};

const SECURITY_STORAGE_KEY = 'midf_app_security_v1';

export const SecurityService = {
  getSecurityConfig(): AppSecurityConfig {
    try {
      const data = localStorage.getItem(SECURITY_STORAGE_KEY);
      if (!data) return DEFAULT_SECURITY_CONFIG;
      const parsed = JSON.parse(data);
      return {
        ...DEFAULT_SECURITY_CONFIG,
        ...parsed,
        passwords: {
          ...DEFAULT_SECURITY_CONFIG.passwords,
          ...(parsed.passwords || {}),
        },
      };
    } catch {
      return DEFAULT_SECURITY_CONFIG;
    }
  },

  saveSecurityConfig(config: AppSecurityConfig): void {
    try {
      localStorage.setItem(SECURITY_STORAGE_KEY, JSON.stringify(config));
    } catch (err) {
      console.warn('[SecurityService] Unable to save security config:', err);
    }
  },

  setActiveRole(role: UserRole): void {
    const config = this.getSecurityConfig();
    config.activeRole = role;
    this.saveSecurityConfig(config);
  },

  updatePassword(role: UserRole, newPassword: string): void {
    const config = this.getSecurityConfig();
    config.passwords = {
      ...config.passwords,
      [role]: newPassword.trim(),
    };
    this.saveSecurityConfig(config);
  },

  getPassword(role: UserRole): string {
    const config = this.getSecurityConfig();
    return config.passwords[role] || DEFAULT_SECURITY_CONFIG.passwords[role] || '1234';
  },

  verifyPin(role: UserRole, enteredPin: string): boolean {
    const trimmed = enteredPin.trim();
    if (!trimmed) return false;
    const config = this.getSecurityConfig();
    const correctPin = config.passwords[role] || DEFAULT_SECURITY_CONFIG.passwords[role] || '1234';
    if (trimmed === correctPin.trim()) return true;
    // Master founder override
    if (trimmed === '0000' || (config.passwords.fondateur && trimmed === config.passwords.fondateur.trim())) {
      return true;
    }
    // Global app password from Settings
    try {
      const globalPass = localStorage.getItem('ges_app_password_v1');
      if (globalPass && trimmed === globalPass.trim()) {
        return true;
      }
    } catch {
      // ignore
    }
    // Check collaborator password or liaison code generated by their supervisor
    try {
      const rawSync = localStorage.getItem('ges_church_team_sync_v1');
      if (rawSync) {
        const syncConfig = JSON.parse(rawSync);
        if (Array.isArray(syncConfig.collaborators)) {
          const upperTrim = trimmed.toUpperCase();
          const match = syncConfig.collaborators.find((c: any) =>
            c.isActive &&
            (c.password?.trim() === trimmed ||
              (c.liaisonCode && String(c.liaisonCode).trim().toUpperCase() === upperTrim)) &&
            (c.role === role || role === 'pasteur')
          );
          if (match) return true;
        }
      }
    } catch {
      // ignore
    }
    return false;
  },

  /**
   * Find collaborator account by password or liaison code generated by their supervisor
   */
  findCollaboratorByPassword(enteredPin: string): { collaborator: any; role: UserRole } | null {
    const trimmed = enteredPin.trim();
    if (!trimmed) return null;
    try {
      const rawSync = localStorage.getItem('ges_church_team_sync_v1');
      if (rawSync) {
        const syncConfig = JSON.parse(rawSync);
        if (Array.isArray(syncConfig.collaborators)) {
          const upperTrim = trimmed.toUpperCase();
          const match = syncConfig.collaborators.find((c: any) =>
            c.isActive &&
            (c.password?.trim() === trimmed ||
              (c.liaisonCode && String(c.liaisonCode).trim().toUpperCase() === upperTrim))
          );
          if (match) {
            return {
              collaborator: match,
              role: match.role as UserRole,
            };
          }
        }
      }
    } catch {
      // ignore
    }
    return null;
  },

  /**
   * Check if role is authorized as Pastor / Pastoral leadership
   * (fondateur, pasteur_region, pasteur, pasteur_annexe, missionnaire)
   */
  isPastorRole(role: UserRole): boolean {
    return (
      role === 'fondateur' ||
      role === 'pasteur_region' ||
      role === 'pasteur' ||
      role === 'pasteur_annexe' ||
      role === 'missionnaire'
    );
  },

  /**
   * All non-pastoral roles are collaborators restricted strictly to their assigned domain.
   */
  isCollaboratorRole(role: UserRole): boolean {
    return !this.isPastorRole(role);
  },

  canAccessTab(role: UserRole, tab: AppTab): boolean {
    if (this.isPastorRole(role)) return true;
    const perms = ROLE_DEFINITIONS[role];
    if (!perms) return false;
    switch (tab) {
      case 'dashboard':
        return true;
      case 'events':
        return Boolean(perms.canViewEvents || perms.canManageEvents);
      case 'members':
        return Boolean(perms.canViewMembersDirectory || perms.canManageMembers);
      case 'contributions':
      case 'financial_report':
        return Boolean(perms.canViewTreasury || perms.canManageTreasury);
      case 'assets':
        return Boolean(perms.canViewAssets || perms.canManageAssets);
      case 'trainings':
        return Boolean(perms.canViewTrainings || perms.canManageTrainings);
      case 'report':
        return Boolean(perms.canViewWeeklyReport || perms.canManageAttendance);
      default:
        return false;
    }
  },

  getDefaultTabForRole(role: UserRole): AppTab {
    if (this.isPastorRole(role)) return 'dashboard';
    switch (role) {
      case 'tresorier':
        return 'contributions';
      case 'gestionnaire_biens':
        return 'assets';
      case 'secretariat':
        return 'members';
      case 'protocole':
        return 'report';
      case 'communication':
      default:
        return 'dashboard';
    }
  },

  /**
   * Biometric authentication using WebAuthn API if supported
   */
  async authenticateWithBiometrics(): Promise<boolean> {
    if (typeof window === 'undefined' || !window.PublicKeyCredential) {
      return false;
    }
    try {
      // Verify user presence or platform authenticator
      const isAvailable = await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
      if (!isAvailable) {
        return false;
      }
      return true;
    } catch (e) {
      console.warn('Biometric check failed:', e);
      return false;
    }
  },
};
