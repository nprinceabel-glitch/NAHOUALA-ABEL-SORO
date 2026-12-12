import { ChurchConfig, StudentEvaluationGrade } from '../types';

export const DEFAULT_CONTRIBUTION_TYPES: string[] = [
  'Dîme',
  'Offrande Ordinaire',
  'Don Spécial',
  'Projet de Construction',
  'Soutien Missionnaire',
  'Action Sociale',
  'Action de Grâce',
  'Offrande Prophétique',
  'Souscription Convention',
  'Semence de Foi',
];

export const DEFAULT_EXPENSE_CATEGORIES: string[] = [
  'Loyer & Charges du Temple',
  'Factures Électricité, Eau & Internet',
  'Sonorisation, Médias & Matériel',
  'Soutien Pastoral & Prédicateurs',
  'Action Sociale & Aides Fraternelles',
  'Événements, Séminaires & Conférences',
  'Transports, Carburant & Missions',
  'Entretien, Ménage & Fournitures',
  'Travaux, Construction & Aménagements',
  'Agapes, Réceptions & Collations',
  'Secrétariat, Papeterie & Impression',
  'Autre Dépense',
];

export const DEFAULT_PAYMENT_METHODS: string[] = [
  'Espèces',
  'Wave',
  'Orange Money',
  'MTN MoMo',
  'Moov Money',
  'Virement Bancaire',
  'Chèque',
  'Carte Bancaire',
  'Djamo',
  'TrésorPay',
  'Autre',
];

export const DEFAULT_DEPARTMENTS: string[] = [
  'Pastorale',
  'Intercession & Délivrance',
  'Louange & Adoration',
  'Protocole & Accueil',
  'Médias & Communication',
  'École du Dimanche (Enfants)',
  'Jeunesse (Impact)',
  'Département des Femmes',
  'Département des Hommes',
  'Action Sociale & Diaconat',
  'Évangélisation & Missions',
  'Suivi & Intégration',
];

export const DEFAULT_EVENT_CATEGORIES: string[] = [
  'Culte Dominical',
  'Prière & Délivrance',
  'Veillée de Prière',
  'Étude Biblique & Enseignement',
  'Réunion de Cellule',
  'Jeunesse (Impact)',
  'Département des Femmes',
  'Département des Hommes',
  'Séminaire & Conférence',
  'Baptême & Fête Chrétienne',
  'Autre Culte',
];

export const DEFAULT_TRAINING_CATEGORIES: string[] = [
  'Fondements de la Foi',
  'Délivrance & Guérison',
  'Discipulat',
  'Leadership & Ministère',
  'Ouvriers de l\'Église',
  'Théologie & Doctrine',
  'Évangélisation & Mission',
  'Vie Chrétienne & Sanctification',
];

export const DEFAULT_DOCUMENT_CATEGORIES: string[] = [
  'cours',
  'devoir',
  'support',
  'exercice',
  'examen',
  'fiche_pratique',
  'memoire',
];

export const DEFAULT_PRAYER_CATEGORIES: string[] = [
  'malades',
  'familles',
  'eglise',
  'nation',
  'jeunesse',
  'delivrance',
  'finances_travail',
  'evangelisation',
  'autre',
];

export function getAllContributionTypes(config?: ChurchConfig): string[] {
  const custom = config?.customContributionTypes || [];
  return Array.from(new Set([...DEFAULT_CONTRIBUTION_TYPES, ...custom]));
}

export function getAllExpenseCategories(config?: ChurchConfig): string[] {
  const custom = config?.customExpenseCategories || [];
  return Array.from(new Set([...DEFAULT_EXPENSE_CATEGORIES, ...custom]));
}

export function getAllPaymentMethods(config?: ChurchConfig): string[] {
  const custom = config?.customPaymentMethods || [];
  return Array.from(new Set([...DEFAULT_PAYMENT_METHODS, ...custom]));
}

export function getAllDepartments(config?: ChurchConfig): string[] {
  const custom = config?.customDepartments || [];
  return Array.from(new Set([...DEFAULT_DEPARTMENTS, ...custom]));
}

export function getAllEventCategories(config?: ChurchConfig): string[] {
  const custom = config?.customEventCategories || [];
  return Array.from(new Set([...DEFAULT_EVENT_CATEGORIES, ...custom]));
}

export function getAllTrainingCategories(config?: ChurchConfig): string[] {
  const custom = config?.customTrainingCategories || [];
  return Array.from(new Set([...DEFAULT_TRAINING_CATEGORIES, ...custom]));
}

export function getAllDocumentCategories(config?: ChurchConfig): string[] {
  const custom = config?.customDocumentCategories || [];
  return Array.from(new Set([...DEFAULT_DOCUMENT_CATEGORIES, ...custom]));
}

export function getAllPrayerCategories(config?: ChurchConfig): string[] {
  const custom = config?.customPrayerCategories || [];
  return Array.from(new Set([...DEFAULT_PRAYER_CATEGORIES, ...custom]));
}

/**
 * Calcul de la moyenne pondérée d'un apprenant ramenée sur 20
 */
export function computeStudentAverage(grades?: StudentEvaluationGrade[]): {
  average: number;
  totalPointsOn20: number;
  totalCoeff: number;
  count: number;
} {
  if (!grades || grades.length === 0) {
    return { average: 0, totalPointsOn20: 0, totalCoeff: 0, count: 0 };
  }

  let totalWeightedScore = 0;
  let totalCoeff = 0;

  for (const g of grades) {
    const coeff = g.coefficient > 0 ? g.coefficient : 1;
    const maxScore = g.maxScore > 0 ? g.maxScore : 20;
    // Normalize to 20
    const normalizedScore = (g.score / maxScore) * 20;
    totalWeightedScore += normalizedScore * coeff;
    totalCoeff += coeff;
  }

  const average = totalCoeff > 0 ? Math.round((totalWeightedScore / totalCoeff) * 100) / 100 : 0;
  return {
    average,
    totalPointsOn20: Math.round(totalWeightedScore * 100) / 100,
    totalCoeff,
    count: grades.length,
  };
}

/**
 * Attribution de la Mention selon la moyenne
 */
export function computeMentionFromAverage(average: number): string {
  if (average >= 17) return 'Très Bien (Félicitations du Jury)';
  if (average >= 15) return 'Très Bien';
  if (average >= 13) return 'Bien';
  if (average >= 11) return 'Assez Bien';
  if (average >= 10) return 'Passable';
  if (average > 0) return 'Ajourné / En cours de validation';
  return 'En cours d\'évaluation';
}
