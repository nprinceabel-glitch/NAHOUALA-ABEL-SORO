export type MemberStatus = 'actif' | 'nouveau' | 'visiteur' | 'ancien' | 'inactif';

export type Department =
  | 'Pastorale'
  | 'Intercession & Délivrance'
  | 'Louange & Adoration'
  | 'Protocole & Accueil'
  | 'Médias & Communication'
  | 'École du Dimanche (Enfants)'
  | 'Jeunesse (Impact)'
  | 'Département des Femmes'
  | 'Département des Hommes'
  | 'Action Sociale & Diaconat';

export type AgeGroupId =
  | 'enfant'
  | 'adolescent'
  | 'jeune'
  | 'adulte'
  | 'personne_agee'
  | 'non_renseigne';

export interface Member {
  id: string;
  matricule: string; // e.g. GES-2024-001
  churchId?: string; // ID de l'église / antenne de rattachement
  firstName: string;
  lastName: string;
  gender: 'M' | 'F';
  phone: string;
  email: string;
  address: string;
  neighborhood?: string; // Quartier ou zone d'habitation (ex: Riviera, Angré, Yopougon...)
  city: string;
  profession?: string;
  birthDate?: string;
  ageCategory?: AgeGroupId; // Mention manuelle éventuelle si date de naissance inconnue
  birthPlace?: string; // Lieu de naissance (ex: Abidjan, Bouaké, Paris, Dakar...)
  nationality?: string; // Nationalité (ex: Ivoirienne, Sénégalaise, Française...)
  joinDate: string;
  status: MemberStatus;
  department: Department;
  cellGroup: string; // e.g. "Cellule Grâce - Cocody", "Cellule Victoire - Yopougon"
  isBaptized: boolean;
  baptismDate?: string;
  baptismLocation?: string;
  baptismOfficiant?: string; // Nom du pasteur / ministre qui a administré le baptême du membre
  maritalStatus: 'Célibataire' | 'Marié(e)' | 'Veuf/Veuve' | 'Autre';
  emergencyContact?: string;
  prayerRequests?: string;
  pastoralNotes?: string;
  avatarBg?: string;
  photoUrl?: string;

  // Informations supplémentaires pour les membres venant d'autres églises
  isFromAnotherChurch?: boolean; // Indicateur si le membre vient d'une autre communauté
  originChurchName?: string; // Nom de la communauté d'origine
  originCity?: string; // Ville d'origine
  departureReason?: string; // Motif de départ
  originContactPerson?: string; // Nom, prénom et contact de la communauté d'origine (pasteur ou référant)
  stayDuration?: string; // Temps de séjour

  // Pièce d'identité et justificatif officiel (CNI, Permis, Passeport, CMU, Autre)
  idDocumentType?: 'CNI' | 'Permis de conduire' | 'Passeport' | 'Carte CMU' | 'Autre';
  idDocumentTypeOther?: string; // Précision si 'Autre'
  idDocumentNumber?: string; // Numéro de la pièce d'identité
  idDocumentRectoUrl?: string; // Image recto en Data URL (Base64)
  idDocumentVersoUrl?: string; // Image verso en Data URL (Base64)

  // Signature manuscrite / numérique du membre conservée pour cartes & documents officiels
  signatureUrl?: string;
  signatureUpdatedAt?: string;
}

export type AccountLicenseMode = 'trial' | 'perpetual' | 'revoked';

export type AccountLicenseType = 'full_lifetime' | 'vip_free' | 'partner_church' | 'trial_extension';

export type DeviceInstallMode = 'pwa_standalone' | 'web_browser';

export interface AppLicenseInfo {
  accountId?: string;
  deviceId?: string;
  trialStartDate: string; // ISO date string of initial app setup
  trialDurationDays: number; // 90 days (3 months) or custom admin-assigned trial duration
  isLifetimePurchased: boolean; // true if perpetual license active
  licenseType?: AccountLicenseType;
  purchaseDate?: string;
  purchaseMethod?: string; // 'Carte Bancaire' | 'Wave' | 'Orange Money' | 'MTN MoMo' | 'Moov Money' | 'PayPal' | 'Virement' | 'Clé d\'Activation'
  licenseKey?: string;
  expiresAt?: string; // Optional ISO expiration date when assigned as temporary/fixed-term license
  transactionRef?: string;
  amountPaid?: number; // 35
  currency?: string; // 'EUR' or 'FCFA'
  isRevoked?: boolean;
  revokedAt?: string;
  revokedReason?: string;
  isCreatorMaster?: boolean;
}

export interface AppAccountRecord {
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
  licenseMode: AccountLicenseMode;
  licenseType?: AccountLicenseType;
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

export interface InstalledDeviceRecord {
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
  installMode: DeviceInstallMode;
  screenResolution: string;
  userAgent: string;
  appVersion: string;
  licenseMode: AccountLicenseMode;
  licenseType?: AccountLicenseType;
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
  isOnline?: boolean;
  isCreatorMaster?: boolean;
}


export type DefaultContributionType =
  | 'Dîme'
  | 'Offrande Ordinaire'
  | 'Don Spécial'
  | 'Projet de Construction'
  | 'Soutien Missionnaire'
  | 'Action Sociale';

export type ContributionType = DefaultContributionType | string;

export type DefaultPaymentMethod =
  | 'Wave'
  | 'Orange Money'
  | 'MTN MoMo'
  | 'Moov Money'
  | 'Espèces'
  | 'Virement Bancaire'
  | 'Chèque'
  | 'Carte Bancaire'
  | 'Autre';

export type PaymentMethod = DefaultPaymentMethod | string;

export interface MobileMoneyAccount {
  id: string;
  provider: 'Orange Money' | 'MTN MoMo' | 'Wave' | 'Moov Money' | 'Autre' | string;
  phoneOrCode: string; // e.g. "+225 07 00 12 34 56" or "Code Marchand 12345"
  accountHolder: string; // e.g. "MIDF Mission Centrale - Trésorerie"
  isActive: boolean;
  notes?: string;
}

export interface Contribution {
  id: string;
  receiptNumber: string; // e.g. REC-2024-089
  memberId?: string; // Optional if donor is anonymous/visitor
  donorName: string;
  amount: number;
  currency: string;
  type: ContributionType;
  paymentMethod: PaymentMethod;
  paymentAccount?: string; // e.g. "Orange Money (+225 07 00 12 34 56)"
  transactionRef?: string; // Reference of mobile money transfer / receipt / check
  date: string;
  serviceOrCulte: 'Culte Dominical' | 'Prière & Délivrance' | 'Veillée' | 'Réunion de Semaine' | 'Autre' | string;
  notes?: string;
  status: 'validé' | 'en_attente';
  recordedBy: string;
  paymentStatus?: 'solde' | 'partiel'; // Mention "soldé" ou "partiel"
  targetAmount?: number; // Montant total souscrit / attendu (ex: 50 000 FCFA)
  remainingAmount?: number; // Solde restant dû en cas de paiement partiel
}

export type DefaultExpenseCategory =
  | 'Loyer & Charges du Temple'
  | 'Factures Électricité, Eau & Internet'
  | 'Sonorisation, Médias & Matériel'
  | 'Soutien Pastoral & Prédicateurs'
  | 'Action Sociale & Aides Fraternelles'
  | 'Événements, Séminaires & Conférences'
  | 'Transports, Carburant & Missions'
  | 'Entretien, Ménage & Fournitures'
  | 'Travaux, Construction & Aménagements'
  | 'Autre Dépense';

export type ExpenseCategory = DefaultExpenseCategory | string;

export interface ChurchExpense {
  id: string;
  expenseNumber: string; // e.g. DEP-2024-012
  title: string; // Motif de la dépense
  category: ExpenseCategory;
  amount: number;
  currency: string;
  date: string; // YYYY-MM-DD
  paymentMethod: PaymentMethod;
  paymentAccount?: string;
  beneficiary?: string; // Bénéficiaire / Fournisseur (ex: CIE, Bailleur, Frère Kouassi)
  receiptRef?: string; // N° Facture / Pièce justificative / Bon de caisse
  serviceOrOccasion?: string; // Occasion ou culte lié
  recordedBy: string; // Enregistré par
  approvedBy?: string; // Validé par
  status: 'payé' | 'en_attente';
  notes?: string;
}

export interface PastoralCareAttachment {
  name: string;
  type: 'pdf' | 'doc' | 'docx' | 'autre';
  dataUrl?: string; // Base64 data url or blob url
  size?: number; // bytes
}

export interface PastoralCareRecord {
  id: string;
  memberId: string;
  memberName: string;
  matricule?: string;
  date: string; // YYYY-MM-DD
  counselorName: string; // Ex: Pasteur Kouassi Emmanuel
  sessionType: 'Cure d\'âme' | 'Délivrance' | 'Conseil Conjugal' | 'Orientation Spirituelle' | 'Guérison Intérieure' | 'Autre' | string;
  spiritualIssues?: string; // Motifs, antécédents, obstacles spirituels
  interviewNotes?: string; // Compte-rendu confidentiel de l'entretien
  scripturesGiven?: string; // Passages bibliques prescrits
  deliveranceSteps?: string; // Prières, déliement, déclarations prophétiques
  followUpRecommendations?: string; // Suivi pastoral recommandé
  isConfidential: boolean;
  status: 'en_cours' | 'clôturé' | 'suivi_requis';
  attachedDocument?: PastoralCareAttachment;
  createdAt: string;
  updatedAt?: string;
}

export interface CourseLesson {
  id: string;
  title: string;
  durationMinutes: number;
  keyVerse: string;
  biblicalReferences: string[];
  mainPoints: string[];
  practicalApplication: string;
  prayerFocus: string;
  studyQuestions?: string[];
}

export type TrainingDocumentType = 'cours' | 'devoir' | 'support' | 'exercice' | 'examen';

export interface StudentEvaluationGrade {
  id: string;
  title: string; // Ex: "Examen Final de Théologie", "Devoir Pratique N°1", "Interrogation Écrite"
  type: 'examen' | 'devoir' | 'controle_continu' | 'rattrapage' | 'autre';
  score: number; // Note obtenue (ex: 16.5)
  maxScore: number; // Barème (ex: 20 ou 100)
  coefficient: number; // Coefficient (ex: 1, 2, 3)
  date: string; // YYYY-MM-DD
  remarks?: string; // Appréciation du formateur
}

export interface CourseDocument {
  id: string;
  programId: string;
  moduleId?: string; // optionnel : rattaché à un module spécifique
  title: string;
  type: TrainingDocumentType; // 'cours' | 'devoir' | 'support' | 'exercice' | 'examen'
  fileType: 'pdf' | 'doc' | 'docx' | 'autre';
  fileName: string;
  fileSize: number; // Taille en octets
  uploadedAt: string; // Date ISO d'importation
  fileData?: string; // Base64 Data URL pour prévisualisation et téléchargement
  description?: string; // Consignes ou résumé
  dueDate?: string; // Date limite de remise (pour devoirs/exercices)
  targetAudience?: string; // e.g. "Tous les apprenants", "Promotion 2026"
  authorOrInstructor?: string;
  maxScore?: number; // Barème de notation (ex: 20, 100) pour devoir ou examen
  coefficient?: number; // Coefficient pour la moyenne
  instructions?: string; // Consignes détaillées de l'épreuve
}

export interface TrainingModule {
  id: string;
  title: string;
  durationHours: number;
  description: string;
  order: number;
  lessons?: CourseLesson[];
}

export interface StudentEnrollment {
  memberId: string;
  enrollmentDate: string;
  completedModules: string[]; // module ids
  attendanceRate: number; // percentage 0 - 100
  status: 'en_cours' | 'certifié' | 'abandon';
  certificationDate?: string;
  grade?: string; // Mention officielle (e.g. "Très Bien (Félicitations du Jury)", "Bien", "Assez Bien", "Passable")
  averageScore?: number; // Moyenne calculée sur 20
  grades?: StudentEvaluationGrade[]; // Notes par épreuve avec barème
  instructorNotes?: string;
  customCertificateTitle?: string; // Titre personnalisé du diplôme
  customCertificateTheme?: string; // Style ou couleur du certificat
}

export interface TrainingProgram {
  id: string;
  code: string; // e.g. FORM-DELIV-01
  title: string;
  category: 'Fondements de la Foi' | 'Délivrance & Guérison' | 'Discipulat' | 'Leadership & Ministère' | 'Ouvriers de l\'Église';
  level: 'Niveau 1 - Débutant' | 'Niveau 2 - Intermédiaire' | 'Niveau 3 - Avancé' | 'Serviteurs';
  description: string;
  instructorName: string; // Pasteur ou Enseignant référant
  startDate: string;
  endDate: string;
  schedule: string; // e.g. "Samedis 09h00 - 12h00"
  location: string; // e.g. "Salle Béthel & En ligne"
  modules: TrainingModule[];
  enrollments: StudentEnrollment[];
  maxCapacity?: number;
  status: 'planifié' | 'en_cours' | 'terminé';
  prerequisites?: string;
  materialsProvided?: string[];
  documents?: CourseDocument[];
  updatedAt?: string;
}

export type EventCategory =
  | 'Culte Dominical'
  | 'Prière & Délivrance'
  | 'Veillée de Prière'
  | 'Étude Biblique & Enseignement'
  | 'Réunion de Cellule'
  | 'Jeunesse (Impact)'
  | 'Département des Femmes'
  | 'Département des Hommes'
  | 'Séminaire & Conférence'
  | 'Baptême & Fête Chrétienne'
  | 'Autre Culte';

export type EventRecurrence = 'hebdomadaire' | 'mensuel' | 'ponctuel' | 'quotidien';

export interface CultNote {
  id: string;
  content: string;
  category?: 'Prédication' | 'Logistique' | 'Prière' | 'Témoignage' | 'Décision' | 'Autre';
  authorName?: string;
  authorRole?: UserRole;
  createdAt: string;
  updatedAt?: string;
}

export interface ChurchEvent {
  id: string;
  title: string;
  category: EventCategory;
  dayOfWeek?: 'Dimanche' | 'Lundi' | 'Mardi' | 'Mercredi' | 'Jeudi' | 'Vendredi' | 'Samedi';
  date?: string; // YYYY-MM-DD for specific / punctual events
  startTime: string; // e.g. "09:00"
  endTime: string; // e.g. "12:00"
  location: string; // e.g. "Temple Principal Béthel, Riviera"
  preacherOrHost: string; // e.g. "Dr. Emmanuel Kouassi"
  description: string;
  theme?: string; // e.g. "L'année de la délivrance et de l'élévation divine"
  biblePassage?: string; // e.g. "Ésaïe 61:1-3"
  notes?: string; // Notes générales du culte
  cultNotes?: CultNote[]; // Journal structuré des notes ajoutées au culte
  recurrence: EventRecurrence;
  isOnlineStreamed: boolean;
  streamUrl?: string;
  targetAudience: 'Tous' | 'Hommes' | 'Femmes' | 'Jeunes' | 'Enfants' | 'Serviteurs';
  isActive: boolean;
  bannerBg?: string;
}

export interface ChurchConfig {
  churchName: string;
  acronym: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  leadPastor: string;
  currency: string;
  legalRegistrationNumber?: string; // N° de récépissé de dépôt ou d'agrément officiel (ex: "Récépissé N° 142/INT/DGAT/DAG/SDVA")
  officialJournalNumber?: string; // N° et date du Journal Officiel (ex: "J.O. N° 48 du 28 Novembre 2019")
  logoUrl?: string;
  iconUrl?: string; // Icône de l'application / blason / favicon
  signatureUrl?: string; // Signature numérique officielle importée
  stampUrl?: string; // Tampon / Cachet officiel numérique importé
  signatoryTitle?: string; // Titre du signataire (ex: "Le Pasteur Principal", "Le Secrétaire Général")
  mobileMoneyAccounts?: MobileMoneyAccount[];
  bankDetails?: string; // Optional RIB / IBAN
  customContributionTypes?: string[];
  customExpenseCategories?: string[];
  customPaymentMethods?: string[];
  customDepartments?: string[];
  customEventCategories?: string[];
  customTrainingCategories?: string[];
  customDocumentCategories?: string[];
  customPrayerCategories?: string[];
  savedSignatures?: SavedSignatureItem[];
  roleSignatures?: Partial<Record<UserRole, string>>;
  roleStamps?: Partial<Record<UserRole, string>>;
  updatedAt?: string;
}

export interface SavedSignatureItem {
  id: string;
  label: string;
  roleOrOwner?: string;
  dataUrl: string;
  createdAt: string;
}

export interface ServiceAttendance {
  id: string;
  eventId?: string;
  serviceTitle: string;
  category: EventCategory | 'Autre Culte';
  date: string; // YYYY-MM-DD
  dayOfWeek?: string;
  menCount: number;
  womenCount: number;
  youthCount: number;
  childrenCount: number;
  visitorsCount: number; // Nouveaux venus / visiteurs
  conversionsCount?: number; // Décisions pour Christ / baptêmes
  totalAttendance: number; // Computed or stored sum
  officiant?: string;
  notes?: string;
  recordedBy?: string;
  presentMemberIds?: string[];
  absentMemberIds?: string[];
  checkInMethod?: 'manual' | 'qr_scan' | 'mixed';
}

export interface HomeCell {
  id: string;
  name: string; // Nom de la cellule (ex: "Cellule Béthel")
  neighborhood: string; // Quartier / Secteur (ex: "Riviera", "Angré 8ème Tranche")
  leader: string; // Responsable de la cellule (ex: "Ancien Kouamé Jean-Baptiste")
  leaderPhone?: string; // Téléphone direct du responsable
  assistantLeader?: string; // Adjoint / Co-responsable
  address?: string; // Adresse géographique ou lieu de rassemblement précis
  meetingDay?: string; // Jour et heure de culte de maison (ex: "Mercredi 19h00")
  isActive: boolean;
  notes?: string;
}

export interface ChurchBranch {
  id: string;
  name: string; // ex: "Siège Central - Temple Béthel", "Antenne Yopougon", "Antenne Bouaké"
  city: string;
  region: string; // ex: "District d'Abidjan", "Région du Gbêkê", "Région Ouest"
  pastorName: string;
  pastorPhone?: string;
  pastorEmail?: string;
  address?: string;
  isActive: boolean;
  memberCountEstimate?: number;
  notes?: string;
}

export type UserRole =
  | 'fondateur'
  | 'pasteur_region'
  | 'pasteur'
  | 'pasteur_annexe'
  | 'missionnaire'
  | 'secretariat'
  | 'tresorier'
  | 'protocole'
  | 'communication'
  | 'gestionnaire_biens';

export interface RolePermissions {
  role: UserRole;
  title: string;
  badge: string;
  description: string;
  canManageMembers: boolean;
  canViewMembersDirectory?: boolean;
  canViewMemberPrivateDetails: boolean;
  canManageTreasury: boolean;
  canViewTreasury?: boolean;
  canManageAttendance: boolean;
  canViewWeeklyReport?: boolean;
  canManageTrainings: boolean;
  canViewTrainings?: boolean;
  canManageEvents: boolean;
  canViewEvents?: boolean;
  canManageSettings: boolean;
  canManageAssets?: boolean;
  canViewAssets?: boolean;
  canManagePastoral?: boolean;
  canManageTeam?: boolean;
  canSuperviseAllChurches?: boolean;
  assignedRegion?: string; // Région supervisée pour 'pasteur_region'
}

export interface AppSecurityConfig {
  isLockEnabled: boolean;
  activeRole: UserRole;
  requirePinOnStartup: boolean;
  biometricsEnabled: boolean;
  assignedRegion?: string;
  activeBranchId?: string; // Église activement sélectionnée (pour 'tous' ou spécifique)
  passwords: {
    fondateur: string;
    pasteur_region: string;
    pasteur: string;
    pasteur_annexe?: string;
    missionnaire?: string;
    secretariat: string;
    tresorier: string;
    protocole: string;
    communication?: string;
    gestionnaire_biens?: string;
  };
}

export interface CollaboratorAccount {
  id: string;
  memberId?: string; // Lien optionnel vers le membre enregistré dans le registre communautaire
  name: string; // Nom & prénom du collaborateur (ex: "Diacre Marc", "Sœur Sarah")
  phone: string; // Numéro WhatsApp ou mobile du collaborateur
  email?: string;
  role: UserRole; // Rôle attribué parmi la liste des utilisateurs
  password: string; // Mot de passe d'accès généré par le Pasteur
  churchIdentifier: string; // Numéro unique ou compte Google de l'église
  isActive: boolean;
  createdAt: string;
  lastLoginAt?: string;
  notes?: string;
  signatureUrl?: string;
  signatureUpdatedAt?: string;
  stampUrl?: string;
  stampLabel?: string;
  stampShape?: 'round' | 'rect';
  stampColor?: string;
  updatedAt?: string;
  reportsToRole?: UserRole; // Responsable hiérarchique auquel cet utilisateur rend compte
  reportsToCollaboratorId?: string; // Identifiant précis du responsable si un compte dédié est sélectionné
  reportsToName?: string; // Nom ou titre affiché du responsable hiérarchique
  assignedRegionOrBranch?: string; // Région, église annexe ou champ missionnaire assigné
  liaisonCode?: string; // Code unique de liaison généré pour ce collaborateur (ex: PRES-REG-1111, REG-ANN-1122, LOC-PROT-4567)
  parentLiaisonCode?: string; // Code du responsable qui lie ce collaborateur à son supérieur (ex: PRES-7749, REG-7749, LOC-7749)
  leaderMasterCode?: string; // Code propre à ce responsable pour générer/lier ses propres collaborateurs
  generatedByRole?: UserRole; // Rôle ayant généré le code
  generatedByName?: string; // Nom du responsable ayant généré le code
}

export interface ChurchSharingRules {
  shareMembersDirectory: boolean; // Partager annuaire des fidèles avec le secrétariat
  shareChurchEvents: boolean; // Partager programme des cultes & réunions avec tous
  sharePrayerTopics: boolean; // Partager sujets de prière avec l'équipe
  shareHomeCells: boolean; // Partager cellules de maison
  receiveProtocolAttendance: boolean; // Le pasteur reçoit automatiquement les comptages du protocole
  receiveTreasuryEntries: boolean; // Le pasteur reçoit automatiquement les entrées de caisse
  protectPastoralPrivateNotes: boolean; // Les notes pastorales & cure d'âme restent 100% confidentielles pour le Pasteur
}

export interface TeamActivityRecord {
  id: string;
  collaboratorId?: string;
  collaboratorName: string;
  role: UserRole;
  actionType: 'member_added' | 'member_updated' | 'contribution_added' | 'attendance_counted' | 'training_updated' | 'visit_planned' | 'asset_added' | 'asset_updated' | 'sync_update';
  title: string;
  description: string;
  timestamp: string;
  dataSnippet?: string;
}

export interface HierarchyLiaisonCodes {
  fondateurCode: string; // Généré par le Pasteur Fondateur (ex: PRES-7749)
  regionCode: string;    // Généré par le Pasteur de Région (ex: REG-7749)
  localCode: string;     // Généré par le Pasteur Principal / Local (ex: LOC-7749)
}

export interface ChurchTeamSyncConfig {
  churchMasterPhone: string; // Numéro principal de l'église (Pasteur)
  churchMasterGoogleEmail: string; // Compte Google / Email principal de l'église
  churchCommunityCode: string; // Code d'accès communautaire unique (ex: "GES-7749")
  hierarchyLiaisonCodes?: HierarchyLiaisonCodes; // Codes de liaison par palier hiérarchique
  sharingRules: ChurchSharingRules;
  collaborators: CollaboratorAccount[];
  lastSyncTimestamp?: string;
  updatedAt?: string;
}

export type VisitType = 
  | 'encouragement'
  | 'maladie'
  | 'deuil'
  | 'nouveau_converti'
  | 'mariage'
  | 'priere'
  | 'regularisation'
  | 'autre';

export type VisitLocationType = 
  | 'domicile'
  | 'hopital'
  | 'lieu_travail'
  | 'eglise'
  | 'telephone'
  | 'autre';

export type VisitStatus = 
  | 'planifiee'
  | 'en_cours'
  | 'effectuee'
  | 'reportee'
  | 'annulee';

export type BuiltInAlarmSound = 'church_bells' | 'harmonic_chime' | 'shofar_horn' | 'celestial_harp' | 'modern_digital';

export interface CustomAlarmSound {
  id: string;
  name: string;
  dataUrl: string;
  fileSize: number;
  durationSec?: number;
  addedAt: string;
}

export interface AlarmSettings {
  soundSource: 'builtin' | 'custom';
  selectedBuiltIn: BuiltInAlarmSound;
  selectedCustomId?: string;
  volume: number;
  repeatCount: number;
  vibrate: boolean;
}

export type AbsenceReasonCode =
  | 'malade'
  | 'hospitalisation'
  | 'deuil'
  | 'voyage'
  | 'occupation_pro'
  | 'occupation_famille'
  | 'maternite'
  | 'etudes_examen'
  | 'transport_finances'
  | 'fatigue_decouragement'
  | 'conflit_malentendu'
  | 'injoignable'
  | 'autre';

export type AbsenceVisitDecision =
  | 'visite_urgente'
  | 'visite_recommandee'
  | 'action_sociale'
  | 'appel_suffisant'
  | 'reportee_retour'
  | 'non_requise'
  | 'a_decider';

export type VisitUrgencyLevel = 'critique' | 'haute' | 'moyenne' | 'basse';

export interface PastorAbsenceAlert {
  id: string;
  alertType: 'active_member_absent' | 'urgent_visit_auto_scheduled' | 'visit_urgency_escalation';
  urgency: VisitUrgencyLevel;
  memberId: string;
  memberName: string;
  memberMatricule?: string;
  memberPhone?: string;
  memberCellGroup?: string;
  memberStatus: MemberStatus;
  sessionId?: string;
  sessionTitle?: string;
  sessionDate?: string;
  absenceReason?: AbsenceReasonCode;
  absenceReasonDetail?: string;
  visitDecision?: AbsenceVisitDecision;
  autoScheduledVisitId?: string;
  autoScheduledDate?: string;
  autoScheduledTime?: string;
  title: string;
  message: string;
  reportedBy?: string;
  isRead: boolean;
  isResolved: boolean;
  createdAt: string;
}

export interface PastoralVisit {
  id: string;
  memberId?: string;
  memberName: string;
  memberPhone?: string;
  memberAddress?: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  locationType: VisitLocationType;
  address?: string;
  visitType: VisitType;
  visitorName: string;
  status: VisitStatus;
  notes?: string;
  report?: string;
  absenceReason?: AbsenceReasonCode;
  absenceReasonDetail?: string;
  visitDecision?: AbsenceVisitDecision;
  communicationReportedBy?: string;
  urgencyLevel?: VisitUrgencyLevel;
  isAutoScheduled?: boolean;
  alarmMinutes?: number; // minutes avant (déprécié)
  alarmEnabled?: boolean;
  alarmSound?: boolean;
  alarmSoundSource?: 'builtin' | 'custom';
  alarmCustomSoundId?: string;
  alarmBuiltInSound?: BuiltInAlarmSound;
  alarmTriggered?: boolean;
  createdAt: string;
}

export interface ExportArchiveItem {
  id: string;
  fileName: string;
  format: 'csv' | 'json' | 'word' | 'pdf';
  fileSize: string;
  date: string;
  recordCount: number;
  description: string;
  contentSnippet?: string;
}

export interface PrayerReminderTime {
  id: string;
  name: string; // e.g. "Veille de Prière de Nuit", "Rosée du Matin", "Midi d'Intercession", "Prière du Soir"
  time: string; // "00:00", "05:00", "12:00", "18:30"
  daysOfWeek: number[]; // 0 = Dimanche, 1..6
  isActive: boolean;
  scriptureReference?: string;
  description?: string;
  soundEnabled?: boolean;
  prayerTopics?: string[]; // Sujets de prière multiples rattachés à cette heure de prière
}

export type PastoralCardType = 'pastorale' | 'missionnaire';

export interface PastoralCardConfig {
  cardType: PastoralCardType;
  ecclesiasticalTitle: string; // ex: "Pasteur Titulaire", "Missionnaire International", "Évangéliste Itinérant"
  jurisdiction: string; // ex: "Territoire National & International"
  legalRegistrationNumber: string; // Agrément ministériel, Arrêté ou Décret
  issueDate: string;
  expiryDate: string;
  ordinationDate?: string;
  specialMention?: string;
}

export interface PrayerTopic {
  id: string;
  title: string;
  category: 'malades' | 'familles' | 'eglise' | 'nation' | 'jeunesse' | 'delivrance' | 'autre';
  description: string;
  bibleVerse?: string;
  leaderMemberName?: string;
  isUrgent?: boolean;
  isAnswered?: boolean;
  dateAdded: string;
}

export interface PrayerSession {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  watchType: 'matin' | 'midi' | 'soir' | 'nuit' | 'special';
  topics: PrayerTopic[];
  moderator: string;
  notes?: string;
}

// 1. Enregistrement d'Émargement de la Sainte Cène
export interface CommunionAttendanceRecord {
  id: string;
  memberId: string;
  memberName: string;
  matricule: string;
  year: number;
  month: number; // 1 à 12
  date: string; // YYYY-MM-DD
  officiantName: string;
  notes?: string;
  churchId?: string;
}

// 2. Enregistrement de Dédicace & Présentation d'Enfant au Temple (ECODIM)
export interface ChildDedicationRecord {
  id: string;
  childFirstName: string;
  childLastName: string;
  gender: 'M' | 'F';
  birthDate: string;
  dedicationDate: string;
  certificateNumber: string;
  fatherName: string;
  motherName: string;
  fatherMemberId?: string;
  motherMemberId?: string;
  godparents?: string; // Parrain / Marraine / Témoins
  officiantPastor: string;
  photoUrl?: string;
  bibleVerseRef: string;
  bibleVerseText: string;
  notes?: string;
  churchId?: string;
  parentSignatureUrl?: string;
  officiantSignatureUrl?: string;
}

// 3. Pointage QR Code des Présences / Absences & Suivi Pastoral des Absents
export interface MemberCheckInEntry {
  memberId: string;
  matricule: string;
  fullName: string;
  status: 'present' | 'absent';
  scannedAt?: string;
  arrivalTime?: string; // HH:mm heure exacte d'arrivée au culte
  isLate?: boolean; // true si arrivé après l'heure de début + tolérance
  lateMinutes?: number; // nombre de minutes de retard par rapport au début du culte
  method?: 'qr_camera' | 'qr_image' | 'manual' | 'auto_absent';
  absenceReason?: AbsenceReasonCode;
  absenceReasonDetail?: string;
  absenceReportedBy?: string;
  absenceReportedAt?: string;
  visitDecision?: AbsenceVisitDecision;
}

export interface AttendanceScanSession {
  id: string;
  eventId?: string;
  title: string;
  category: EventCategory | 'Autre Culte';
  date: string; // YYYY-MM-DD
  serviceStartTime?: string; // HH:mm heure officielle de début du culte
  graceMinutes?: number; // tolérance en minutes avant d'être considéré en retard
  officiant?: string;
  presentMemberIds: string[];
  absentMemberIds: string[];
  checkIns: MemberCheckInEntry[];
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface AbsentFollowUpTask {
  id: string;
  memberId: string;
  memberName: string;
  memberPhone?: string;
  memberAddress?: string;
  sessionId?: string;
  sessionTitle?: string;
  sessionDate?: string;
  actionType: 'call' | 'visit';
  scheduledDate: string; // YYYY-MM-DD
  scheduledTime: string; // HH:mm
  assignedTo: string;
  status: 'programme' | 'effectue' | 'injoignable' | 'annule';
  reasonOrNotes?: string;
  absenceReason?: AbsenceReasonCode;
  absenceReasonDetail?: string;
  absenceReportedBy?: string;
  visitDecision?: AbsenceVisitDecision;
  linkedVisitId?: string;
  createdAt: string;
  updatedAt?: string;
}

// 4. GESTION DES BIENS & DU PATRIMOINE DE L'ÉGLISE
export type AssetCategory =
  | 'Sonorisation & Audio'
  | 'Instruments de Musique'
  | 'Médias, Vidéo & Informatique'
  | 'Mobilier & Culte'
  | 'Immobilier & Terrains'
  | 'Véhicules & Logistique'
  | 'Énergie & Sécurité'
  | 'Livres, Bibles & Sacrements'
  | 'Autre Bien';

export type AssetAcquisitionMode =
  | 'achat_fonds'
  | 'don_volontaire'
  | 'don_mixte'
  | 'pret_determine'
  | 'pret_indetermine'
  | 'location'
  | 'autre_mise_a_disposition';

export type AssetCondition =
  | 'neuf'
  | 'bon'
  | 'a_reviser'
  | 'en_panne'
  | 'reforme';

export interface AssetMaintenanceRecord {
  id: string;
  date: string; // YYYY-MM-DD
  type: 'entretien' | 'reparation' | 'controle';
  description: string;
  cost: number;
  performedBy?: string;
}

export type AssetExitReasonCategory =
  | 'Croisade d’évangélisation'
  | 'Culte en plein air / Annexe'
  | 'Réunion de cellule'
  | 'Séminaire / Retraite'
  | 'Mariage / Obsèques / Cérémonie'
  | 'Prêt fraternel à une église'
  | 'Maintenance / Réparation externe'
  | 'Autre sortie';

export interface AssetLoanRecord {
  id: string;
  slipNumber?: string;
  borrowerName: string;
  borrowerMemberId?: string;
  borrowerPhone?: string;
  departmentOrCell?: string;
  reasonCategory?: AssetExitReasonCategory;
  exitReason?: string;
  destinationLocation?: string;
  quantityLoaned?: number;
  borrowedAt: string; // YYYY-MM-DD
  expectedReturnDate?: string;
  conditionBefore?: AssetCondition;
  authorizedBy?: string;
  returnedAt?: string;
  returnCondition?: AssetCondition;
  returnNotes?: string;
  receivedBy?: string;
  notes?: string;
}

export interface ChurchAsset {
  id: string;
  inventoryCode: string; // e.g. BIEN-2026-001
  name: string;
  category: AssetCategory;
  quantity: number;
  acquisitionDate: string; // YYYY-MM-DD (ou date d'entrée / début de prêt / début de location)
  acquisitionMode: AssetAcquisitionMode;
  unitValue: number; // Valeur estimée ou prix unitaire
  currency: string;
  churchFundsShare?: number; // Montant payé par les fonds de l'église (utile si co-financé ou achat)
  donorGiftValue?: number; // Valeur du don volontaire (utile si don ou co-financé)
  donorName?: string;
  donorMemberId?: string;
  donorPhone?: string;
  isAnonymousDonor?: boolean;
  // Champs pour biens prêtés à l'église (durée déterminée / indéterminée), loués ou mis à disposition
  ownerOrLessorName?: string; // Nom du prêteur, propriétaire ou bailleur
  ownerOrLessorMemberId?: string; // Si le prêteur est un membre de l'église
  ownerOrLessorPhone?: string;
  possessionEndDate?: string; // Date de restitution / fin prévue (pour prêt déterminé ou bail)
  rentalAmount?: number; // Montant du loyer / redevance si location
  rentalPeriod?: 'jour' | 'semaine' | 'mois' | 'trimestre' | 'annee' | 'evenement' | string;
  dispositionLabel?: string; // Précision libre si autre_mise_a_disposition (ex: Leasing, Dépôt, Partenariat...)
  dispositionConditions?: string; // Clauses, préavis de reprise, entretien à la charge de...
  isReturnedToOwner?: boolean; // true si le bien prêté ou loué a été restitué au propriétaire
  returnedToOwnerDate?: string; // YYYY-MM-DD
  supplierOrOrigin?: string;
  invoiceOrReceiptRef?: string;
  linkedExpenseId?: string;
  condition: AssetCondition;
  location: string; // Ex: "Temple Principal - Régie Son"
  branchId?: string;
  responsiblePerson?: string;
  responsibleDepartment?: string;
  brandModel?: string;
  serialNumber?: string;
  warrantyExpiryDate?: string;
  photoUrl?: string;
  isInsured?: boolean;
  activeLoan?: AssetLoanRecord | null;
  loanHistory?: AssetLoanRecord[];
  maintenanceLogs?: AssetMaintenanceRecord[];
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

// 5. SCANNER UNIVERSEL DE DOCUMENTS & ARCHIVE OPTIONNELLE
export type ScannedDocumentDomain =
  | 'member'
  | 'contribution'
  | 'expense'
  | 'asset'
  | 'pastoral_care'
  | 'event'
  | 'general_document';

export interface ScannedDocumentArchive {
  id: string;
  title: string;
  documentCategory: string;
  domain: ScannedDocumentDomain;
  linkedEntityType?: ScannedDocumentDomain;
  linkedEntityId?: string;
  linkedEntityLabel?: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  scannedAt: string;
  extractedSummary?: string;
  hasFileBlob: boolean;
}

// 6. GROUPES WHATSAPP & DIFFUSION GROUPÉE (DÉPARTEMENTS, MEMBRES ACTIFS, TOUS LES MEMBRES)
export type WhatsAppAudienceScope =
  | 'department'
  | 'active_members'
  | 'all_members'
  | 'custom_selection';

export interface WhatsAppGroupRecord {
  id: string;
  name: string;
  audienceScope: WhatsAppAudienceScope;
  department?: string;
  description?: string;
  inviteLink?: string;
  isExistingGroupIntegrated?: boolean;
  adminName?: string;
  adminPhone?: string;
  memberIds: string[];
  excludedMemberIds?: string[];
  autoSyncAudience: boolean;
  createdAt: string;
  updatedAt?: string;
  lastBroadcastAt?: string;
  lastBroadcastMessage?: string;
  broadcastCount?: number;
}

export interface WhatsAppBroadcastRecord {
  id: string;
  groupId?: string;
  groupName: string;
  audienceScope: WhatsAppAudienceScope;
  audienceLabel: string;
  message: string;
  recipientCount: number;
  sentAt: string;
  sentBy: string;
}


