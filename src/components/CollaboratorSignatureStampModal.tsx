import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  PenTool,
  Stamp,
  CheckCircle2,
  RotateCcw,
  Upload,
  Sparkles,
  AlertCircle,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { ChurchConfig, CollaboratorAccount, Member, UserRole } from '../types';
import { SignaturePadBox } from './SignaturePadBox';
import { SignatureService } from '../services/signatureService';
import { ChurchTeamSync } from '../services/churchTeamSyncService';
import { generateStandardRoleStamp, ROLE_STAMP_DEFAULTS } from '../services/stampGeneratorService';
import { ROLE_DEFINITIONS } from '../lib/permissions';

const ROLE_DOCUMENTS_SCOPE: Record<UserRole, string> = {
  tresorier: 'Reçus de dons/dîmes, section Trésorerie du Rapport Hebdo, Attestations annuelles de dîmes (bloc Trésorerie).',
  secretariat: 'Visa administratif des Fiches d’Inscription des membres (distinct de l’approbation du Pasteur).',
  gestionnaire_biens: 'Bons de sortie matériel et Fiches de prêt/location (section Gestion des Biens).',
  protocole: 'Comptage des effectifs sur les Rapports Hebdomadaires.',
  communication: 'Rapports de suivi des absents et visites.',
  pasteur: 'Diplômes, Relevés de notes, Certificats de baptême & dédicace, Cartes de membres, Certificats de dons et Approbation pastorale.',
  pasteur_annexe: 'Tous documents pastoraux, certificats, fiches, rapports et actes officiels sans restriction.',
  missionnaire: 'Tous documents pastoraux, fiches missionnaires, certificats, rapports et actes officiels sans restriction.',
  pasteur_region: 'Documents pastoraux et approbations régionales.',
  fondateur: 'Cartes pastorales/missionnaires et actes officiels de la vision.',
};

interface CollaboratorSignatureStampModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: ChurchConfig;
  onUpdateConfig?: (updated: ChurchConfig) => void;
  /** Target collaborator account (when editing a specific collaborator in Team Sync or active session) */
  collaborator?: CollaboratorAccount | null;
  /** Target role (fallback when editing role-level signature/stamp or current logged-in role) */
  role: UserRole;
  /** Optional signer display name when no collaborator object is passed */
  signerName?: string;
  onSaved?: (updatedCollab?: CollaboratorAccount) => void;
}

const INK_PALETTE = [
  { label: 'Bleu Encre', hex: '#1e3a8a' },
  { label: 'Bleu Royal', hex: '#1d4ed8' },
  { label: 'Bordeaux', hex: '#7f1d1d' },
  { label: 'Terre Cuite', hex: '#9a3412' },
  { label: 'Cyan Foncé', hex: '#0e7490' },
  { label: 'Pourpre', hex: '#581c87' },
  { label: 'Noir Encre', hex: '#0f172a' },
];

export const CollaboratorSignatureStampModal: React.FC<CollaboratorSignatureStampModalProps> = ({
  isOpen,
  onClose,
  config,
  onUpdateConfig,
  collaborator,
  role,
  signerName,
  onSaved,
}) => {
  const effectiveCollab = collaborator || SignatureService.resolveCollaboratorForRole(role, signerName);
  const effectiveRole = effectiveCollab?.role || role;
  const roleDefaults = ROLE_STAMP_DEFAULTS[effectiveRole] || ROLE_STAMP_DEFAULTS.secretariat;
  const roleDef = ROLE_DEFINITIONS[effectiveRole];

  const [signatureUrl, setSignatureUrl] = useState<string | undefined>(undefined);
  const [customStampUrl, setCustomStampUrl] = useState<string | undefined>(undefined);
  const [stampLabel, setStampLabel] = useState<string>(roleDefaults.mention);
  const [stampShape, setStampShape] = useState<'round' | 'rect'>(roleDefaults.shape);
  const [stampColor, setStampColor] = useState<string>(roleDefaults.colorHex);
  const [includeCollabNameOnStamp, setIncludeCollabNameOnStamp] = useState<boolean>(true);
  const [linkedMember, setLinkedMember] = useState<Member | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const stampFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const resolvedCollab = collaborator || SignatureService.resolveCollaboratorForRole(role, signerName);
    const resolvedRole = resolvedCollab?.role || role;
    const defaults = ROLE_STAMP_DEFAULTS[resolvedRole] || ROLE_STAMP_DEFAULTS.secretariat;
    const foundMember = SignatureService.findLinkedMemberForCollaborator(
      resolvedCollab,
      resolvedCollab?.name || signerName
    );
    setLinkedMember(foundMember);

    setSignatureUrl(
      resolvedCollab?.signatureUrl ||
        foundMember?.signatureUrl ||
        SignatureService.resolveRoleSignature(resolvedRole, config, resolvedCollab?.name || signerName)
    );
    setCustomStampUrl(resolvedCollab?.stampUrl || config.roleStamps?.[resolvedRole]);
    setStampLabel(resolvedCollab?.stampLabel || defaults.mention);
    setStampShape(resolvedCollab?.stampShape || defaults.shape);
    setStampColor(resolvedCollab?.stampColor || defaults.colorHex);
    setIncludeCollabNameOnStamp(true);
    setFeedback(null);
  }, [isOpen, collaborator, role, signerName, config]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const displayOwnerName = effectiveCollab?.name || signerName || roleDef?.title || 'Collaborateur';

  const generatedStandardStamp = generateStandardRoleStamp({
    role: effectiveRole,
    config,
    customMention: stampLabel || roleDefaults.mention,
    collaboratorName: includeCollabNameOnStamp ? displayOwnerName : undefined,
    shape: stampShape,
    colorHex: stampColor,
  });

  const activeStampPreview = customStampUrl || generatedStandardStamp;

  const handleUploadCustomStamp = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const processed = await SignatureService.processUploadedSignature(file, true);
      setCustomStampUrl(processed);
      setFeedback({ type: 'success', message: 'Tampon personnalisé importé avec succès !' });
    } catch (err: any) {
      setFeedback({ type: 'error', message: err?.message || 'Impossible de charger cette image de tampon.' });
    }
    e.target.value = '';
  };

  const handleResetToStandardStamp = () => {
    setCustomStampUrl(undefined);
    setStampLabel(roleDefaults.mention);
    setStampShape(roleDefaults.shape);
    setStampColor(roleDefaults.colorHex);
    setFeedback({ type: 'success', message: `Tampon standard « ${roleDefaults.mention} » régénéré.` });
  };

  const handleSaveAll = () => {
    // Save personal signature for role & collaborator
    SignatureService.saveRoleSignature(effectiveRole, signatureUrl, {
      collaboratorId: effectiveCollab?.id,
      collaboratorName: displayOwnerName,
      config,
      onUpdateConfig,
    });

    // Save stamp settings (if using standard generator, persist generated PNG in role/collab or keep metadata + PNG so it works everywhere even offline/cross-tab!)
    // Storing generated PNG or undefined: store customStampUrl if uploaded, else store standard PNG into roleStamps & collab.stampLabel/Shape/Color
    // Note: if customStampUrl is undefined, resolveRoleStamp automatically regenerates from collab metadata (stampLabel/Shape/Color), OR if stored, keeps exact visual!
    // Best approach: update collaborator metadata cleanly and clear custom stampUrl when standard is selected unless user customized label/shape/color
    const stampToPersist = customStampUrl || (stampLabel !== roleDefaults.mention || stampShape !== roleDefaults.shape || stampColor !== roleDefaults.colorHex ? generatedStandardStamp : undefined);

    SignatureService.saveRoleStamp(effectiveRole, stampToPersist, {
      collaboratorId: effectiveCollab?.id,
      stampLabel: stampLabel.trim() || roleDefaults.mention,
      stampShape,
      stampColor,
      config,
      onUpdateConfig,
    });

    // Also update collaborator explicitly if one exists to be 100% certain all fields match
    let updatedCollab: CollaboratorAccount | undefined;
    if (effectiveCollab) {
      updatedCollab = {
        ...effectiveCollab,
        memberId: effectiveCollab.memberId || linkedMember?.id,
        signatureUrl,
        signatureUpdatedAt: signatureUrl ? new Date().toISOString() : undefined,
        stampUrl: stampToPersist,
        stampLabel: stampLabel.trim() || roleDefaults.mention,
        stampShape,
        stampColor,
      };
      ChurchTeamSync.updateCollaborator(updatedCollab);
    }

    setFeedback({
      type: 'success',
      message: 'Signature et tampon numérique enregistrés ! Ils seront apposés automatiquement sur vos documents.',
    });

    if (onSaved) {
      onSaved(updatedCollab);
    }

    setTimeout(() => {
      onClose();
    }, 550);
  };

  return createPortal(
    <div
      onClick={onClose}
      className="fixed inset-0 z-[95] overflow-y-auto bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 animate-in fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-4xl max-h-[93vh] flex flex-col overflow-hidden my-auto"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white px-5 py-4 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center shrink-0">
              <Stamp className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm sm:text-base font-bold font-serif truncate">
                  Signature & Tampon Numérique — {displayOwnerName}
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-bold">
                  {roleDef?.title || effectiveRole}
                </span>
              </div>
              <p className="text-[11px] text-slate-300 truncate mt-0.5">
                Enregistrez votre signature manuscrite et votre cachet officiel (« {stampLabel || roleDefaults.mention} ») pour signature automatique sur vos documents.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 min-h-0 space-y-5">
          {feedback && (
            <div
              className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 border ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                  : 'bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          <div className="p-3 rounded-xl bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/70 text-xs text-indigo-950 dark:text-indigo-200 flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
            <div>
              <strong className="block">Documents concernés par votre signature ({roleDefaults.mention}) :</strong>
              <span className="text-[11px] text-indigo-800 dark:text-indigo-300">
                {ROLE_DOCUMENTS_SCOPE[effectiveRole] || ROLE_DOCUMENTS_SCOPE.secretariat}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* LEFT COLUMN: Signature Manuscrite / Numérique */}
            <div className="space-y-3 bg-slate-50 dark:bg-slate-950/50 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <PenTool className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span>1. Signature Personnelle</span>
                </h4>
                {signatureUrl ? (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold">
                    {linkedMember?.signatureUrl && signatureUrl === linkedMember.signatureUrl
                      ? 'Reprise du Registre Membre ✓'
                      : 'Enregistrée ✓'}
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 text-[10px] font-bold">
                    À signer
                  </span>
                )}
              </div>

              {linkedMember?.signatureUrl && (
                <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-[11px] text-emerald-900 dark:text-emerald-200 flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2">
                    <UserCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <strong>Signature membre déjà enregistrée :</strong> celle de{' '}
                      <span className="font-semibold">
                        {linkedMember.firstName} {linkedMember.lastName} ({linkedMember.matricule})
                      </span>{' '}
                      est reprise automatiquement — aucune nouvelle signature requise.
                    </div>
                  </div>
                  {signatureUrl !== linkedMember.signatureUrl && (
                    <button
                      type="button"
                      onClick={() => setSignatureUrl(linkedMember.signatureUrl)}
                      className="px-2 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[10px] shrink-0 cursor-pointer"
                    >
                      Réutiliser
                    </button>
                  )}
                </div>
              )}

              <SignaturePadBox
                value={signatureUrl}
                onChange={setSignatureUrl}
                config={config}
                onUpdateConfig={onUpdateConfig}
                ownerLabel={displayOwnerName}
                ownerRole={roleDef?.title || roleDefaults.mention}
                allowVaultSave={true}
                showVaultPicker={true}
                compact={false}
              />
            </div>

            {/* RIGHT COLUMN: Tampon Numérique Standard / Personnalisé */}
            <div className="space-y-4 bg-slate-50 dark:bg-slate-950/50 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Stamp className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <span>2. Tampon Numérique Officiel</span>
                </h4>
                <span className="px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300 text-[10px] font-bold flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  {customStampUrl ? 'Personnalisé' : 'Standard Auto'}
                </span>
              </div>

              {/* Stamp Preview Stage (Clean white paper background so ink stamp looks crisp in both light & dark mode) */}
              <div className="p-4 rounded-2xl bg-white border-2 border-dashed border-slate-300 flex flex-col items-center justify-center min-h-[168px] relative">
                {activeStampPreview && (
                  <img
                    src={activeStampPreview}
                    alt={`Tampon ${stampLabel}`}
                    className="max-h-36 max-w-full object-contain select-none"
                  />
                )}
                <span className="text-[10px] text-slate-500 mt-2 font-medium">
                  Aperçu haute définition transparent sur vos documents PDF & imprimés
                </span>
              </div>

              {/* Stamp Customization Controls */}
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Mention principale sur le tampon
                  </label>
                  <input
                    type="text"
                    value={stampLabel}
                    onChange={(e) => {
                      setStampLabel(e.target.value.toUpperCase());
                      if (customStampUrl) setCustomStampUrl(undefined);
                    }}
                    placeholder={roleDefaults.mention}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-bold uppercase tracking-wide focus:outline-hidden focus:ring-2 focus:ring-indigo-500/40"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Forme du cachet
                    </label>
                    <div className="flex rounded-xl overflow-hidden border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
                      <button
                        type="button"
                        onClick={() => {
                          setStampShape('round');
                          setCustomStampUrl(undefined);
                        }}
                        className={`flex-1 py-1.5 text-xs font-bold cursor-pointer transition-colors ${
                          stampShape === 'round' && !customStampUrl
                            ? 'bg-indigo-600 text-white'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        Rond (Sceau)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setStampShape('rect');
                          setCustomStampUrl(undefined);
                        }}
                        className={`flex-1 py-1.5 text-xs font-bold cursor-pointer transition-colors ${
                          stampShape === 'rect' && !customStampUrl
                            ? 'bg-indigo-600 text-white'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        Rectangle
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Couleur d'encre
                    </label>
                    <div className="flex items-center gap-1.5 flex-wrap pt-1">
                      {INK_PALETTE.map((c) => (
                        <button
                          key={c.hex}
                          type="button"
                          title={c.label}
                          onClick={() => {
                            setStampColor(c.hex);
                            setCustomStampUrl(undefined);
                          }}
                          className={`w-6 h-6 rounded-full border-2 transition-transform cursor-pointer ${
                            stampColor === c.hex && !customStampUrl
                              ? 'border-amber-400 scale-115 shadow-sm'
                              : 'border-white dark:border-slate-700'
                          }`}
                          style={{ backgroundColor: c.hex }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={includeCollabNameOnStamp}
                    onChange={(e) => {
                      setIncludeCollabNameOnStamp(e.target.checked);
                      if (customStampUrl) setCustomStampUrl(undefined);
                    }}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>Inscrire « {displayOwnerName} » sur le cachet standard</span>
                </label>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <input
                    ref={stampFileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleUploadCustomStamp}
                  />
                  <button
                    type="button"
                    onClick={() => stampFileInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:border-indigo-400 text-slate-700 dark:text-slate-200 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Importer mon tampon</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleResetToStandardStamp}
                    className="px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 text-indigo-800 dark:text-indigo-200 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Tampon Standard Auto</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Combined live document simulation strip */}
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                Aperçu sur vos documents officiels (Reçus, Attestations, Rapports, Bons)
              </span>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-end gap-4 pt-2 border-t border-slate-100">
              <div className="text-center sm:text-right text-xs text-slate-600">
                <p className="font-bold text-slate-900">{roleDef?.title || roleDefaults.mention}</p>
                <p className="text-[11px] text-slate-500">{displayOwnerName}</p>
              </div>
              <div className="relative flex items-center justify-center min-w-[220px] h-24 px-4">
                {activeStampPreview && (
                  <img
                    src={activeStampPreview}
                    alt="Tampon officiel"
                    className="h-24 w-auto object-contain opacity-90 -rotate-3 pointer-events-none select-none"
                  />
                )}
                {signatureUrl ? (
                  <img
                    src={signatureUrl}
                    alt="Signature"
                    className="absolute inset-0 m-auto max-h-16 max-w-[160px] object-contain pointer-events-none"
                  />
                ) : (
                  <span className="absolute bottom-1 text-[10px] text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                    (Signature manuscrite non encore enregistrée)
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-slate-50 dark:bg-slate-950/70 px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 text-xs font-semibold cursor-pointer"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={handleSaveAll}
            className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center gap-2 cursor-pointer shadow-md shadow-amber-500/20"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Enregistrer Signature & Tampon</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
