import { ChurchConfig, CollaboratorAccount, Member, SavedSignatureItem, UserRole } from '../types';
import { StorageService } from './storage';
import { ChurchTeamSync } from './churchTeamSyncService';
import { generateStandardRoleStamp, ROLE_STAMP_DEFAULTS } from './stampGeneratorService';

const VAULT_STORAGE_KEY = 'ges_saved_signatures_vault_v1';
const DOC_SIGNATURES_STORAGE_KEY = 'ges_document_signatures_v1';
const ROLE_SIGNATURES_STORAGE_KEY = 'ges_role_signatures_v1';
const ROLE_STAMPS_STORAGE_KEY = 'ges_role_stamps_v1';

const PASTORAL_ROLES: UserRole[] = ['pasteur', 'pasteur_region', 'pasteur_annexe', 'missionnaire', 'fondateur'];

const normStr = (s?: string) =>
  (s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

const HONORIFIC_PREFIXES = new Set([
  'pasteur', 'pst', 'fondateur', 'missionnaire', 'diacre', 'diaconesse', 'soeur', 'frere',
  'evangeliste', 'ancien', 'ancienne', 'docteur', 'dr', 'm', 'mme', 'mlle',
  'monsieur', 'madame', 'mademoiselle', 'responsable', 'secretaire', 'tresorier',
]);

const stripHonorifics = (name?: string): string => {
  const clean = normStr(name).replace(/[.,'"()\-_/]+/g, ' ');
  return clean
    .split(/\s+/)
    .filter((tok) => tok && !HONORIFIC_PREFIXES.has(tok))
    .join(' ')
    .trim();
};

const normalizePhoneDigits = (phone?: string): string =>
  (phone || '').replace(/\D+/g, '');

export const SignatureService = {
  /**
   * Find the corresponding Member in the community registry for a collaborator (by memberId, phone, email, or name).
   */
  findLinkedMemberForCollaborator(
    collab?: Partial<CollaboratorAccount> | null,
    preferredName?: string
  ): Member | null {
    try {
      const members = StorageService.getMembers();
      if (!members || members.length === 0) return null;

      // 1. Explicit link by memberId
      if (collab?.memberId) {
        const byId = members.find((m) => m.id === collab.memberId);
        if (byId) return byId;
      }

      // 2. Match by phone number (last 8+ digits)
      const collabDigits = normalizePhoneDigits(collab?.phone);
      if (collabDigits.length >= 8) {
        const collabTail = collabDigits.slice(-8);
        const byPhone = members.find((m) => {
          const mDigits = normalizePhoneDigits(m.phone);
          return mDigits.length >= 8 && (mDigits === collabDigits || mDigits.slice(-8) === collabTail);
        });
        if (byPhone) return byPhone;
      }

      // 3. Match by email
      const collabEmail = normStr(collab?.email);
      if (collabEmail) {
        const byEmail = members.find((m) => m.email && normStr(m.email) === collabEmail);
        if (byEmail) return byEmail;
      }

      // 4. Match by stripped name (ignoring church titles like Pasteur, Diacre, Sœur, Frère)
      const candidateNames = [collab?.name, preferredName].filter(Boolean) as string[];
      for (const rawName of candidateNames) {
        const targetNorm = stripHonorifics(rawName);
        if (!targetNorm) continue;
        const targetTokens = targetNorm.split(/\s+/).filter((t) => t.length >= 2);
        if (targetTokens.length < 2) continue;

        const exactOrTokenMatch = members.find((m) => {
          const mFirst = stripHonorifics(m.firstName);
          const mLast = stripHonorifics(m.lastName);
          const mFull1 = `${mFirst} ${mLast}`.trim();
          const mFull2 = `${mLast} ${mFirst}`.trim();
          if (targetNorm === mFull1 || targetNorm === mFull2) return true;

          const firstTokens = mFirst.split(/\s+/).filter((t) => t.length >= 2);
          const lastTokens = mLast.split(/\s+/).filter((t) => t.length >= 2);
          if (firstTokens.length === 0 || lastTokens.length === 0) return false;
          const hasFirst = firstTokens.every((ft) => targetTokens.includes(ft));
          const hasLast = lastTokens.every((lt) => targetTokens.includes(lt));
          return hasFirst && hasLast;
        });

        if (exactOrTokenMatch) return exactOrTokenMatch;
      }

      return null;
    } catch {
      return null;
    }
  },

  /**
   * Resolve the best matching collaborator account for a role (active session > preferred name > first active > first role match).
   */
  resolveCollaboratorForRole(role: UserRole, preferredName?: string): CollaboratorAccount | null {
    try {
      const session = ChurchTeamSync.getActiveCollaboratorSession();
      if (session && session.role === role) {
        if (!preferredName || normStr(session.name) === normStr(preferredName)) {
          return session;
        }
      }

      const collabs = ChurchTeamSync.getCollaborators().filter((c) => c.role === role);
      if (collabs.length === 0) {
        return session && session.role === role ? session : null;
      }

      if (preferredName) {
        const prefNorm = normStr(preferredName);
        const byName = collabs.find(
          (c) =>
            normStr(c.name) === prefNorm ||
            (prefNorm.length >= 3 && (normStr(c.name).includes(prefNorm) || prefNorm.includes(normStr(c.name))))
        );
        if (byName) return byName;
      }

      // Prefer an active collaborator who already has a signature recorded (directly or via Member registry)
      return (
        collabs.find((c) => c.isActive && (c.signatureUrl || this.findLinkedMemberForCollaborator(c)?.signatureUrl)) ||
        collabs.find((c) => c.isActive) ||
        collabs.find((c) => c.signatureUrl || this.findLinkedMemberForCollaborator(c)?.signatureUrl) ||
        collabs[0]
      );
    } catch {
      return null;
    }
  },

  /**
   * Retrieve local map of role -> signature dataUrl.
   */
  getRoleSignaturesMap(): Partial<Record<UserRole, string>> {
    try {
      const raw = localStorage.getItem(ROLE_SIGNATURES_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Partial<Record<UserRole, string>>) : {};
    } catch {
      return {};
    }
  },

  /**
   * Retrieve local map of role -> custom stamp dataUrl.
   */
  getRoleStampsMap(): Partial<Record<UserRole, string>> {
    try {
      const raw = localStorage.getItem(ROLE_STAMPS_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Partial<Record<UserRole, string>>) : {};
    } catch {
      return {};
    }
  },

  /**
   * Resolve the effective signature for a given role & optional preferred collaborator / document slot fallback.
   * Automatically reuses the signature recorded in the Members registry if the collaborator is already a signed member.
   * Strictly separates pastoral signatures from collaborator signatures (no cross-fallback).
   */
  resolveRoleSignature(
    role: UserRole,
    configOverride?: ChurchConfig,
    preferredCollaboratorName?: string,
    docSlotKey?: string
  ): string | undefined {
    const config = configOverride || StorageService.getConfig();

    // 1. Collaborator account signature
    const collab = this.resolveCollaboratorForRole(role, preferredCollaboratorName);
    if (collab?.signatureUrl) {
      return collab.signatureUrl;
    }

    // 2. Registered Member signature if this collaborator / signatory already signed in the Member registry
    const linkedMember = this.findLinkedMemberForCollaborator(collab, preferredCollaboratorName || collab?.name);
    if (linkedMember?.signatureUrl) {
      return linkedMember.signatureUrl;
    }

    // 3. Role-level signature from ChurchConfig (cloud synced) or local storage
    const fromConfig = config.roleSignatures?.[role];
    if (fromConfig) return fromConfig;

    const fromLocal = this.getRoleSignaturesMap()[role];
    if (fromLocal) return fromLocal;

    // 4. Any collaborator for this role with a saved signature or member-linked signature
    try {
      const allRoleCollabs = ChurchTeamSync.getCollaborators().filter((c) => c.role === role);
      for (const c of allRoleCollabs) {
        if (c.signatureUrl) return c.signatureUrl;
        const memberMatch = this.findLinkedMemberForCollaborator(c);
        if (memberMatch?.signatureUrl) return memberMatch.signatureUrl;
      }
    } catch {
      // ignore
    }

    // 5. Document-specific slot fallback if provided
    if (docSlotKey) {
      const fromSlot = this.getDocumentSlotSignature(docSlotKey);
      if (fromSlot) return fromSlot;
    }

    // 6. Fallback to global church pastoral signature ONLY for pastoral roles (never for collaborator roles)
    if (PASTORAL_ROLES.includes(role) && config.signatureUrl) {
      return config.signatureUrl;
    }

    return undefined;
  },

  /**
   * Save a signature for a role AND update the collaborator account + vault + ChurchConfig.
   */
  saveRoleSignature(
    role: UserRole,
    dataUrl: string | undefined,
    options?: {
      collaboratorId?: string;
      collaboratorName?: string;
      config?: ChurchConfig;
      onUpdateConfig?: (cfg: ChurchConfig) => void;
      docSlotKey?: string;
    }
  ): void {
    // 1. Update local role signature map
    try {
      const map = this.getRoleSignaturesMap();
      if (dataUrl) {
        map[role] = dataUrl;
      } else {
        delete map[role];
      }
      localStorage.setItem(ROLE_SIGNATURES_STORAGE_KEY, JSON.stringify(map));
    } catch {
      // ignore
    }

    // 2. Update document slot if provided
    if (options?.docSlotKey) {
      this.setDocumentSlotSignature(options.docSlotKey, dataUrl);
    }

    // 3. Update matching CollaboratorAccount
    try {
      const collabs = ChurchTeamSync.getCollaborators();
      let target: CollaboratorAccount | undefined;
      if (options?.collaboratorId) {
        target = collabs.find((c) => c.id === options.collaboratorId);
      } else {
        target = this.resolveCollaboratorForRole(role, options?.collaboratorName) || undefined;
      }
      if (target) {
        ChurchTeamSync.updateCollaborator({
          ...target,
          signatureUrl: dataUrl,
          signatureUpdatedAt: dataUrl ? new Date().toISOString() : undefined,
        });
      }
    } catch {
      // ignore
    }

    // 4. Update ChurchConfig roleSignatures & optionally add to vault
    const baseCfg = options?.config || StorageService.getConfig();
    const nextRoleSignatures = { ...(baseCfg.roleSignatures || {}) };
    if (dataUrl) {
      nextRoleSignatures[role] = dataUrl;
    } else {
      delete nextRoleSignatures[role];
    }

    const updatedCfg: ChurchConfig = {
      ...baseCfg,
      roleSignatures: nextRoleSignatures,
    };
    StorageService.saveConfig(updatedCfg);
    if (options?.onUpdateConfig) {
      options.onUpdateConfig(updatedCfg);
    }

    if (dataUrl) {
      const roleTitle = ROLE_STAMP_DEFAULTS[role]?.mention || role;
      this.saveSignatureToVault(
        {
          label: options?.collaboratorName
            ? `${options.collaboratorName} (${roleTitle})`
            : `Signature — ${roleTitle}`,
          roleOrOwner: roleTitle,
          dataUrl,
        },
        options?.onUpdateConfig
      );
    }
  },

  /**
   * Resolve the effective digital stamp (custom collaborator stamp > role custom stamp > pastoral church stamp > auto-generated standard stamp).
   */
  resolveRoleStamp(
    role: UserRole,
    configOverride?: ChurchConfig,
    options?: {
      collaboratorId?: string;
      collaboratorName?: string;
      customMention?: string;
      forceStandard?: boolean;
    }
  ): string {
    const config = configOverride || StorageService.getConfig();
    const collabs = (() => {
      try {
        return ChurchTeamSync.getCollaborators();
      } catch {
        return [];
      }
    })();

    const collab = options?.collaboratorId
      ? collabs.find((c) => c.id === options.collaboratorId) || null
      : this.resolveCollaboratorForRole(role, options?.collaboratorName);

    if (!options?.forceStandard) {
      // 1. Collaborator custom uploaded stamp
      if (collab?.stampUrl) {
        return collab.stampUrl;
      }

      // 2. Role custom uploaded stamp (ChurchConfig > localStorage)
      const fromConfig = config.roleStamps?.[role];
      if (fromConfig) return fromConfig;

      const fromLocal = this.getRoleStampsMap()[role];
      if (fromLocal) return fromLocal;

      // 3. Global church seal only for pastoral roles if configured
      if (PASTORAL_ROLES.includes(role) && config.stampUrl) {
        return config.stampUrl;
      }
    }

    // 4. Programmatically generate crisp standard digital stamp for the role
    return generateStandardRoleStamp({
      role,
      config,
      customMention: options?.customMention || collab?.stampLabel,
      collaboratorName: options?.collaboratorName || collab?.name,
      shape: collab?.stampShape,
      colorHex: collab?.stampColor,
    });
  },

  /**
   * Save a custom stamp PNG (or clear to reset back to auto standard stamp).
   */
  saveRoleStamp(
    role: UserRole,
    dataUrl: string | undefined,
    options?: {
      collaboratorId?: string;
      stampLabel?: string;
      stampShape?: 'round' | 'rect';
      stampColor?: string;
      config?: ChurchConfig;
      onUpdateConfig?: (cfg: ChurchConfig) => void;
    }
  ): void {
    try {
      const map = this.getRoleStampsMap();
      if (dataUrl) {
        map[role] = dataUrl;
      } else {
        delete map[role];
      }
      localStorage.setItem(ROLE_STAMPS_STORAGE_KEY, JSON.stringify(map));
    } catch {
      // ignore
    }

    try {
      const collabs = ChurchTeamSync.getCollaborators();
      const target = options?.collaboratorId
        ? collabs.find((c) => c.id === options.collaboratorId)
        : this.resolveCollaboratorForRole(role);
      if (target) {
        ChurchTeamSync.updateCollaborator({
          ...target,
          stampUrl: dataUrl,
          stampLabel: options?.stampLabel !== undefined ? options.stampLabel : target.stampLabel,
          stampShape: options?.stampShape !== undefined ? options.stampShape : target.stampShape,
          stampColor: options?.stampColor !== undefined ? options.stampColor : target.stampColor,
        });
      }
    } catch {
      // ignore
    }

    const baseCfg = options?.config || StorageService.getConfig();
    const nextRoleStamps = { ...(baseCfg.roleStamps || {}) };
    if (dataUrl) {
      nextRoleStamps[role] = dataUrl;
    } else {
      delete nextRoleStamps[role];
    }

    const updatedCfg: ChurchConfig = {
      ...baseCfg,
      roleStamps: nextRoleStamps,
    };
    StorageService.saveConfig(updatedCfg);
    if (options?.onUpdateConfig) {
      options.onUpdateConfig(updatedCfg);
    }
  },

  getRoleStampMention(role: UserRole, collab?: CollaboratorAccount | null): string {
    return (collab?.stampLabel || ROLE_STAMP_DEFAULTS[role]?.mention || 'SERVICE OFFICIEL').toUpperCase();
  },

  /**
   * Retrieve all saved signatures conserved in the church vault + config + collaborators.
   */
  getSavedSignatures(configOverride?: ChurchConfig): SavedSignatureItem[] {
    const config = configOverride || StorageService.getConfig();
    const fromConfig = Array.isArray(config.savedSignatures) ? config.savedSignatures : [];

    let fromLocal: SavedSignatureItem[] = [];
    try {
      const raw = localStorage.getItem(VAULT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) fromLocal = parsed;
      }
    } catch {
      // ignore parse failure
    }

    // Merge uniquely by id / dataUrl
    const mergedMap = new Map<string, SavedSignatureItem>();
    for (const item of [...fromConfig, ...fromLocal]) {
      if (item && item.dataUrl) {
        mergedMap.set(item.id || item.dataUrl, item);
      }
    }

    // Include collaborator signatures so they are always pickable from vault
    try {
      const collabs = ChurchTeamSync.getCollaborators();
      for (const c of collabs) {
        if (c.signatureUrl) {
          const exists = Array.from(mergedMap.values()).some((s) => s.dataUrl === c.signatureUrl);
          if (!exists) {
            const roleLabel = ROLE_STAMP_DEFAULTS[c.role]?.mention || c.role;
            mergedMap.set(`collab-sig-${c.id}`, {
              id: `collab-sig-${c.id}`,
              label: `${c.name}`,
              roleOrOwner: roleLabel,
              dataUrl: c.signatureUrl,
              createdAt: c.signatureUpdatedAt || c.updatedAt || c.createdAt,
            });
          }
        }
      }
    } catch {
      // ignore
    }

    // Include primary church official signature if not already in list
    if (config.signatureUrl) {
      const exists = Array.from(mergedMap.values()).some((s) => s.dataUrl === config.signatureUrl);
      if (!exists) {
        mergedMap.set('official-primary', {
          id: 'official-primary',
          label: config.signatoryTitle || `${config.leadPastor || 'Pasteur Principal'} (Officiel)`,
          roleOrOwner: 'Signature Officielle Église',
          dataUrl: config.signatureUrl,
          createdAt: new Date().toISOString(),
        });
      }
    }

    return Array.from(mergedMap.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  /**
   * Save a signature into the persistent vault (both localStorage & ChurchConfig for cloud sync).
   */
  saveSignatureToVault(
    item: Omit<SavedSignatureItem, 'id' | 'createdAt'>,
    onUpdateConfig?: (cfg: ChurchConfig) => void
  ): SavedSignatureItem {
    const current = this.getSavedSignatures();
    const existingByData = current.find((s) => s.dataUrl === item.dataUrl);
    if (existingByData) {
      return existingByData;
    }

    const newItem: SavedSignatureItem = {
      id: `sig-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: item.label.trim() || 'Signature enregistrée',
      roleOrOwner: item.roleOrOwner?.trim() || 'Signataire',
      dataUrl: item.dataUrl,
      createdAt: new Date().toISOString(),
    };

    const nextList = [newItem, ...current.filter((s) => s.id !== 'official-primary' && !s.id.startsWith('collab-sig-'))].slice(0, 40);

    try {
      localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(nextList));
    } catch {
      // ignore quota error
    }

    const config = StorageService.getConfig();
    const updatedConfig: ChurchConfig = {
      ...config,
      savedSignatures: nextList,
    };
    StorageService.saveConfig(updatedConfig);
    if (onUpdateConfig) {
      onUpdateConfig(updatedConfig);
    }

    return newItem;
  },

  /**
   * Delete a saved signature from the persistent vault.
   */
  deleteSavedSignature(id: string, onUpdateConfig?: (cfg: ChurchConfig) => void): SavedSignatureItem[] {
    const current = this.getSavedSignatures().filter(
      (s) => s.id !== id && s.id !== 'official-primary' && !s.id.startsWith('collab-sig-')
    );
    try {
      localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(current));
    } catch {
      // ignore
    }

    const config = StorageService.getConfig();
    const updatedConfig: ChurchConfig = {
      ...config,
      savedSignatures: current,
    };
    StorageService.saveConfig(updatedConfig);
    if (onUpdateConfig) {
      onUpdateConfig(updatedConfig);
    }
    return current;
  },

  /**
   * Save/retrieve signature bound to a specific document key (e.g., weekly-report-treasurer, annual-tithing-treasurer).
   */
  getDocumentSlotSignature(slotKey: string): string | undefined {
    try {
      const raw = localStorage.getItem(DOC_SIGNATURES_STORAGE_KEY);
      if (!raw) return undefined;
      const map = JSON.parse(raw) as Record<string, string>;
      return map[slotKey];
    } catch {
      return undefined;
    }
  },

  setDocumentSlotSignature(slotKey: string, dataUrl: string | undefined): void {
    try {
      const raw = localStorage.getItem(DOC_SIGNATURES_STORAGE_KEY);
      const map: Record<string, string> = raw ? JSON.parse(raw) : {};
      if (dataUrl) {
        map[slotKey] = dataUrl;
      } else {
        delete map[slotKey];
      }
      localStorage.setItem(DOC_SIGNATURES_STORAGE_KEY, JSON.stringify(map));
    } catch {
      // ignore
    }
  },

  /**
   * Collect member signatures plus church vault signatures for quick selection.
   */
  getAvailableSignaturesForMember(member?: Member | null, configOverride?: ChurchConfig): SavedSignatureItem[] {
    const vault = this.getSavedSignatures(configOverride);
    const items: SavedSignatureItem[] = [];
    if (member?.signatureUrl) {
      items.push({
        id: `member-${member.id}`,
        label: `Signature de ${member.firstName} ${member.lastName}`,
        roleOrOwner: 'Signature du membre enregistrée',
        dataUrl: member.signatureUrl,
        createdAt: member.signatureUpdatedAt || new Date().toISOString(),
      });
    }
    for (const v of vault) {
      if (!items.some((i) => i.dataUrl === v.dataUrl)) {
        items.push(v);
      }
    }
    return items;
  },

  /**
   * Trim blank margin and export a compact transparent PNG from an HTML canvas.
   * Returns null if canvas has no drawn pixels.
   */
  exportTrimmedCanvasPng(canvas: HTMLCanvasElement): string | null {
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const { width, height } = canvas;
    const imgData = ctx.getImageData(0, 0, width, height);
    const data = imgData.data;

    let minX = width;
    let minY = height;
    let maxX = -1;
    let maxY = -1;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const alpha = data[(y * width + x) * 4 + 3];
        if (alpha > 8) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (maxX === -1 || maxY === -1) {
      return null;
    }

    const pad = 12;
    minX = Math.max(0, minX - pad);
    minY = Math.max(0, minY - pad);
    maxX = Math.min(width - 1, maxX + pad);
    maxY = Math.min(height - 1, maxY + pad);

    const cropW = maxX - minX + 1;
    const cropH = maxY - minY + 1;

    const maxOutW = 480;
    const maxOutH = 180;
    const ratio = Math.min(1, maxOutW / cropW, maxOutH / cropH);
    const outW = Math.max(1, Math.round(cropW * ratio));
    const outH = Math.max(1, Math.round(cropH * ratio));

    const outCanvas = document.createElement('canvas');
    outCanvas.width = outW;
    outCanvas.height = outH;
    const outCtx = outCanvas.getContext('2d');
    if (!outCtx) return null;

    outCtx.clearRect(0, 0, outW, outH);
    outCtx.drawImage(canvas, minX, minY, cropW, cropH, 0, 0, outW, outH);
    return outCanvas.toDataURL('image/png');
  },

  /**
   * Process an uploaded signature image file into a compact PNG Data URL.
   * Optionally knocks out near-white paper backgrounds for cleaner overlay on documents/cards.
   */
  processUploadedSignature(file: File, removeWhiteBackground = true): Promise<string> {
    return new Promise((resolve, reject) => {
      if (!file.type.startsWith('image/')) {
        reject(new Error('Veuillez sélectionner un fichier image valide (PNG, JPG, SVG).'));
        return;
      }
      if (file.size > 8 * 1024 * 1024) {
        reject(new Error('Image trop volumineuse (maximum 8 Mo).'));
        return;
      }

      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Erreur de lecture du fichier image.'));
      reader.onload = (ev) => {
        const result = ev.target?.result as string;
        if (!result) {
          reject(new Error('Fichier image vide.'));
          return;
        }
        if (file.type.includes('svg')) {
          resolve(result);
          return;
        }

        const img = new Image();
        img.onerror = () => reject(new Error('Format image non reconnu.'));
        img.onload = () => {
          const MAX_W = 520;
          const MAX_H = 240;
          let { width, height } = img;
          const scale = Math.min(1, MAX_W / width, MAX_H / height);
          width = Math.max(1, Math.round(width * scale));
          height = Math.max(1, Math.round(height * scale));

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(result);
            return;
          }

          ctx.clearRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);

          if (removeWhiteBackground) {
            const imgData = ctx.getImageData(0, 0, width, height);
            const pixels = imgData.data;
            for (let i = 0; i < pixels.length; i += 4) {
              const r = pixels[i];
              const g = pixels[i + 1];
              const b = pixels[i + 2];
              // Make bright near-white paper pixels transparent
              if (r > 225 && g > 225 && b > 225) {
                pixels[i + 3] = 0;
              }
            }
            ctx.putImageData(imgData, 0, 0);
          }

          resolve(canvas.toDataURL('image/png', 0.92));
        };
        img.src = result;
      };
      reader.readAsDataURL(file);
    });
  },
};
