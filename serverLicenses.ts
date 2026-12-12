import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'server-data');
const REGISTRY_FILE = path.resolve(DATA_DIR, 'license-registry.json');
const INITIAL_DEFAULT_MASTER_KEY = 'GES-VIP-7471-5824-PRO';

export type ServerLicenseMode = 'trial' | 'perpetual' | 'revoked';
export type ServerLicenseType = 'full_lifetime' | 'vip_free' | 'partner_church' | 'trial_extension';
export type ServerContactType = 'email' | 'phone' | 'google' | 'vip' | 'pastor';
export type ServerDeviceInstallMode = 'pwa_standalone' | 'web_browser';

export interface ServerLicenseKeyRecord {
  id: string;
  key: string;
  beneficiaryName: string;
  beneficiaryContact: string;
  contactType: ServerContactType;
  licenseType: ServerLicenseType;
  churchName?: string;
  maxDevices?: number; // 0 or undefined = unlimited
  expiresAt?: string; // Optional ISO date
  createdAt: string;
  updatedAt?: string;
  createdBy: string;
  notes?: string;
  isRevoked?: boolean;
  revokedReason?: string;
  isPaidConfirmed?: boolean;
  transactionRef?: string;
}

export interface ServerPaymentSubmissionRecord {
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

export interface ServerAppAccountRecord {
  id: string;
  churchName: string;
  churchCode?: string;
  ownerName: string;
  contactPhone?: string;
  contactEmail?: string;
  role?: string;
  deviceType?: string;
  platform?: string;
  appVersion?: string;
  licenseMode: ServerLicenseMode;
  licenseType?: ServerLicenseType;
  licenseKey?: string;
  expiresAt?: string;
  trialStartDate: string;
  trialDurationDays: number;
  purchaseDate?: string;
  purchaseMethod?: string;
  revokedAt?: string;
  revokedReason?: string;
  firstSeenAt: string;
  lastSeenAt: string;
  notes?: string;
  isCreatorMaster?: boolean;
}

export interface ServerInstalledDeviceRecord {
  id: string; // persistent deviceId
  accountId: string;
  deviceAlias?: string;
  churchName: string;
  churchCode?: string;
  ownerName: string;
  contactPhone?: string;
  contactEmail?: string;
  activeRole?: string;
  deviceType: string;
  osName: string;
  browserName: string;
  platform: string;
  installMode: ServerDeviceInstallMode;
  screenResolution: string;
  userAgent: string;
  appVersion: string;
  licenseMode: ServerLicenseMode;
  licenseType?: ServerLicenseType;
  licenseKey?: string;
  trialStartDate: string;
  trialDurationDays: number;
  expiresAt?: string;
  purchaseDate?: string;
  purchaseMethod?: string;
  revokedAt?: string;
  revokedReason?: string;
  remoteCommandVersion?: number;
  lastCommandAt?: string;
  firstInstalledAt: string;
  lastSeenAt: string;
  notes?: string;
  isCreatorMaster?: boolean;
}

export interface CreatorSecurityConfigRecord {
  activeMasterKey: string;
  masterKeyHash: string;
  masterKeySalt: string;
  creatorCodeHash?: string;
  creatorCodeSalt?: string;
  hasCustomCreatorCode: boolean;
  masterKeyUpdatedAt?: string;
  creatorCodeUpdatedAt?: string;
}

export interface PublicCreatorSecurityStatus {
  activeMasterKey: string;
  isDefaultMasterKey: boolean;
  hasCustomCreatorCode: boolean;
  hasEnvPasswordOverride: boolean;
  masterKeyUpdatedAt?: string;
  creatorCodeUpdatedAt?: string;
}

export interface LicenseRegistryStore {
  version: number;
  lastUpdatedAt: string;
  accounts: ServerAppAccountRecord[];
  deletedAccountIds: string[];
  devices: ServerInstalledDeviceRecord[];
  deletedDeviceIds: string[];
  authorizedKeys: ServerLicenseKeyRecord[];
  paymentSubmissions: ServerPaymentSubmissionRecord[];
  creatorPaymentConfig?: any;
  creatorSecurity: CreatorSecurityConfigRecord;
}

export type SanitizedLicenseRegistry = Omit<LicenseRegistryStore, 'creatorSecurity'>;

function hashSecretScrypt(secret: string, existingSalt?: string): { hash: string; salt: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(secret, salt, 64);
  return { hash: derived.toString('hex'), salt };
}

function verifySecretScrypt(candidate: string, expectedHash?: string, salt?: string): boolean {
  if (!candidate || !expectedHash || !salt) return false;
  try {
    const derived = crypto.scryptSync(candidate, salt, 64);
    const expectedBuf = Buffer.from(expectedHash, 'hex');
    if (derived.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(derived, expectedBuf);
  } catch {
    return false;
  }
}

function createMasterKeyRecord(keyValue: string, updatedAt?: string): ServerLicenseKeyRecord {
  return {
    id: 'key-creator-master',
    key: keyValue,
    beneficiaryName: 'Prince Abel (Concepteur)',
    beneficiaryContact: 'NPRINCEABEL@gmail.com',
    contactType: 'vip',
    licenseType: 'full_lifetime',
    churchName: 'Licence Maître Concepteur',
    maxDevices: 0,
    createdAt: '2026-01-01T00:00:00.000Z',
    ...(updatedAt ? { updatedAt } : {}),
    createdBy: 'Prince Abel',
    notes: "Clé maître d'administration système (modifiable uniquement par le concepteur)",
    isRevoked: false,
    isPaidConfirmed: true,
  };
}

function buildDefaultCreatorSecurity(): CreatorSecurityConfigRecord {
  const { hash, salt } = hashSecretScrypt(INITIAL_DEFAULT_MASTER_KEY);
  return {
    activeMasterKey: INITIAL_DEFAULT_MASTER_KEY,
    masterKeyHash: hash,
    masterKeySalt: salt,
    hasCustomCreatorCode: false,
  };
}

function generateStrongMasterKey(): string {
  const bytes = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `GES-MAST-${bytes.slice(0, 4)}-${bytes.slice(4, 8)}-PRO`;
}

function sanitizeStr(val: unknown, maxLen = 200): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function sanitizeOptionalIso(val: unknown): string | undefined {
  const s = sanitizeStr(val, 40);
  if (!s) return undefined;
  const parsed = new Date(s);
  if (Number.isNaN(parsed.getTime())) return undefined;
  return parsed.toISOString();
}

function clampTrialDays(val: unknown, fallback = 90): number {
  const num = Number(val);
  if (!Number.isFinite(num) || num <= 0) return fallback;
  return Math.min(3650, Math.max(1, Math.round(num)));
}

function clampMaxDevices(val: unknown): number | undefined {
  const num = Number(val);
  if (!Number.isFinite(num) || num <= 0) return undefined;
  return Math.min(500, Math.max(1, Math.round(num)));
}

function isIsoExpired(iso?: string): boolean {
  if (!iso) return false;
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return false;
  return ts < Date.now();
}

function generateDeterministicKey(identifier: string, type: ServerContactType = 'email'): string {
  const cleanId = (identifier || 'GES-USER').trim().toLowerCase();
  let hash1 = 5381;
  let hash2 = 0x811c9dc5;
  for (let i = 0; i < cleanId.length; i++) {
    const ch = cleanId.charCodeAt(i);
    hash1 = ((hash1 << 5) + hash1) ^ ch;
    hash2 = ((hash2 ^ ch) * 0x01000193) >>> 0;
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
}

class ServerLicensesManager {
  private store: LicenseRegistryStore;

  constructor() {
    if (!REGISTRY_FILE.startsWith(DATA_DIR)) {
      throw new Error('Invalid registry storage path');
    }
    this.store = this.loadFromDisk();
  }

  private loadFromDisk(): LicenseRegistryStore {
    const defaultSecurity = buildDefaultCreatorSecurity();
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      if (fs.existsSync(REGISTRY_FILE)) {
        const raw = fs.readFileSync(REGISTRY_FILE, 'utf-8');
        const parsed = JSON.parse(raw);

        const storedSec = parsed.creatorSecurity;
        const activeMasterKey =
          typeof storedSec?.activeMasterKey === 'string' && storedSec.activeMasterKey.trim().length >= 8
            ? storedSec.activeMasterKey.trim().toUpperCase()
            : INITIAL_DEFAULT_MASTER_KEY;

        const masterHashPair =
          storedSec?.masterKeyHash && storedSec?.masterKeySalt
            ? { hash: String(storedSec.masterKeyHash), salt: String(storedSec.masterKeySalt) }
            : hashSecretScrypt(activeMasterKey);

        const creatorSecurity: CreatorSecurityConfigRecord = {
          activeMasterKey,
          masterKeyHash: masterHashPair.hash,
          masterKeySalt: masterHashPair.salt,
          creatorCodeHash:
            typeof storedSec?.creatorCodeHash === 'string' ? storedSec.creatorCodeHash : undefined,
          creatorCodeSalt:
            typeof storedSec?.creatorCodeSalt === 'string' ? storedSec.creatorCodeSalt : undefined,
          hasCustomCreatorCode: Boolean(
            storedSec?.hasCustomCreatorCode && storedSec?.creatorCodeHash && storedSec?.creatorCodeSalt
          ),
          masterKeyUpdatedAt: storedSec?.masterKeyUpdatedAt,
          creatorCodeUpdatedAt: storedSec?.creatorCodeUpdatedAt,
        };

        let keys: ServerLicenseKeyRecord[] = Array.isArray(parsed.authorizedKeys)
          ? parsed.authorizedKeys
          : [createMasterKeyRecord(activeMasterKey, creatorSecurity.masterKeyUpdatedAt)];

        const masterIdx = keys.findIndex((k) => k.id === 'key-creator-master');
        if (masterIdx >= 0) {
          keys[masterIdx] = {
            ...keys[masterIdx],
            key: activeMasterKey,
            isRevoked: false,
          };
        } else {
          keys = [createMasterKeyRecord(activeMasterKey, creatorSecurity.masterKeyUpdatedAt), ...keys];
        }

        return {
          version: Number(parsed.version) || 1,
          lastUpdatedAt: parsed.lastUpdatedAt || new Date().toISOString(),
          accounts: Array.isArray(parsed.accounts) ? parsed.accounts : [],
          deletedAccountIds: Array.isArray(parsed.deletedAccountIds) ? parsed.deletedAccountIds : [],
          devices: Array.isArray(parsed.devices) ? parsed.devices : [],
          deletedDeviceIds: Array.isArray(parsed.deletedDeviceIds) ? parsed.deletedDeviceIds : [],
          authorizedKeys: keys,
          paymentSubmissions: Array.isArray(parsed.paymentSubmissions) ? parsed.paymentSubmissions : [],
          creatorPaymentConfig: parsed.creatorPaymentConfig || undefined,
          creatorSecurity,
        };
      }
    } catch (err) {
      console.error('[ServerLicenses] Error loading registry:', err);
    }

    return {
      version: 1,
      lastUpdatedAt: new Date().toISOString(),
      accounts: [],
      deletedAccountIds: [],
      devices: [],
      deletedDeviceIds: [],
      authorizedKeys: [createMasterKeyRecord(defaultSecurity.activeMasterKey)],
      paymentSubmissions: [],
      creatorSecurity: defaultSecurity,
    };
  }

  private saveToDisk(): void {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      this.store.version += 1;
      this.store.lastUpdatedAt = new Date().toISOString();
      fs.writeFileSync(REGISTRY_FILE, JSON.stringify(this.store, null, 2), 'utf-8');
    } catch (err) {
      console.error('[ServerLicenses] Error saving registry:', err);
    }
  }

  public getRegistry(includeMasterKey = false): SanitizedLicenseRegistry {
    const { creatorSecurity: _omitSecurity, ...publicStore } = this.store;
    if (includeMasterKey) {
      return publicStore;
    }
    return {
      ...publicStore,
      authorizedKeys: publicStore.authorizedKeys.filter((k) => k.id !== 'key-creator-master'),
      accounts: publicStore.accounts.map((acc) =>
        acc.isCreatorMaster || (acc.licenseKey && this.isMasterKey(acc.licenseKey))
          ? { ...acc, licenseKey: undefined }
          : acc
      ),
      devices: publicStore.devices.map((dev) =>
        dev.isCreatorMaster || (dev.licenseKey && this.isMasterKey(dev.licenseKey))
          ? { ...dev, licenseKey: undefined }
          : dev
      ),
    };
  }

  public getCreatorSecurityStatus(): PublicCreatorSecurityStatus {
    const sec = this.store.creatorSecurity;
    return {
      activeMasterKey: sec.activeMasterKey,
      isDefaultMasterKey: sec.activeMasterKey.toUpperCase() === INITIAL_DEFAULT_MASTER_KEY,
      hasCustomCreatorCode: Boolean(sec.hasCustomCreatorCode && sec.creatorCodeHash),
      hasEnvPasswordOverride: Boolean(process.env.CREATOR_ADMIN_PASSWORD),
      masterKeyUpdatedAt: sec.masterKeyUpdatedAt,
      creatorCodeUpdatedAt: sec.creatorCodeUpdatedAt,
    };
  }

  public verifyCreatorSecret(rawSecret?: string): boolean {
    const candidate = typeof rawSecret === 'string' ? rawSecret.trim() : '';
    if (!candidate) return false;

    const sec = this.store.creatorSecurity;
    if (sec.hasCustomCreatorCode && sec.creatorCodeHash && sec.creatorCodeSalt) {
      if (verifySecretScrypt(candidate, sec.creatorCodeHash, sec.creatorCodeSalt)) {
        return true;
      }
    }

    return this.isMasterKey(candidate);
  }

  public updateCreatorCredentials(opts: {
    masterKeyAction?: 'keep' | 'custom' | 'regenerate' | 'reset_default';
    newMasterKey?: string;
    creatorCodeAction?: 'keep' | 'set' | 'clear';
    newCreatorCode?: string;
    propagateToMasterDevices?: boolean;
  }): {
    success: boolean;
    error?: string;
    status?: PublicCreatorSecurityStatus;
    propagatedCount?: number;
  } {
    const now = new Date().toISOString();
    const sec = { ...this.store.creatorSecurity };
    const oldMasterKey = sec.activeMasterKey;
    let masterKeyChanged = false;

    const mkAction = opts.masterKeyAction || 'keep';
    if (mkAction !== 'keep') {
      let nextMasterKey = '';
      if (mkAction === 'reset_default') {
        nextMasterKey = INITIAL_DEFAULT_MASTER_KEY;
      } else if (mkAction === 'regenerate') {
        nextMasterKey = generateStrongMasterKey();
      } else if (mkAction === 'custom') {
        const candidate = sanitizeStr(opts.newMasterKey, 64).toUpperCase();
        if (candidate.length < 8) {
          return {
            success: false,
            error: 'La nouvelle Clé Maître doit comporter au moins 8 caractères.',
          };
        }
        if (!/^[A-Z0-9-]+$/.test(candidate)) {
          return {
            success: false,
            error:
              'La Clé Maître ne doit contenir que des lettres majuscules, chiffres et tirets (-).',
          };
        }
        nextMasterKey = candidate;
      }

      if (nextMasterKey) {
        const collision = this.store.authorizedKeys.some(
          (k) => k.id !== 'key-creator-master' && k.key.toUpperCase() === nextMasterKey
        );
        if (collision) {
          return {
            success: false,
            error: 'Cette clé est déjà attribuée à un compte client dans le registre.',
          };
        }

        const hashed = hashSecretScrypt(nextMasterKey);
        sec.activeMasterKey = nextMasterKey;
        sec.masterKeyHash = hashed.hash;
        sec.masterKeySalt = hashed.salt;
        sec.masterKeyUpdatedAt = now;
        masterKeyChanged = nextMasterKey !== oldMasterKey;
      }
    }

    const codeAction = opts.creatorCodeAction || 'keep';
    if (codeAction === 'clear') {
      sec.creatorCodeHash = undefined;
      sec.creatorCodeSalt = undefined;
      sec.hasCustomCreatorCode = false;
      sec.creatorCodeUpdatedAt = now;
    } else if (codeAction === 'set') {
      const candidateCode = sanitizeStr(opts.newCreatorCode, 80);
      if (candidateCode.length < 6) {
        return {
          success: false,
          error: 'Le Code Concepteur personnel doit comporter au moins 6 caractères.',
        };
      }
      const hashedCode = hashSecretScrypt(candidateCode);
      sec.creatorCodeHash = hashedCode.hash;
      sec.creatorCodeSalt = hashedCode.salt;
      sec.hasCustomCreatorCode = true;
      sec.creatorCodeUpdatedAt = now;
    }

    this.store.creatorSecurity = sec;

    // Sync 'key-creator-master' record in authorizedKeys
    const masterIdx = this.store.authorizedKeys.findIndex((k) => k.id === 'key-creator-master');
    if (masterIdx >= 0) {
      this.store.authorizedKeys[masterIdx] = {
        ...this.store.authorizedKeys[masterIdx],
        key: sec.activeMasterKey,
        isRevoked: false,
        updatedAt: now,
      };
    } else {
      this.store.authorizedKeys.unshift(createMasterKeyRecord(sec.activeMasterKey, now));
    }

    let propagatedCount = 0;
    if (masterKeyChanged) {
      const shouldPropagate = opts.propagateToMasterDevices !== false;
      this.store.devices = this.store.devices.map((d) => {
        const usedOldMaster = Boolean(d.licenseKey && d.licenseKey.toUpperCase() === oldMasterKey.toUpperCase());
        if (!usedOldMaster) return d;
        propagatedCount += 1;
        if (shouldPropagate) {
          return {
            ...d,
            licenseKey: sec.activeMasterKey,
            isCreatorMaster: true,
            remoteCommandVersion: (d.remoteCommandVersion || 0) + 1,
            lastCommandAt: now,
          };
        }
        return {
          ...d,
          isCreatorMaster: false,
        };
      });

      this.store.accounts = this.store.accounts.map((a) => {
        const usedOldMaster = Boolean(a.licenseKey && a.licenseKey.toUpperCase() === oldMasterKey.toUpperCase());
        if (!usedOldMaster) return a;
        if (shouldPropagate) {
          return {
            ...a,
            licenseKey: sec.activeMasterKey,
            isCreatorMaster: true,
          };
        }
        return {
          ...a,
          isCreatorMaster: false,
        };
      });
    }

    this.saveToDisk();
    return {
      success: true,
      status: this.getCreatorSecurityStatus(),
      propagatedCount,
    };
  }

  public getCreatorPaymentConfig(): any | null {
    return this.store.creatorPaymentConfig || null;
  }

  public saveCreatorPaymentConfig(cfg: any): any {
    this.store.creatorPaymentConfig = {
      ...cfg,
      lastUpdated: new Date().toISOString(),
    };
    this.saveToDisk();
    return this.store.creatorPaymentConfig;
  }

  public isMasterKey(rawKey?: string): boolean {
    const trimmed = sanitizeStr(rawKey, 80).toUpperCase();
    if (!trimmed) return false;
    const sec = this.store.creatorSecurity;
    return verifySecretScrypt(trimmed, sec.masterKeyHash, sec.masterKeySalt);
  }

  public verifyKey(
    rawKey: string,
    deviceId?: string
  ): {
    valid: boolean;
    reason?: string;
    isCreatorMaster?: boolean;
    keyRecord?: ServerLicenseKeyRecord;
  } {
    const trimmed = sanitizeStr(rawKey, 80).toUpperCase();
    if (!trimmed || trimmed.length < 8) return { valid: false, reason: 'Clé trop courte.' };

    if (this.isMasterKey(trimmed)) {
      const masterRecord =
        this.store.authorizedKeys.find((k) => k.id === 'key-creator-master') ||
        createMasterKeyRecord(this.store.creatorSecurity.activeMasterKey);
      return { valid: true, isCreatorMaster: true, keyRecord: masterRecord };
    }

    const found = this.store.authorizedKeys.find((k) => k.key.toUpperCase() === trimmed);
    if (!found) {
      return { valid: false, reason: 'Clé non reconnue dans le registre officiel.' };
    }
    if (found.isRevoked) {
      return {
        valid: false,
        reason: found.revokedReason || 'Cette clé a été révoquée par le concepteur.',
      };
    }
    if (found.expiresAt && isIsoExpired(found.expiresAt)) {
      return { valid: false, reason: 'Cette clé de licence a expiré.' };
    }
    if (found.maxDevices && found.maxDevices > 0 && deviceId) {
      const cleanDevId = sanitizeStr(deviceId, 120);
      const activeUsingKey = this.store.devices.filter(
        (d) =>
          d.licenseMode === 'perpetual' &&
          d.licenseKey?.toUpperCase() === trimmed &&
          d.id !== cleanDevId
      );
      if (activeUsingKey.length >= found.maxDevices) {
        return {
          valid: false,
          reason: `Limite d'appareils atteinte (${found.maxDevices} appareil(s) maximum pour cette clé).`,
        };
      }
    }

    return { valid: true, keyRecord: found };
  }

  private upsertDeviceFromHeartbeat(
    payload: Partial<ServerAppAccountRecord> & {
      id: string;
      deviceId?: string;
      osName?: string;
      browserName?: string;
      installMode?: ServerDeviceInstallMode;
      screenResolution?: string;
      userAgent?: string;
      deviceAlias?: string;
      activeRole?: string;
    },
    account: ServerAppAccountRecord | null
  ): { deleted: boolean; device: ServerInstalledDeviceRecord | null } {
    const rawDevId = sanitizeStr(payload.deviceId || payload.id, 120);
    if (!rawDevId) return { deleted: false, device: null };

    if (this.store.deletedDeviceIds.includes(rawDevId)) {
      return { deleted: true, device: null };
    }

    const now = new Date().toISOString();
    const existingIdx = this.store.devices.findIndex((d) => d.id === rawDevId);
    const installMode: ServerDeviceInstallMode =
      payload.installMode === 'pwa_standalone' ? 'pwa_standalone' : 'web_browser';

    if (existingIdx >= 0) {
      const existing = this.store.devices[existingIdx];
      let licenseMode = existing.licenseMode;
      let licenseType = existing.licenseType;
      let licenseKey = existing.licenseKey;
      let expiresAt = existing.expiresAt;
      let purchaseDate = existing.purchaseDate;
      let purchaseMethod = existing.purchaseMethod;
      let trialStartDate = existing.trialStartDate;
      let trialDurationDays = existing.trialDurationDays;
      let revokedAt = existing.revokedAt;
      let revokedReason = existing.revokedReason;

      // 1. Check if key currently assigned to this device is revoked or expired
      if (licenseMode === 'perpetual' && existing.licenseKey && !this.isMasterKey(existing.licenseKey)) {
        const keyRec = this.store.authorizedKeys.find(
          (k) => k.key.toUpperCase() === existing.licenseKey!.toUpperCase()
        );
        if (keyRec?.isRevoked) {
          licenseMode = 'revoked';
          revokedAt = revokedAt || now;
          revokedReason =
            keyRec.revokedReason || revokedReason || 'Clé de licence révoquée par le concepteur.';
        } else if (isIsoExpired(keyRec?.expiresAt || existing.expiresAt)) {
          licenseMode = 'revoked';
          revokedAt = revokedAt || now;
          revokedReason = 'Licence arrivée à expiration.';
        }
      }

      // 2. If server device is in trial and was NOT forcibly locked/overridden by creator, allow client-activated valid key
      const wasRemotelyCommanded = Boolean(existing.remoteCommandVersion && existing.remoteCommandVersion > 0);
      if (
        !wasRemotelyCommanded &&
        existing.licenseMode === 'trial' &&
        payload.licenseMode === 'perpetual' &&
        payload.licenseKey
      ) {
        const check = this.verifyKey(payload.licenseKey, rawDevId);
        if (check.valid) {
          licenseMode = 'perpetual';
          licenseKey = sanitizeStr(payload.licenseKey, 80).toUpperCase();
          licenseType = check.keyRecord?.licenseType || payload.licenseType || 'full_lifetime';
          expiresAt = check.keyRecord?.expiresAt;
          purchaseDate = payload.purchaseDate || now;
          purchaseMethod = payload.purchaseMethod || "Clé d'Activation";
          revokedAt = undefined;
          revokedReason = undefined;
        }
      }

      // 3. Always protect Creator Master Key device unless explicitly revoked by creator
      if (
        !wasRemotelyCommanded &&
        payload.licenseKey &&
        this.isMasterKey(payload.licenseKey) &&
        licenseMode !== 'perpetual'
      ) {
        licenseMode = 'perpetual';
        licenseKey = sanitizeStr(payload.licenseKey, 80).toUpperCase();
        licenseType = 'full_lifetime';
        purchaseMethod = 'Licence Maître Concepteur';
        revokedAt = undefined;
        revokedReason = undefined;
      }

      const updatedDevice: ServerInstalledDeviceRecord = {
        ...existing,
        accountId: sanitizeStr(payload.id, 120) || existing.accountId,
        churchName: sanitizeStr(payload.churchName, 160) || account?.churchName || existing.churchName,
        churchCode: sanitizeStr(payload.churchCode, 60) || account?.churchCode || existing.churchCode,
        ownerName: sanitizeStr(payload.ownerName, 140) || account?.ownerName || existing.ownerName,
        contactPhone: sanitizeStr(payload.contactPhone, 60) || account?.contactPhone || existing.contactPhone,
        contactEmail: sanitizeStr(payload.contactEmail, 140) || account?.contactEmail || existing.contactEmail,
        activeRole: sanitizeStr(payload.activeRole || payload.role, 40) || existing.activeRole,
        deviceType: sanitizeStr(payload.deviceType, 80) || existing.deviceType,
        osName: sanitizeStr(payload.osName, 60) || existing.osName,
        browserName: sanitizeStr(payload.browserName, 60) || existing.browserName,
        platform: sanitizeStr(payload.platform, 80) || existing.platform,
        installMode: payload.installMode ? installMode : existing.installMode,
        screenResolution: sanitizeStr(payload.screenResolution, 40) || existing.screenResolution,
        userAgent: sanitizeStr(payload.userAgent, 240) || existing.userAgent,
        appVersion: sanitizeStr(payload.appVersion, 30) || existing.appVersion,
        licenseMode,
        licenseType,
        licenseKey,
        trialStartDate,
        trialDurationDays,
        expiresAt,
        purchaseDate,
        purchaseMethod,
        revokedAt,
        revokedReason,
        lastSeenAt: now,
        isCreatorMaster: licenseMode === 'perpetual' && this.isMasterKey(licenseKey),
      };
      this.store.devices[existingIdx] = updatedDevice;
      return { deleted: false, device: updatedDevice };
    }

    // New device entry
    const validClientKey =
      payload.licenseMode === 'perpetual' && payload.licenseKey
        ? this.verifyKey(payload.licenseKey, rawDevId)
        : { valid: false };

    const initialMode: ServerLicenseMode =
      validClientKey.valid
        ? 'perpetual'
        : account?.licenseMode === 'revoked'
        ? 'revoked'
        : account?.licenseMode === 'perpetual'
        ? 'perpetual'
        : 'trial';

    const createdDevice: ServerInstalledDeviceRecord = {
      id: rawDevId,
      accountId: sanitizeStr(payload.id, 120),
      deviceAlias: sanitizeStr(payload.deviceAlias, 120) || undefined,
      churchName: sanitizeStr(payload.churchName, 160) || account?.churchName || 'Église Non Renseignée',
      churchCode: sanitizeStr(payload.churchCode, 60) || account?.churchCode,
      ownerName: sanitizeStr(payload.ownerName, 140) || account?.ownerName || 'Pasteur Principal',
      contactPhone: sanitizeStr(payload.contactPhone, 60) || account?.contactPhone,
      contactEmail: sanitizeStr(payload.contactEmail, 140) || account?.contactEmail,
      activeRole: sanitizeStr(payload.activeRole || payload.role, 40) || 'pasteur',
      deviceType: sanitizeStr(payload.deviceType, 80) || 'Navigateur Web',
      osName: sanitizeStr(payload.osName, 60) || 'Système Web',
      browserName: sanitizeStr(payload.browserName, 60) || 'Navigateur',
      platform: sanitizeStr(payload.platform, 80) || 'Web',
      installMode,
      screenResolution: sanitizeStr(payload.screenResolution, 40) || '1280x720',
      userAgent: sanitizeStr(payload.userAgent, 240) || '',
      appVersion: sanitizeStr(payload.appVersion, 30) || '2.7.1',
      licenseMode: initialMode,
      licenseType:
        initialMode === 'perpetual'
          ? validClientKey.keyRecord?.licenseType || payload.licenseType || account?.licenseType || 'full_lifetime'
          : undefined,
      licenseKey:
        initialMode === 'perpetual'
          ? sanitizeStr(payload.licenseKey, 80).toUpperCase() || account?.licenseKey
          : undefined,
      expiresAt: validClientKey.keyRecord?.expiresAt || account?.expiresAt,
      trialStartDate: sanitizeStr(payload.trialStartDate, 40) || account?.trialStartDate || now,
      trialDurationDays: clampTrialDays(payload.trialDurationDays, account?.trialDurationDays || 90),
      purchaseDate:
        initialMode === 'perpetual'
          ? payload.purchaseDate || account?.purchaseDate || now
          : undefined,
      purchaseMethod:
        initialMode === 'perpetual'
          ? sanitizeStr(payload.purchaseMethod, 100) || account?.purchaseMethod
          : undefined,
      revokedAt: account?.revokedAt,
      revokedReason: account?.revokedReason,
      firstInstalledAt: now,
      lastSeenAt: now,
      isCreatorMaster: initialMode === 'perpetual' && Boolean(validClientKey.isCreatorMaster),
    };

    this.store.devices.unshift(createdDevice);
    return { deleted: false, device: createdDevice };
  }

  public registerDevice(
    payload: Partial<ServerInstalledDeviceRecord> & { id: string; accountId?: string }
  ): { deleted: boolean; device: ServerInstalledDeviceRecord | null } {
    const devId = sanitizeStr(payload.id, 120);
    if (!devId) return { deleted: false, device: null };

    const accountId = sanitizeStr(payload.accountId || devId, 120);
    const matchingAcc = this.store.accounts.find((a) => a.id === accountId) || null;
    if (this.store.deletedAccountIds.includes(accountId) || this.store.deletedDeviceIds.includes(devId)) {
      return { deleted: true, device: null };
    }

    const res = this.upsertDeviceFromHeartbeat(
      {
        id: accountId,
        deviceId: devId,
        churchName: payload.churchName,
        churchCode: payload.churchCode,
        ownerName: payload.ownerName,
        contactPhone: payload.contactPhone,
        contactEmail: payload.contactEmail,
        activeRole: payload.activeRole,
        deviceType: payload.deviceType,
        osName: payload.osName,
        browserName: payload.browserName,
        platform: payload.platform,
        installMode: payload.installMode,
        screenResolution: payload.screenResolution,
        userAgent: payload.userAgent,
        appVersion: payload.appVersion,
        licenseMode: payload.licenseMode,
        licenseType: payload.licenseType,
        licenseKey: payload.licenseKey,
        trialStartDate: payload.trialStartDate,
        trialDurationDays: payload.trialDurationDays,
        purchaseDate: payload.purchaseDate,
        purchaseMethod: payload.purchaseMethod,
      },
      matchingAcc
    );

    this.saveToDisk();
    return res;
  }

  public upsertHeartbeat(
    payload: Partial<ServerAppAccountRecord> & {
      id: string;
      deviceId?: string;
      osName?: string;
      browserName?: string;
      installMode?: ServerDeviceInstallMode;
      screenResolution?: string;
      userAgent?: string;
      activeRole?: string;
    }
  ): {
    deleted: boolean;
    deletedReason?: string;
    account: ServerAppAccountRecord | null;
    device: ServerInstalledDeviceRecord | null;
  } {
    const accountId = sanitizeStr(payload.id, 120);
    const deviceId = sanitizeStr(payload.deviceId, 120);
    if (!accountId) {
      return { deleted: false, account: null, device: null };
    }

    const isMasterDevice = Boolean(payload.licenseKey && this.isMasterKey(payload.licenseKey));
    if (!isMasterDevice) {
      if (this.store.deletedAccountIds.includes(accountId)) {
        return {
          deleted: true,
          deletedReason: "Ce compte utilisateur a été supprimé par le concepteur.",
          account: null,
          device: null,
        };
      }
      if (deviceId && this.store.deletedDeviceIds.includes(deviceId)) {
        return {
          deleted: true,
          deletedReason: "Cet appareil a été bloqué ou supprimé par le concepteur.",
          account: null,
          device: null,
        };
      }
    }

    const now = new Date().toISOString();
    const existingIdx = this.store.accounts.findIndex((a) => a.id === accountId);
    let accountResult: ServerAppAccountRecord;

    if (existingIdx >= 0) {
      const existing = this.store.accounts[existingIdx];
      let licenseMode = existing.licenseMode;
      let revokedAt = existing.revokedAt;
      let revokedReason = existing.revokedReason;
      let expiresAt = existing.expiresAt;

      if (licenseMode === 'perpetual' && existing.licenseKey && !this.isMasterKey(existing.licenseKey)) {
        const keyRec = this.store.authorizedKeys.find(
          (k) => k.key.toUpperCase() === existing.licenseKey!.toUpperCase()
        );
        if (keyRec && keyRec.isRevoked) {
          licenseMode = 'revoked';
          revokedAt = revokedAt || now;
          revokedReason =
            keyRec.revokedReason || revokedReason || 'Clé de licence révoquée par le concepteur';
        } else if (isIsoExpired(keyRec?.expiresAt || existing.expiresAt)) {
          licenseMode = 'revoked';
          revokedAt = revokedAt || now;
          revokedReason = 'Licence expirée.';
        }
      }

      let licenseKey = existing.licenseKey;
      let licenseType = existing.licenseType;
      let purchaseDate = existing.purchaseDate;
      let purchaseMethod = existing.purchaseMethod;

      if (
        existing.licenseMode === 'trial' &&
        payload.licenseMode === 'perpetual' &&
        payload.licenseKey
      ) {
        const check = this.verifyKey(payload.licenseKey, deviceId || accountId);
        if (check.valid) {
          licenseMode = 'perpetual';
          licenseKey = sanitizeStr(payload.licenseKey, 80).toUpperCase();
          licenseType = check.keyRecord?.licenseType || payload.licenseType || 'full_lifetime';
          expiresAt = check.keyRecord?.expiresAt;
          purchaseDate = payload.purchaseDate || now;
          purchaseMethod = payload.purchaseMethod || existing.purchaseMethod || "Clé d'Activation";
        }
      }

      accountResult = {
        ...existing,
        churchName: sanitizeStr(payload.churchName, 160) || existing.churchName,
        churchCode: sanitizeStr(payload.churchCode, 60) || existing.churchCode,
        ownerName: sanitizeStr(payload.ownerName, 140) || existing.ownerName,
        contactPhone: sanitizeStr(payload.contactPhone, 60) || existing.contactPhone,
        contactEmail: sanitizeStr(payload.contactEmail, 140) || existing.contactEmail,
        role: sanitizeStr(payload.role, 40) || existing.role,
        deviceType: sanitizeStr(payload.deviceType, 80) || existing.deviceType,
        platform: sanitizeStr(payload.platform, 80) || existing.platform,
        appVersion: sanitizeStr(payload.appVersion, 30) || existing.appVersion,
        licenseMode,
        licenseType,
        licenseKey,
        expiresAt,
        purchaseDate,
        purchaseMethod,
        revokedAt,
        revokedReason,
        lastSeenAt: now,
        isCreatorMaster: licenseMode === 'perpetual' && this.isMasterKey(licenseKey),
      };
      this.store.accounts[existingIdx] = accountResult;
    } else {
      const checkNew =
        payload.licenseMode === 'perpetual' && payload.licenseKey
          ? this.verifyKey(payload.licenseKey, deviceId || accountId)
          : { valid: false };
      const requestedMode: ServerLicenseMode = checkNew.valid ? 'perpetual' : 'trial';

      accountResult = {
        id: accountId,
        churchName: sanitizeStr(payload.churchName, 160) || 'Église Non Renseignée',
        churchCode: sanitizeStr(payload.churchCode, 60) || undefined,
        ownerName: sanitizeStr(payload.ownerName, 140) || 'Pasteur Principal',
        contactPhone: sanitizeStr(payload.contactPhone, 60) || undefined,
        contactEmail: sanitizeStr(payload.contactEmail, 140) || undefined,
        role: sanitizeStr(payload.role, 40) || 'pasteur',
        deviceType: sanitizeStr(payload.deviceType, 80) || 'Navigateur Web / PWA',
        platform: sanitizeStr(payload.platform, 80) || 'Web',
        appVersion: sanitizeStr(payload.appVersion, 30) || '2.7.1',
        licenseMode: requestedMode,
        licenseType:
          requestedMode === 'perpetual'
            ? checkNew.keyRecord?.licenseType || payload.licenseType || 'full_lifetime'
            : undefined,
        licenseKey:
          requestedMode === 'perpetual'
            ? sanitizeStr(payload.licenseKey, 80).toUpperCase()
            : undefined,
        expiresAt: checkNew.keyRecord?.expiresAt,
        trialStartDate: sanitizeStr(payload.trialStartDate, 40) || now,
        trialDurationDays: clampTrialDays(payload.trialDurationDays, 90),
        purchaseDate: requestedMode === 'perpetual' ? payload.purchaseDate || now : undefined,
        purchaseMethod:
          requestedMode === 'perpetual' ? sanitizeStr(payload.purchaseMethod, 100) : undefined,
        firstSeenAt: now,
        lastSeenAt: now,
        notes: sanitizeStr(payload.notes, 300) || undefined,
        isCreatorMaster: requestedMode === 'perpetual' && Boolean(checkNew.isCreatorMaster),
      };

      this.store.accounts.unshift(accountResult);
    }

    const deviceSync = this.upsertDeviceFromHeartbeat(payload, accountResult);
    this.saveToDisk();

    if (deviceSync.deleted) {
      return {
        deleted: true,
        deletedReason: "Cet appareil a été supprimé ou bloqué par le concepteur.",
        account: null,
        device: null,
      };
    }

    return { deleted: false, account: accountResult, device: deviceSync.device };
  }

  public recordKeyActivationOnDevice(key: string, deviceId?: string): void {
    const cleanKey = sanitizeStr(key, 80).toUpperCase();
    const cleanDev = sanitizeStr(deviceId, 120);
    if (!cleanKey || !cleanDev) return;

    const check = this.verifyKey(cleanKey, cleanDev);
    if (!check.valid) return;

    const devIdx = this.store.devices.findIndex((d) => d.id === cleanDev);
    if (devIdx >= 0) {
      const now = new Date().toISOString();
      this.store.devices[devIdx] = {
        ...this.store.devices[devIdx],
        licenseMode: 'perpetual',
        licenseType: check.keyRecord?.licenseType || 'full_lifetime',
        licenseKey: cleanKey,
        expiresAt: check.keyRecord?.expiresAt,
        purchaseDate: now,
        purchaseMethod: "Clé d'Activation",
        revokedAt: undefined,
        revokedReason: undefined,
        remoteCommandVersion: (this.store.devices[devIdx].remoteCommandVersion || 0) + 1,
        lastSeenAt: now,
        isCreatorMaster: Boolean(check.isCreatorMaster),
      };
      this.saveToDisk();
    }
  }

  public changeDeviceLicense(
    deviceId: string,
    opts: {
      mode: ServerLicenseMode;
      licenseType?: ServerLicenseType;
      trialDurationDays?: number;
      extendTrialDays?: number;
      customKey?: string;
      expiresAt?: string;
      notes?: string;
      deviceAlias?: string;
      reason?: string;
    }
  ): ServerInstalledDeviceRecord | null {
    const id = sanitizeStr(deviceId, 120);
    const idx = this.store.devices.findIndex((d) => d.id === id);
    if (idx === -1) return null;

    const now = new Date().toISOString();
    const device = this.store.devices[idx];
    this.store.deletedDeviceIds = this.store.deletedDeviceIds.filter((d) => d !== id);

    const nextCmdVer = (device.remoteCommandVersion || 0) + 1;
    let updated: ServerInstalledDeviceRecord;

    if (opts.mode === 'perpetual') {
      const licType: ServerLicenseType =
        opts.licenseType === 'vip_free' ||
        opts.licenseType === 'partner_church' ||
        opts.licenseType === 'trial_extension'
          ? opts.licenseType
          : 'full_lifetime';

      const contactId =
        device.contactEmail || device.contactPhone || device.ownerName || device.id;
      const newKey =
        sanitizeStr(opts.customKey, 80).toUpperCase() ||
        device.licenseKey ||
        generateDeterministicKey(contactId, device.contactEmail ? 'email' : 'phone');
      const expiresAt = sanitizeOptionalIso(opts.expiresAt);

      // Ensure key exists and is active in authorizedKeys
      const existingKeyIdx = this.store.authorizedKeys.findIndex(
        (k) => k.key.toUpperCase() === newKey.toUpperCase()
      );
      if (existingKeyIdx >= 0) {
        this.store.authorizedKeys[existingKeyIdx] = {
          ...this.store.authorizedKeys[existingKeyIdx],
          licenseType: licType,
          expiresAt: expiresAt ?? this.store.authorizedKeys[existingKeyIdx].expiresAt,
          isRevoked: false,
          revokedReason: undefined,
          updatedAt: now,
          notes: sanitizeStr(opts.notes, 300) || this.store.authorizedKeys[existingKeyIdx].notes,
        };
      } else {
        this.store.authorizedKeys.unshift({
          id: `lic-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          key: newKey,
          beneficiaryName: device.ownerName || device.churchName,
          beneficiaryContact: contactId,
          contactType: device.contactEmail ? 'email' : 'phone',
          licenseType: licType,
          churchName: device.churchName,
          expiresAt,
          createdAt: now,
          createdBy: 'Prince Abel (Concepteur)',
          notes: sanitizeStr(opts.notes, 300) || 'Licence attribuée à distance sur appareil',
          isRevoked: false,
          isPaidConfirmed: licType === 'full_lifetime',
        });
      }

      updated = {
        ...device,
        deviceAlias:
          opts.deviceAlias !== undefined
            ? sanitizeStr(opts.deviceAlias, 120) || undefined
            : device.deviceAlias,
        licenseMode: 'perpetual',
        licenseType: licType,
        licenseKey: newKey,
        expiresAt,
        purchaseDate: device.purchaseDate || now,
        purchaseMethod:
          licType === 'vip_free'
            ? 'Licence VIP (Gestion à distance)'
            : licType === 'partner_church'
            ? 'Église Partenaire (Gestion à distance)'
            : 'Licence Perpétuelle (Gestion à distance)',
        revokedAt: undefined,
        revokedReason: undefined,
        remoteCommandVersion: nextCmdVer,
        lastCommandAt: now,
        notes: opts.notes !== undefined ? sanitizeStr(opts.notes, 300) || undefined : device.notes,
      };
    } else if (opts.mode === 'trial') {
      let nextStart = now;
      let nextDays = clampTrialDays(opts.trialDurationDays, 90);

      if (opts.extendTrialDays && opts.extendTrialDays > 0) {
        const currentStartMs = new Date(device.trialStartDate || now).getTime();
        const elapsedDays = Number.isNaN(currentStartMs)
          ? 0
          : Math.max(0, Math.floor((Date.now() - currentStartMs) / (1000 * 60 * 60 * 24)));
        const currentRemaining = Math.max(0, (device.trialDurationDays || 90) - elapsedDays);
        nextStart = now;
        nextDays = Math.min(3650, currentRemaining + Math.round(opts.extendTrialDays));
      }

      updated = {
        ...device,
        deviceAlias:
          opts.deviceAlias !== undefined
            ? sanitizeStr(opts.deviceAlias, 120) || undefined
            : device.deviceAlias,
        licenseMode: 'trial',
        licenseType: 'trial_extension',
        licenseKey: undefined,
        expiresAt: undefined,
        purchaseDate: undefined,
        purchaseMethod: undefined,
        trialStartDate: nextStart,
        trialDurationDays: nextDays,
        revokedAt: undefined,
        revokedReason: undefined,
        remoteCommandVersion: nextCmdVer,
        lastCommandAt: now,
        notes:
          opts.notes !== undefined
            ? sanitizeStr(opts.notes, 300) || undefined
            : `Essai défini à distance (${nextDays} jours)`,
      };
    } else {
      // Revoked / Suspended remotely
      const reason =
        sanitizeStr(opts.reason || opts.notes, 240) ||
        "Accès suspendu ou licence retirée à distance par le concepteur.";
      updated = {
        ...device,
        deviceAlias:
          opts.deviceAlias !== undefined
            ? sanitizeStr(opts.deviceAlias, 120) || undefined
            : device.deviceAlias,
        licenseMode: 'revoked',
        licenseKey: undefined,
        expiresAt: undefined,
        purchaseDate: undefined,
        purchaseMethod: undefined,
        revokedAt: now,
        revokedReason: reason,
        remoteCommandVersion: nextCmdVer,
        lastCommandAt: now,
        notes: sanitizeStr(opts.notes, 300) || reason,
      };
    }

    this.store.devices[idx] = updated;

    // If this is the sole device linked to its accountId, keep account record in sync too
    const siblingDevices = this.store.devices.filter((d) => d.accountId === updated.accountId);
    if (siblingDevices.length <= 1) {
      const accIdx = this.store.accounts.findIndex((a) => a.id === updated.accountId);
      if (accIdx >= 0) {
        this.store.accounts[accIdx] = {
          ...this.store.accounts[accIdx],
          licenseMode: updated.licenseMode,
          licenseType: updated.licenseType,
          licenseKey: updated.licenseKey,
          expiresAt: updated.expiresAt,
          trialStartDate: updated.trialStartDate,
          trialDurationDays: updated.trialDurationDays,
          purchaseDate: updated.purchaseDate,
          purchaseMethod: updated.purchaseMethod,
          revokedAt: updated.revokedAt,
          revokedReason: updated.revokedReason,
          notes: updated.notes,
        };
      }
    }

    this.saveToDisk();
    return updated;
  }

  public updateDeviceMeta(
    deviceId: string,
    patch: { deviceAlias?: string; churchName?: string; ownerName?: string; notes?: string }
  ): ServerInstalledDeviceRecord | null {
    const id = sanitizeStr(deviceId, 120);
    const idx = this.store.devices.findIndex((d) => d.id === id);
    if (idx === -1) return null;

    const current = this.store.devices[idx];
    const updated: ServerInstalledDeviceRecord = {
      ...current,
      ...(patch.deviceAlias !== undefined
        ? { deviceAlias: sanitizeStr(patch.deviceAlias, 120) || undefined }
        : {}),
      ...(patch.churchName ? { churchName: sanitizeStr(patch.churchName, 160) } : {}),
      ...(patch.ownerName ? { ownerName: sanitizeStr(patch.ownerName, 140) } : {}),
      ...(patch.notes !== undefined ? { notes: sanitizeStr(patch.notes, 300) || undefined } : {}),
    };
    this.store.devices[idx] = updated;
    this.saveToDisk();
    return updated;
  }

  public deleteDevice(deviceId: string): boolean {
    const id = sanitizeStr(deviceId, 120);
    if (!id) return false;
    const existed = this.store.devices.some((d) => d.id === id);
    this.store.devices = this.store.devices.filter((d) => d.id !== id);
    if (!this.store.deletedDeviceIds.includes(id)) {
      this.store.deletedDeviceIds.push(id);
      if (this.store.deletedDeviceIds.length > 1000) {
        this.store.deletedDeviceIds = this.store.deletedDeviceIds.slice(-1000);
      }
    }
    this.saveToDisk();
    return existed || true;
  }

  public restoreDeletedDevice(deviceId: string): boolean {
    const id = sanitizeStr(deviceId, 120);
    if (!id) return false;
    const before = this.store.deletedDeviceIds.length;
    this.store.deletedDeviceIds = this.store.deletedDeviceIds.filter((d) => d !== id);
    this.saveToDisk();
    return this.store.deletedDeviceIds.length !== before;
  }

  public changeAccountLicense(
    accountId: string,
    opts: {
      mode: ServerLicenseMode;
      licenseType?: ServerLicenseType;
      trialDurationDays?: number;
      customKey?: string;
      expiresAt?: string;
      notes?: string;
      churchName?: string;
      ownerName?: string;
      contactEmail?: string;
      contactPhone?: string;
    }
  ): ServerAppAccountRecord | null {
    const id = sanitizeStr(accountId, 120);
    if (!id) return null;

    const now = new Date().toISOString();
    let idx = this.store.accounts.findIndex((a) => a.id === id);

    this.store.deletedAccountIds = this.store.deletedAccountIds.filter((d) => d !== id);

    if (idx === -1) {
      this.store.accounts.unshift({
        id,
        churchName: sanitizeStr(opts.churchName, 160) || 'Compte Église',
        ownerName: sanitizeStr(opts.ownerName, 140) || 'Responsable',
        contactEmail: sanitizeStr(opts.contactEmail, 140) || undefined,
        contactPhone: sanitizeStr(opts.contactPhone, 60) || undefined,
        licenseMode: 'trial',
        trialStartDate: now,
        trialDurationDays: clampTrialDays(opts.trialDurationDays, 90),
        firstSeenAt: now,
        lastSeenAt: now,
      });
      idx = 0;
    }

    const account = this.store.accounts[idx];
    const nextChurch = sanitizeStr(opts.churchName, 160) || account.churchName;
    const nextOwner = sanitizeStr(opts.ownerName, 140) || account.ownerName;
    const nextEmail =
      opts.contactEmail !== undefined
        ? sanitizeStr(opts.contactEmail, 140) || undefined
        : account.contactEmail;
    const nextPhone =
      opts.contactPhone !== undefined
        ? sanitizeStr(opts.contactPhone, 60) || undefined
        : account.contactPhone;

    if (opts.mode === 'perpetual') {
      const licType: ServerLicenseType =
        opts.licenseType === 'vip_free' ||
        opts.licenseType === 'partner_church' ||
        opts.licenseType === 'trial_extension'
          ? opts.licenseType
          : 'full_lifetime';

      const contactId = nextEmail || nextPhone || nextOwner || account.id;
      const newKey =
        sanitizeStr(opts.customKey, 80).toUpperCase() ||
        account.licenseKey ||
        generateDeterministicKey(contactId, nextEmail ? 'email' : 'phone');
      const expiresAt = sanitizeOptionalIso(opts.expiresAt);

      const existingKeyIdx = this.store.authorizedKeys.findIndex(
        (k) => k.key.toUpperCase() === newKey.toUpperCase()
      );
      if (existingKeyIdx >= 0) {
        this.store.authorizedKeys[existingKeyIdx] = {
          ...this.store.authorizedKeys[existingKeyIdx],
          licenseType: licType,
          beneficiaryName: nextOwner,
          beneficiaryContact: contactId,
          churchName: nextChurch,
          expiresAt: expiresAt ?? this.store.authorizedKeys[existingKeyIdx].expiresAt,
          isRevoked: false,
          revokedReason: undefined,
          updatedAt: now,
          notes: sanitizeStr(opts.notes, 300) || this.store.authorizedKeys[existingKeyIdx].notes,
        };
      } else {
        this.store.authorizedKeys.unshift({
          id: `lic-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          key: newKey,
          beneficiaryName: nextOwner,
          beneficiaryContact: contactId,
          contactType: nextEmail ? 'email' : 'phone',
          licenseType: licType,
          churchName: nextChurch,
          expiresAt,
          createdAt: now,
          createdBy: 'Prince Abel (Concepteur)',
          notes: sanitizeStr(opts.notes, 300) || 'Licence attribuée depuis la gestion des comptes',
          isRevoked: false,
          isPaidConfirmed: licType === 'full_lifetime',
        });
      }

      const updated: ServerAppAccountRecord = {
        ...account,
        churchName: nextChurch,
        ownerName: nextOwner,
        contactEmail: nextEmail,
        contactPhone: nextPhone,
        licenseMode: 'perpetual',
        licenseType: licType,
        licenseKey: newKey,
        expiresAt,
        purchaseDate: account.purchaseDate || now,
        purchaseMethod:
          licType === 'vip_free'
            ? 'Licence VIP Offerte (Concepteur)'
            : licType === 'partner_church'
            ? 'Église Partenaire (Concepteur)'
            : 'Licence Perpétuelle Payée (Concepteur)',
        revokedAt: undefined,
        revokedReason: undefined,
        notes: opts.notes !== undefined ? sanitizeStr(opts.notes, 300) || undefined : account.notes,
      };
      this.store.accounts[idx] = updated;

      // Cascade to linked devices unless device has explicit override, update them with new authoritative state
      this.store.devices = this.store.devices.map((d) =>
        d.accountId === id
          ? {
              ...d,
              churchName: nextChurch,
              ownerName: nextOwner,
              licenseMode: 'perpetual',
              licenseType: licType,
              licenseKey: newKey,
              expiresAt,
              purchaseDate: updated.purchaseDate,
              purchaseMethod: updated.purchaseMethod,
              revokedAt: undefined,
              revokedReason: undefined,
              remoteCommandVersion: (d.remoteCommandVersion || 0) + 1,
              lastCommandAt: now,
            }
          : d
      );

      this.saveToDisk();
      return updated;
    }

    if (opts.mode === 'trial') {
      if (account.licenseKey && !this.isMasterKey(account.licenseKey)) {
        this.store.authorizedKeys = this.store.authorizedKeys.map((k) =>
          k.key.toUpperCase() === account.licenseKey!.toUpperCase() ? { ...k, isRevoked: true } : k
        );
      }

      const days = clampTrialDays(opts.trialDurationDays, 90);
      const updated: ServerAppAccountRecord = {
        ...account,
        churchName: nextChurch,
        ownerName: nextOwner,
        contactEmail: nextEmail,
        contactPhone: nextPhone,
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
        notes:
          opts.notes !== undefined
            ? sanitizeStr(opts.notes, 300) || undefined
            : `Basculé en mode essai (${days} jours)`,
      };
      this.store.accounts[idx] = updated;

      this.store.devices = this.store.devices.map((d) =>
        d.accountId === id
          ? {
              ...d,
              churchName: nextChurch,
              ownerName: nextOwner,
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
              remoteCommandVersion: (d.remoteCommandVersion || 0) + 1,
              lastCommandAt: now,
            }
          : d
      );

      this.saveToDisk();
      return updated;
    }

    return this.revokeAccountLicense(id, {
      targetMode: 'revoked',
      reason: opts.notes || 'Licence retirée par le concepteur',
    });
  }

  public revokeAccountLicense(
    accountId: string,
    opts: { targetMode: 'trial' | 'revoked'; reason?: string; trialDays?: number }
  ): ServerAppAccountRecord | null {
    const id = sanitizeStr(accountId, 120);
    const idx = this.store.accounts.findIndex((a) => a.id === id);
    if (idx === -1) return null;

    const now = new Date().toISOString();
    const account = this.store.accounts[idx];

    if (account.licenseKey && !this.isMasterKey(account.licenseKey)) {
      this.store.authorizedKeys = this.store.authorizedKeys.map((k) =>
        k.key.toUpperCase() === account.licenseKey!.toUpperCase() ? { ...k, isRevoked: true } : k
      );
    }

    const reason =
      sanitizeStr(opts.reason, 240) || 'Licence retirée par l’administrateur concepteur';

    const updated: ServerAppAccountRecord =
      opts.targetMode === 'trial'
        ? {
            ...account,
            licenseMode: 'trial',
            licenseType: undefined,
            licenseKey: undefined,
            expiresAt: undefined,
            purchaseDate: undefined,
            purchaseMethod: undefined,
            trialStartDate: now,
            trialDurationDays: clampTrialDays(opts.trialDays, 30),
            revokedAt: undefined,
            revokedReason: undefined,
            notes: reason,
          }
        : {
            ...account,
            licenseMode: 'revoked',
            licenseKey: undefined,
            expiresAt: undefined,
            purchaseDate: undefined,
            purchaseMethod: undefined,
            revokedAt: now,
            revokedReason: reason,
            notes: reason,
          };

    this.store.accounts[idx] = updated;

    this.store.devices = this.store.devices.map((d) =>
      d.accountId === id
        ? {
            ...d,
            licenseMode: updated.licenseMode,
            licenseType: updated.licenseType,
            licenseKey: undefined,
            expiresAt: undefined,
            purchaseDate: undefined,
            purchaseMethod: undefined,
            trialStartDate: updated.trialStartDate,
            trialDurationDays: updated.trialDurationDays,
            revokedAt: updated.revokedAt,
            revokedReason: updated.revokedReason,
            remoteCommandVersion: (d.remoteCommandVersion || 0) + 1,
            lastCommandAt: now,
          }
        : d
    );

    this.saveToDisk();
    return updated;
  }

  public deleteAccount(accountId: string): boolean {
    const id = sanitizeStr(accountId, 120);
    if (!id) return false;

    const target = this.store.accounts.find((a) => a.id === id);
    if (target?.licenseKey && !this.isMasterKey(target.licenseKey)) {
      this.store.authorizedKeys = this.store.authorizedKeys.map((k) =>
        k.key.toUpperCase() === target.licenseKey!.toUpperCase() ? { ...k, isRevoked: true } : k
      );
    }

    this.store.accounts = this.store.accounts.filter((a) => a.id !== id);
    if (!this.store.deletedAccountIds.includes(id)) {
      this.store.deletedAccountIds.push(id);
      if (this.store.deletedAccountIds.length > 1000) {
        this.store.deletedAccountIds = this.store.deletedAccountIds.slice(-1000);
      }
    }

    // Also block devices bound exclusively to that deleted account
    const linkedDevices = this.store.devices.filter((d) => d.accountId === id);
    for (const dev of linkedDevices) {
      if (!this.store.deletedDeviceIds.includes(dev.id)) {
        this.store.deletedDeviceIds.push(dev.id);
      }
    }
    this.store.devices = this.store.devices.filter((d) => d.accountId !== id);

    this.saveToDisk();
    return true;
  }

  public createOrUpdateKey(
    keyData: Omit<ServerLicenseKeyRecord, 'id' | 'createdAt'> & { id?: string }
  ): ServerLicenseKeyRecord {
    const now = new Date().toISOString();
    const cleanKey = sanitizeStr(keyData.key, 80).toUpperCase();
    const existingIdx = this.store.authorizedKeys.findIndex(
      (k) => (keyData.id && k.id === keyData.id) || k.key.toUpperCase() === cleanKey
    );

    const maxDevices = clampMaxDevices(keyData.maxDevices);
    const expiresAt = sanitizeOptionalIso(keyData.expiresAt);

    if (existingIdx >= 0) {
      const existing = this.store.authorizedKeys[existingIdx];
      const updated: ServerLicenseKeyRecord = {
        ...existing,
        beneficiaryName:
          sanitizeStr(keyData.beneficiaryName, 140) || existing.beneficiaryName,
        beneficiaryContact:
          sanitizeStr(keyData.beneficiaryContact, 140) || existing.beneficiaryContact,
        contactType: keyData.contactType || existing.contactType,
        licenseType: keyData.licenseType || existing.licenseType,
        churchName: sanitizeStr(keyData.churchName, 160) || existing.churchName,
        maxDevices: keyData.maxDevices !== undefined ? maxDevices : existing.maxDevices,
        expiresAt: keyData.expiresAt !== undefined ? expiresAt : existing.expiresAt,
        notes: keyData.notes !== undefined ? sanitizeStr(keyData.notes, 300) : existing.notes,
        isRevoked: Boolean(keyData.isRevoked),
        revokedReason:
          keyData.revokedReason !== undefined
            ? sanitizeStr(keyData.revokedReason, 240)
            : existing.revokedReason,
        isPaidConfirmed:
          typeof keyData.isPaidConfirmed === 'boolean'
            ? keyData.isPaidConfirmed
            : existing.isPaidConfirmed,
        transactionRef:
          keyData.transactionRef !== undefined
            ? sanitizeStr(keyData.transactionRef, 100) || undefined
            : existing.transactionRef,
        updatedAt: now,
      };
      this.store.authorizedKeys[existingIdx] = updated;
      this.saveToDisk();
      return updated;
    }

    const created: ServerLicenseKeyRecord = {
      id: `lic-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      key: cleanKey,
      beneficiaryName: sanitizeStr(keyData.beneficiaryName, 140) || 'Bénéficiaire',
      beneficiaryContact: sanitizeStr(keyData.beneficiaryContact, 140) || 'non-renseigne',
      contactType: keyData.contactType || 'email',
      licenseType: keyData.licenseType || 'full_lifetime',
      churchName: sanitizeStr(keyData.churchName, 160),
      maxDevices,
      expiresAt,
      createdAt: now,
      updatedAt: now,
      createdBy: sanitizeStr(keyData.createdBy, 100) || 'Prince Abel (Concepteur)',
      notes: sanitizeStr(keyData.notes, 300),
      isRevoked: Boolean(keyData.isRevoked),
      revokedReason: sanitizeStr(keyData.revokedReason, 240) || undefined,
      isPaidConfirmed: Boolean(keyData.isPaidConfirmed),
      transactionRef: sanitizeStr(keyData.transactionRef, 100) || undefined,
    };

    this.store.authorizedKeys.unshift(created);
    this.saveToDisk();
    return created;
  }

  public updateKeyById(
    idOrKey: string,
    patch: Partial<
      Pick<
        ServerLicenseKeyRecord,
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
  ): ServerLicenseKeyRecord | null {
    const clean = sanitizeStr(idOrKey, 120);
    const idx = this.store.authorizedKeys.findIndex(
      (k) => k.id === clean || k.key.toUpperCase() === clean.toUpperCase()
    );
    if (idx === -1) return null;

    const current = this.store.authorizedKeys[idx];
    const now = new Date().toISOString();
    const isMaster = current.id === 'key-creator-master';

    let nextKeyStr = current.key;
    if (!isMaster && patch.key) {
      const candidate = sanitizeStr(patch.key, 80).toUpperCase();
      if (candidate.length >= 6) {
        const collision = this.store.authorizedKeys.some(
          (k, kIdx) => kIdx !== idx && k.key.toUpperCase() === candidate
        );
        if (!collision) {
          nextKeyStr = candidate;
        }
      }
    }

    const updated: ServerLicenseKeyRecord = {
      ...current,
      key: nextKeyStr,
      ...(patch.licenseType ? { licenseType: patch.licenseType } : {}),
      ...(!isMaster && typeof patch.isRevoked === 'boolean'
        ? { isRevoked: patch.isRevoked }
        : {}),
      ...(patch.revokedReason !== undefined
        ? { revokedReason: sanitizeStr(patch.revokedReason, 240) || undefined }
        : {}),
      ...(patch.beneficiaryName
        ? { beneficiaryName: sanitizeStr(patch.beneficiaryName, 140) }
        : {}),
      ...(patch.beneficiaryContact
        ? { beneficiaryContact: sanitizeStr(patch.beneficiaryContact, 140) }
        : {}),
      ...(patch.contactType ? { contactType: patch.contactType } : {}),
      ...(patch.churchName !== undefined
        ? { churchName: sanitizeStr(patch.churchName, 160) }
        : {}),
      ...(patch.maxDevices !== undefined
        ? { maxDevices: clampMaxDevices(patch.maxDevices) }
        : {}),
      ...(patch.expiresAt !== undefined
        ? { expiresAt: sanitizeOptionalIso(patch.expiresAt) }
        : {}),
      ...(typeof patch.isPaidConfirmed === 'boolean'
        ? { isPaidConfirmed: patch.isPaidConfirmed }
        : {}),
      ...(patch.transactionRef !== undefined
        ? { transactionRef: sanitizeStr(patch.transactionRef, 100) || undefined }
        : {}),
      ...(patch.notes !== undefined ? { notes: sanitizeStr(patch.notes, 300) } : {}),
      updatedAt: now,
    };

    this.store.authorizedKeys[idx] = updated;

    const matchOldKey = (k?: string) => Boolean(k && k.toUpperCase() === current.key.toUpperCase());

    if (!isMaster && patch.isRevoked === true) {
      const reason =
        updated.revokedReason || 'Clé de licence révoquée par le concepteur';
      this.store.accounts = this.store.accounts.map((acc) =>
        matchOldKey(acc.licenseKey)
          ? {
              ...acc,
              licenseMode: 'revoked',
              revokedAt: now,
              revokedReason: reason,
            }
          : acc
      );
      this.store.devices = this.store.devices.map((dev) =>
        matchOldKey(dev.licenseKey)
          ? {
              ...dev,
              licenseMode: 'revoked',
              revokedAt: now,
              revokedReason: reason,
              remoteCommandVersion: (dev.remoteCommandVersion || 0) + 1,
              lastCommandAt: now,
            }
          : dev
      );
    } else if (!isMaster && patch.isRevoked === false) {
      this.store.accounts = this.store.accounts.map((acc) =>
        matchOldKey(acc.licenseKey)
          ? {
              ...acc,
              licenseKey: nextKeyStr,
              licenseMode: 'perpetual',
              licenseType: updated.licenseType,
              expiresAt: updated.expiresAt,
              revokedAt: undefined,
              revokedReason: undefined,
            }
          : acc
      );
      this.store.devices = this.store.devices.map((dev) =>
        matchOldKey(dev.licenseKey)
          ? {
              ...dev,
              licenseKey: nextKeyStr,
              licenseMode: 'perpetual',
              licenseType: updated.licenseType,
              expiresAt: updated.expiresAt,
              revokedAt: undefined,
              revokedReason: undefined,
              remoteCommandVersion: (dev.remoteCommandVersion || 0) + 1,
              lastCommandAt: now,
            }
          : dev
      );
    } else {
      // Propagate renamed key / changed licenseType / expiresAt
      this.store.accounts = this.store.accounts.map((acc) =>
        matchOldKey(acc.licenseKey)
          ? {
              ...acc,
              licenseKey: nextKeyStr,
              licenseType: updated.licenseType,
              expiresAt: updated.expiresAt,
            }
          : acc
      );
      this.store.devices = this.store.devices.map((dev) =>
        matchOldKey(dev.licenseKey)
          ? {
              ...dev,
              licenseKey: nextKeyStr,
              licenseType: updated.licenseType,
              expiresAt: updated.expiresAt,
              remoteCommandVersion: (dev.remoteCommandVersion || 0) + 1,
              lastCommandAt: now,
            }
          : dev
      );
    }

    this.saveToDisk();
    return updated;
  }

  public deleteKeyById(idOrKey: string): boolean {
    const clean = sanitizeStr(idOrKey, 120);
    const target = this.store.authorizedKeys.find(
      (k) => k.id === clean || k.key.toUpperCase() === clean.toUpperCase()
    );
    if (!target || target.id === 'key-creator-master') return false;

    const now = new Date().toISOString();
    this.store.authorizedKeys = this.store.authorizedKeys.filter((k) => k.id !== target.id);
    this.store.accounts = this.store.accounts.map((acc) =>
      acc.licenseKey?.toUpperCase() === target.key.toUpperCase()
        ? {
            ...acc,
            licenseMode: 'revoked',
            licenseKey: undefined,
            expiresAt: undefined,
            revokedAt: now,
            revokedReason: 'Clé de licence supprimée par le concepteur',
          }
        : acc
    );
    this.store.devices = this.store.devices.map((dev) =>
      dev.licenseKey?.toUpperCase() === target.key.toUpperCase()
        ? {
            ...dev,
            licenseMode: 'revoked',
            licenseKey: undefined,
            expiresAt: undefined,
            revokedAt: now,
            revokedReason: 'Clé de licence supprimée par le concepteur',
            remoteCommandVersion: (dev.remoteCommandVersion || 0) + 1,
            lastCommandAt: now,
          }
        : dev
    );
    this.saveToDisk();
    return true;
  }

  public addPaymentSubmission(sub: ServerPaymentSubmissionRecord): ServerPaymentSubmissionRecord {
    const existingIdx = this.store.paymentSubmissions.findIndex((s) => s.id === sub.id);
    if (existingIdx >= 0) {
      this.store.paymentSubmissions[existingIdx] = sub;
    } else {
      this.store.paymentSubmissions.unshift(sub);
    }
    this.saveToDisk();
    return sub;
  }

  public approvePaymentSubmission(
    subId: string,
    adminNotes?: string
  ): ServerLicenseKeyRecord | null {
    const idx = this.store.paymentSubmissions.findIndex((s) => s.id === subId);
    if (idx === -1) return null;
    const sub = this.store.paymentSubmissions[idx];
    const contactVal = sub.clientPhone || sub.clientEmail || sub.clientName;
    const cleanKey = generateDeterministicKey(contactVal, sub.clientEmail ? 'email' : 'phone');

    const keyRec = this.createOrUpdateKey({
      key: cleanKey,
      beneficiaryName: sub.clientName,
      beneficiaryContact: contactVal,
      contactType: sub.clientEmail ? 'email' : 'phone',
      licenseType: 'full_lifetime',
      churchName: sub.churchName,
      createdBy: `Crédit Validé (${sub.method})`,
      notes: `Paiement vérifié. Réf: ${sub.transactionRef}. ${sanitizeStr(adminNotes, 150)}`,
      isRevoked: false,
      isPaidConfirmed: true,
      transactionRef: sub.transactionRef,
    });

    this.store.paymentSubmissions[idx] = {
      ...sub,
      status: 'approved_credited',
      assignedKey: cleanKey,
    };
    this.saveToDisk();
    return keyRec;
  }
}

export const serverLicenses = new ServerLicensesManager();
