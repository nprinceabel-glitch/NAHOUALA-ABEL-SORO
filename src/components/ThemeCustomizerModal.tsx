import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Monitor,
  Moon,
  Palette,
  RotateCcw,
  Sparkles,
  Sun,
  User,
  X,
} from 'lucide-react';
import { CollaboratorAccount, UserRole } from '../types';
import { ROLE_DEFINITIONS, SecurityService } from '../lib/permissions';
import { ChurchTeamSync } from '../services/churchTeamSyncService';
import {
  AppTheme,
  FEATURE_THEME_SCOPES,
  FeatureThemeScope,
  THEME_PALETTES,
  ThemePaletteId,
  ThemeService,
  UserThemeProfile,
} from '../services/themeService';

interface ThemeCustomizerModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeRole: UserRole;
  activeFeature?: FeatureThemeScope;
}

interface TargetUserOption {
  userKey: string;
  label: string;
  sublabel: string;
  role: UserRole;
}

const PALETTE_SWATCH_CLASSES: Record<
  ThemePaletteId,
  { header: string; accent: string; canvas: string }
> = {
  royal_amber: { header: 'bg-slate-900', accent: 'bg-amber-500', canvas: 'bg-slate-100' },
  sanctuary_emerald: { header: 'bg-emerald-950', accent: 'bg-emerald-500', canvas: 'bg-emerald-50' },
  sacred_indigo: { header: 'bg-indigo-950', accent: 'bg-indigo-500', canvas: 'bg-indigo-50' },
  crimson_grace: { header: 'bg-rose-950', accent: 'bg-rose-600', canvas: 'bg-rose-50' },
  olive_peace: { header: 'bg-lime-950', accent: 'bg-lime-500', canvas: 'bg-lime-50' },
  ocean_mission: { header: 'bg-sky-950', accent: 'bg-sky-500', canvas: 'bg-sky-50' },
  plum_worship: { header: 'bg-purple-950', accent: 'bg-purple-500', canvas: 'bg-purple-50' },
  obsidian_gold: { header: 'bg-zinc-950', accent: 'bg-amber-400', canvas: 'bg-stone-100' },
};

export const ThemeCustomizerModal: React.FC<ThemeCustomizerModalProps> = ({
  isOpen,
  onClose,
  activeRole,
  activeFeature = 'dashboard' as FeatureThemeScope,
}) => {
  const activeCollab: CollaboratorAccount | null = ChurchTeamSync.getActiveCollaboratorSession();
  const currentUserKey = ThemeService.resolveUserKey(activeRole, activeCollab);
  const isPastor = SecurityService.isPastorRole(activeRole);

  const [selectedUserKey, setSelectedUserKey] = useState<string>(currentUserKey);
  const [profile, setProfile] = useState<UserThemeProfile>(() =>
    ThemeService.getUserThemeProfile(currentUserKey)
  );
  const [feedback, setFeedback] = useState<string | null>(null);

  const userOptions: TargetUserOption[] = React.useMemo(() => {
    const options: TargetUserOption[] = [
      {
        userKey: currentUserKey,
        label: ThemeService.resolveUserDisplayName(activeRole, activeCollab),
        sublabel: 'Votre session active',
        role: activeRole,
      },
    ];

    if (isPastor) {
      const roles = Object.values(ROLE_DEFINITIONS);
      roles.forEach((def) => {
        const key = `role:${def.role}`;
        if (!options.some((o) => o.userKey === key)) {
          options.push({
            userKey: key,
            label: def.title,
            sublabel: 'Profil par rôle',
            role: def.role,
          });
        }
      });

      const collabs = ChurchTeamSync.getCollaborators();
      collabs.forEach((c) => {
        const key = `collab:${c.id}`;
        if (!options.some((o) => o.userKey === key)) {
          const rTitle = ROLE_DEFINITIONS[c.role]?.title.split('/')[0].trim() || c.role;
          options.push({
            userKey: key,
            label: c.name,
            sublabel: `${rTitle}`,
            role: c.role,
          });
        }
      });
    }

    return options;
  }, [currentUserKey, activeRole, activeCollab, isPastor]);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedUserKey(currentUserKey);
    setProfile(ThemeService.getUserThemeProfile(currentUserKey));
    setFeedback(null);
  }, [isOpen, currentUserKey]);

  useEffect(() => {
    setProfile(ThemeService.getUserThemeProfile(selectedUserKey));
  }, [selectedUserKey]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const selectedOption =
    userOptions.find((o) => o.userKey === selectedUserKey) || userOptions[0];

  const notifySaved = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 2600);
  };

  const handleGlobalModeChange = (mode: AppTheme) => {
    const next: UserThemeProfile = { ...profile, globalMode: mode };
    setProfile(next);
    ThemeService.saveUserThemeProfile(selectedUserKey, next);
    notifySaved('Mode d’affichage mis à jour.');
  };

  const handleGlobalPaletteChange = (paletteId: ThemePaletteId) => {
    const paletteDef = THEME_PALETTES.find((p) => p.id === paletteId);
    const nextMode = paletteDef?.preferredMode ? paletteDef.preferredMode : profile.globalMode;
    const next: UserThemeProfile = {
      ...profile,
      globalPalette: paletteId,
      globalMode: nextMode,
    };
    setProfile(next);
    ThemeService.saveUserThemeProfile(selectedUserKey, next);
    notifySaved(`Thème « ${paletteDef?.name || paletteId} » appliqué.`);
  };

  const handleFeaturePaletteChange = (
    scope: FeatureThemeScope,
    palette: ThemePaletteId | 'inherit'
  ) => {
    const current = profile.features?.[scope] || {};
    ThemeService.setFeatureTheme(selectedUserKey, scope, {
      palette,
      mode: current.mode || 'inherit',
    });
    setProfile(ThemeService.getUserThemeProfile(selectedUserKey));
    notifySaved('Thème spécifique enregistré pour cette fonctionnalité.');
  };

  const handleFeatureModeChange = (scope: FeatureThemeScope, mode: AppTheme | 'inherit') => {
    const current = profile.features?.[scope] || {};
    ThemeService.setFeatureTheme(selectedUserKey, scope, {
      palette: current.palette || 'inherit',
      mode,
    });
    setProfile(ThemeService.getUserThemeProfile(selectedUserKey));
    notifySaved('Mode d’affichage de la fonctionnalité mis à jour.');
  };

  const handleResetUserThemes = () => {
    const reset = ThemeService.resetUserThemeProfile(selectedUserKey);
    setProfile(reset);
    notifySaved('Thèmes réinitialisés aux valeurs par défaut.');
  };

  const accessibleScopes = FEATURE_THEME_SCOPES.filter((scope) => {
    if (SecurityService.isPastorRole(selectedOption.role)) return true;
    if (scope.id === 'pastoral') {
      return Boolean(ROLE_DEFINITIONS[selectedOption.role]?.canManagePastoral);
    }
    return SecurityService.canAccessTab(selectedOption.role, scope.id);
  });

  const effectivePreview = ThemeService.resolveEffectiveTheme(selectedUserKey, activeFeature);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="theme-customizer-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
          onClick={onClose}
        >
          <motion.div
            key="theme-customizer-dialog"
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="ges-app-header px-5 py-4 text-white flex items-center justify-between border-b shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                  <Palette className="w-5 h-5 text-amber-300" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-bold truncate">
                    Personnalisation des Thèmes par Utilisateur & Fonctionnalité
                  </h2>
                  <p className="text-xs text-slate-300 truncate">
                    Choisissez un thème général et des ambiances spécifiques pour chaque module
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fermer"
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-6">
              {/* Target User Selector */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                    <User className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                      Utilisateur configuré : {selectedOption.label}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {selectedOption.sublabel} · Thème actif actuel :{' '}
                      <strong>{effectivePreview.paletteDef.name}</strong> (
                      {effectivePreview.isDark ? 'Sombre' : 'Clair'})
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {isPastor && userOptions.length > 1 && (
                    <select
                      aria-label="Choisir l'utilisateur à configurer"
                      value={selectedUserKey}
                      onChange={(e) => setSelectedUserKey(e.target.value)}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100 max-w-[240px]"
                    >
                      {userOptions.map((opt) => (
                        <option key={opt.userKey} value={opt.userKey}>
                          {opt.label} ({opt.sublabel})
                        </option>
                      ))}
                    </select>
                  )}

                  <button
                    type="button"
                    onClick={handleResetUserThemes}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1.5 cursor-pointer"
                    title="Réinitialiser tous les thèmes pour cet utilisateur"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Réinitialiser</span>
                  </button>
                </div>
              </div>

              {feedback && (
                <div className="px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-700/60 text-xs font-medium text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{feedback}</span>
                </div>
              )}

              {/* Section 1: Display Mode (Clair / Sombre / Auto) */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    1. Luminosité globale de l’utilisateur
                  </h3>
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  {[
                    { id: 'light' as AppTheme, label: 'Mode Clair', desc: 'Lumineux & épuré', icon: Sun },
                    { id: 'dark' as AppTheme, label: 'Mode Sombre', desc: 'Reposant le soir', icon: Moon },
                    { id: 'auto' as AppTheme, label: 'Automatique', desc: 'Suit l’appareil', icon: Monitor },
                  ].map((item) => {
                    const Icon = item.icon;
                    const active = profile.globalMode === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleGlobalModeChange(item.id)}
                        className={`p-3 rounded-xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                          active
                            ? 'ges-accent-soft border-amber-500 ring-1 ring-amber-500/40'
                            : 'bg-slate-50/70 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold truncate">{item.label}</div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {item.desc}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Section 2: Global Palette Selection */}
              <div className="space-y-2.5">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    2. Thème principal de l’utilisateur
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    S’applique à toute l’application sauf si une fonctionnalité possède son thème particulier ci-dessous.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {THEME_PALETTES.map((pal) => {
                    const isSelected = profile.globalPalette === pal.id;
                    return (
                      <button
                        key={pal.id}
                        type="button"
                        onClick={() => handleGlobalPaletteChange(pal.id)}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-2 ${
                          isSelected
                            ? 'border-slate-900 dark:border-amber-400 bg-slate-50 dark:bg-slate-800 ring-2 ring-amber-500/35'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`w-4 h-4 rounded-full border border-black/15 shrink-0 ${PALETTE_SWATCH_CLASSES[pal.id].header}`}
                            />
                            <span
                              className={`w-4 h-4 rounded-full border border-black/15 shrink-0 ${PALETTE_SWATCH_CLASSES[pal.id].accent}`}
                            />
                            <span
                              className={`w-4 h-4 rounded-full border border-black/15 shrink-0 ${PALETTE_SWATCH_CLASSES[pal.id].canvas}`}
                            />
                          </div>
                          {isSelected && <Check className="w-4 h-4 text-amber-500 shrink-0" />}
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                            {pal.name}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {pal.subtitle}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Section 3: Per-Feature Particular Themes */}
              <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      <span>3. Thèmes particuliers par fonctionnalité ({selectedOption.label})</span>
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Le thème bascule automatiquement dès que cet utilisateur ouvre la fonctionnalité correspondante.
                    </p>
                  </div>
                </div>

                <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  {accessibleScopes.map((scope) => {
                    const currentOverride = profile.features?.[scope.id];
                    const selectedPalette = currentOverride?.palette || 'inherit';
                    const selectedMode = currentOverride?.mode || 'inherit';
                    const effective = ThemeService.resolveEffectiveTheme(selectedUserKey, scope.id);
                    const isCurrentFeature = scope.id === activeFeature;

                    return (
                      <div
                        key={scope.id}
                        className={`p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          isCurrentFeature
                            ? 'bg-amber-50/60 dark:bg-amber-950/20'
                            : 'bg-white dark:bg-slate-900'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`w-3.5 h-3.5 rounded-full shrink-0 border border-black/15 ${PALETTE_SWATCH_CLASSES[effective.palette].accent}`}
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                              <span className="truncate">{scope.label}</span>
                              {isCurrentFeature && (
                                <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400">
                                  · Ouverte
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {scope.desc}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <select
                            aria-label={`Thème pour ${scope.label}`}
                            value={selectedPalette}
                            onChange={(e) =>
                              handleFeaturePaletteChange(
                                scope.id,
                                e.target.value as ThemePaletteId | 'inherit'
                              )
                            }
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100"
                          >
                            <option value="inherit">Thème global (hérité)</option>
                            {THEME_PALETTES.map((pal) => (
                              <option key={pal.id} value={pal.id}>
                                {pal.name}
                              </option>
                            ))}
                          </select>

                          <select
                            aria-label={`Luminosité pour ${scope.label}`}
                            value={selectedMode}
                            onChange={(e) =>
                              handleFeatureModeChange(
                                scope.id,
                                e.target.value as AppTheme | 'inherit'
                              )
                            }
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100"
                          >
                            <option value="inherit">Mode global</option>
                            <option value="light">Clair</option>
                            <option value="dark">Sombre</option>
                            <option value="auto">Auto</option>
                          </select>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="px-5 py-3 bg-slate-50 dark:bg-slate-950/70 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="ges-accent-btn px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
              >
                Terminer
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
