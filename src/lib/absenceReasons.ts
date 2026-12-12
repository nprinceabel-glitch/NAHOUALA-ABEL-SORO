import { AbsenceReasonCode, AbsenceVisitDecision, VisitLocationType, VisitType } from '../types';

export interface AbsenceReasonDefinition {
  code: AbsenceReasonCode;
  label: string;
  shortLabel: string;
  description: string;
  urgency: 'haute' | 'moyenne' | 'basse';
  defaultDecision: AbsenceVisitDecision;
  decisionSummary: string;
  suggestedVisitType: VisitType;
  suggestedLocationType: VisitLocationType;
  badgeClass: string;
  cardClass: string;
}

export const ABSENCE_REASONS: AbsenceReasonDefinition[] = [
  {
    code: 'malade',
    label: 'Malade / Problème de santé',
    shortLabel: 'Malade',
    description: 'Le membre est souffrant ou convalescent à domicile.',
    urgency: 'haute',
    defaultDecision: 'visite_recommandee',
    decisionSummary: 'Visite pastorale recommandée (prière pour la guérison & réconfort).',
    suggestedVisitType: 'maladie',
    suggestedLocationType: 'domicile',
    badgeClass: 'bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-950/70 dark:text-rose-200 dark:border-rose-700',
    cardClass: 'border-rose-300 bg-rose-50/70 dark:bg-rose-950/40 dark:border-rose-700',
  },
  {
    code: 'hospitalisation',
    label: 'Hospitalisation / Soins médicaux',
    shortLabel: 'Hospitalisé(e)',
    description: 'Le membre est interné en clinique ou à l\'hôpital.',
    urgency: 'haute',
    defaultDecision: 'visite_urgente',
    decisionSummary: 'Visite urgente à l\'hôpital + soutien fraternel.',
    suggestedVisitType: 'maladie',
    suggestedLocationType: 'hopital',
    badgeClass: 'bg-red-100 text-red-900 border-red-400 dark:bg-red-950/80 dark:text-red-200 dark:border-red-700',
    cardClass: 'border-red-400 bg-red-50/80 dark:bg-red-950/50 dark:border-red-700',
  },
  {
    code: 'deuil',
    label: 'En deuil / Décès dans la famille',
    shortLabel: 'En deuil',
    description: 'Épreuve de deuil nécessitant consolation et présence de l\'église.',
    urgency: 'haute',
    defaultDecision: 'visite_urgente',
    decisionSummary: 'Visite urgente de consolation pastorale & accompagnement.',
    suggestedVisitType: 'deuil',
    suggestedLocationType: 'domicile',
    badgeClass: 'bg-purple-100 text-purple-900 border-purple-300 dark:bg-purple-950/70 dark:text-purple-200 dark:border-purple-700',
    cardClass: 'border-purple-300 bg-purple-50/70 dark:bg-purple-950/40 dark:border-purple-700',
  },
  {
    code: 'voyage',
    label: 'En voyage / Déplacement',
    shortLabel: 'Voyage',
    description: 'Membre en déplacement professionnel, familial ou missionnaire.',
    urgency: 'basse',
    defaultDecision: 'reportee_retour',
    decisionSummary: 'Pas de visite immédiate — Message WhatsApp & suivi après le retour.',
    suggestedVisitType: 'encouragement',
    suggestedLocationType: 'telephone',
    badgeClass: 'bg-sky-100 text-sky-900 border-sky-300 dark:bg-sky-950/70 dark:text-sky-200 dark:border-sky-700',
    cardClass: 'border-sky-300 bg-sky-50/70 dark:bg-sky-950/40 dark:border-sky-700',
  },
  {
    code: 'occupation_pro',
    label: 'Occupation professionnelle / Travail',
    shortLabel: 'Occupation (Travail)',
    description: 'Astreinte, garde, mission ou horaire de travail ce jour-là.',
    urgency: 'basse',
    defaultDecision: 'appel_suffisant',
    decisionSummary: 'Appel d\'encouragement ou message WhatsApp suffisant (pas de visite urgente).',
    suggestedVisitType: 'encouragement',
    suggestedLocationType: 'telephone',
    badgeClass: 'bg-slate-200 text-slate-900 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-600',
    cardClass: 'border-slate-300 bg-slate-100/70 dark:bg-slate-800/70 dark:border-slate-600',
  },
  {
    code: 'occupation_famille',
    label: 'Occupation familiale / Impératif',
    shortLabel: 'Impératif familial',
    description: 'Cérémonie familiale, garde d\'enfant ou contrainte ponctuelle au foyer.',
    urgency: 'basse',
    defaultDecision: 'appel_suffisant',
    decisionSummary: 'Appel court de courtoisie & prière — visite facultative.',
    suggestedVisitType: 'encouragement',
    suggestedLocationType: 'telephone',
    badgeClass: 'bg-indigo-100 text-indigo-900 border-indigo-300 dark:bg-indigo-950/70 dark:text-indigo-200 dark:border-indigo-700',
    cardClass: 'border-indigo-300 bg-indigo-50/70 dark:bg-indigo-950/40 dark:border-indigo-700',
  },
  {
    code: 'maternite',
    label: 'Maternité / Naissance d\'un enfant',
    shortLabel: 'Maternité / Naissance',
    description: 'Accouchement récent ou repos post-natal nécessitant visite de joie.',
    urgency: 'moyenne',
    defaultDecision: 'visite_recommandee',
    decisionSummary: 'Visite de félicitations, prière de bénédiction & préparation présentation.',
    suggestedVisitType: 'encouragement',
    suggestedLocationType: 'domicile',
    badgeClass: 'bg-pink-100 text-pink-900 border-pink-300 dark:bg-pink-950/70 dark:text-pink-200 dark:border-pink-700',
    cardClass: 'border-pink-300 bg-pink-50/70 dark:bg-pink-950/40 dark:border-pink-700',
  },
  {
    code: 'etudes_examen',
    label: 'Études / Examen / Concours',
    shortLabel: 'Études / Examen',
    description: 'Révisions, examen universitaire ou formation scolaire.',
    urgency: 'basse',
    defaultDecision: 'appel_suffisant',
    decisionSummary: 'Message de soutien et prière de réussite — pas de visite physique.',
    suggestedVisitType: 'priere',
    suggestedLocationType: 'telephone',
    badgeClass: 'bg-teal-100 text-teal-900 border-teal-300 dark:bg-teal-950/70 dark:text-teal-200 dark:border-teal-700',
    cardClass: 'border-teal-300 bg-teal-50/70 dark:bg-teal-950/40 dark:border-teal-700',
  },
  {
    code: 'transport_finances',
    label: 'Difficulté de transport / Financière',
    shortLabel: 'Transport / Financière',
    description: 'Obstacle logistique ou financier empêchant le déplacement au culte.',
    urgency: 'moyenne',
    defaultDecision: 'action_sociale',
    decisionSummary: 'Relayer à l\'Action Sociale / Cellule (covoiturage ou aide fraternelle).',
    suggestedVisitType: 'encouragement',
    suggestedLocationType: 'domicile',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/70 dark:text-amber-200 dark:border-amber-700',
    cardClass: 'border-amber-300 bg-amber-50/70 dark:bg-amber-950/40 dark:border-amber-700',
  },
  {
    code: 'fatigue_decouragement',
    label: 'Découragement / Fatigue spirituelle',
    shortLabel: 'Découragement',
    description: 'Baisse de ferveur, épreuve morale ou besoin d\'encouragement.',
    urgency: 'haute',
    defaultDecision: 'visite_recommandee',
    decisionSummary: 'Visite pastorale bienveillante recommandée (écoute & relèvement).',
    suggestedVisitType: 'priere',
    suggestedLocationType: 'domicile',
    badgeClass: 'bg-orange-100 text-orange-900 border-orange-300 dark:bg-orange-950/70 dark:text-orange-200 dark:border-orange-700',
    cardClass: 'border-orange-300 bg-orange-50/70 dark:bg-orange-950/40 dark:border-orange-700',
  },
  {
    code: 'conflit_malentendu',
    label: 'Malentendu / Conflit fraternel',
    shortLabel: 'Malentendu',
    description: 'Situation relationnelle nécessitant tact, écoute et médiation.',
    urgency: 'haute',
    defaultDecision: 'visite_urgente',
    decisionSummary: 'Visite discrète & médiation du Pasteur ou Responsable de cellule.',
    suggestedVisitType: 'regularisation',
    suggestedLocationType: 'domicile',
    badgeClass: 'bg-fuchsia-100 text-fuchsia-900 border-fuchsia-300 dark:bg-fuchsia-950/70 dark:text-fuchsia-200 dark:border-fuchsia-700',
    cardClass: 'border-fuchsia-300 bg-fuchsia-50/70 dark:bg-fuchsia-950/40 dark:border-fuchsia-700',
  },
  {
    code: 'injoignable',
    label: 'Injoignable / Sans nouvelles',
    shortLabel: 'Injoignable',
    description: 'Le service communication n\'a pas encore pu joindre le membre.',
    urgency: 'moyenne',
    defaultDecision: 'visite_recommandee',
    decisionSummary: 'Relancer par appel puis programmer une visite de prise de nouvelles.',
    suggestedVisitType: 'encouragement',
    suggestedLocationType: 'domicile',
    badgeClass: 'bg-yellow-100 text-yellow-900 border-yellow-300 dark:bg-yellow-950/70 dark:text-yellow-200 dark:border-yellow-700',
    cardClass: 'border-yellow-300 bg-yellow-50/70 dark:bg-yellow-950/40 dark:border-yellow-700',
  },
  {
    code: 'autre',
    label: 'Autre motif (à préciser)',
    shortLabel: 'Autre motif',
    description: 'Précision libre renseignée par le Service Communication.',
    urgency: 'moyenne',
    defaultDecision: 'a_decider',
    decisionSummary: 'À apprécier selon la précision fournie par le Service Communication.',
    suggestedVisitType: 'autre',
    suggestedLocationType: 'domicile',
    badgeClass: 'bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-600',
    cardClass: 'border-slate-300 bg-slate-50 dark:bg-slate-800/60 dark:border-slate-700',
  },
];

export const ABSENCE_REASON_MAP: Record<AbsenceReasonCode, AbsenceReasonDefinition> = ABSENCE_REASONS.reduce(
  (acc, item) => {
    acc[item.code] = item;
    return acc;
  },
  {} as Record<AbsenceReasonCode, AbsenceReasonDefinition>
);

export interface VisitDecisionDefinition {
  code: AbsenceVisitDecision;
  label: string;
  shortLabel: string;
  badgeClass: string;
  needsPhysicalVisit: boolean;
}

export const VISIT_DECISIONS: VisitDecisionDefinition[] = [
  {
    code: 'visite_urgente',
    label: 'Visite urgente requise (Hôpital / Deuil / Crise)',
    shortLabel: 'Visite urgente',
    badgeClass: 'bg-rose-600 text-white border-rose-700',
    needsPhysicalVisit: true,
  },
  {
    code: 'visite_recommandee',
    label: 'Visite pastorale recommandée (Domicile)',
    shortLabel: 'Visite recommandée',
    badgeClass: 'bg-amber-500 text-slate-950 border-amber-600',
    needsPhysicalVisit: true,
  },
  {
    code: 'action_sociale',
    label: 'Action sociale / Soutien Diaconat & Cellule',
    shortLabel: 'Soutien social & visite',
    badgeClass: 'bg-purple-600 text-white border-purple-700',
    needsPhysicalVisit: true,
  },
  {
    code: 'appel_suffisant',
    label: 'Appel ou WhatsApp suffisant (Pas de visite)',
    shortLabel: 'Appel / WhatsApp suffit',
    badgeClass: 'bg-blue-600 text-white border-blue-700',
    needsPhysicalVisit: false,
  },
  {
    code: 'reportee_retour',
    label: 'Reporter après retour (En voyage)',
    shortLabel: 'Attendre retour',
    badgeClass: 'bg-sky-600 text-white border-sky-700',
    needsPhysicalVisit: false,
  },
  {
    code: 'non_requise',
    label: 'Aucune visite nécessaire (Situation résolue)',
    shortLabel: 'Visite non requise',
    badgeClass: 'bg-emerald-600 text-white border-emerald-700',
    needsPhysicalVisit: false,
  },
  {
    code: 'a_decider',
    label: 'Décision en attente d\'examen',
    shortLabel: 'À décider',
    badgeClass: 'bg-slate-600 text-white border-slate-700',
    needsPhysicalVisit: false,
  },
];

export const VISIT_DECISION_MAP: Record<AbsenceVisitDecision, VisitDecisionDefinition> = VISIT_DECISIONS.reduce(
  (acc, item) => {
    acc[item.code] = item;
    return acc;
  },
  {} as Record<AbsenceVisitDecision, VisitDecisionDefinition>
);

export function getAbsenceReasonDef(code?: AbsenceReasonCode): AbsenceReasonDefinition | null {
  if (!code) return null;
  return ABSENCE_REASON_MAP[code] || null;
}

export function getVisitDecisionDef(decision?: AbsenceVisitDecision): VisitDecisionDefinition {
  if (!decision) return VISIT_DECISION_MAP.a_decider;
  return VISIT_DECISION_MAP[decision] || VISIT_DECISION_MAP.a_decider;
}
