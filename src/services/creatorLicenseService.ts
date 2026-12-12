import {
  AccountLicenseMode,
  AccountLicenseType,
  AppAccountRecord,
  ChurchConfig,
  DeviceInstallMode,
  InstalledDeviceRecord,
} from '../types';
import { LicenseService } from './licenseService';
import { ChurchTeamSync } from './churchTeamSyncService';
import { isDeveloperAppOrigin } from '../utils/appEnvironment';

export interface CreatorPaymentConfig {
  creatorName: string;
  creatorEmail: string;
  creatorPhone: string;
  priceEur: number;
  priceFcfa: number;
  orangeMoney: {
    phone: string;
    accountHolder: string;
    isActive: boolean;
    instructions: string;
  };
  mtnMoney: {
    phone: string;
    accountHolder: string;
    isActive: boolean;
    statusNote: string;
  };
  moovMoney: {
    phone: string;
    accountHolder: string;
    isActive: boolean;
    statusNote: string;
  };
  creditCard: {
    cardNumber: string;
    cardHolder: string;
    isActive: boolean;
    instructions: string;
  };
  bankAccount: {
    iban: string;
    bankName: string;
    accountName: string;
    isActive: boolean;
    statusNote: string;
  };
  lastUpdated?: string;
}

export interface CreatorPaymentSubmission {
  id: string;
  date: string;
  clientName: string;
  churchName: string;
  clientPhone: string;
  clientEmail?: string;
  method: 'Orange Money' | 'Wave' | 'MTN MoMo' | 'Carte Bancaire' | 'Virement';
  amount: number;
  currency: 'FCFA' | 'EUR';
  transactionRef: string;
  notes?: string;
  status: 'pending_verification' | 'approved_credited' | 'rejected';
  assignedKey?: string;
}

export interface GeneratedLicenseKey {
  id: string;
  key: string;
  beneficiaryName: string;
  beneficiaryContact: string;
  contactType: 'email' | 'phone' | 'google' | 'vip' | 'pastor';
  licenseType: AccountLicenseType;
  churchName?: string;
  maxDevices?: number;
  expiresAt?: string;
  createdAt: string;
  updatedAt?: string;
  createdBy: string;
  notes?: string;
  isRevoked?: boolean;
  revokedReason?: string;
  isPaidConfirmed?: boolean;
  transactionRef?: string;
}

export interface DeviceInstallationRecord {
  id: string;
  installedAt: string;
  deviceType: string;
  platform: string;
  userAgent: string;
  screenResolution: string;
  churchName: string;
  contactEmail?: string;
  contactPhone?: string;
  notifiedCreator: boolean;
  notes?: string;
}

const CREATOR_CONFIG_KEY = 'ges_creator_payment_config_v1';
const CREATOR_AUTHORIZED_KEYS_KEY = 'ges_creator_authorized_keys_v1';
const DEVICE_INSTALLATIONS_KEY = 'ges_device_installations_v1';
const APP_ACCOUNTS_REGISTRY_KEY = 'ges_app_accounts_registry_v1';
const GLOBAL_DEVICES_KEY = 'ges_global_installed_devices_v1';
const DELETED_DEVICES_KEY = 'ges_deleted_device_ids_v1';
const ONLINE_DEVICES_KEY = 'ges_online_device_ids_v1';

// Creator Bearer session strictly kept in JavaScript memory (never written to web storage)
let inMemoryCreatorToken: string | null = null;

export interface CreatorCredentialsStatus {
  activeMasterKey: string;
  isDefaultMasterKey: boolean;
  hasCustomCreatorCode: boolean;
  hasEnvPasswordOverride: boolean;
  masterKeyUpdatedAt?: string;
  creatorCodeUpdatedAt?: string;
}

export interface UpdateCreatorCredentialsPayload {
  currentSecret: string;
  masterKeyAction: 'keep' | 'custom' | 'regenerate' | 'reset_default';
  newMasterKey?: string;
  creatorCodeAction: 'keep' | 'set' | 'clear';
  newCreatorCode?: string;
  propagateToMasterDevices?: boolean;
}

export const initialCreatorConfig: CreatorPaymentConfig = {
  creatorName: 'Prince Abel (Concepteur & Développeur Principal)',
  creatorEmail: 'NPRINCEABEL@gmail.com',
  creatorPhone: '+2250747158245',
  priceEur: 35,
  priceFcfa: 23000,
  orangeMoney: {
    phone: '+2250747158245',
    accountHolder: 'Prince Abel (Orange Money CI)',
    isActive: true,
    instructions:
      'Effectuez un transfert Orange Money de 23 000 FCFA vers ce numéro avec votre nom/église en référence.',
  },
  mtnMoney: {
    phone: '',
    accountHolder: '',
    isActive: false,
    statusNote: "Non disponible pour l'instant (à renseigner plus tard)",
  },
  moovMoney: {
    phone: '',
    accountHolder: '',
    isActive: false,
    statusNote: "Non disponible pour l'instant (à renseigner plus tard)",
  },
  creditCard: {
    cardNumber: '4312590060257248',
    cardHolder: 'PRINCE ABEL',
    isActive: true,
    instructions: 'Paiement sécurisé par carte bancaire (Visa / Mastercard) de 35,00 € à vie.',
  },
  bankAccount: {
    iban: '',
    bankName: '',
    accountName: '',
    isActive: false,
    statusNote: "Non disponible pour l'instant (à renseigner plus tard)",
  },
  lastUpdated: new Date().toISOString(),
};

export function detectDetailedDeviceMeta(): {
  deviceType: string;
  osName: string;
  browserName: string;
  platform: string;
  installMode: DeviceInstallMode;
  screenResolution: string;
  userAgent: string;
} {
  if (typeof navigator === 'undefined' || typeof window === 'undefined') {
    return {
      deviceType: 'Serveur / Web',
      osName: 'Web',
      browserName: 'Serveur',
      platform: 'Web',
      installMode: 'web_browser',
      screenResolution: '1280x720',
      userAgent: '',
    };
  }

  const ua = navigator.userAgent || '';
  let osName = 'Système Web';
  if (/android/i.test(ua)) osName = 'Android';
  else if (/iphone|ipad|ipod/i.test(ua)) osName = 'iOS';
  else if (/windows nt/i.test(ua)) osName = 'Windows';
  else if (/macintosh|mac os x/i.test(ua)) osName = 'macOS';
  else if (/cros/i.test(ua)) osName = 'ChromeOS';
  else if (/linux/i.test(ua)) osName = 'Linux';

  let deviceType = 'Ordinateur / Desktop';
  if (/ipad/i.test(ua)) deviceType = 'iPad (iOS)';
  else if (/iphone|ipod/i.test(ua)) deviceType = 'iPhone (iOS)';
  else if (/android/i.test(ua) && !/mobile/i.test(ua)) deviceType = 'Tablette Android';
  else if (/android/i.test(ua)) deviceType = 'Smartphone Android';
  else if (/mobile/i.test(ua)) deviceType = 'Appareil Mobile';
  else if (osName === 'Windows') deviceType = 'Ordinateur Windows';
  else if (osName === 'macOS') deviceType = 'Mac / MacBook';
  else if (osName === 'Linux') deviceType = 'Ordinateur Linux';

  let browserName = 'Navigateur';
  if (/edg\//i.test(ua)) browserName = 'Microsoft Edge';
  else if (/samsungbrowser/i.test(ua)) browserName = 'Samsung Internet';
  else if (/opr\/|opera/i.test(ua)) browserName = 'Opera';
  else if (/firefox|fxios/i.test(ua)) browserName = 'Firefox';
  else if (/chrome|crios/i.test(ua)) browserName = 'Google Chrome';
  else if (/safari/i.test(ua)) browserName = 'Apple Safari';

  let platform = 'Navigateur Web';
  if (osName === 'Windows') platform = 'Windows PC';
  else if (osName === 'macOS') platform = 'Apple macOS';
  else if (osName === 'Android') platform = 'Google Android';
  else if (osName === 'iOS') platform = 'Apple iOS';
  else if (osName === 'Linux') platform = 'Linux';

  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)')?.matches ||
    (window.navigator as any)?.standalone === true;
  const installMode: DeviceInstallMode = isStandalone ? 'pwa_standalone' : 'web_browser';
  const screenResolution = `${window.screen?.width || 1280}x${window.screen?.height || 720}`;

  return {
    deviceType,
    osName,
    browserName,
    platform,
    installMode,
    screenResolution,
    userAgent: ua.substring(0, 220),
  };
}

function dispatchRegistryUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('ges-license-registry-updated'));
  }
}

function dispatchAuthRequired(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('ges-creator-auth-required'));
  }
}

export const CreatorLicenseService = {
  // --- Creator Authentication Session (In-Memory Only) ---
  getCreatorToken(): string | null {
    return inMemoryCreatorToken;
  },

  setCreatorToken(token: string | null): void {
    inMemoryCreatorToken = token && token.includes('.') ? token : null;
    try {
      sessionStorage.removeItem('ges_creator_session_token_v1');
    } catch {
      // Ignore
    }
  },

  hasValidCreatorSession(): boolean {
    const token = this.getCreatorToken();
    return Boolean(token && token.includes('.'));
  },

  async authenticateCreator(secret: string): Promise<{ success: boolean; error?: string }> {
    const trimmed = (secret || '').trim();
    if (!trimmed) {
      return { success: false, error: 'Veuillez saisir la Clé Maître ou le Code Concepteur.' };
    }
    try {
      const res = await fetch('/api/licenses/creator/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ secret: trimmed }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success || !data?.token) {
        return { success: false, error: data?.error || 'Code Concepteur incorrect.' };
      }
      this.setCreatorToken(data.token);
      return { success: true };
    } catch {
      return { success: false, error: 'Serveur inaccessible pour la vérification.' };
    }
  },

  async tryAutoAuthenticateLocalMasterKey(): Promise<boolean> {
    if (this.hasValidCreatorSession()) return true;
    const localLic = LicenseService.getLicenseInfo();
    if (localLic?.isCreatorMaster && localLic?.licenseKey) {
      const res = await this.authenticateCreator(localLic.licenseKey);
      return res.success;
    }
    return false;
  },

  async getCreatorCredentialsStatus(): Promise<{
    success: boolean;
    credentials?: CreatorCredentialsStatus;
    error?: string;
  }> {
    if (!isDeveloperAppOrigin()) {
      return {
        success: false,
        error: "La Clé Maître et le Code Concepteur sont réservés exclusivement à l'application développeur.",
      };
    }
    if (!this.hasValidCreatorSession()) {
      return { success: false, error: 'Authentification concepteur requise.' };
    }
    try {
      const res = await fetch(`/api/licenses/creator/credentials?t=${Date.now()}`, {
        cache: 'no-store',
        headers: this.getAuthHeaders(),
      });
      if (this.handleUnauthorizedIfNeeded(res.status)) {
        return { success: false, error: 'Session concepteur expirée.' };
      }
      const data = await res.json();
      if (!res.ok || !data?.success || !data?.credentials) {
        return { success: false, error: data?.error || 'Impossible de charger la sécurité concepteur.' };
      }
      return { success: true, credentials: data.credentials };
    } catch {
      return { success: false, error: 'Serveur inaccessible.' };
    }
  },

  async updateCreatorCredentials(
    payload: UpdateCreatorCredentialsPayload
  ): Promise<{
    success: boolean;
    credentials?: CreatorCredentialsStatus;
    propagatedCount?: number;
    error?: string;
  }> {
    if (!isDeveloperAppOrigin()) {
      return {
        success: false,
        error: "La modification de la Clé Maître et du Code Concepteur est réservée à l'application développeur.",
      };
    }
    if (!this.hasValidCreatorSession()) {
      return { success: false, error: 'Authentification concepteur requise.' };
    }
    try {
      const res = await fetch('/api/licenses/creator/credentials', {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        return {
          success: false,
          error: data?.error || 'Échec de la mise à jour des codes concepteur.',
        };
      }
      if (data?.token) {
        this.setCreatorToken(data.token);
      }
      if (data?.registry) {
        this.applyServerRegistry(data.registry, data.onlineDeviceIds);
      }
      if (
        payload.propagateToMasterDevices !== false &&
        data?.credentials?.activeMasterKey &&
        LicenseService.getLicenseInfo().isCreatorMaster
      ) {
        const cur = LicenseService.getLicenseInfo();
        LicenseService.saveLicenseInfo({
          ...cur,
          licenseKey: data.credentials.activeMasterKey,
          isCreatorMaster: true,
        });
      }
      return {
        success: true,
        credentials: data.credentials,
        propagatedCount: data.propagatedCount || 0,
      };
    } catch {
      return { success: false, error: 'Serveur inaccessible.' };
    }
  },

  getAuthHeaders(): Record<string, string> {
    const token = this.getCreatorToken();
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    return headers;
  },

  handleUnauthorizedIfNeeded(status: number): boolean {
    if (status === 401) {
      this.setCreatorToken(null);
      dispatchAuthRequired();
      return true;
    }
    return false;
  },

  // --- Payment Accounts Configuration ---
  getCreatorConfig(): CreatorPaymentConfig {
    try {
      const data = localStorage.getItem(CREATOR_CONFIG_KEY);
      if (data) {
        return {
          ...initialCreatorConfig,
          ...JSON.parse(data),
        };
      }
    } catch {
      // Ignore
    }
    return initialCreatorConfig;
  },

  saveCreatorConfig(config: CreatorPaymentConfig): void {
    const updated = {
      ...config,
      lastUpdated: new Date().toISOString(),
    };
    try {
      localStorage.setItem(CREATOR_CONFIG_KEY, JSON.stringify(updated));
    } catch {
      // Ignore
    }

    if (typeof navigator !== 'undefined' && navigator.onLine && this.hasValidCreatorSession()) {
      fetch('/api/licenses/creator/config', {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(updated),
      })
        .then((r) => {
          this.handleUnauthorizedIfNeeded(r.status);
        })
        .catch(() => {});
    }
  },

  async fetchCreatorPaymentConfig(): Promise<CreatorPaymentConfig | null> {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return null;
    try {
      const res = await fetch(`/api/licenses/creator/config?t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) return null;
      const data = await res.json();
      if (data?.success && data?.config) {
        const merged = { ...initialCreatorConfig, ...data.config };
        localStorage.setItem(CREATOR_CONFIG_KEY, JSON.stringify(merged));
        return merged;
      }
    } catch {
      // Ignore
    }
    return null;
  },

  // --- Deterministic & Automatic License Key Generation ---
  generateKeyForIdentifier(
    identifier: string,
    type: 'email' | 'phone' | 'google' | 'vip' | 'pastor' = 'email'
  ): string {
    const cleanId = (identifier || 'GES-USER').trim().toLowerCase();
    let hash1 = 5381;
    let hash2 = 0x811c9dc5;
    for (let i = 0; i < cleanId.length; i++) {
      const char = cleanId.charCodeAt(i);
      hash1 = ((hash1 << 5) + hash1) ^ char;
      hash2 = ((hash2 ^ char) * 0x01000193) >>> 0;
    }

    const prefixMap: Record<string, string> = {
      email: 'EM',
      phone: 'TEL',
      google: 'GOOG',
      vip: 'VIP',
      pastor: 'PAST',
    };
    const prefix = prefixMap[type] || 'PRO';
    const part1 = Math.abs(hash1).toString(16).toUpperCase().padStart(4, '0').slice(-4);
    const part2 = Math.abs(hash2).toString(16).toUpperCase().padStart(4, '0').slice(-4);
    const checkVal = (((hash1 ^ hash2) % 256) + 256) % 256;
    const checkStr = checkVal.toString(16).toUpperCase().padStart(2, '0');

    return `GES-${prefix}-${part1}-${part2}${checkStr}-PRO`;
  },

  verifyKey(key: string, _userIdentifier?: string): { isValid: boolean; details?: GeneratedLicenseKey } {
    if (!key || typeof key !== 'string') return { isValid: false };
    const trimmed = key.trim().toUpperCase();
    if (trimmed.length < 8) return { isValid: false };

    const authorizedKeys = this.getAuthorizedKeys();
    const found = authorizedKeys.find((k) => k.key.toUpperCase() === trimmed && !k.isRevoked);
    if (found) {
      if (found.expiresAt && new Date(found.expiresAt).getTime() < Date.now()) {
        return { isValid: false };
      }
      return { isValid: true, details: found };
    }

    return { isValid: false };
  },

  // --- Global Installed Devices Fleet ---
  getOnlineDeviceIds(): string[] {
    try {
      const raw = localStorage.getItem(ONLINE_DEVICES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  },

  saveOnlineDeviceIds(ids: string[]): void {
    try {
      localStorage.setItem(ONLINE_DEVICES_KEY, JSON.stringify(ids));
    } catch {}
  },

  getDeletedDeviceIds(): string[] {
    try {
      const raw = localStorage.getItem(DELETED_DEVICES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  },

  saveDeletedDeviceIds(ids: string[]): void {
    try {
      localStorage.setItem(DELETED_DEVICES_KEY, JSON.stringify(ids));
    } catch {}
  },

  getInstalledDevicesFleet(currentChurchConfig?: ChurchConfig): InstalledDeviceRecord[] {
    let list: InstalledDeviceRecord[] = [];
    try {
      const raw = localStorage.getItem(GLOBAL_DEVICES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) list = parsed;
      }
    } catch {}

    const onlineSet = new Set(this.getOnlineDeviceIds());
    const myDeviceId = LicenseService.getOrCreateDeviceId();

    if (typeof window !== 'undefined' && !LicenseService.isAccountDeleted()) {
      const existing = list.find((d) => d.id === myDeviceId);
      if (!existing) {
        const lic = LicenseService.getLicenseInfo();
        const meta = detectDetailedDeviceMeta();
        const now = new Date().toISOString();
        const localDevice: InstalledDeviceRecord = {
          id: myDeviceId,
          accountId: LicenseService.getOrCreateAccountId(),
          churchName: currentChurchConfig?.churchName || 'Église Principale (Cet Appareil)',
          ownerName: currentChurchConfig?.leadPastor || 'Pasteur Principal',
          contactPhone: currentChurchConfig?.phone,
          contactEmail: currentChurchConfig?.email,
          activeRole: 'pasteur',
          deviceType: meta.deviceType,
          osName: meta.osName,
          browserName: meta.browserName,
          platform: meta.platform,
          installMode: meta.installMode,
          screenResolution: meta.screenResolution,
          userAgent: meta.userAgent,
          appVersion: typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '2.7.2',
          licenseMode: lic.isRevoked ? 'revoked' : lic.isLifetimePurchased ? 'perpetual' : 'trial',
          licenseType: lic.licenseType,
          licenseKey: lic.licenseKey,
          expiresAt: lic.expiresAt,
          trialStartDate: lic.trialStartDate,
          trialDurationDays: lic.trialDurationDays || 90,
          purchaseDate: lic.purchaseDate,
          purchaseMethod: lic.purchaseMethod,
          revokedAt: lic.revokedAt,
          revokedReason: lic.revokedReason,
          firstInstalledAt: lic.trialStartDate || now,
          lastSeenAt: now,
        };
        list = [localDevice, ...list];
        this.saveInstalledDevicesFleet(list);
      }
    }

    return list.map((d) => ({
      ...d,
      isOnline: onlineSet.has(d.id) || d.id === myDeviceId,
    }));
  },

  saveInstalledDevicesFleet(devices: InstalledDeviceRecord[]): void {
    try {
      localStorage.setItem(GLOBAL_DEVICES_KEY, JSON.stringify(devices));
      dispatchRegistryUpdated();
    } catch {}
  },

  async changeDeviceLicenseRemote(
    deviceId: string,
    opts: {
      mode: AccountLicenseMode;
      licenseType?: AccountLicenseType;
      trialDurationDays?: number;
      extendTrialDays?: number;
      customKey?: string;
      expiresAt?: string;
      notes?: string;
      deviceAlias?: string;
      reason?: string;
    }
  ): Promise<{ success: boolean; device?: InstalledDeviceRecord; error?: string }> {
    if (!this.hasValidCreatorSession()) {
      return { success: false, error: 'Authentification concepteur requise.' };
    }
    try {
      const res = await fetch(
        `/api/licenses/devices/${encodeURIComponent(deviceId)}/license`,
        {
          method: 'POST',
          headers: this.getAuthHeaders(),
          body: JSON.stringify(opts),
        }
      );
      if (this.handleUnauthorizedIfNeeded(res.status)) {
        return { success: false, error: 'Session concepteur expirée.' };
      }
      const data = await res.json();
      if (!res.ok || !data?.success) {
        return { success: false, error: data?.error || 'Erreur de gestion à distance.' };
      }
      if (data?.registry) {
        this.applyServerRegistry(data.registry, data.onlineDeviceIds);
      }
      if (data?.device && deviceId === LicenseService.getOrCreateDeviceId()) {
        LicenseService.applyRemoteDeviceState(data.device);
      }
      return { success: true, device: data.device };
    } catch {
      return { success: false, error: 'Serveur inaccessible.' };
    }
  },

  async updateDeviceMetaRemote(
    deviceId: string,
    patch: { deviceAlias?: string; churchName?: string; ownerName?: string; notes?: string }
  ): Promise<{ success: boolean; error?: string }> {
    if (!this.hasValidCreatorSession()) {
      return { success: false, error: 'Authentification concepteur requise.' };
    }
    try {
      const res = await fetch(`/api/licenses/devices/${encodeURIComponent(deviceId)}`, {
        method: 'PATCH',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(patch),
      });
      if (this.handleUnauthorizedIfNeeded(res.status)) {
        return { success: false, error: 'Session concepteur expirée.' };
      }
      const data = await res.json();
      if (!res.ok || !data?.success) {
        return { success: false, error: data?.error || 'Erreur mise à jour appareil.' };
      }
      if (data?.registry) {
        this.applyServerRegistry(data.registry, data.onlineDeviceIds);
      }
      return { success: true };
    } catch {
      return { success: false, error: 'Serveur inaccessible.' };
    }
  },

  async deleteDeviceRemote(deviceId: string): Promise<{ success: boolean; error?: string }> {
    if (!this.hasValidCreatorSession()) {
      return { success: false, error: 'Authentification concepteur requise.' };
    }
    try {
      const res = await fetch(`/api/licenses/devices/${encodeURIComponent(deviceId)}`, {
        method: 'DELETE',
        headers: this.getAuthHeaders(),
      });
      if (this.handleUnauthorizedIfNeeded(res.status)) {
        return { success: false, error: 'Session concepteur expirée.' };
      }
      const data = await res.json();
      if (!res.ok || !data?.success) {
        return { success: false, error: data?.error || 'Erreur suppression appareil.' };
      }
      if (data?.registry) {
        this.applyServerRegistry(data.registry, data.onlineDeviceIds);
      }
      return { success: true };
    } catch {
      return { success: false, error: 'Serveur inaccessible.' };
    }
  },

  async restoreDeletedDeviceRemote(deviceId: string): Promise<{ success: boolean; error?: string }> {
    if (!this.hasValidCreatorSession()) {
      return { success: false, error: 'Authentification concepteur requise.' };
    }
    try {
      const res = await fetch(`/api/licenses/devices/${encodeURIComponent(deviceId)}/restore`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
      });
      if (this.handleUnauthorizedIfNeeded(res.status)) {
        return { success: false, error: 'Session concepteur expirée.' };
      }
      const data = await res.json();
      if (data?.registry) {
        this.applyServerRegistry(data.registry, data.onlineDeviceIds);
      }
      return { success: Boolean(data?.success) };
    } catch {
      return { success: false, error: 'Serveur inaccessible.' };
    }
  },

  // --- App Accounts Directory (Trial, Perpetual & Revoked Accounts) ---
  getAppAccounts(currentChurchConfig?: ChurchConfig): AppAccountRecord[] {
    let list: AppAccountRecord[] = [];
    try {
      const raw = localStorage.getItem(APP_ACCOUNTS_REGISTRY_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) list = parsed;
      }
    } catch {
      // Ignore
    }

    if (typeof window !== 'undefined') {
      const currentId = LicenseService.getOrCreateAccountId();
      const lic = LicenseService.getLicenseInfo();
      const existing = list.find((a) => a.id === currentId);
      if (!existing && !LicenseService.isAccountDeleted()) {
        const { deviceType, platform } = detectDetailedDeviceMeta();
        const now = new Date().toISOString();
        const localRecord: AppAccountRecord = {
          id: currentId,
          churchName: currentChurchConfig?.churchName || 'Église Principale (Cet Appareil)',
          ownerName: currentChurchConfig?.leadPastor || 'Pasteur Principal',
          contactPhone: currentChurchConfig?.phone,
          contactEmail: currentChurchConfig?.email,
          role: 'pasteur',
          deviceType,
          platform,
          appVersion: typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '2.7.2',
          licenseMode: lic.isRevoked ? 'revoked' : lic.isLifetimePurchased ? 'perpetual' : 'trial',
          licenseType: lic.licenseType,
          licenseKey: lic.licenseKey,
          expiresAt: lic.expiresAt,
          trialStartDate: lic.trialStartDate,
          trialDurationDays: lic.trialDurationDays || 90,
          purchaseDate: lic.purchaseDate,
          purchaseMethod: lic.purchaseMethod,
          revokedAt: lic.revokedAt,
          revokedReason: lic.revokedReason,
          firstSeenAt: lic.trialStartDate || now,
          lastSeenAt: now,
        };
        list = [localRecord, ...list];
        this.saveAppAccounts(list);
      }
    }

    return list;
  },

  saveAppAccounts(accounts: AppAccountRecord[]): void {
    try {
      localStorage.setItem(APP_ACCOUNTS_REGISTRY_KEY, JSON.stringify(accounts));
      dispatchRegistryUpdated();
    } catch {
      // Ignore
    }
  },

  applyServerRegistry(registry: any, onlineDeviceIds?: string[]): void {
    if (!registry || typeof registry !== 'object') return;
    const currentId = LicenseService.getOrCreateAccountId();
    const myDeviceId = LicenseService.getOrCreateDeviceId();

    const localLic = LicenseService.getLicenseInfo();
    const isMasterLocal = Boolean(localLic.isCreatorMaster);

    if (
      !isMasterLocal &&
      ((Array.isArray(registry.deletedAccountIds) && registry.deletedAccountIds.includes(currentId)) ||
        (Array.isArray(registry.deletedDeviceIds) && registry.deletedDeviceIds.includes(myDeviceId)))
    ) {
      LicenseService.setAccountDeleted(
        true,
        "Ce compte ou cet appareil a été désactivé par le concepteur de l'application."
      );
    }

    if (Array.isArray(onlineDeviceIds)) {
      this.saveOnlineDeviceIds(onlineDeviceIds);
    }

    if (Array.isArray(registry.deletedDeviceIds)) {
      this.saveDeletedDeviceIds(registry.deletedDeviceIds);
    }

    if (Array.isArray(registry.authorizedKeys)) {
      this.saveAuthorizedKeys(registry.authorizedKeys);
    }

    if (Array.isArray(registry.paymentSubmissions)) {
      this.savePaymentSubmissions(registry.paymentSubmissions);
    }

    if (Array.isArray(registry.devices)) {
      this.saveInstalledDevicesFleet(registry.devices);
      const matchingDevice = registry.devices.find((d: InstalledDeviceRecord) => d.id === myDeviceId);
      if (matchingDevice) {
        LicenseService.applyRemoteDeviceState(matchingDevice);
      }
    }

    if (Array.isArray(registry.accounts)) {
      this.saveAppAccounts(registry.accounts);
      const hasDeviceOverride =
        Array.isArray(registry.devices) &&
        registry.devices.some((d: InstalledDeviceRecord) => d.id === myDeviceId);
      if (!hasDeviceOverride) {
        const matchingAccount = registry.accounts.find((a: AppAccountRecord) => a.id === currentId);
        if (matchingAccount) {
          LicenseService.applyRemoteAccountState(matchingAccount);
        }
      }
    }
  },

  async fetchServerRegistry(): Promise<{
    accounts: AppAccountRecord[];
    devices: InstalledDeviceRecord[];
    deletedDeviceIds: string[];
    onlineDeviceIds: string[];
    authorizedKeys: GeneratedLicenseKey[];
    paymentSubmissions: CreatorPaymentSubmission[];
  } | null> {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return null;
    if (!this.hasValidCreatorSession()) return null;
    try {
      const res = await fetch(`/api/licenses/registry?t=${Date.now()}`, {
        cache: 'no-store',
        headers: this.getAuthHeaders(),
      });
      if (this.handleUnauthorizedIfNeeded(res.status)) return null;
      if (!res.ok) return null;
      const data = await res.json();
      if (data?.success && data?.registry) {
        this.applyServerRegistry(data.registry, data.onlineDeviceIds);
        return {
          ...data.registry,
          onlineDeviceIds: data.onlineDeviceIds || [],
        };
      }
    } catch {
      // Ignore network errors
    }
    return null;
  },

  async syncCurrentAccountHeartbeat(churchConfig?: ChurchConfig, activeRole?: string): Promise<void> {
    if (typeof window === 'undefined' || !navigator.onLine) return;
    try {
      const accountId = LicenseService.getOrCreateAccountId();
      const deviceId = LicenseService.getOrCreateDeviceId();
      const lic = LicenseService.getLicenseInfo();
      const meta = detectDetailedDeviceMeta();
      const churchLink = ChurchTeamSync.getDeviceChurchLink();
      const teamSync = ChurchTeamSync.getConnectionConfig();

      const payload = {
        id: accountId,
        deviceId,
        churchName: churchConfig?.churchName || churchLink?.churchName || 'Église Principale',
        churchCode: churchLink?.churchCode || teamSync?.churchCommunityCode,
        ownerName: churchConfig?.leadPastor || 'Pasteur Principal',
        contactPhone: churchConfig?.phone,
        contactEmail: churchConfig?.email,
        role: activeRole || 'pasteur',
        activeRole: activeRole || 'pasteur',
        deviceType: meta.deviceType,
        osName: meta.osName,
        browserName: meta.browserName,
        platform: meta.platform,
        installMode: meta.installMode,
        screenResolution: meta.screenResolution,
        userAgent: meta.userAgent,
        appVersion: typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '2.7.2',
        licenseMode: lic.isRevoked ? 'revoked' : lic.isLifetimePurchased ? 'perpetual' : 'trial',
        licenseType: lic.licenseType,
        licenseKey: lic.licenseKey,
        expiresAt: lic.expiresAt,
        trialStartDate: lic.trialStartDate,
        trialDurationDays: lic.trialDurationDays || 90,
        purchaseDate: lic.purchaseDate,
        purchaseMethod: lic.purchaseMethod,
      };

      const res = await fetch('/api/licenses/heartbeat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) return;
      const data = await res.json();

      if (data?.deleted) {
        if (!lic.isCreatorMaster) {
          LicenseService.setAccountDeleted(
            true,
            data.deletedReason || "Ce compte ou appareil a été désactivé par le concepteur."
          );
        }
        return;
      }

      if (LicenseService.isAccountDeleted() && data?.deleted === false) {
        LicenseService.setAccountDeleted(false);
      }

      if (data?.device) {
        const fleet = this.getInstalledDevicesFleet(churchConfig);
        const idx = fleet.findIndex((d) => d.id === data.device.id);
        if (idx >= 0) fleet[idx] = data.device;
        else fleet.unshift(data.device);
        this.saveInstalledDevicesFleet(fleet);
        LicenseService.applyRemoteDeviceState(data.device);
      } else if (data?.account) {
        const currentAccounts = this.getAppAccounts(churchConfig);
        const idx = currentAccounts.findIndex((a) => a.id === data.account.id);
        if (idx >= 0) currentAccounts[idx] = data.account;
        else currentAccounts.unshift(data.account);
        this.saveAppAccounts(currentAccounts);
        LicenseService.applyRemoteAccountState(data.account);
      }
    } catch {
      // Offline safe
    }
  },

  async changeAccountLicense(
    accountId: string,
    opts: {
      mode: AccountLicenseMode;
      licenseType?: AccountLicenseType;
      trialDurationDays?: number;
      customKey?: string;
      expiresAt?: string;
      notes?: string;
      churchName?: string;
      ownerName?: string;
      contactEmail?: string;
      contactPhone?: string;
    }
  ): Promise<AppAccountRecord | null> {
    const accounts = this.getAppAccounts();
    const now = new Date().toISOString();
    let idx = accounts.findIndex((a) => a.id === accountId);

    if (idx === -1) {
      accounts.unshift({
        id: accountId,
        churchName: opts.churchName || 'Compte Église',
        ownerName: opts.ownerName || 'Responsable',
        contactEmail: opts.contactEmail,
        contactPhone: opts.contactPhone,
        licenseMode: 'trial',
        trialStartDate: now,
        trialDurationDays: opts.trialDurationDays || 90,
        firstSeenAt: now,
        lastSeenAt: now,
      });
      idx = 0;
    }

    const currentAcc = accounts[idx];
    let updatedAcc: AppAccountRecord = {
      ...currentAcc,
      churchName: opts.churchName || currentAcc.churchName,
      ownerName: opts.ownerName || currentAcc.ownerName,
      contactEmail: opts.contactEmail !== undefined ? opts.contactEmail : currentAcc.contactEmail,
      contactPhone: opts.contactPhone !== undefined ? opts.contactPhone : currentAcc.contactPhone,
    };

    if (opts.mode === 'perpetual') {
      const licType: AccountLicenseType = opts.licenseType || 'full_lifetime';
      const contactId =
        updatedAcc.contactEmail || updatedAcc.contactPhone || updatedAcc.ownerName || updatedAcc.id;
      const key =
        opts.customKey?.trim().toUpperCase() ||
        currentAcc.licenseKey ||
        this.generateKeyForIdentifier(contactId, updatedAcc.contactEmail ? 'email' : 'phone');

      updatedAcc = {
        ...updatedAcc,
        licenseMode: 'perpetual',
        licenseType: licType,
        licenseKey: key,
        expiresAt: opts.expiresAt,
        purchaseDate: currentAcc.purchaseDate || now,
        purchaseMethod:
          licType === 'vip_free'
            ? 'Licence VIP Offerte (Concepteur)'
            : licType === 'partner_church'
            ? 'Église Partenaire (Concepteur)'
            : 'Licence Perpétuelle Payée (Concepteur)',
        revokedAt: undefined,
        revokedReason: undefined,
        notes: opts.notes !== undefined ? opts.notes : currentAcc.notes,
      };
    } else if (opts.mode === 'trial') {
      const days = Math.max(1, Math.min(3650, Math.round(opts.trialDurationDays || 90)));
      updatedAcc = {
        ...updatedAcc,
        licenseMode: 'trial',
        licenseType: 'trial_extension',
        licenseKey: undefined,
        expiresAt: undefined,
        purchaseDate: undefined,
        purchaseMethod: undefined,
        trialStartDate: now,
        trialDurationDays: days,
        revokedAt: undefined,
        revokedReason: undefined,
        notes: opts.notes || `Basculé en mode essai (${days} jours)`,
      };
    } else {
      updatedAcc = {
        ...updatedAcc,
        licenseMode: 'revoked',
        licenseKey: undefined,
        expiresAt: undefined,
        purchaseDate: undefined,
        purchaseMethod: undefined,
        revokedAt: now,
        revokedReason: opts.notes || 'Licence retirée par le concepteur',
        notes: opts.notes || 'Licence retirée',
      };
    }

    accounts[idx] = updatedAcc;
    this.saveAppAccounts(accounts);

    if (accountId === LicenseService.getOrCreateAccountId()) {
      LicenseService.applyRemoteAccountState(updatedAcc);
    }

    if (typeof navigator !== 'undefined' && navigator.onLine && this.hasValidCreatorSession()) {
      try {
        const res = await fetch(`/api/licenses/accounts/${encodeURIComponent(accountId)}/license`, {
          method: 'POST',
          headers: this.getAuthHeaders(),
          body: JSON.stringify(opts),
        });
        if (!this.handleUnauthorizedIfNeeded(res.status) && res.ok) {
          const data = await res.json();
          if (data?.registry) this.applyServerRegistry(data.registry, data.onlineDeviceIds);
          return data?.account || updatedAcc;
        }
      } catch {
        // Offline safe
      }
    }

    return updatedAcc;
  },

  async revokeAccountLicense(
    accountId: string,
    opts: { targetMode: 'trial' | 'revoked'; reason?: string; trialDays?: number }
  ): Promise<AppAccountRecord | null> {
    return this.changeAccountLicense(accountId, {
      mode: opts.targetMode === 'trial' ? 'trial' : 'revoked',
      trialDurationDays: opts.trialDays || 30,
      notes: opts.reason || 'Licence retirée par le concepteur',
    });
  },

  async deleteAppAccount(accountId: string): Promise<boolean> {
    const accounts = this.getAppAccounts();
    const target = accounts.find((a) => a.id === accountId);
    if (target?.licenseKey) {
      this.revokeKey(target.licenseKey, true);
    }

    const remaining = accounts.filter((a) => a.id !== accountId);
    this.saveAppAccounts(remaining);

    if (typeof navigator !== 'undefined' && navigator.onLine && this.hasValidCreatorSession()) {
      try {
        const res = await fetch(`/api/licenses/accounts/${encodeURIComponent(accountId)}`, {
          method: 'DELETE',
          headers: this.getAuthHeaders(),
        });
        if (!this.handleUnauthorizedIfNeeded(res.status) && res.ok) {
          const data = await res.json();
          if (data?.registry) this.applyServerRegistry(data.registry, data.onlineDeviceIds);
        }
      } catch {
        // Offline safe
      }
    }
    return true;
  },

  // --- Payment Proof Submissions ---
  getPaymentSubmissions(): CreatorPaymentSubmission[] {
    try {
      const data = localStorage.getItem('ges_payment_submissions_v1');
      if (data) return JSON.parse(data);
    } catch {}
    return [];
  },

  savePaymentSubmissions(list: CreatorPaymentSubmission[]): void {
    try {
      localStorage.setItem('ges_payment_submissions_v1', JSON.stringify(list));
      window.dispatchEvent(new CustomEvent('ges-payment-submissions-updated'));
    } catch {}
  },

  submitPaymentProof(
    data: Omit<CreatorPaymentSubmission, 'id' | 'date' | 'status'>
  ): CreatorPaymentSubmission {
    const list = this.getPaymentSubmissions();
    const newSubmission: CreatorPaymentSubmission = {
      ...data,
      id: `pay-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date: new Date().toISOString(),
      status: 'pending_verification',
    };
    list.unshift(newSubmission);
    this.savePaymentSubmissions(list);

    if (typeof navigator !== 'undefined' && navigator.onLine) {
      fetch('/api/licenses/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newSubmission),
      }).catch(() => {});
    }

    return newSubmission;
  },

  approveAndCreditPayment(submissionId: string, adminNotes?: string): GeneratedLicenseKey | null {
    const submissions = this.getPaymentSubmissions();
    const subIndex = submissions.findIndex((s) => s.id === submissionId);
    if (subIndex === -1) return null;

    const sub = submissions[subIndex];
    const contactVal = sub.clientPhone || sub.clientEmail || sub.clientName;
    const cleanKey = this.generateKeyForIdentifier(contactVal, sub.clientEmail ? 'email' : 'phone');

    const newKey = this.addAuthorizedKey(
      {
        key: cleanKey,
        beneficiaryName: sub.clientName,
        beneficiaryContact: contactVal,
        contactType: sub.clientEmail ? 'email' : 'phone',
        licenseType: 'full_lifetime',
        churchName: sub.churchName,
        createdBy: `Crédit Validé par Concepteur (${sub.method})`,
        notes: `Paiement vérifié et crédité sur compte concepteur. Réf: ${sub.transactionRef}. ${adminNotes || ''}`,
        isRevoked: false,
        isPaidConfirmed: true,
        transactionRef: sub.transactionRef,
      },
      true
    );

    submissions[subIndex] = {
      ...sub,
      status: 'approved_credited',
      assignedKey: cleanKey,
    };
    this.savePaymentSubmissions(submissions);

    if (typeof navigator !== 'undefined' && navigator.onLine && this.hasValidCreatorSession()) {
      fetch(`/api/licenses/submissions/${encodeURIComponent(submissionId)}/approve`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ adminNotes }),
      })
        .then(async (res) => {
          if (!this.handleUnauthorizedIfNeeded(res.status) && res.ok) {
            const data = await res.json();
            if (data?.registry) this.applyServerRegistry(data.registry, data.onlineDeviceIds);
          }
        })
        .catch(() => {});
    }

    return newKey;
  },

  // --- Creator Keys Registry (Full CRUD) ---
  getAuthorizedKeys(): GeneratedLicenseKey[] {
    try {
      const data = localStorage.getItem(CREATOR_AUTHORIZED_KEYS_KEY);
      if (data) {
        const parsed: GeneratedLicenseKey[] = JSON.parse(data);
        if (!Array.isArray(parsed)) return [];
        if (isDeveloperAppOrigin()) {
          return parsed;
        }
        const filtered = parsed.filter((k) => k.id !== 'key-creator-master');
        if (filtered.length !== parsed.length) {
          localStorage.setItem(CREATOR_AUTHORIZED_KEYS_KEY, JSON.stringify(filtered));
        }
        return filtered;
      }
    } catch {
      // Ignore
    }

    return [];
  },

  saveAuthorizedKeys(keys: GeneratedLicenseKey[]): void {
    try {
      const sanitized = isDeveloperAppOrigin()
        ? keys
        : keys.filter((k) => k.id !== 'key-creator-master');
      localStorage.setItem(CREATOR_AUTHORIZED_KEYS_KEY, JSON.stringify(sanitized));
      dispatchRegistryUpdated();
    } catch {
      // Ignore
    }
  },

  addAuthorizedKey(
    keyData: Omit<GeneratedLicenseKey, 'id' | 'createdAt'>,
    skipRemote = false
  ): GeneratedLicenseKey {
    const keys = this.getAuthorizedKeys();
    const newRecord: GeneratedLicenseKey = {
      ...keyData,
      key: keyData.key.trim().toUpperCase(),
      id: `lic-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    const updated = [newRecord, ...keys];
    this.saveAuthorizedKeys(updated);

    if (!skipRemote && typeof navigator !== 'undefined' && navigator.onLine && this.hasValidCreatorSession()) {
      fetch('/api/licenses/keys', {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(newRecord),
      })
        .then(async (res) => {
          if (!this.handleUnauthorizedIfNeeded(res.status) && res.ok) {
            const data = await res.json();
            if (data?.registry) this.applyServerRegistry(data.registry, data.onlineDeviceIds);
          }
        })
        .catch(() => {});
    }

    return newRecord;
  },

  updateAuthorizedKey(
    idOrKey: string,
    patch: Partial<
      Pick<
        GeneratedLicenseKey,
        | 'key'
        | 'licenseType'
        | 'isRevoked'
        | 'revokedReason'
        | 'beneficiaryName'
        | 'beneficiaryContact'
        | 'contactType'
        | 'churchName'
        | 'maxDevices'
        | 'expiresAt'
        | 'isPaidConfirmed'
        | 'transactionRef'
        | 'notes'
      >
    >
  ): void {
    const keys = this.getAuthorizedKeys();
    const cleanPatch = {
      ...patch,
      ...(patch.key ? { key: patch.key.trim().toUpperCase() } : {}),
      updatedAt: new Date().toISOString(),
    };
    const updated = keys.map((k) =>
      k.id === idOrKey || k.key.toUpperCase() === idOrKey.toUpperCase()
        ? { ...k, ...cleanPatch }
        : k
    );
    this.saveAuthorizedKeys(updated);

    const localLic = LicenseService.getLicenseInfo();
    const matched = updated.find(
      (k) => localLic.licenseKey && k.key.toUpperCase() === localLic.licenseKey.toUpperCase()
    );
    if (matched) {
      if (matched.isRevoked) {
        LicenseService.revokeLocalLicense(
          'revoked',
          matched.revokedReason || 'Clé de licence révoquée par le concepteur.'
        );
      } else {
        LicenseService.saveLicenseInfo({
          ...localLic,
          licenseType: matched.licenseType,
          expiresAt: matched.expiresAt,
        });
      }
    }

    if (typeof navigator !== 'undefined' && navigator.onLine && this.hasValidCreatorSession()) {
      fetch(`/api/licenses/keys/${encodeURIComponent(idOrKey)}`, {
        method: 'PATCH',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(cleanPatch),
      })
        .then(async (res) => {
          if (!this.handleUnauthorizedIfNeeded(res.status) && res.ok) {
            const data = await res.json();
            if (data?.registry) this.applyServerRegistry(data.registry, data.onlineDeviceIds);
          }
        })
        .catch(() => {});
    }
  },

  revokeKey(keyString: string, skipRemote = false): void {
    const keys = this.getAuthorizedKeys();
    const updated = keys.map((k) =>
      k.key.toUpperCase() === keyString.toUpperCase() ? { ...k, isRevoked: true } : k
    );
    this.saveAuthorizedKeys(updated);

    const localLic = LicenseService.getLicenseInfo();
    if (
      localLic.licenseKey &&
      localLic.licenseKey.toUpperCase() === keyString.toUpperCase() &&
      !localLic.isCreatorMaster
    ) {
      LicenseService.revokeLocalLicense('revoked', 'Licence révoquée par le concepteur.');
    }

    if (!skipRemote && typeof navigator !== 'undefined' && navigator.onLine && this.hasValidCreatorSession()) {
      fetch(`/api/licenses/keys/${encodeURIComponent(keyString)}`, {
        method: 'PATCH',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ isRevoked: true }),
      })
        .then(async (res) => {
          if (!this.handleUnauthorizedIfNeeded(res.status) && res.ok) {
            const data = await res.json();
            if (data?.registry) this.applyServerRegistry(data.registry, data.onlineDeviceIds);
          }
        })
        .catch(() => {});
    }
  },

  reactivateKey(idOrKey: string): void {
    this.updateAuthorizedKey(idOrKey, { isRevoked: false, revokedReason: undefined });
  },

  deleteAuthorizedKey(idOrKey: string): void {
    const keys = this.getAuthorizedKeys();
    const target = keys.find(
      (k) => k.id === idOrKey || k.key.toUpperCase() === idOrKey.toUpperCase()
    );
    if (!target || target.id === 'key-creator-master') return;

    this.saveAuthorizedKeys(keys.filter((k) => k.id !== target.id));

    const localLic = LicenseService.getLicenseInfo();
    if (localLic.licenseKey && localLic.licenseKey.toUpperCase() === target.key.toUpperCase()) {
      LicenseService.revokeLocalLicense('revoked', 'Clé de licence supprimée par le concepteur.');
    }

    if (typeof navigator !== 'undefined' && navigator.onLine && this.hasValidCreatorSession()) {
      fetch(`/api/licenses/keys/${encodeURIComponent(target.id)}`, {
        method: 'DELETE',
        headers: this.getAuthHeaders(),
      })
        .then(async (res) => {
          if (!this.handleUnauthorizedIfNeeded(res.status) && res.ok) {
            const data = await res.json();
            if (data?.registry) this.applyServerRegistry(data.registry, data.onlineDeviceIds);
          }
        })
        .catch(() => {});
    }
  },

  // --- Device Installations & Server Registration ---
  getDeviceInstallations(): DeviceInstallationRecord[] {
    try {
      const data = localStorage.getItem(DEVICE_INSTALLATIONS_KEY);
      if (data) return JSON.parse(data);
    } catch {
      // Ignore
    }
    return [];
  },

  saveDeviceInstallations(records: DeviceInstallationRecord[]): void {
    try {
      localStorage.setItem(DEVICE_INSTALLATIONS_KEY, JSON.stringify(records));
    } catch {
      // Ignore
    }
  },

  recordInstallation(churchConfig?: ChurchConfig, activeRole?: string): DeviceInstallationRecord {
    const records = this.getDeviceInstallations();
    const meta = detectDetailedDeviceMeta();
    const deviceId = LicenseService.getOrCreateDeviceId();
    const accountId = LicenseService.getOrCreateAccountId();
    const lic = LicenseService.getLicenseInfo();
    const churchLink = ChurchTeamSync.getDeviceChurchLink();
    const teamSync = ChurchTeamSync.getConnectionConfig();
    const churchName = churchConfig?.churchName || churchLink?.churchName || 'Église Non Renseignée';

    const newRecord: DeviceInstallationRecord = {
      id: `inst-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      installedAt: new Date().toISOString(),
      deviceType: meta.deviceType,
      platform: meta.platform,
      userAgent: meta.userAgent,
      screenResolution: meta.screenResolution,
      churchName,
      contactEmail: churchConfig?.email,
      contactPhone: churchConfig?.phone,
      notifiedCreator: false,
    };

    const updated = [newRecord, ...records].slice(0, 50);
    this.saveDeviceInstallations(updated);

    if (typeof navigator !== 'undefined' && navigator.onLine) {
      fetch('/api/licenses/devices/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: deviceId,
          accountId,
          churchName,
          churchCode: churchLink?.churchCode || teamSync?.churchCommunityCode,
          ownerName: churchConfig?.leadPastor || 'Pasteur Principal',
          contactPhone: churchConfig?.phone,
          contactEmail: churchConfig?.email,
          activeRole: activeRole || 'pasteur',
          deviceType: meta.deviceType,
          osName: meta.osName,
          browserName: meta.browserName,
          platform: meta.platform,
          installMode: meta.installMode,
          screenResolution: meta.screenResolution,
          userAgent: meta.userAgent,
          appVersion: typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '2.7.2',
          licenseMode: lic.isRevoked ? 'revoked' : lic.isLifetimePurchased ? 'perpetual' : 'trial',
          licenseType: lic.licenseType,
          licenseKey: lic.licenseKey,
          trialStartDate: lic.trialStartDate,
          trialDurationDays: lic.trialDurationDays || 90,
          purchaseDate: lic.purchaseDate,
          purchaseMethod: lic.purchaseMethod,
        }),
      }).catch(() => {});
    }

    return newRecord;
  },

  markInstallationNotified(id: string): void {
    const records = this.getDeviceInstallations();
    const updated = records.map((r) => (r.id === id ? { ...r, notifiedCreator: true } : r));
    this.saveDeviceInstallations(updated);
  },

  getDeviceWhatsAppUrl(device: InstalledDeviceRecord): string {
    const config = this.getCreatorConfig();
    const targetPhone = (device.contactPhone || config.orangeMoney.phone).replace(/[^0-9]/g, '');
    const statusLabel =
      device.licenseMode === 'perpetual'
        ? `Licence Perpétuelle (${device.licenseKey || 'Active'})`
        : device.licenseMode === 'revoked'
        ? `Accès Suspendu / Révoqué`
        : `Mode Essai (${device.trialDurationDays} jours)`;

    const msg =
      `📱 *GES-E-PRO — INFORMATION APPAREIL & LICENCE*\n\n` +
      `🏛️ *Église :* ${device.churchName}\n` +
      `👤 *Responsable :* ${device.ownerName}\n` +
      `💻 *Appareil :* ${device.deviceAlias || device.deviceType} (${device.osName} • ${device.browserName})\n` +
      `🔐 *Statut Licence :* ${statusLabel}\n` +
      `${device.licenseKey ? `🔑 *Clé :* ${device.licenseKey}\n` : ''}` +
      `\n_Support Concepteur Prince Abel : ${config.creatorPhone}_`;

    return targetPhone
      ? `https://wa.me/${targetPhone}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
  },

  getCreatorWhatsAppNotifyUrl(record: DeviceInstallationRecord): string {
    const config = this.getCreatorConfig();
    const cleanPhone = config.orangeMoney.phone.replace(/[^0-9]/g, '');
    const dateStr = new Date(record.installedAt).toLocaleString('fr-FR');
    const msg =
      `🔔 *NOUVELLE INSTALLATION GES-E-PRO DÉTECTÉE* 🔔\n\n` +
      `🏛️ *Église :* ${record.churchName}\n` +
      `📱 *Appareil :* ${record.deviceType} (${record.platform})\n` +
      `🖥️ *Résolution :* ${record.screenResolution}\n` +
      `📅 *Date :* ${dateStr}\n` +
      `${record.contactPhone ? `📞 *Contact :* ${record.contactPhone}\n` : ''}` +
      `✨ Application installée avec succès.`;
    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`;
  },

  getCreatorEmailNotifyUrl(record: DeviceInstallationRecord): string {
    const config = this.getCreatorConfig();
    const subject = `[GES-E-PRO] Nouvelle installation sur ${record.deviceType} (${record.churchName})`;
    const dateStr = new Date(record.installedAt).toLocaleString('fr-FR');
    const body =
      `Bonjour Prince Abel,\n\nUne nouvelle installation de l'application GES-E-PRO vient d'avoir lieu :\n\n` +
      `- Église : ${record.churchName}\n` +
      `- Type d'appareil : ${record.deviceType}\n` +
      `- Système : ${record.platform}\n` +
      `- Résolution d'écran : ${record.screenResolution}\n` +
      `- Date et heure : ${dateStr}\n` +
      `- Téléphone : ${record.contactPhone || 'Non renseigné'}\n` +
      `- Navigateur : ${record.userAgent}\n\nCordialement,\nSystème de Télémétrie GES-E-PRO`;
    return `mailto:${config.creatorEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  },

  getBeneficiaryWhatsAppUrl(keyRecord: GeneratedLicenseKey): string {
    const cleanPhone = keyRecord.beneficiaryContact.replace(/[^0-9]/g, '');
    const config = this.getCreatorConfig();
    const msg =
      `👑 *LICENCE OFFICIELLE GES-E-PRO* 👑\n\n` +
      `Bonjour ${keyRecord.beneficiaryName},\n\n` +
      `Votre clé d'activation officielle pour l'application de gestion d'église *GES-E-PRO* est prête :\n\n` +
      `🔑 *VOTRE CLÉ D'ACTIVATION :*\n*${keyRecord.key}*\n\n` +
      `📋 *Type de licence :* Accès illimité à vie (Perpétuelle)\n` +
      `🏛️ *Bénéficiaire :* ${keyRecord.churchName || keyRecord.beneficiaryName}\n\n` +
      `👉 *Comment l'activer ?*\n` +
      `1. Ouvrez votre application GES-E-PRO\n` +
      `2. Cliquez sur l'icône Couronne (Licence & Essai)\n` +
      `3. Choisissez l'onglet "Clé d'Activation"\n` +
      `4. Collez votre code : *${keyRecord.key}*\n\n` +
      `Que le Seigneur bénisse richement votre ministère !\n` +
      `_Support Concepteur : ${config.creatorPhone}_`;

    return cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
  },

  generateCertificateHtml(keyRecord: GeneratedLicenseKey, churchConfig: ChurchConfig): string {
    const todayStr = new Date().toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });

    const validityText = keyRecord.expiresAt
      ? `Valable jusqu'au ${new Date(keyRecord.expiresAt).toLocaleDateString('fr-FR')}`
      : 'Permanente & Sans Expiration';

    return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <title>Certificat Officiel de Licence - ${keyRecord.beneficiaryName}</title>
  <style>
    @page { size: A4 landscape; margin: 10mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body {
      font-family: 'Times New Roman', Georgia, serif;
      background: #f8fafc;
      margin: 0;
      padding: 20px;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
    }
    .cert-container {
      background: #ffffff;
      width: 277mm;
      height: 190mm;
      padding: 30px 45px;
      border: 10px double #b45309;
      position: relative;
      text-align: center;
      box-shadow: 0 10px 25px rgba(0,0,0,0.15);
    }
    .inner-border {
      border: 2px solid #d97706;
      height: 100%;
      padding: 25px 35px;
      position: relative;
    }
    .header-badge {
      font-size: 14px;
      font-weight: 800;
      letter-spacing: 4px;
      text-transform: uppercase;
      color: #92400e;
      margin-bottom: 8px;
    }
    h1 {
      font-size: 30px;
      font-weight: 900;
      color: #0f172a;
      margin: 5px 0 12px;
      letter-spacing: 1px;
      text-transform: uppercase;
    }
    .tagline {
      font-size: 13px;
      font-style: italic;
      color: #64748b;
      margin-bottom: 20px;
    }
    .attribution-text {
      font-size: 15px;
      color: #334155;
      margin-bottom: 12px;
    }
    .beneficiary-name {
      font-size: 26px;
      font-weight: 900;
      color: #0f172a;
      border-bottom: 2px solid #d97706;
      display: inline-block;
      padding: 2px 25px;
      margin-bottom: 15px;
      text-transform: uppercase;
    }
    .license-box {
      background: #fef3c7;
      border: 2px dashed #d97706;
      border-radius: 8px;
      padding: 10px 20px;
      display: inline-block;
      margin: 10px auto 20px;
    }
    .license-key {
      font-family: monospace;
      font-size: 20px;
      font-weight: 900;
      letter-spacing: 3px;
      color: #78350f;
    }
    .details {
      font-size: 12px;
      color: #475569;
      margin-bottom: 25px;
      line-height: 1.6;
    }
    .footer-signatures {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      margin-top: 15px;
      padding: 0 40px;
    }
    .sig-col {
      text-align: center;
      width: 220px;
    }
    .sig-line {
      border-top: 1.5px solid #0f172a;
      margin-top: 45px;
      padding-top: 5px;
      font-size: 12px;
      font-weight: bold;
      color: #0f172a;
    }
    .gold-seal {
      width: 80px;
      height: 80px;
      border-radius: 50%;
      background: radial-gradient(circle, #fde047 0%, #d97706 100%);
      border: 3px solid #b45309;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #78350f;
      font-weight: 900;
      font-size: 10px;
      text-transform: uppercase;
      box-shadow: 0 4px 10px rgba(217, 119, 6, 0.4);
      margin: 0 auto;
    }
    @media print {
      body { background: #fff !important; padding: 0 !important; }
      .cert-container { box-shadow: none !important; margin: 0 auto !important; }
      .no-print { display: none !important; }
    }
  </style>
</head>
<body>
  <div class="cert-container">
    <div class="inner-border">
      <div class="header-badge">★ Certificat Officiel d'Attribution de Licence ★</div>
      <h1>GES-E-PRO Solution Pasteur</h1>
      <div class="tagline">Plateforme Professionnelle de Gestion Pastorale, Évangélique & Multimédia</div>

      <div class="attribution-text">Il est certifié par la présente que la licence d'utilisation officielle est conférée à :</div>
      <div class="beneficiary-name">${keyRecord.beneficiaryName}</div>

      <div>
        <div class="license-box">
          <span style="font-size:10px;text-transform:uppercase;color:#92400e;display:block;font-weight:bold;margin-bottom:2px;">Clé de Licence Officielle</span>
          <div class="license-key">${keyRecord.key}</div>
        </div>
      </div>

      <div class="details">
        <strong>Identifiant lié :</strong> ${keyRecord.beneficiaryContact} (${keyRecord.contactType.toUpperCase()}) • 
        <strong>Église :</strong> ${keyRecord.churchName || churchConfig.churchName} • 
        <strong>Délivré le :</strong> ${todayStr} • 
        <strong>Validité :</strong> ${validityText}
      </div>

      <div class="footer-signatures">
        <div class="sig-col">
          <div class="gold-seal">
            SCEAU<br>OFFICIEL<br>CERTIFIÉ
          </div>
          <div style="font-size:10px;color:#92400e;margin-top:6px;font-weight:bold;">Garantie Concepteur</div>
        </div>

        <div class="sig-col">
          <div class="sig-line">
            Prince Abel<br>
            <span style="font-size:10px;color:#64748b;font-weight:normal;">Concepteur & Développeur Principal</span>
          </div>
        </div>
      </div>
    </div>
  </div>
  <script>
    window.onload = function() {
      if (window.location.search.includes('print=true')) {
        setTimeout(function() { window.print(); }, 400);
      }
    };
  </script>
</body>
</html>`;
  },
};
