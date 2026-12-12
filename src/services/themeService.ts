import { CollaboratorAccount, UserRole } from '../types';
import { ROLE_DEFINITIONS } from '../lib/permissions';

export type AppTheme = 'light' | 'dark' | 'auto';

export type ThemePaletteId =
  | 'royal_amber'
  | 'sanctuary_emerald'
  | 'sacred_indigo'
  | 'crimson_grace'
  | 'olive_peace'
  | 'ocean_mission'
  | 'plum_worship'
  | 'obsidian_gold';

export type FeatureThemeScope =
  | 'dashboard'
  | 'events'
  | 'members'
  | 'contributions'
  | 'financial_report'
  | 'assets'
  | 'trainings'
  | 'report'
  | 'pastoral';

export interface ThemePaletteDefinition {
  id: ThemePaletteId;
  name: string;
  subtitle: string;
  accentHex: string;
  headerHex: string;
  lightCanvasHex: string;
  darkCanvasHex: string;
  preferredMode?: AppTheme;
}

export interface UserFeatureThemeOverride {
  palette?: ThemePaletteId | 'inherit';
  mode?: AppTheme | 'inherit';
}

export interface UserThemeProfile {
  globalPalette: ThemePaletteId;
  globalMode: AppTheme;
  features: Partial<Record<FeatureThemeScope, UserFeatureThemeOverride>>;
  updatedAt?: string;
}

export const THEME_PALETTES: ThemePaletteDefinition[] = [
  {
    id: 'royal_amber',
    name: 'Or & Ardoise',
    subtitle: 'Classique solennel GES-E-PRO',
    accentHex: '#f59e0b',
    headerHex: '#0f172a',
    lightCanvasHex: '#f4f4f6',
    darkCanvasHex: '#020617',
  },
  {
    id: 'sanctuary_emerald',
    name: 'Émeraude Sanctuaire',
    subtitle: 'Croissance, vie & sérénité',
    accentHex: '#10b981',
    headerHex: '#062c22',
    lightCanvasHex: '#f0f7f4',
    darkCanvasHex: '#021611',
  },
  {
    id: 'sacred_indigo',
    name: 'Indigo Royal',
    subtitle: 'Sobriété institutionnelle',
    accentHex: '#6366f1',
    headerHex: '#131836',
    lightCanvasHex: '#f2f4fa',
    darkCanvasHex: '#070a1c',
  },
  {
    id: 'crimson_grace',
    name: 'Pourpre & Grâce',
    subtitle: 'Chaleur pastorale & autorité',
    accentHex: '#e11d48',
    headerHex: '#2b0d17',
    lightCanvasHex: '#faf3f5',
    darkCanvasHex: '#15060b',
  },
  {
    id: 'olive_peace',
    name: 'Olivier & Paix',
    subtitle: 'Tons minéraux et apaisants',
    accentHex: '#65a30d',
    headerHex: '#1d2716',
    lightCanvasHex: '#f4f6f0',
    darkCanvasHex: '#0c1209',
  },
  {
    id: 'ocean_mission',
    name: 'Océan Missionnaire',
    subtitle: 'Clarté & horizon d’évangélisation',
    accentHex: '#0284c7',
    headerHex: '#0b2239',
    lightCanvasHex: '#eff6fa',
    darkCanvasHex: '#04101c',
  },
  {
    id: 'plum_worship',
    name: 'Prune & Louange',
    subtitle: 'Élégance liturgique & recueillement',
    accentHex: '#9333ea',
    headerHex: '#221036',
    lightCanvasHex: '#f6f2fa',
    darkCanvasHex: '#0e0618',
  },
  {
    id: 'obsidian_gold',
    name: 'Nuit d’Or',
    subtitle: 'Contraste nocturne haute précision',
    accentHex: '#fbbf24',
    headerHex: '#09090b',
    lightCanvasHex: '#f5f5f4',
    darkCanvasHex: '#09090b',
    preferredMode: 'dark',
  },
];

export const FEATURE_THEME_SCOPES: Array<{
  id: FeatureThemeScope;
  label: string;
  desc: string;
}> = [
  { id: 'dashboard', label: 'Tableau de bord', desc: 'Accueil, KPI et graphiques généraux' },
  { id: 'events', label: 'Cultes & Événements', desc: 'Programme hebdomadaire, notes et annonces' },
  { id: 'members', label: 'Membres & Fidèles', desc: 'Annuaire, cartes et suivi pastoral' },
  { id: 'contributions', label: 'Trésorerie & Finances', desc: 'Dîmes, offrandes, dépenses et reçus' },
  { id: 'financial_report', label: 'Rapport Financier', desc: 'Bilans périodiques, graphiques et états officiels' },
  { id: 'assets', label: 'Biens & Patrimoine', desc: 'Inventaire matériel et immobilier' },
  { id: 'trainings', label: 'Écoles & Formations', desc: 'Programmes, modules et certifications' },
  { id: 'report', label: 'Rapport Hebdomadaire', desc: 'Synthèse cultuelle et effectifs' },
  { id: 'pastoral', label: 'Boîte Pastorale & Outils', desc: 'Visites, prières et fenêtres pastorales' },
];

const THEME_STORAGE_KEY = 'ges_app_theme_mode';
const PALETTE_STORAGE_KEY = 'ges_app_theme_palette';
const USER_THEMES_STORAGE_KEY = 'ges_user_feature_themes_v1';

let activeUserContextKey = 'role:pasteur';
let activeFeatureContextScope: FeatureThemeScope = 'dashboard';

function isValidPalette(val: unknown): val is ThemePaletteId {
  return THEME_PALETTES.some((p) => p.id === val);
}

function isValidMode(val: unknown): val is AppTheme {
  return val === 'light' || val === 'dark' || val === 'auto';
}

function getAllUserProfiles(): Record<string, UserThemeProfile> {
  try {
    const raw = localStorage.getItem(USER_THEMES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveAllUserProfiles(map: Record<string, UserThemeProfile>): void {
  try {
    localStorage.setItem(USER_THEMES_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

export const ThemeService = {
  resolveUserKey(activeRole?: UserRole, collaborator?: CollaboratorAccount | null): string {
    if (collaborator?.id) {
      return `collab:${collaborator.id}`;
    }
    return `role:${activeRole || 'pasteur'}`;
  },

  resolveUserDisplayName(activeRole?: UserRole, collaborator?: CollaboratorAccount | null): string {
    if (collaborator?.name) {
      const roleTitle = ROLE_DEFINITIONS[collaborator.role]?.title.split('/')[0].trim() || collaborator.role;
      return `${collaborator.name} (${roleTitle})`;
    }
    const role = activeRole || 'pasteur';
    return ROLE_DEFINITIONS[role]?.title.split('/')[0].trim() || 'Pasteur Principal';
  },

  getActiveContext(): { userKey: string; featureScope: FeatureThemeScope } {
    return {
      userKey: activeUserContextKey,
      featureScope: activeFeatureContextScope,
    };
  },

  getTheme(): AppTheme {
    const profile = this.getUserThemeProfile(activeUserContextKey);
    const feat = profile.features?.[activeFeatureContextScope];
    if (feat?.mode && feat.mode !== 'inherit' && isValidMode(feat.mode)) {
      return feat.mode;
    }
    if (isValidMode(profile.globalMode)) {
      return profile.globalMode;
    }
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (isValidMode(saved)) return saved;
    } catch {
      // Fallback
    }
    return 'light';
  },

  getPalette(): ThemePaletteId {
    const resolved = this.resolveEffectiveTheme(activeUserContextKey, activeFeatureContextScope);
    return resolved.palette;
  },

  getUserThemeProfile(userKey: string): UserThemeProfile {
    const all = getAllUserProfiles();
    const existing = all[userKey];
    let legacyMode: AppTheme = 'light';
    let legacyPalette: ThemePaletteId = 'royal_amber';
    try {
      const savedMode = localStorage.getItem(THEME_STORAGE_KEY);
      if (isValidMode(savedMode)) legacyMode = savedMode;
      const savedPalette = localStorage.getItem(PALETTE_STORAGE_KEY);
      if (isValidPalette(savedPalette)) legacyPalette = savedPalette;
    } catch {
      // ignore
    }

    if (!existing) {
      return {
        globalPalette: legacyPalette,
        globalMode: legacyMode,
        features: {},
      };
    }

    return {
      globalPalette: isValidPalette(existing.globalPalette) ? existing.globalPalette : legacyPalette,
      globalMode: isValidMode(existing.globalMode) ? existing.globalMode : legacyMode,
      features: existing.features && typeof existing.features === 'object' ? existing.features : {},
      updatedAt: existing.updatedAt,
    };
  },

  saveUserThemeProfile(userKey: string, profile: UserThemeProfile): void {
    const all = getAllUserProfiles();
    all[userKey] = {
      ...profile,
      updatedAt: new Date().toISOString(),
    };
    saveAllUserProfiles(all);

    if (userKey === activeUserContextKey) {
      try {
        localStorage.setItem(THEME_STORAGE_KEY, profile.globalMode);
        localStorage.setItem(PALETTE_STORAGE_KEY, profile.globalPalette);
      } catch {
        // ignore
      }
      this.applyContextualTheme(activeUserContextKey, activeFeatureContextScope);
    } else {
      window.dispatchEvent(
        new CustomEvent('ges-user-themes-updated', { detail: { userKey, profile: all[userKey] } })
      );
    }
  },

  resetUserThemeProfile(userKey: string): UserThemeProfile {
    const all = getAllUserProfiles();
    delete all[userKey];
    saveAllUserProfiles(all);
    const fallback: UserThemeProfile = {
      globalPalette: 'royal_amber',
      globalMode: 'light',
      features: {},
    };
    if (userKey === activeUserContextKey) {
      try {
        localStorage.setItem(THEME_STORAGE_KEY, 'light');
        localStorage.setItem(PALETTE_STORAGE_KEY, 'royal_amber');
      } catch {
        // ignore
      }
      this.applyContextualTheme(activeUserContextKey, activeFeatureContextScope);
    }
    return fallback;
  },

  resolveEffectiveTheme(
    userKey: string = activeUserContextKey,
    featureScope: FeatureThemeScope = activeFeatureContextScope
  ): {
    palette: ThemePaletteId;
    mode: AppTheme;
    isDark: boolean;
    isFeatureOverride: boolean;
    paletteDef: ThemePaletteDefinition;
  } {
    const profile = this.getUserThemeProfile(userKey);
    const featOverride = profile.features?.[featureScope];

    const hasPaletteOverride = Boolean(
      featOverride?.palette && featOverride.palette !== 'inherit' && isValidPalette(featOverride.palette)
    );
    const hasModeOverride = Boolean(
      featOverride?.mode && featOverride.mode !== 'inherit' && isValidMode(featOverride.mode)
    );

    const palette: ThemePaletteId = hasPaletteOverride
      ? (featOverride!.palette as ThemePaletteId)
      : profile.globalPalette;

    const mode: AppTheme = hasModeOverride
      ? (featOverride!.mode as AppTheme)
      : profile.globalMode;

    const isDark =
      mode === 'dark' ||
      (mode === 'auto' &&
        typeof window !== 'undefined' &&
        Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches));

    const paletteDef = THEME_PALETTES.find((p) => p.id === palette) || THEME_PALETTES[0];

    return {
      palette,
      mode,
      isDark,
      isFeatureOverride: hasPaletteOverride || hasModeOverride,
      paletteDef,
    };
  },

  setTheme(theme: AppTheme): void {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore
    }
    const profile = this.getUserThemeProfile(activeUserContextKey);
    const currentFeat = profile.features?.[activeFeatureContextScope];
    const updatedProfile: UserThemeProfile = {
      ...profile,
      globalMode: theme,
      features: {
        ...profile.features,
        ...(currentFeat && currentFeat.mode && currentFeat.mode !== 'inherit'
          ? {
              [activeFeatureContextScope]: {
                ...currentFeat,
                mode: theme,
              },
            }
          : {}),
      },
    };
    this.saveUserThemeProfile(activeUserContextKey, updatedProfile);
  },

  setGlobalPalette(palette: ThemePaletteId, userKey: string = activeUserContextKey): void {
    const profile = this.getUserThemeProfile(userKey);
    const paletteDef = THEME_PALETTES.find((p) => p.id === palette);
    const nextMode = paletteDef?.preferredMode ? paletteDef.preferredMode : profile.globalMode;
    this.saveUserThemeProfile(userKey, {
      ...profile,
      globalPalette: palette,
      globalMode: nextMode,
    });
  },

  setFeatureTheme(
    userKey: string,
    featureScope: FeatureThemeScope,
    override: UserFeatureThemeOverride
  ): void {
    const profile = this.getUserThemeProfile(userKey);
    const nextFeatures = { ...profile.features };
    const cleanPalette = override.palette && override.palette !== 'inherit' ? override.palette : undefined;
    const cleanMode = override.mode && override.mode !== 'inherit' ? override.mode : undefined;

    if (!cleanPalette && !cleanMode) {
      delete nextFeatures[featureScope];
    } else {
      nextFeatures[featureScope] = {
        palette: cleanPalette || 'inherit',
        mode: cleanMode || 'inherit',
      };
    }

    this.saveUserThemeProfile(userKey, {
      ...profile,
      features: nextFeatures,
    });
  },

  isDarkEffective(): boolean {
    return this.resolveEffectiveTheme(activeUserContextKey, activeFeatureContextScope).isDark;
  },

  applyTheme(theme?: AppTheme): void {
    if (theme) {
      this.applyDOMTheme(theme, this.getPalette());
      return;
    }
    this.applyContextualTheme(activeUserContextKey, activeFeatureContextScope);
  },

  applyContextualTheme(
    userKey: string = activeUserContextKey,
    featureScope: FeatureThemeScope = activeFeatureContextScope
  ): void {
    activeUserContextKey = userKey;
    activeFeatureContextScope = featureScope;
    const resolved = this.resolveEffectiveTheme(userKey, featureScope);
    this.applyDOMTheme(resolved.mode, resolved.palette);
    window.dispatchEvent(
      new CustomEvent('ges-theme-changed', {
        detail: {
          theme: resolved.mode,
          palette: resolved.palette,
          isDark: resolved.isDark,
          userKey,
          featureScope,
          isFeatureOverride: resolved.isFeatureOverride,
          paletteDef: resolved.paletteDef,
        },
      })
    );
  },

  applyDOMTheme(mode: AppTheme, palette: ThemePaletteId): void {
    if (typeof document === 'undefined') return;
    const isDark =
      mode === 'dark' ||
      (mode === 'auto' &&
        typeof window !== 'undefined' &&
        Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches));

    const root = document.documentElement;
    const body = document.body;
    root.setAttribute('data-palette', palette);
    if (body) body.setAttribute('data-palette', palette);

    if (isDark) {
      root.classList.add('dark');
      if (body) body.classList.add('dark');
      root.setAttribute('data-theme', 'dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      if (body) body.classList.remove('dark');
      root.setAttribute('data-theme', 'light');
      root.style.colorScheme = 'light';
    }
  },

  toggleTheme(): AppTheme {
    const isCurrentlyDark = this.isDarkEffective();
    const next: AppTheme = isCurrentlyDark ? 'light' : 'dark';
    this.setTheme(next);
    return next;
  },

  init(): void {
    this.applyContextualTheme(activeUserContextKey, activeFeatureContextScope);

    if (typeof window !== 'undefined' && window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
        const resolved = this.resolveEffectiveTheme(activeUserContextKey, activeFeatureContextScope);
        if (resolved.mode === 'auto') {
          this.applyContextualTheme(activeUserContextKey, activeFeatureContextScope);
        }
      });
    }
  },
};
