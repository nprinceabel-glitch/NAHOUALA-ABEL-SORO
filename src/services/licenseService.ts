import {
  AppAccountRecord,
  AccountLicenseType,
  AppLicenseInfo,
  InstalledDeviceRecord,
} from '../types';

const LICENSE_STORAGE_KEY = 'ges_e_pro_license_v1';
const ACCOUNT_ID_KEY = 'ges_app_account_id_v1';
const DEVICE_ID_KEY = 'ges_app_device_id_v1';
const ACCOUNT_DELETED_KEY = 'ges_app_account_deleted_v1';
const CREATOR_AUTHORIZED_KEYS_KEY = 'ges_creator_authorized_keys_v1';
const TRIAL_DURATION_DAYS = 90; // 3 months default free trial

export interface TrialStatusSummary {
  isTrial: boolean;
  isLifetime: boolean;
  hasActiveLicense: boolean;
  isRevoked: boolean;
  revokedReason?: string;
  daysRemaining: number;
  totalTrialDays: number;
  isExpired: boolean;
  startDate: Date;
  expiryDate: Date;
  licenseType?: AccountLicenseType;
  licenseExpiresAt?: Date;
}

function dispatchLicenseUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('ges-license-updated'));
  }
}

export const LicenseService = {
  getOrCreateAccountId(): string {
    try {
      const existing = localStorage.getItem(ACCOUNT_ID_KEY);
      if (existing && existing.trim().length >= 6) {
        return existing.trim();
      }
      const generated = `acc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      localStorage.setItem(ACCOUNT_ID_KEY, generated);
      return generated;
    } catch {
      return `acc-local-${Date.now()}`;
    }
  },

  getOrCreateDeviceId(): string {
    try {
      const existing = localStorage.getItem(DEVICE_ID_KEY);
      if (existing && existing.trim().length >= 6) {
        return existing.trim();
      }
      const generated = `dev-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      localStorage.setItem(DEVICE_ID_KEY, generated);
      return generated;
    } catch {
      return `dev-local-${Date.now()}`;
    }
  },

  isAccountDeleted(): boolean {
    try {
      const raw = localStorage.getItem(ACCOUNT_DELETED_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      return Boolean(parsed?.deleted);
    } catch {
      return false;
    }
  },

  getAccountDeletedReason(): string | undefined {
    try {
      const raw = localStorage.getItem(ACCOUNT_DELETED_KEY);
      if (!raw) return undefined;
      const parsed = JSON.parse(raw);
      return parsed?.reason;
    } catch {
      return undefined;
    }
  },

  setAccountDeleted(deleted: boolean, reason?: string): void {
    try {
      if (!deleted) {
        localStorage.removeItem(ACCOUNT_DELETED_KEY);
      } else {
        localStorage.setItem(
          ACCOUNT_DELETED_KEY,
          JSON.stringify({
            deleted: true,
            deletedAt: new Date().toISOString(),
            reason: reason || "Ce compte ou appareil a été désactivé par l'administrateur.",
          })
        );
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('ges-account-deleted', { detail: { deleted, reason } }));
      }
    } catch {
      // Ignore storage errors
    }
  },

  getLicenseInfo(): AppLicenseInfo {
    const accountId = this.getOrCreateAccountId();
    const deviceId = this.getOrCreateDeviceId();
    try {
      const data = localStorage.getItem(LICENSE_STORAGE_KEY);
      if (data) {
        const parsed = JSON.parse(data) as AppLicenseInfo;
        return {
          ...parsed,
          accountId: parsed.accountId || accountId,
          deviceId: parsed.deviceId || deviceId,
          trialDurationDays: parsed.trialDurationDays || TRIAL_DURATION_DAYS,
        };
      }
    } catch {
      // Fallback
    }

    const newLicense: AppLicenseInfo = {
      accountId,
      deviceId,
      trialStartDate: new Date().toISOString(),
      trialDurationDays: TRIAL_DURATION_DAYS,
      isLifetimePurchased: false,
      isRevoked: false,
    };
    try {
      localStorage.setItem(LICENSE_STORAGE_KEY, JSON.stringify(newLicense));
    } catch {
      // Ignore
    }
    return newLicense;
  },

  saveLicenseInfo(info: AppLicenseInfo): void {
    try {
      const withId: AppLicenseInfo = {
        ...info,
        accountId: info.accountId || this.getOrCreateAccountId(),
        deviceId: info.deviceId || this.getOrCreateDeviceId(),
      };
      localStorage.setItem(LICENSE_STORAGE_KEY, JSON.stringify(withId));
      dispatchLicenseUpdated();
    } catch {
      // Ignore
    }
  },

  getTrialStatus(): TrialStatusSummary {
    const info = this.getLicenseInfo();
    const totalTrialDays = info.trialDurationDays || TRIAL_DURATION_DAYS;

    if (info.isRevoked) {
      return {
        isTrial: false,
        isLifetime: false,
        hasActiveLicense: false,
        isRevoked: true,
        revokedReason: info.revokedReason || 'Licence retirée ou révoquée.',
        daysRemaining: 0,
        totalTrialDays,
        isExpired: true,
        startDate: new Date(info.trialStartDate),
        expiryDate: new Date(),
        licenseType: info.licenseType,
      };
    }

    if (info.isLifetimePurchased) {
      const fixedExpiry = info.expiresAt ? new Date(info.expiresAt) : undefined;
      if (fixedExpiry && !Number.isNaN(fixedExpiry.getTime()) && fixedExpiry.getTime() < Date.now()) {
        return {
          isTrial: false,
          isLifetime: false,
          hasActiveLicense: false,
          isRevoked: true,
          revokedReason: 'Votre licence à durée limitée est arrivée à expiration.',
          daysRemaining: 0,
          totalTrialDays,
          isExpired: true,
          startDate: new Date(info.trialStartDate),
          expiryDate: fixedExpiry,
          licenseType: info.licenseType,
          licenseExpiresAt: fixedExpiry,
        };
      }

      const daysLeftForFixed =
        fixedExpiry && !Number.isNaN(fixedExpiry.getTime())
          ? Math.max(0, Math.ceil((fixedExpiry.getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
          : 9999;

      return {
        isTrial: false,
        isLifetime: true,
        hasActiveLicense: true,
        isRevoked: false,
        daysRemaining: daysLeftForFixed,
        totalTrialDays,
        isExpired: false,
        startDate: new Date(info.trialStartDate),
        expiryDate: fixedExpiry || new Date('2099-12-31'),
        licenseType: info.licenseType || 'full_lifetime',
        licenseExpiresAt: fixedExpiry,
      };
    }

    const start = new Date(info.trialStartDate);
    const now = new Date();
    const elapsedMs = Math.max(0, now.getTime() - start.getTime());
    const elapsedDays = Math.floor(elapsedMs / (1000 * 60 * 60 * 24));
    const daysRemaining = Math.max(0, totalTrialDays - elapsedDays);
    const expiryDate = new Date(start.getTime() + totalTrialDays * 24 * 60 * 60 * 1000);

    return {
      isTrial: true,
      isLifetime: false,
      hasActiveLicense: false,
      isRevoked: false,
      daysRemaining,
      totalTrialDays,
      isExpired: daysRemaining <= 0,
      startDate: start,
      expiryDate,
      licenseType: info.licenseType,
    };
  },

  applyRemoteAccountState(account: AppAccountRecord): void {
    if (!account) return;
    const current = this.getLicenseInfo();

    if (current.isCreatorMaster) {
      return;
    }

    if (account.licenseMode === 'perpetual') {
      this.saveLicenseInfo({
        ...current,
        accountId: account.id,
        isLifetimePurchased: true,
        isRevoked: false,
        revokedAt: undefined,
        revokedReason: undefined,
        licenseType: account.licenseType || 'full_lifetime',
        licenseKey: account.licenseKey || current.licenseKey,
        expiresAt: account.expiresAt,
        purchaseDate: account.purchaseDate || current.purchaseDate || new Date().toISOString(),
        purchaseMethod: account.purchaseMethod || current.purchaseMethod || 'Attribuée par Concepteur',
        trialStartDate: account.trialStartDate || current.trialStartDate,
        trialDurationDays: account.trialDurationDays || current.trialDurationDays,
        isCreatorMaster: Boolean(account.isCreatorMaster),
      });
      return;
    }

    if (account.licenseMode === 'revoked') {
      this.saveLicenseInfo({
        ...current,
        accountId: account.id,
        isLifetimePurchased: false,
        isRevoked: true,
        revokedAt: account.revokedAt || new Date().toISOString(),
        revokedReason: account.revokedReason || 'Licence retirée par le concepteur.',
        licenseKey: undefined,
        expiresAt: undefined,
        purchaseDate: undefined,
        purchaseMethod: undefined,
        trialStartDate: account.trialStartDate || current.trialStartDate,
        trialDurationDays: account.trialDurationDays || current.trialDurationDays,
      });
      return;
    }

    this.saveLicenseInfo({
      ...current,
      accountId: account.id,
      isLifetimePurchased: false,
      isRevoked: false,
      revokedAt: undefined,
      revokedReason: undefined,
      licenseType: account.licenseType,
      licenseKey: undefined,
      expiresAt: undefined,
      purchaseDate: undefined,
      purchaseMethod: undefined,
      trialStartDate: account.trialStartDate || current.trialStartDate,
      trialDurationDays: account.trialDurationDays || TRIAL_DURATION_DAYS,
    });
  },

  applyRemoteDeviceState(device: InstalledDeviceRecord): void {
    if (!device) return;
    const current = this.getLicenseInfo();
    const isMasterLocal = Boolean(current.isCreatorMaster);

    if (isMasterLocal && !device.remoteCommandVersion) {
      return;
    }

    if (device.licenseMode === 'perpetual') {
      this.saveLicenseInfo({
        ...current,
        accountId: device.accountId || current.accountId,
        deviceId: device.id,
        isLifetimePurchased: true,
        isRevoked: false,
        revokedAt: undefined,
        revokedReason: undefined,
        licenseType: device.licenseType || 'full_lifetime',
        licenseKey: device.licenseKey || current.licenseKey,
        expiresAt: device.expiresAt,
        purchaseDate: device.purchaseDate || current.purchaseDate || new Date().toISOString(),
        purchaseMethod: device.purchaseMethod || 'Attribuée à distance (Concepteur)',
        trialStartDate: device.trialStartDate || current.trialStartDate,
        trialDurationDays: device.trialDurationDays || current.trialDurationDays,
        isCreatorMaster: Boolean(device.isCreatorMaster),
      });
      return;
    }

    if (device.licenseMode === 'revoked') {
      this.saveLicenseInfo({
        ...current,
        accountId: device.accountId || current.accountId,
        deviceId: device.id,
        isLifetimePurchased: false,
        isRevoked: true,
        revokedAt: device.revokedAt || new Date().toISOString(),
        revokedReason: device.revokedReason || 'Accès suspendu à distance par le concepteur.',
        licenseKey: undefined,
        expiresAt: undefined,
        purchaseDate: undefined,
        purchaseMethod: undefined,
        trialStartDate: device.trialStartDate || current.trialStartDate,
        trialDurationDays: device.trialDurationDays || current.trialDurationDays,
      });
      return;
    }

    this.saveLicenseInfo({
      ...current,
      accountId: device.accountId || current.accountId,
      deviceId: device.id,
      isLifetimePurchased: false,
      isRevoked: false,
      revokedAt: undefined,
      revokedReason: undefined,
      licenseType: device.licenseType,
      licenseKey: undefined,
      expiresAt: undefined,
      purchaseDate: undefined,
      purchaseMethod: undefined,
      trialStartDate: device.trialStartDate || current.trialStartDate,
      trialDurationDays: device.trialDurationDays || TRIAL_DURATION_DAYS,
    });
  },

  activateLifetimeLicense(paymentMethod: string, transactionRef?: string): AppLicenseInfo {
    const current = this.getLicenseInfo();
    const randomKey = `GES-35EUR-${Math.random().toString(36).substring(2, 6).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}-PRO`;

    const updated: AppLicenseInfo = {
      ...current,
      isLifetimePurchased: true,
      isRevoked: false,
      revokedAt: undefined,
      revokedReason: undefined,
      licenseType: 'full_lifetime',
      purchaseDate: new Date().toISOString(),
      purchaseMethod: paymentMethod,
      amountPaid: 35,
      currency: 'EUR',
      licenseKey: randomKey,
      transactionRef: transactionRef || `TX-GES-${Date.now().toString().slice(-6)}`,
    };

    this.saveLicenseInfo(updated);
    return updated;
  },

  verifyKeyLocally(key: string): { isValid: boolean; details?: any; isCreatorMaster?: boolean } {
    const trimmed = (key || '').trim().toUpperCase();
    if (!trimmed || trimmed.length < 8) return { isValid: false };

    try {
      const raw = localStorage.getItem(CREATOR_AUTHORIZED_KEYS_KEY);
      const keys = raw ? JSON.parse(raw) : [];
      if (Array.isArray(keys)) {
        const found = keys.find(
          (k: any) => String(k?.key || '').toUpperCase() === trimmed && !k?.isRevoked
        );
        if (found) {
          if (found.expiresAt && new Date(found.expiresAt).getTime() < Date.now()) {
            return { isValid: false };
          }
          return { isValid: true, details: found };
        }
      }
    } catch {
      // Ignore
    }
    return { isValid: false };
  },

  async verifyAndActivateKeyRemoteAware(
    key: string,
    _userIdentifier?: string
  ): Promise<{ success: boolean; message?: string }> {
    const trimmed = key.trim().toUpperCase();
    if (!trimmed || trimmed.length < 8) {
      return { success: false, message: 'La clé doit comporter au moins 8 caractères.' };
    }

    let verification: { isValid: boolean; details?: any; isCreatorMaster?: boolean } =
      this.verifyKeyLocally(trimmed);
    let serverRejectReason: string | undefined;

    if (typeof navigator !== 'undefined' && navigator.onLine) {
      try {
        const res = await fetch('/api/licenses/verify-key', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            key: trimmed,
            deviceId: this.getOrCreateDeviceId(),
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.valid) {
            verification = {
              isValid: true,
              details: data.keyRecord,
              isCreatorMaster: Boolean(data.isCreatorMaster || data.keyRecord?.id === 'key-creator-master'),
            };
          } else {
            verification = { isValid: false };
            serverRejectReason = data?.reason;
          }
        }
      } catch {
        // Fallback to local result if offline
      }
    }

    if (!verification.isValid) {
      return {
        success: false,
        message: serverRejectReason || 'Clé de licence non reconnue, révoquée, expirée ou invalide.',
      };
    }

    const current = this.getLicenseInfo();
    const licType: AccountLicenseType = verification.details?.licenseType || 'full_lifetime';
    const isMaster = Boolean(
      verification.isCreatorMaster || verification.details?.id === 'key-creator-master'
    );
    const methodName = isMaster
      ? 'Licence Maître Concepteur'
      : verification.details
      ? `Attribuée par Concepteur (${
          licType === 'vip_free'
            ? 'VIP Offerte'
            : licType === 'partner_church'
            ? 'Église Partenaire'
            : 'Payée'
        })`
      : "Clé d'Activation Numérique";

    const updated: AppLicenseInfo = {
      ...current,
      isLifetimePurchased: true,
      isRevoked: false,
      revokedAt: undefined,
      revokedReason: undefined,
      licenseType: licType,
      expiresAt: verification.details?.expiresAt,
      purchaseDate: new Date().toISOString(),
      purchaseMethod: methodName,
      amountPaid: licType === 'vip_free' ? 0 : 35,
      currency: 'EUR',
      licenseKey: trimmed,
      transactionRef: `KEY-${Date.now().toString().slice(-6)}`,
      isCreatorMaster: isMaster,
    };

    this.saveLicenseInfo(updated);
    return { success: true };
  },

  verifyAndActivateKey(key: string, _userIdentifier?: string): { success: boolean; message?: string } {
    const trimmed = key.trim().toUpperCase();
    if (!trimmed || trimmed.length < 8) {
      return { success: false, message: 'La clé doit comporter au moins 8 caractères.' };
    }

    const verification = this.verifyKeyLocally(trimmed);
    if (!verification.isValid) {
      return { success: false, message: 'Clé de licence non reconnue ou invalide.' };
    }

    const current = this.getLicenseInfo();
    const licType: AccountLicenseType = verification.details?.licenseType || 'full_lifetime';
    const methodName = verification.details
      ? `Attribuée par Concepteur (${licType === 'vip_free' ? 'VIP Offerte' : 'Payée'})`
      : "Clé d'Activation Numérique";

    const updated: AppLicenseInfo = {
      ...current,
      isLifetimePurchased: true,
      isRevoked: false,
      revokedAt: undefined,
      revokedReason: undefined,
      licenseType: licType,
      expiresAt: verification.details?.expiresAt,
      purchaseDate: new Date().toISOString(),
      purchaseMethod: methodName,
      amountPaid: licType === 'vip_free' ? 0 : 35,
      currency: 'EUR',
      licenseKey: trimmed,
      transactionRef: `KEY-${Date.now().toString().slice(-6)}`,
    };

    this.saveLicenseInfo(updated);
    return { success: true };
  },

  revokeLocalLicense(targetMode: 'trial' | 'revoked' = 'revoked', reason?: string, trialDays = 30): void {
    const current = this.getLicenseInfo();
    if (targetMode === 'trial') {
      this.saveLicenseInfo({
        ...current,
        isLifetimePurchased: false,
        isRevoked: false,
        revokedAt: undefined,
        revokedReason: undefined,
        licenseKey: undefined,
        expiresAt: undefined,
        purchaseDate: undefined,
        purchaseMethod: undefined,
        trialStartDate: new Date().toISOString(),
        trialDurationDays: trialDays,
        isCreatorMaster: false,
      });
    } else {
      this.saveLicenseInfo({
        ...current,
        isLifetimePurchased: false,
        isRevoked: true,
        revokedAt: new Date().toISOString(),
        revokedReason: reason || 'Licence retirée par le concepteur.',
        licenseKey: undefined,
        expiresAt: undefined,
        purchaseDate: undefined,
        purchaseMethod: undefined,
        isCreatorMaster: false,
      });
    }
  },

  resetTrialForTesting(): void {
    const resetInfo: AppLicenseInfo = {
      accountId: this.getOrCreateAccountId(),
      deviceId: this.getOrCreateDeviceId(),
      trialStartDate: new Date().toISOString(),
      trialDurationDays: TRIAL_DURATION_DAYS,
      isLifetimePurchased: false,
      isRevoked: false,
    };
    this.saveLicenseInfo(resetInfo);
  },
};
