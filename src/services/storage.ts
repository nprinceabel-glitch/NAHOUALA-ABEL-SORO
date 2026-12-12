import { Member, Contribution, ChurchExpense, TrainingProgram, ChurchConfig, ChurchEvent, ServiceAttendance, CourseDocument, HomeCell, PastoralCareRecord, ChurchBranch, PastoralVisit, ExportArchiveItem, StudentEnrollment, CommunionAttendanceRecord, ChildDedicationRecord, AttendanceScanSession, AbsentFollowUpTask, ChurchAsset, ScannedDocumentArchive, WhatsAppGroupRecord, WhatsAppBroadcastRecord } from '../types';
import { initialChurchConfig, initialMembers, initialContributions, initialExpenses, initialTrainingPrograms, initialEvents, initialAttendances, initialHomeCells, initialAssets } from '../data/initialData';
import { enrichProgramWithLessons } from '../data/courseContentData';
import { getInitialDocumentsForProgram, deleteDocumentBlob } from './documentStorage';
import { cloudSyncService } from './cloudSyncService';
import { getRecommendedDepartmentByAgeAndGender } from '../lib/ageGroups';

function pushCloudSync(
  type: string, 
  data: any, 
  activity?: { title: string; description: string; actionType: string; dataSnippet?: string }
): void {
  try {
    if (typeof window !== 'undefined' && cloudSyncService) {
      cloudSyncService.pushMutation(type, data, activity);
    }
  } catch (err) {
    console.warn('[StorageService] Error pushing cloud mutation:', err);
  }
}

const STORAGE_KEYS = {
  MEMBERS: 'midf_members_v1',
  CONTRIBUTIONS: 'midf_contributions_v1',
  EXPENSES: 'midf_expenses_v1',
  TRAININGS: 'midf_trainings_v1',
  EVENTS: 'midf_events_v1',
  ATTENDANCE: 'midf_attendance_v1',
  CONFIG: 'midf_config_v1',
  HOME_CELLS: 'midf_home_cells_v1',
  PASTORAL_CARE: 'midf_pastoral_care_v1',
  BRANCHES: 'ges_church_branches_v1',
  PASTORAL_VISITS: 'ges_pastoral_visits_v1',
  EXPORT_ARCHIVES: 'ges_export_archives_v1',
  COMMUNION_RECORDS: 'ges_communion_records_v1',
  CHILD_DEDICATIONS: 'ges_child_dedications_v1',
  ATTENDANCE_SESSIONS: 'ges_attendance_sessions_v1',
  ABSENT_FOLLOWUPS: 'ges_absent_followups_v1',
  ASSETS: 'ges_church_assets_v1',
  SCANNED_DOCS: 'ges_scanned_documents_v1',
  WHATSAPP_GROUPS: 'ges_whatsapp_groups_v1',
  WHATSAPP_BROADCASTS: 'ges_whatsapp_broadcasts_v1',
};

export const INITIAL_BRANCHES: ChurchBranch[] = [
  {
    id: 'branch-central',
    name: 'Siège Central - Temple Béthel',
    city: 'Abidjan (Riviera)',
    region: 'District d\'Abidjan & Lagunes',
    pastorName: 'Dr. Emmanuel Kouassi (Pasteur Principal)',
    pastorPhone: '+225 07 00 12 34 56',
    address: 'Boulevard de la Foi, Riviera Palmeraie',
    isActive: true,
    memberCountEstimate: 450,
  },
  {
    id: 'branch-yopougon',
    name: 'Antenne Grâce - Yopougon',
    city: 'Abidjan (Yopougon)',
    region: 'District d\'Abidjan & Lagunes',
    pastorName: 'Pasteur Marc Bahi',
    pastorPhone: '+225 05 12 34 56 78',
    address: 'Carrefour Bel Air, Yopougon Maroc',
    isActive: true,
    memberCountEstimate: 210,
  },
  {
    id: 'branch-bouake',
    name: 'Antenne Victoire - Bouaké',
    city: 'Bouaké',
    region: 'Région du Gbêkê (Centre)',
    pastorName: 'Pasteur David Yao',
    pastorPhone: '+225 01 23 45 67 89',
    address: 'Quartier Commerce, face grande poste',
    isActive: true,
    memberCountEstimate: 180,
  },
  {
    id: 'branch-sanpedro',
    name: 'Antenne Réveil - San Pedro',
    city: 'San Pedro',
    region: 'Région du Bas-Sassandra (Sud-Ouest)',
    pastorName: 'Pasteur Jean-Claude K.',
    pastorPhone: '+225 07 44 55 66 77',
    address: 'Quartier Cité, San Pedro',
    isActive: true,
    memberCountEstimate: 120,
  },
];

let memoryTrainingsCache: TrainingProgram[] | null = null;

function safeSetLocalStorage(key: string, value: string): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, value);
    }
  } catch (err) {
    console.warn(`[StorageService] Unable to write ${key}:`, err);
  }
}

function safeGetLocalStorage(key: string): string | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
  } catch {
    return null;
  }
}

function safeParseArray<T>(raw: string | null, fallback: T[]): T[] {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export const StorageService = {
  getBranches(): ChurchBranch[] {
    try {
      const data = safeGetLocalStorage(STORAGE_KEYS.BRANCHES);
      if (!data) {
        this.saveBranches(INITIAL_BRANCHES);
        return INITIAL_BRANCHES;
      }
      const parsed = safeParseArray<ChurchBranch>(data, INITIAL_BRANCHES);
      return parsed.length > 0 ? parsed : INITIAL_BRANCHES;
    } catch {
      return INITIAL_BRANCHES;
    }
  },

  saveBranches(branches: ChurchBranch[]): void {
    safeSetLocalStorage(STORAGE_KEYS.BRANCHES, JSON.stringify(branches));
  },

  addBranch(branchData: Omit<ChurchBranch, 'id'>): ChurchBranch {
    const list = this.getBranches();
    const newBranch: ChurchBranch = {
      ...branchData,
      id: `branch-${Date.now()}`,
    };
    const updated = [...list, newBranch];
    this.saveBranches(updated);
    pushCloudSync('save_branches', updated, {
      title: `Nouvelle antenne ajoutée : ${newBranch.name}`,
      description: `${newBranch.city} - Pasteur : ${newBranch.pastorName || 'Non assigné'}`,
      actionType: 'branch_add',
    });
    return newBranch;
  },

  updateBranch(id: string, branchData: Partial<ChurchBranch>): void {
    const list = this.getBranches().map((b) => (b.id === id ? { ...b, ...branchData } : b));
    this.saveBranches(list);
    pushCloudSync('save_branches', list, {
      title: 'Antenne / Branche mise à jour',
      description: `Mise à jour des coordonnées ID ${id}`,
      actionType: 'branch_update',
    });
  },

  deleteBranch(id: string): void {
    const list = this.getBranches().filter((b) => b.id !== id);
    this.saveBranches(list);
    pushCloudSync('save_branches', list, {
      title: 'Antenne / Branche supprimée',
      description: `Suppression de l'antenne ID ${id}`,
      actionType: 'branch_delete',
    });
  },
  getConfig(): ChurchConfig {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.CONFIG);
      if (!data) return initialChurchConfig;
      const parsed = JSON.parse(data);
      const isOldDefaultLogo = !parsed.logoUrl || parsed.logoUrl === '/church-logo.png';
      return {
        ...initialChurchConfig,
        ...parsed,
        logoUrl: isOldDefaultLogo ? '/church-logo.svg' : parsed.logoUrl,
        iconUrl: parsed.iconUrl || '/icon.svg',
        signatureUrl: parsed.signatureUrl || undefined,
        stampUrl: parsed.stampUrl || undefined,
        signatoryTitle: parsed.signatoryTitle || undefined,
        legalRegistrationNumber:
          parsed.legalRegistrationNumber !== undefined
            ? parsed.legalRegistrationNumber
            : initialChurchConfig.legalRegistrationNumber,
        officialJournalNumber:
          parsed.officialJournalNumber !== undefined
            ? parsed.officialJournalNumber
            : initialChurchConfig.officialJournalNumber,
        mobileMoneyAccounts:
          parsed.mobileMoneyAccounts !== undefined
            ? parsed.mobileMoneyAccounts
            : initialChurchConfig.mobileMoneyAccounts,
        bankDetails:
          parsed.bankDetails !== undefined ? parsed.bankDetails : initialChurchConfig.bankDetails,
      };
    } catch {
      return initialChurchConfig;
    }
  },

  saveConfig(config: ChurchConfig): void {
    const stamped: ChurchConfig = {
      ...config,
      updatedAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(stamped));
    } catch (err) {
      console.warn('[StorageService] Error saving config:', err);
    }
    pushCloudSync('save_config', stamped, {
      title: 'Configuration de l\'église mise à jour',
      description: `${stamped.churchName} (${stamped.acronym})`,
      actionType: 'config_update',
    });
  },

  getMembers(): Member[] {
    try {
      const data = safeGetLocalStorage(STORAGE_KEYS.MEMBERS);
      if (!data) return initialMembers;
      const parsed = safeParseArray<Member>(data, initialMembers);
      // Ensure initial demo members have their profession filled if previously cached without it
      return parsed.map((m) => {
        if (m && !m.profession) {
          const initMatch = initialMembers.find((im) => im.id === m.id);
          if (initMatch?.profession) {
            return { ...m, profession: initMatch.profession };
          }
        }
        return m;
      });
    } catch {
      return initialMembers;
    }
  },

  saveMembers(members: Member[]): void {
    safeSetLocalStorage(STORAGE_KEYS.MEMBERS, JSON.stringify(members));
  },

  addMember(memberData: Omit<Member, 'id' | 'matricule'> & { matricule?: string }): Member {
    const members = this.getMembers();
    const churchAcronym = (this.getConfig().acronym || 'GES').replace(/[^a-zA-Z0-9]/g, '').toUpperCase() || 'GES';
    const randNum = Math.floor(1000 + Math.random() * 9000);
    const autoMatricule = `${churchAcronym}-${new Date().getFullYear()}-${randNum}`;
    const matricule = (memberData.matricule && memberData.matricule.trim()) ? memberData.matricule.trim().toUpperCase() : autoMatricule;
    
    const newMember: Member = {
      ...memberData,
      id: `m-${Date.now()}`,
      matricule,
    };
    const updated = [newMember, ...members];
    this.saveMembers(updated);
    pushCloudSync('add_member', newMember, {
      title: 'Nouveau membre enregistré',
      description: `${newMember.firstName} ${newMember.lastName} (${newMember.matricule}) enregistré par l'équipe`,
      actionType: 'member_add',
      dataSnippet: `${newMember.firstName} ${newMember.lastName} • ${newMember.phone || 'Sans tél'} • ${newMember.status || 'Actif'}`,
    });
    return newMember;
  },

  addMembers(membersList: (Omit<Member, 'id'> & { matricule?: string } | Omit<Member, 'id' | 'matricule'>)[]): Member[] {
    const existing = this.getMembers();
    const currentYear = new Date().getFullYear();
    const churchAcronym = (this.getConfig().acronym || 'GES').replace(/[^a-zA-Z0-9]/g, '').toUpperCase() || 'GES';
    const existingMatricules = new Set(existing.map((m) => m.matricule));

    const newMembers: Member[] = membersList.map((m: any, index) => {
      let matricule = m.matricule && typeof m.matricule === 'string' && m.matricule.trim() ? m.matricule.trim().toUpperCase() : '';
      if (!matricule) {
        let randNum = Math.floor(1000 + Math.random() * 9000);
        matricule = `${churchAcronym}-${currentYear}-${randNum}`;
        while (existingMatricules.has(matricule)) {
          randNum = Math.floor(1000 + Math.random() * 9000);
          matricule = `${churchAcronym}-${currentYear}-${randNum}`;
        }
      }
      existingMatricules.add(matricule);

      return {
        ...m,
        id: `m-${Date.now()}-${index}-${Math.random().toString(36).substring(2, 6)}`,
        matricule,
      };
    });

    const updated = [...newMembers, ...existing];
    this.saveMembers(updated);
    pushCloudSync('full_sync', { members: updated }, {
      title: `${newMembers.length} membres importés`,
      description: `Importation de ${newMembers.length} fiches de membres par l'équipe`,
      actionType: 'member_import',
    });
    return newMembers;
  },

  /**
   * Import a member card received from another phone/source
   */
  importMemberCard(cardData: Partial<Member>): { member: Member; isUpdated: boolean } {
    const existing = this.getMembers();
    const cleanPhone = (cardData.phone || '').trim().replace(/\s+/g, '');
    const cleanFirstName = (cardData.firstName || '').trim().toLowerCase();
    const cleanLastName = (cardData.lastName || '').trim().toLowerCase();

    // Check if member already exists (by phone or full name match)
    const existingIndex = existing.findIndex(
      (m) =>
        (cleanPhone && m.phone.trim().replace(/\s+/g, '') === cleanPhone) ||
        (cleanFirstName &&
          cleanLastName &&
          m.firstName.trim().toLowerCase() === cleanFirstName &&
          m.lastName.trim().toLowerCase() === cleanLastName)
    );

    const churchAcronym = (this.getConfig().acronym || 'EGLISE').replace(/[^a-zA-Z0-9]/g, '').toUpperCase() || 'EGLISE';
    const currentYear = new Date().getFullYear();

    if (existingIndex !== -1) {
      // Update existing member with incoming data
      const existingMember = existing[existingIndex];
      const updatedMember: Member = {
        ...existingMember,
        ...cardData,
        id: existingMember.id,
        matricule: existingMember.matricule || `${churchAcronym}-${currentYear}-${Math.floor(1000 + Math.random() * 9000)}`,
        firstName: cardData.firstName || existingMember.firstName,
        lastName: cardData.lastName || existingMember.lastName,
        gender: cardData.gender || existingMember.gender || 'M',
        phone: cardData.phone || existingMember.phone,
        email: cardData.email || existingMember.email || '',
        address: cardData.address || existingMember.address || '',
        city: cardData.city || existingMember.city || 'Abidjan',
        status: cardData.status || existingMember.status || 'nouveau',
        department:
          cardData.department ||
          existingMember.department ||
          getRecommendedDepartmentByAgeAndGender({
            birthDate: cardData.birthDate || existingMember.birthDate,
            ageCategory: cardData.ageCategory || existingMember.ageCategory,
            gender: cardData.gender || existingMember.gender || 'M',
          }),
        cellGroup: cardData.cellGroup || existingMember.cellGroup || 'Cellule Béthel - Riviera',
        isBaptized: cardData.isBaptized !== undefined ? cardData.isBaptized : existingMember.isBaptized,
        maritalStatus: cardData.maritalStatus || existingMember.maritalStatus || 'Célibataire',
        joinDate: cardData.joinDate || existingMember.joinDate || new Date().toISOString().split('T')[0],
      };
      existing[existingIndex] = updatedMember;
      this.saveMembers(existing);
      pushCloudSync('update_member', updatedMember, {
        title: 'Carte membre synchronisée',
        description: `${updatedMember.firstName} ${updatedMember.lastName} (${updatedMember.matricule})`,
        actionType: 'member_update',
        dataSnippet: `${updatedMember.firstName} ${updatedMember.lastName} • ${updatedMember.phone || 'Sans tél'}`,
      });
      return { member: updatedMember, isUpdated: true };
    }

    // New member: generate ID and church-specific matricule
    const randNum = Math.floor(1000 + Math.random() * 9000);
    const newMember: Member = {
      id: `m-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      matricule: `${churchAcronym}-${currentYear}-${randNum}`,
      firstName: cardData.firstName || 'Fidèle',
      lastName: cardData.lastName || 'Anonyme',
      gender: cardData.gender || 'M',
      phone: cardData.phone || '',
      email: cardData.email || '',
      address: cardData.address || '',
      city: cardData.city || 'Abidjan',
      profession: cardData.profession,
      birthDate: cardData.birthDate,
      joinDate: cardData.joinDate || new Date().toISOString().split('T')[0],
      status: cardData.status || 'nouveau',
      department:
        cardData.department ||
        getRecommendedDepartmentByAgeAndGender({
          birthDate: cardData.birthDate,
          ageCategory: cardData.ageCategory,
          gender: cardData.gender || 'M',
        }),
      cellGroup: cardData.cellGroup || 'Cellule Béthel - Riviera',
      isBaptized: cardData.isBaptized ?? false,
      baptismDate: cardData.baptismDate,
      baptismLocation: cardData.baptismLocation,
      baptismOfficiant: cardData.baptismOfficiant,
      maritalStatus: cardData.maritalStatus || 'Célibataire',
      emergencyContact: cardData.emergencyContact,
      prayerRequests: cardData.prayerRequests,
      pastoralNotes: cardData.pastoralNotes,
      avatarBg: cardData.avatarBg || 'bg-amber-600',
      photoUrl: cardData.photoUrl,
    };

    const updatedList = [newMember, ...existing];
    this.saveMembers(updatedList);
    pushCloudSync('add_member', newMember, {
      title: 'Nouvelle carte membre reçue',
      description: `${newMember.firstName} ${newMember.lastName} (${newMember.matricule})`,
      actionType: 'member_add',
      dataSnippet: `${newMember.firstName} ${newMember.lastName} • ${newMember.phone || 'Sans tél'}`,
    });
    return { member: newMember, isUpdated: false };
  },

  updateMember(updatedMember: Member): void {
    const members = this.getMembers().map((m) =>
      m.id === updatedMember.id ? updatedMember : m
    );
    this.saveMembers(members);
    pushCloudSync('update_member', updatedMember, {
      title: 'Fiche membre mise à jour',
      description: `${updatedMember.firstName} ${updatedMember.lastName} (${updatedMember.matricule})`,
      actionType: 'member_update',
      dataSnippet: `${updatedMember.firstName} ${updatedMember.lastName} • ${updatedMember.phone || 'Sans tél'} • ${updatedMember.status || 'Actif'}`,
    });
  },

  deleteMember(id: string): void {
    const list = this.getMembers().filter((m) => m.id !== id);
    this.saveMembers(list);
    pushCloudSync('delete_member', { id }, {
      title: 'Membre retiré du registre',
      description: `Suppression de la fiche membre ID ${id}`,
      actionType: 'member_delete',
    });
  },

  getContributions(): Contribution[] {
    try {
      const data = safeGetLocalStorage(STORAGE_KEYS.CONTRIBUTIONS);
      return safeParseArray<Contribution>(data, initialContributions);
    } catch {
      return initialContributions;
    }
  },

  saveContributions(contributions: Contribution[]): void {
    safeSetLocalStorage(STORAGE_KEYS.CONTRIBUTIONS, JSON.stringify(contributions));
  },

  addContribution(contribData: Omit<Contribution, 'id' | 'receiptNumber'>): Contribution {
    const contributions = this.getContributions();
    const randNum = Math.floor(1000 + Math.random() * 9000);
    const receiptNumber = `REC-${new Date().getFullYear()}-${randNum}`;
    const newContrib: Contribution = {
      ...contribData,
      id: `c-${Date.now()}`,
      receiptNumber,
    };
    const updated = [newContrib, ...contributions];
    this.saveContributions(updated);
    pushCloudSync('add_contribution', newContrib, {
      title: `Trésorerie : ${newContrib.type} (${newContrib.amount.toLocaleString()} FCFA)`,
      description: `Reçu ${newContrib.receiptNumber} pour ${newContrib.donorName || 'Fidèle'} (${newContrib.amount.toLocaleString()} FCFA)`,
      actionType: 'treasury_add',
      dataSnippet: `${newContrib.type} • ${newContrib.amount.toLocaleString()} FCFA • ${newContrib.paymentMethod || 'Espèces'}`,
    });
    return newContrib;
  },

  updateContribution(updatedContrib: Contribution): void {
    const contributions = this.getContributions();
    const index = contributions.findIndex((c) => c.id === updatedContrib.id);
    if (index !== -1) {
      contributions[index] = updatedContrib;
    } else {
      contributions.unshift(updatedContrib);
    }
    this.saveContributions(contributions);
    pushCloudSync('update_contribution', updatedContrib, {
      title: 'Versement trésorerie modifié',
      description: `Reçu ${updatedContrib.receiptNumber} (${updatedContrib.amount.toLocaleString()} FCFA)`,
      actionType: 'treasury_update',
    });
  },

  deleteContribution(id: string): void {
    const list = this.getContributions().filter((c) => c.id !== id);
    this.saveContributions(list);
    pushCloudSync('delete_contribution', { id }, {
      title: 'Versement supprimé',
      description: `Annulation du versement ID ${id}`,
      actionType: 'treasury_delete',
    });
  },

  getExpenses(): ChurchExpense[] {
    try {
      const data = safeGetLocalStorage(STORAGE_KEYS.EXPENSES);
      return safeParseArray<ChurchExpense>(data, initialExpenses);
    } catch {
      return initialExpenses;
    }
  },

  saveExpenses(expenses: ChurchExpense[]): void {
    safeSetLocalStorage(STORAGE_KEYS.EXPENSES, JSON.stringify(expenses));
  },

  addExpense(expenseData: Omit<ChurchExpense, 'id' | 'expenseNumber'>): ChurchExpense {
    const expenses = this.getExpenses();
    const randNum = Math.floor(100 + Math.random() * 900);
    const expenseNumber = `DEP-${new Date().getFullYear()}-${randNum}`;
    const newExpense: ChurchExpense = {
      ...expenseData,
      id: `exp-${Date.now()}`,
      expenseNumber,
    };
    const updated = [newExpense, ...expenses];
    this.saveExpenses(updated);
    pushCloudSync('add_expense', newExpense, {
      title: `Dépense : ${newExpense.category} (${newExpense.amount.toLocaleString()} FCFA)`,
      description: `Dépense enregistrée : ${newExpense.title || newExpense.category}`,
      actionType: 'expense_add',
      dataSnippet: `${newExpense.amount.toLocaleString()} FCFA • ${newExpense.category}`,
    });
    return newExpense;
  },

  updateExpense(updatedExpense: ChurchExpense): void {
    const expenses = this.getExpenses();
    const index = expenses.findIndex((e) => e.id === updatedExpense.id);
    if (index !== -1) {
      expenses[index] = updatedExpense;
    } else {
      expenses.unshift(updatedExpense);
    }
    this.saveExpenses(expenses);
    pushCloudSync('save_expenses', expenses, {
      title: 'Dépense modifiée',
      description: `Mise à jour de la dépense ${updatedExpense.expenseNumber}`,
      actionType: 'expense_update',
    });
  },

  deleteExpense(id: string): void {
    const list = this.getExpenses().filter((e) => e.id !== id);
    this.saveExpenses(list);
    pushCloudSync('save_expenses', list, {
      title: 'Dépense supprimée',
      description: `Suppression de la dépense ID ${id}`,
      actionType: 'expense_delete',
    });
  },

  getTrainings(): TrainingProgram[] {
    try {
      const data = safeGetLocalStorage(STORAGE_KEYS.TRAININGS);
      const list = safeParseArray<TrainingProgram>(
        data,
        memoryTrainingsCache || initialTrainingPrograms
      );
      return list.map((prog) => {
        const enriched = enrichProgramWithLessons(prog);
        if (!enriched.documents || enriched.documents.length === 0) {
          const defaults = getInitialDocumentsForProgram(enriched.id);
          if (defaults.length > 0) {
            enriched.documents = defaults;
          } else {
            enriched.documents = enriched.documents || [];
          }
        }
        return enriched;
      });
    } catch {
      const fallback = memoryTrainingsCache || initialTrainingPrograms;
      return fallback.map((prog) => {
        const enriched = enrichProgramWithLessons(prog);
        enriched.documents = getInitialDocumentsForProgram(enriched.id);
        return enriched;
      });
    }
  },

  saveTrainings(trainings: TrainingProgram[], skipCloudPush: boolean = false): void {
    // Strip bulky base64 fileData when storing metadata in localStorage, since binary is safely stored in IndexedDB
    const sanitized: TrainingProgram[] = trainings.map((t) => ({
      ...t,
      documents: t.documents?.map((d) => {
        // If fileData is large (> 100KB), remove it from localStorage entry since it is in IndexedDB
        if (d.fileData && d.fileData.length > 100000) {
          const { fileData: _fileData, ...rest } = d;
          return rest;
        }
        return d;
      })
    }));
    memoryTrainingsCache = sanitized;
    try {
      localStorage.setItem(STORAGE_KEYS.TRAININGS, JSON.stringify(sanitized));
    } catch (err) {
      // QuotaExceededError fallback: strip all inline fileData (stored in IndexedDB) so metadata & code renames always persist
      try {
        const compact: TrainingProgram[] = sanitized.map((t) => ({
          ...t,
          documents: t.documents?.map(({ fileData: _fileData, ...rest }: CourseDocument) => rest),
        }));
        localStorage.setItem(STORAGE_KEYS.TRAININGS, JSON.stringify(compact));
      } catch (retryErr) {
        console.warn('[StorageService] localStorage quota exceeded while saving trainings:', retryErr || err);
      }
    }
    if (!skipCloudPush) {
      pushCloudSync('save_trainings', sanitized);
    }
  },

  addTraining(trainingData: Omit<TrainingProgram, 'id' | 'code'> & { code?: string }): TrainingProgram {
    const trainings = this.getTrainings();
    const randCode = Math.floor(100 + Math.random() * 900);
    const customCode = trainingData.code?.trim().toUpperCase().replace(/\s+/g, '-');
    const churchAcronym = (this.getConfig().acronym || 'GES').replace(/[^a-zA-Z0-9]/g, '').toUpperCase() || 'GES';
    const code = customCode || `${churchAcronym}-${trainingData.category.slice(0, 4).toUpperCase()}-${randCode}`;
    const newTraining: TrainingProgram = {
      ...trainingData,
      id: `prog-${Date.now()}`,
      code,
      documents: trainingData.documents || [],
      updatedAt: new Date().toISOString(),
    };
    const updated = [newTraining, ...trainings];
    this.saveTrainings(updated);
    return newTraining;
  },

  updateTraining(updatedTraining: TrainingProgram): void {
    const currentList = this.getTrainings();
    const stamped: TrainingProgram = {
      ...updatedTraining,
      code: (updatedTraining.code || '').trim().toUpperCase().replace(/\s+/g, '-') || updatedTraining.code,
      updatedAt: new Date().toISOString(),
    };
    const exists = currentList.some((t) => t.id === stamped.id);
    const trainings = exists
      ? currentList.map((t) => (t.id === stamped.id ? stamped : t))
      : [stamped, ...currentList];
    this.saveTrainings(trainings);
  },

  deleteTraining(id: string): void {
    const list = this.getTrainings().filter((t) => t.id !== id);
    this.saveTrainings(list);
  },

  addDocumentToProgram(programId: string, docData: Omit<CourseDocument, 'id' | 'uploadedAt'>): CourseDocument {
    const trainings = this.getTrainings();
    const program = trainings.find((t) => t.id === programId);
    if (!program) throw new Error(`Programme introuvable: ${programId}`);

    const newDoc: CourseDocument = {
      ...docData,
      id: `doc-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      uploadedAt: new Date().toISOString(),
    };

    const currentDocs = program.documents || [];
    program.documents = [newDoc, ...currentDocs];
    this.updateTraining(program);
    return newDoc;
  },

  deleteDocumentFromProgram(programId: string, documentId: string): void {
    const trainings = this.getTrainings();
    const program = trainings.find((t) => t.id === programId);
    if (!program) return;

    program.documents = (program.documents || []).filter((d) => d.id !== documentId);
    this.updateTraining(program);
    deleteDocumentBlob(documentId);
  },

  updateDocumentInProgram(programId: string, updatedDoc: CourseDocument): CourseDocument {
    const trainings = this.getTrainings();
    const program = trainings.find((t) => t.id === programId);
    if (!program) throw new Error(`Programme introuvable: ${programId}`);

    program.documents = (program.documents || []).map((d) =>
      d.id === updatedDoc.id ? updatedDoc : d
    );
    this.updateTraining(program);
    return updatedDoc;
  },

  updateStudentEnrollment(programId: string, enrollment: StudentEnrollment): void {
    const trainings = this.getTrainings();
    const program = trainings.find((t) => t.id === programId);
    if (!program) return;

    const list = [...(program.enrollments || [])];
    const idx = list.findIndex((e) => e.memberId === enrollment.memberId);
    if (idx >= 0) {
      list[idx] = enrollment;
    } else {
      list.push(enrollment);
    }
    program.enrollments = list;
    this.updateTraining(program);
  },

  // --- Church Events & Worship Services Storage ---
  getEvents(): ChurchEvent[] {
    try {
      const data = safeGetLocalStorage(STORAGE_KEYS.EVENTS);
      return safeParseArray<ChurchEvent>(data, initialEvents);
    } catch {
      return initialEvents;
    }
  },

  saveEvents(events: ChurchEvent[]): void {
    safeSetLocalStorage(STORAGE_KEYS.EVENTS, JSON.stringify(events));
  },

  addEvent(eventData: Omit<ChurchEvent, 'id'>): ChurchEvent {
    const events = this.getEvents();
    const newEvent: ChurchEvent = {
      ...eventData,
      id: `evt-${Date.now()}`,
    };
    const updated = [newEvent, ...events];
    this.saveEvents(updated);
    pushCloudSync('add_event', newEvent, {
      title: `Événement créé : ${newEvent.title}`,
      description: `${newEvent.category} (${newEvent.recurrence || 'Culte'}) - Lieu : ${newEvent.location || 'Temple'}`,
      actionType: 'event_add',
    });
    return newEvent;
  },

  updateEvent(updatedEvent: ChurchEvent): void {
    const events = this.getEvents().map((e) =>
      e.id === updatedEvent.id ? updatedEvent : e
    );
    this.saveEvents(events);
    pushCloudSync('update_event', updatedEvent, {
      title: `Événement modifié : ${updatedEvent.title}`,
      description: `Mise à jour du programme ${updatedEvent.title}`,
      actionType: 'event_update',
    });
  },

  deleteEvent(id: string): void {
    const list = this.getEvents().filter((e) => e.id !== id);
    this.saveEvents(list);
    pushCloudSync('delete_event', { id }, {
      title: 'Événement supprimé',
      description: `Suppression du programme ID ${id}`,
      actionType: 'event_delete',
    });
  },

  // --- Service Attendance (Effectifs) Storage ---
  getAttendances(): ServiceAttendance[] {
    try {
      const data = safeGetLocalStorage(STORAGE_KEYS.ATTENDANCE);
      return safeParseArray<ServiceAttendance>(data, initialAttendances);
    } catch {
      return initialAttendances;
    }
  },

  saveAttendances(attendances: ServiceAttendance[]): void {
    safeSetLocalStorage(STORAGE_KEYS.ATTENDANCE, JSON.stringify(attendances));
  },

  addAttendance(data: Omit<ServiceAttendance, 'id'>): ServiceAttendance {
    const attendances = this.getAttendances();
    const total =
      (data.menCount || 0) +
      (data.womenCount || 0) +
      (data.youthCount || 0) +
      (data.childrenCount || 0);
    const newRecord: ServiceAttendance = {
      ...data,
      totalAttendance: total,
      id: `att-${Date.now()}`,
    };
    const updated = [newRecord, ...attendances];
    this.saveAttendances(updated);
    pushCloudSync('save_attendance', newRecord, {
      title: `Présences Culte : ${newRecord.totalAttendance} personnes`,
      description: `Culte du ${newRecord.date} (${newRecord.serviceTitle || newRecord.category || 'Culte'}) : ${newRecord.totalAttendance} présents (H:${newRecord.menCount}, F:${newRecord.womenCount}, E:${newRecord.childrenCount})`,
      actionType: 'attendance_add',
      dataSnippet: `${newRecord.serviceTitle || newRecord.category || 'Culte'} • ${newRecord.totalAttendance} présents`,
    });
    return newRecord;
  },

  updateAttendance(updatedRecord: ServiceAttendance): void {
    const total =
      (updatedRecord.menCount || 0) +
      (updatedRecord.womenCount || 0) +
      (updatedRecord.youthCount || 0) +
      (updatedRecord.childrenCount || 0);
    const finalizedRecord = { ...updatedRecord, totalAttendance: total };
    const list = this.getAttendances().map((a) =>
      a.id === finalizedRecord.id ? finalizedRecord : a
    );
    this.saveAttendances(list);
    pushCloudSync('save_attendance', finalizedRecord, {
      title: `Présences Culte modifiées (${finalizedRecord.totalAttendance} fidèles)`,
      description: `Culte du ${finalizedRecord.date}`,
      actionType: 'attendance_update',
    });
  },

  deleteAttendance(id: string): void {
    const list = this.getAttendances().filter((a) => a.id !== id);
    this.saveAttendances(list);
    pushCloudSync('save_attendance', list, {
      title: 'Feuille de présence supprimée',
      description: 'Rapport de culte supprimé',
      actionType: 'attendance_delete',
    });
  },

  // --- Home Cells (Cellules de Maison) Storage ---
  getHomeCells(): HomeCell[] {
    try {
      const data = safeGetLocalStorage(STORAGE_KEYS.HOME_CELLS);
      if (!data) return initialHomeCells;
      const parsed = safeParseArray<HomeCell>(data, initialHomeCells);
      return parsed.length > 0 ? parsed : initialHomeCells;
    } catch {
      return initialHomeCells;
    }
  },

  saveHomeCells(cells: HomeCell[]): void {
    safeSetLocalStorage(STORAGE_KEYS.HOME_CELLS, JSON.stringify(cells));
  },

  addHomeCell(cellData: Omit<HomeCell, 'id'>): HomeCell {
    const cells = this.getHomeCells();
    const newCell: HomeCell = {
      ...cellData,
      id: `cell-${Date.now()}`,
    };
    const updated = [...cells, newCell];
    this.saveHomeCells(updated);
    pushCloudSync('save_home_cells', updated, {
      title: `Nouvelle Cellule de Maison : ${newCell.name}`,
      description: `Responsable : ${newCell.leader} (${newCell.neighborhood || 'Quartier'})`,
      actionType: 'homecell_add',
    });
    return newCell;
  },

  updateHomeCell(updatedCell: HomeCell, oldFullName?: string): void {
    const cells = this.getHomeCells().map((c) =>
      c.id === updatedCell.id ? updatedCell : c
    );
    this.saveHomeCells(cells);
    pushCloudSync('save_home_cells', cells, {
      title: `Cellule de Maison mise à jour : ${updatedCell.name}`,
      description: `Responsable : ${updatedCell.leader}`,
      actionType: 'homecell_update',
    });

    // If cell identifier/name changed, optionally synchronize members
    if (oldFullName) {
      const newFullName = updatedCell.neighborhood 
        ? `${updatedCell.name} - ${updatedCell.neighborhood}`
        : updatedCell.name;
      
      if (oldFullName !== newFullName) {
        const members = this.getMembers();
        let changed = false;
        const updatedMembers = members.map((m) => {
          if (m.cellGroup === oldFullName || m.cellGroup.includes(updatedCell.name)) {
            changed = true;
            return { ...m, cellGroup: newFullName };
          }
          return m;
        });
        if (changed) {
          this.saveMembers(updatedMembers);
        }
      }
    }
  },

  deleteHomeCell(id: string): void {
    const list = this.getHomeCells().filter((c) => c.id !== id);
    this.saveHomeCells(list);
    pushCloudSync('save_home_cells', list, {
      title: 'Cellule de maison supprimée',
      description: `Suppression de la cellule ID ${id}`,
      actionType: 'homecell_delete',
    });
  },

  // --- Pastoral Care (Cure d'âme) Records ---
  getPastoralCareRecords(): PastoralCareRecord[] {
    try {
      const data = safeGetLocalStorage(STORAGE_KEYS.PASTORAL_CARE);
      return safeParseArray<PastoralCareRecord>(data, []);
    } catch {
      return [];
    }
  },

  savePastoralCareRecords(records: PastoralCareRecord[]): void {
    safeSetLocalStorage(STORAGE_KEYS.PASTORAL_CARE, JSON.stringify(records));
  },

  getPastoralCareRecordsByMember(memberId: string): PastoralCareRecord[] {
    return this.getPastoralCareRecords().filter((r) => r.memberId === memberId);
  },

  addPastoralCareRecord(data: Omit<PastoralCareRecord, 'id' | 'createdAt'>): PastoralCareRecord {
    const records = this.getPastoralCareRecords();
    const newRecord: PastoralCareRecord = {
      ...data,
      id: `cure-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    const updated = [newRecord, ...records];
    this.savePastoralCareRecords(updated);
    pushCloudSync('add_pastoral', newRecord, {
      title: `Suivi Pastoral / Cure d'âme : ${newRecord.memberName || 'Fidèle'}`,
      description: `Entretien par ${newRecord.counselorName || 'Intervenant'}`,
      actionType: 'pastoral_add',
    });
    return newRecord;
  },

  updatePastoralCareRecord(updated: PastoralCareRecord): void {
    const records = this.getPastoralCareRecords();
    const index = records.findIndex((r) => r.id === updated.id);
    if (index !== -1) {
      records[index] = { ...updated, updatedAt: new Date().toISOString() };
    } else {
      records.unshift(updated);
    }
    this.savePastoralCareRecords(records);
    pushCloudSync('add_pastoral', updated, {
      title: `Suivi Pastoral mis à jour : ${updated.memberName || 'Fidèle'}`,
      description: `Cure d'âme par ${updated.counselorName || 'Intervenant'}`,
      actionType: 'pastoral_update',
    });
  },

  deletePastoralCareRecord(id: string): void {
    const list = this.getPastoralCareRecords().filter((r) => r.id !== id);
    this.savePastoralCareRecords(list);
    pushCloudSync('add_pastoral', { id }, {
      title: 'Dossier pastoral supprimé',
      description: `Suppression du dossier ID ${id}`,
      actionType: 'pastoral_delete',
    });
  },

  resetAllToDefault(): void {
    safeSetLocalStorage(STORAGE_KEYS.CONFIG, JSON.stringify(initialChurchConfig));
    safeSetLocalStorage(STORAGE_KEYS.MEMBERS, JSON.stringify(initialMembers));
    safeSetLocalStorage(STORAGE_KEYS.CONTRIBUTIONS, JSON.stringify(initialContributions));
    safeSetLocalStorage(STORAGE_KEYS.EXPENSES, JSON.stringify(initialExpenses));
    safeSetLocalStorage(STORAGE_KEYS.TRAININGS, JSON.stringify(initialTrainingPrograms));
    safeSetLocalStorage(STORAGE_KEYS.EVENTS, JSON.stringify(initialEvents));
    safeSetLocalStorage(STORAGE_KEYS.ATTENDANCE, JSON.stringify(initialAttendances));
    safeSetLocalStorage(STORAGE_KEYS.HOME_CELLS, JSON.stringify(initialHomeCells));
    safeSetLocalStorage(STORAGE_KEYS.PASTORAL_CARE, JSON.stringify([]));
    safeSetLocalStorage(STORAGE_KEYS.ASSETS, JSON.stringify(initialAssets));
    safeSetLocalStorage(STORAGE_KEYS.SCANNED_DOCS, JSON.stringify([]));
  },

  exportBackupJson(): string {
    const payload = {
      config: this.getConfig(),
      branches: this.getBranches(),
      members: this.getMembers(),
      contributions: this.getContributions(),
      expenses: this.getExpenses(),
      trainings: this.getTrainings(),
      events: this.getEvents(),
      attendances: this.getAttendances(),
      homeCells: this.getHomeCells(),
      pastoralCare: this.getPastoralCareRecords(),
      assets: this.getAssets(),
      scannedDocuments: this.getScannedDocuments(),
      exportedAt: new Date().toISOString(),
      version: '2.1',
    };
    return JSON.stringify(payload, null, 2);
  },

  importBackupJson(jsonString: string): boolean {
    try {
      const payload = JSON.parse(jsonString);
      if (payload.branches && Array.isArray(payload.branches)) {
        this.saveBranches(payload.branches);
      }
      if (payload.members && Array.isArray(payload.members)) {
        this.saveMembers(payload.members);
      }
      if (payload.contributions && Array.isArray(payload.contributions)) {
        this.saveContributions(payload.contributions);
      }
      if (payload.expenses && Array.isArray(payload.expenses)) {
        this.saveExpenses(payload.expenses);
      }
      if (payload.trainings && Array.isArray(payload.trainings)) {
        this.saveTrainings(payload.trainings);
      }
      if (payload.events && Array.isArray(payload.events)) {
        this.saveEvents(payload.events);
      }
      if (payload.attendances && Array.isArray(payload.attendances)) {
        this.saveAttendances(payload.attendances);
      }
      if (payload.homeCells && Array.isArray(payload.homeCells)) {
        this.saveHomeCells(payload.homeCells);
      }
      if (payload.pastoralCare && Array.isArray(payload.pastoralCare)) {
        this.savePastoralCareRecords(payload.pastoralCare);
      }
      if (payload.assets && Array.isArray(payload.assets)) {
        this.saveAssets(payload.assets);
      }
      if (payload.scannedDocuments && Array.isArray(payload.scannedDocuments)) {
        this.saveScannedDocuments(payload.scannedDocuments);
      }
      if (payload.config) {
        this.saveConfig(payload.config);
      }
      return true;
    } catch {
      return false;
    }
  },

  // --- App Startup Authentication & Security Password ---
  getAppPassword(): string {
    return safeGetLocalStorage('ges_app_password_v1') || '1234';
  },

  setAppPassword(newPassword: string): void {
    if (newPassword && newPassword.trim()) {
      safeSetLocalStorage('ges_app_password_v1', newPassword.trim());
    }
  },

  verifyAppPassword(candidate: string): boolean {
    const current = this.getAppPassword();
    return candidate.trim() === current.trim();
  },

  isSecurityLockEnabled(): boolean {
    const val = safeGetLocalStorage('ges_app_security_lock_enabled_v1');
    return val !== 'false'; // Enabled by default as requested
  },

  setSecurityLockEnabled(enabled: boolean): void {
    safeSetLocalStorage('ges_app_security_lock_enabled_v1', enabled ? 'true' : 'false');
  },

  // --- Agenda des Visites Pastorales des Membres (avec Rappel & Alarme) ---
  getPastoralVisits(): PastoralVisit[] {
    try {
      const data = safeGetLocalStorage(STORAGE_KEYS.PASTORAL_VISITS);
      if (!data) {
        // Initial sample visits
        const initialVisits: PastoralVisit[] = [
          {
            id: 'visit-1',
            memberId: 'm-3',
            memberName: 'Fatou Rebecca Bakayoko',
            memberPhone: '+225 07 20 30 40 50',
            memberAddress: 'Marcory Residentiel, Rue des Jardins',
            date: new Date().toISOString().slice(0, 10),
            time: '16:00',
            locationType: 'domicile',
            address: 'Marcory Residentiel, Rue des Jardins',
            visitType: 'nouveau_converti',
            visitorName: 'Dr. Emmanuel Kouassi (Pasteur Principal)',
            status: 'planifiee',
            notes: 'Encouragement spirituel suite à son baptême et intégration dans la cellule de maison.',
            alarmMinutes: 0,
            alarmEnabled: false,
            alarmSound: false,
            alarmTriggered: true,
            createdAt: new Date().toISOString(),
          },
          {
            id: 'visit-2',
            memberId: 'm-2',
            memberName: 'Aya Marie-Josée Koffi',
            memberPhone: '+225 05 12 34 56 78',
            memberAddress: 'Cocody Angré 8ème Tranche',
            date: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
            time: '14:30',
            locationType: 'domicile',
            address: 'Cocody Angré 8ème Tranche, près de la pharmacie',
            visitType: 'priere',
            visitorName: 'Pasteur Marc Bahi & Diacre',
            status: 'planifiee',
            notes: 'Prière de sanctification pour la famille et bénédiction des enfants pour la rentrée.',
            alarmMinutes: 0,
            alarmEnabled: false,
            alarmSound: false,
            alarmTriggered: true,
            createdAt: new Date().toISOString(),
          }
        ];
        this.savePastoralVisits(initialVisits);
        return initialVisits;
      }
      return safeParseArray<PastoralVisit>(data, []);
    } catch {
      return [];
    }
  },

  savePastoralVisits(visits: PastoralVisit[]): void {
    safeSetLocalStorage(STORAGE_KEYS.PASTORAL_VISITS, JSON.stringify(visits));
  },

  addPastoralVisit(visit: Omit<PastoralVisit, 'id' | 'createdAt'>): PastoralVisit {
    const visits = this.getPastoralVisits();
    const newVisit: PastoralVisit = {
      ...visit,
      id: `visit-${Date.now()}`,
      createdAt: new Date().toISOString(),
      alarmEnabled: false,
      alarmSound: false,
      alarmTriggered: true,
    };
    visits.unshift(newVisit);
    this.savePastoralVisits(visits);
    pushCloudSync('save_pastoral_visits', visits, {
      title: `Visite Pastorale programmée : ${newVisit.memberName}`,
      description: `Visite ${newVisit.visitType} le ${newVisit.date} à ${newVisit.time}`,
      actionType: 'visit_add',
    });
    return newVisit;
  },

  updatePastoralVisit(updated: PastoralVisit): void {
    const visits = this.getPastoralVisits();
    const index = visits.findIndex((v) => v.id === updated.id);
    if (index !== -1) {
      visits[index] = updated;
      this.savePastoralVisits(visits);
      pushCloudSync('save_pastoral_visits', visits, {
        title: `Visite Pastorale mise à jour : ${updated.memberName}`,
        description: `Statut : ${updated.status} - Notes mises à jour`,
        actionType: 'visit_update',
      });
    }
  },

  deletePastoralVisit(id: string): void {
    const visits = this.getPastoralVisits().filter((v) => v.id !== id);
    this.savePastoralVisits(visits);
    pushCloudSync('save_pastoral_visits', visits, {
      title: 'Visite Pastorale annulée / retirée',
      description: `Suppression visite ID ${id}`,
      actionType: 'visit_delete',
    });
  },

  // Supprimer / Désactiver toutes les alarmes de visites pastorales
  disableAllVisitAlarms(): PastoralVisit[] {
    const visits = this.getPastoralVisits().map((v) => ({
      ...v,
      alarmEnabled: false,
      alarmSound: false,
      alarmTriggered: true,
    }));
    this.savePastoralVisits(visits);
    pushCloudSync('save_pastoral_visits', visits, {
      title: 'Toutes les alarmes de visites pastorales supprimées / désactivées',
      description: 'Alarmes de visites coupées',
      actionType: 'visit_update',
    });
    return visits;
  },

  // Supprimer l'alarme d'une visite pastorale spécifique sans supprimer la fiche de visite
  removeAlarmFromVisit(id: string): PastoralVisit | null {
    const visits = this.getPastoralVisits();
    const index = visits.findIndex((v) => v.id === id);
    if (index !== -1) {
      visits[index] = {
        ...visits[index],
        alarmEnabled: false,
        alarmSound: false,
        alarmTriggered: true,
      };
      this.savePastoralVisits(visits);
      pushCloudSync('save_pastoral_visits', visits, {
        title: `Alarme supprimée pour la visite de ${visits[index].memberName}`,
        description: 'Alarme sonore retirée',
        actionType: 'visit_update',
      });
      return visits[index];
    }
    return null;
  },

  // Activer ou réactiver l'alarme d'une visite
  enableAlarmForVisit(id: string, alarmMinutes = 15): PastoralVisit | null {
    const visits = this.getPastoralVisits();
    const index = visits.findIndex((v) => v.id === id);
    if (index !== -1) {
      visits[index] = {
        ...visits[index],
        alarmEnabled: true,
        alarmSound: true,
        alarmTriggered: false,
        alarmMinutes,
      };
      this.savePastoralVisits(visits);
      pushCloudSync('save_pastoral_visits', visits, {
        title: `Alarme activée pour la visite de ${visits[index].memberName}`,
        description: `Alarme programmée ${alarmMinutes} min avant`,
        actionType: 'visit_update',
      });
      return visits[index];
    }
    return null;
  },

  // --- Archives & Dossier de Stockage des Fichiers Exportés (CSV, Word, PDF, JSON) ---
  getExportArchives(): ExportArchiveItem[] {
    return safeParseArray<ExportArchiveItem>(safeGetLocalStorage(STORAGE_KEYS.EXPORT_ARCHIVES), []);
  },

  saveExportArchives(archives: ExportArchiveItem[]): void {
    safeSetLocalStorage(STORAGE_KEYS.EXPORT_ARCHIVES, JSON.stringify(archives.slice(0, 100)));
  },

  recordExportArchive(item: Omit<ExportArchiveItem, 'id' | 'date'>): ExportArchiveItem {
    const list = this.getExportArchives();
    const newRecord: ExportArchiveItem = {
      ...item,
      id: `archive-${Date.now()}`,
      date: new Date().toISOString(),
    };
    list.unshift(newRecord);
    this.saveExportArchives(list);
    return newRecord;
  },

  deleteExportArchive(id: string): void {
    const list = this.getExportArchives().filter((a) => a.id !== id);
    this.saveExportArchives(list);
  },

  clearExportArchives(): void {
    this.saveExportArchives([]);
  },

  // 1. GESTION DES ÉMARGEMENTS DE LA SAINTE CÈNE
  getCommunionRecords(): CommunionAttendanceRecord[] {
    try {
      const data = safeGetLocalStorage(STORAGE_KEYS.COMMUNION_RECORDS);
      if (data) {
        return safeParseArray<CommunionAttendanceRecord>(data, []);
      }
      // Seed some initial communion records for demo
      const currentYear = new Date().getFullYear();
      const initial: CommunionAttendanceRecord[] = [
        {
          id: 'comm-1',
          memberId: 'm-1',
          memberName: 'Emmanuel Kouassi',
          matricule: 'GES-2023-001',
          year: currentYear,
          month: 1,
          date: `${currentYear}-01-07`,
          officiantName: 'Pasteur Emmanuel Kouassi',
          notes: 'Premier culte de sainte cène de l\'année',
        },
        {
          id: 'comm-2',
          memberId: 'm-2',
          memberName: 'Esther Kouassi',
          matricule: 'GES-2023-002',
          year: currentYear,
          month: 1,
          date: `${currentYear}-01-07`,
          officiantName: 'Pasteur Emmanuel Kouassi',
        },
        {
          id: 'comm-3',
          memberId: 'm-3',
          memberName: 'Jean-Marc Diallo',
          matricule: 'GES-2023-015',
          year: currentYear,
          month: 1,
          date: `${currentYear}-01-07`,
          officiantName: 'Pasteur Emmanuel Kouassi',
        },
        {
          id: 'comm-4',
          memberId: 'm-1',
          memberName: 'Emmanuel Kouassi',
          matricule: 'GES-2023-001',
          year: currentYear,
          month: 2,
          date: `${currentYear}-02-04`,
          officiantName: 'Pasteur Emmanuel Kouassi',
        },
        {
          id: 'comm-5',
          memberId: 'm-2',
          memberName: 'Esther Kouassi',
          matricule: 'GES-2023-002',
          year: currentYear,
          month: 2,
          date: `${currentYear}-02-04`,
          officiantName: 'Pasteur Emmanuel Kouassi',
        },
      ];
      this.saveCommunionRecords(initial);
      return initial;
    } catch (e) {
      console.error('Failed to get communion records:', e);
      return [];
    }
  },

  saveCommunionRecords(records: CommunionAttendanceRecord[]): void {
    safeSetLocalStorage(STORAGE_KEYS.COMMUNION_RECORDS, JSON.stringify(records));
  },

  recordCommunionAttendance(record: Omit<CommunionAttendanceRecord, 'id'>): CommunionAttendanceRecord {
    const list = this.getCommunionRecords();
    // Check if already checked for this member, year, month
    const existingIndex = list.findIndex(
      (r) => r.memberId === record.memberId && r.year === record.year && r.month === record.month
    );
    if (existingIndex >= 0) {
      // Update existing
      list[existingIndex] = { ...list[existingIndex], ...record };
      this.saveCommunionRecords(list);
      return list[existingIndex];
    }
    const newRecord: CommunionAttendanceRecord = {
      ...record,
      id: `comm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    list.unshift(newRecord);
    this.saveCommunionRecords(list);
    pushCloudSync('save_communion', list, {
      title: 'Participation Sainte-Cène enregistrée',
      description: `${newRecord.memberName} (Mois ${newRecord.month}/${newRecord.year})`,
      actionType: 'communion_update',
    });
    return newRecord;
  },

  deleteCommunionAttendance(id: string): void {
    const list = this.getCommunionRecords().filter((r) => r.id !== id);
    this.saveCommunionRecords(list);
    pushCloudSync('save_communion', list, {
      title: 'Présence Sainte-Cène retirée',
      description: `Suppression enregistrement ID ${id}`,
      actionType: 'communion_update',
    });
  },

  // 2. GESTION DES DÉDICACES D'ENFANTS (ECODIM)
  getChildDedications(): ChildDedicationRecord[] {
    try {
      const data = safeGetLocalStorage(STORAGE_KEYS.CHILD_DEDICATIONS);
      if (data) {
        return safeParseArray<ChildDedicationRecord>(data, []);
      }
      const initial: ChildDedicationRecord[] = [
        {
          id: 'dedic-1',
          childFirstName: 'Samuel David',
          childLastName: 'Diallo',
          gender: 'M',
          birthDate: '2025-06-14',
          dedicationDate: '2025-09-21',
          certificateNumber: 'DED-2025-001',
          fatherName: 'Jean-Marc Diallo',
          motherName: 'Sarah Diallo',
          fatherMemberId: 'm-3',
          godparents: 'Dr. Emmanuel & Esther Kouassi',
          officiantPastor: 'Dr. Emmanuel Kouassi (Pasteur Principal)',
          bibleVerseRef: 'Proverbes 22:6',
          bibleVerseText: 'Instruis l\'enfant selon la voie qu\'il doit suivre ; Et quand il sera vieux, il ne s\'en détournera pas.',
          notes: 'Présentation et consécration au Seigneur lors du culte d\'action de grâce.',
        },
      ];
      this.saveChildDedications(initial);
      return initial;
    } catch (e) {
      console.error('Failed to get child dedications:', e);
      return [];
    }
  },

  saveChildDedications(records: ChildDedicationRecord[]): void {
    safeSetLocalStorage(STORAGE_KEYS.CHILD_DEDICATIONS, JSON.stringify(records));
  },

  addChildDedication(record: Omit<ChildDedicationRecord, 'id'>): ChildDedicationRecord {
    const list = this.getChildDedications();
    const newRecord: ChildDedicationRecord = {
      ...record,
      id: `dedic-${Date.now()}`,
    };
    list.unshift(newRecord);
    this.saveChildDedications(list);
    pushCloudSync('save_child_dedications', list, {
      title: `Présentation d'enfant : ${newRecord.childFirstName} ${newRecord.childLastName}`,
      description: `Parents : ${newRecord.fatherName} & ${newRecord.motherName}`,
      actionType: 'dedication_add',
    });
    return newRecord;
  },

  deleteChildDedication(id: string): void {
    const list = this.getChildDedications().filter((d) => d.id !== id);
    this.saveChildDedications(list);
    pushCloudSync('save_child_dedications', list, {
      title: 'Dédicace d\'enfant supprimée',
      description: `Suppression dossier ID ${id}`,
      actionType: 'dedication_delete',
    });
  },

  // 3. GESTION DES SESSIONS DE POINTAGE QR CODE (PRÉSENCES & ABSENCES)
  getAttendanceSessions(): AttendanceScanSession[] {
    return safeParseArray<AttendanceScanSession>(safeGetLocalStorage(STORAGE_KEYS.ATTENDANCE_SESSIONS), []);
  },

  saveAttendanceSessions(sessions: AttendanceScanSession[], skipCloudPush: boolean = false): void {
    safeSetLocalStorage(STORAGE_KEYS.ATTENDANCE_SESSIONS, JSON.stringify(sessions));
    if (!skipCloudPush) {
      pushCloudSync('save_attendance_sessions', sessions);
    }
  },

  upsertAttendanceSession(session: AttendanceScanSession): AttendanceScanSession {
    const list = this.getAttendanceSessions();
    const stamped: AttendanceScanSession = {
      ...session,
      updatedAt: new Date().toISOString(),
    };
    const index = list.findIndex((s) => s.id === stamped.id);
    if (index >= 0) {
      list[index] = stamped;
    } else {
      list.unshift(stamped);
    }
    this.saveAttendanceSessions(list);
    return stamped;
  },

  deleteAttendanceSession(id: string): void {
    const list = this.getAttendanceSessions().filter((s) => s.id !== id);
    this.saveAttendanceSessions(list);
  },

  // 4. SUIVI DES ABSENTS (PROGRAMMATION D'APPELS & VISITES)
  getAbsentFollowUps(): AbsentFollowUpTask[] {
    return safeParseArray<AbsentFollowUpTask>(safeGetLocalStorage(STORAGE_KEYS.ABSENT_FOLLOWUPS), []);
  },

  saveAbsentFollowUps(tasks: AbsentFollowUpTask[], skipCloudPush: boolean = false): void {
    safeSetLocalStorage(STORAGE_KEYS.ABSENT_FOLLOWUPS, JSON.stringify(tasks));
    if (!skipCloudPush) {
      pushCloudSync('save_absent_followups', tasks);
    }
  },

  addAbsentFollowUp(
    taskData: Omit<AbsentFollowUpTask, 'id' | 'createdAt' | 'updatedAt'>
  ): AbsentFollowUpTask {
    const list = this.getAbsentFollowUps();
    const newTask: AbsentFollowUpTask = {
      ...taskData,
      id: `absent-fu-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const updated = [newTask, ...list];
    this.saveAbsentFollowUps(updated);
    return newTask;
  },

  updateAbsentFollowUp(updatedTask: AbsentFollowUpTask): void {
    const list = this.getAbsentFollowUps().map((t) =>
      t.id === updatedTask.id
        ? { ...updatedTask, updatedAt: new Date().toISOString() }
        : t
    );
    this.saveAbsentFollowUps(list);
  },

  deleteAbsentFollowUp(id: string): void {
    const list = this.getAbsentFollowUps().filter((t) => t.id !== id);
    this.saveAbsentFollowUps(list);
  },

  // 5. GESTION DES BIENS & DU PATRIMOINE DE L'ÉGLISE
  getAssets(): ChurchAsset[] {
    try {
      const data = safeGetLocalStorage(STORAGE_KEYS.ASSETS);
      if (!data) {
        return initialAssets;
      }
      return safeParseArray<ChurchAsset>(data, initialAssets);
    } catch {
      return initialAssets;
    }
  },

  saveAssets(assets: ChurchAsset[], skipCloudPush: boolean = false): void {
    try {
      localStorage.setItem(STORAGE_KEYS.ASSETS, JSON.stringify(assets));
    } catch (err) {
      console.warn('[StorageService] Error saving church assets:', err);
    }
    if (!skipCloudPush) {
      pushCloudSync('save_assets', assets);
    }
  },

  addAsset(
    assetData: Omit<ChurchAsset, 'id' | 'inventoryCode' | 'createdAt' | 'updatedAt'> & {
      inventoryCode?: string;
    }
  ): ChurchAsset {
    const existing = this.getAssets();
    const year = new Date().getFullYear();
    const seq = String(existing.length + 1).padStart(3, '0');
    const rand = Math.floor(10 + Math.random() * 90);
    const inventoryCode =
      assetData.inventoryCode && assetData.inventoryCode.trim()
        ? assetData.inventoryCode.trim().toUpperCase()
        : `BIEN-${year}-${seq}-${rand}`;

    const newAsset: ChurchAsset = {
      ...assetData,
      id: `asset-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      inventoryCode,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const updated = [newAsset, ...existing];
    this.saveAssets(updated);
    const modeDesc =
      newAsset.acquisitionMode === 'don_volontaire'
        ? `Don volontaire (${newAsset.donorName || 'Anonyme'})`
        : newAsset.acquisitionMode === 'don_mixte'
        ? `Co-financé (${newAsset.donorName || 'Don + Église'})`
        : newAsset.acquisitionMode === 'pret_determine'
        ? `Prêt durée déterminée (${newAsset.ownerOrLessorName || 'Prêteur'})`
        : newAsset.acquisitionMode === 'pret_indetermine'
        ? `Prêt durée indéterminée (${newAsset.ownerOrLessorName || 'Prêteur'})`
        : newAsset.acquisitionMode === 'location'
        ? `Location / Bail (${newAsset.ownerOrLessorName || 'Bailleur'})`
        : newAsset.acquisitionMode === 'autre_mise_a_disposition'
        ? `${newAsset.dispositionLabel || 'Mise à disposition'} (${newAsset.ownerOrLessorName || 'Partenaire'})`
        : 'Achat sur fonds de l’église';

    pushCloudSync('save_assets', updated, {
      title: `Patrimoine : ${newAsset.name}`,
      description: `${modeDesc} • Qté ${newAsset.quantity}`,
      actionType: 'asset_added',
      dataSnippet: `${newAsset.inventoryCode} • ${(newAsset.unitValue * newAsset.quantity).toLocaleString()} ${newAsset.currency}`,
    });
    return newAsset;
  },

  updateAsset(updatedAsset: ChurchAsset): void {
    const existing = this.getAssets();
    const stamped: ChurchAsset = {
      ...updatedAsset,
      updatedAt: new Date().toISOString(),
    };
    const exists = existing.some((a) => a.id === stamped.id);
    const updated = exists
      ? existing.map((a) => (a.id === stamped.id ? stamped : a))
      : [stamped, ...existing];
    this.saveAssets(updated);
    pushCloudSync('save_assets', updated, {
      title: `Bien mis à jour : ${stamped.name}`,
      description: `${stamped.inventoryCode} • État : ${stamped.condition}`,
      actionType: 'asset_updated',
    });
  },

  deleteAsset(id: string): void {
    const updated = this.getAssets().filter((a) => a.id !== id);
    this.saveAssets(updated);
    pushCloudSync('save_assets', updated, {
      title: 'Bien retiré du patrimoine',
      description: `Suppression du bien ID ${id}`,
      actionType: 'asset_delete',
    });
  },

  // 6. ARCHIVES DES DOCUMENTS SCANNÉS (OPTIONNEL)
  getScannedDocuments(): ScannedDocumentArchive[] {
    return safeParseArray<ScannedDocumentArchive>(safeGetLocalStorage(STORAGE_KEYS.SCANNED_DOCS), []);
  },

  getScannedDocumentsByEntity(entityId: string): ScannedDocumentArchive[] {
    return this.getScannedDocuments().filter((d) => d.linkedEntityId === entityId);
  },

  saveScannedDocuments(docs: ScannedDocumentArchive[]): void {
    safeSetLocalStorage(STORAGE_KEYS.SCANNED_DOCS, JSON.stringify(docs.slice(0, 200)));
  },

  addScannedDocument(doc: ScannedDocumentArchive): ScannedDocumentArchive {
    const list = this.getScannedDocuments();
    const updated = [doc, ...list.filter((item) => item.id !== doc.id)];
    this.saveScannedDocuments(updated);
    return doc;
  },

  deleteScannedDocument(id: string): void {
    const updated = this.getScannedDocuments().filter((d) => d.id !== id);
    this.saveScannedDocuments(updated);
    deleteDocumentBlob(id);
  },

  // 7. GROUPES WHATSAPP & HISTORIQUE DES DIFFUSIONS GROUPÉES
  getWhatsAppGroups(): WhatsAppGroupRecord[] {
    return safeParseArray<WhatsAppGroupRecord>(safeGetLocalStorage(STORAGE_KEYS.WHATSAPP_GROUPS), []);
  },

  saveWhatsAppGroups(groups: WhatsAppGroupRecord[], skipCloudPush: boolean = false): void {
    safeSetLocalStorage(STORAGE_KEYS.WHATSAPP_GROUPS, JSON.stringify(groups));
    if (!skipCloudPush) {
      pushCloudSync('save_whatsapp_groups', groups);
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('ges-whatsapp-groups-updated'));
    }
  },

  addWhatsAppGroup(
    groupData: Omit<WhatsAppGroupRecord, 'id' | 'createdAt' | 'updatedAt'>
  ): WhatsAppGroupRecord {
    const existing = this.getWhatsAppGroups();
    const now = new Date().toISOString();
    const newGroup: WhatsAppGroupRecord = {
      ...groupData,
      id: `wag-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: now,
      updatedAt: now,
    };
    const updated = [newGroup, ...existing];
    this.saveWhatsAppGroups(updated);
    pushCloudSync('save_whatsapp_groups', updated, {
      title: newGroup.isExistingGroupIntegrated
        ? `Groupe WhatsApp intégré : ${newGroup.name}`
        : `Nouveau groupe WhatsApp : ${newGroup.name}`,
      description: newGroup.department
        ? `Département ${newGroup.department}`
        : `Portée : ${newGroup.audienceScope}`,
      actionType: 'sync_update',
    });
    return newGroup;
  },

  updateWhatsAppGroup(updatedGroup: WhatsAppGroupRecord): void {
    const existing = this.getWhatsAppGroups();
    const stamped: WhatsAppGroupRecord = {
      ...updatedGroup,
      updatedAt: new Date().toISOString(),
    };
    const exists = existing.some((g) => g.id === stamped.id);
    const updated = exists
      ? existing.map((g) => (g.id === stamped.id ? stamped : g))
      : [stamped, ...existing];
    this.saveWhatsAppGroups(updated);
  },

  deleteWhatsAppGroup(id: string): void {
    const updated = this.getWhatsAppGroups().filter((g) => g.id !== id);
    this.saveWhatsAppGroups(updated);
  },

  getWhatsAppBroadcasts(): WhatsAppBroadcastRecord[] {
    return safeParseArray<WhatsAppBroadcastRecord>(safeGetLocalStorage(STORAGE_KEYS.WHATSAPP_BROADCASTS), []);
  },

  saveWhatsAppBroadcasts(
    logs: WhatsAppBroadcastRecord[],
    skipCloudPush: boolean = false
  ): void {
    safeSetLocalStorage(STORAGE_KEYS.WHATSAPP_BROADCASTS, JSON.stringify(logs.slice(0, 120)));
    if (!skipCloudPush) {
      pushCloudSync('save_whatsapp_broadcasts', logs.slice(0, 120));
    }
  },

  addWhatsAppBroadcast(
    entry: Omit<WhatsAppBroadcastRecord, 'id' | 'sentAt'>
  ): WhatsAppBroadcastRecord {
    const existing = this.getWhatsAppBroadcasts();
    const created: WhatsAppBroadcastRecord = {
      ...entry,
      id: `wab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sentAt: new Date().toISOString(),
    };
    const updated = [created, ...existing].slice(0, 120);
    this.saveWhatsAppBroadcasts(updated);
    if (entry.groupId) {
      const groups = this.getWhatsAppGroups();
      const target = groups.find((g) => g.id === entry.groupId);
      if (target) {
        this.updateWhatsAppGroup({
          ...target,
          lastBroadcastAt: created.sentAt,
          lastBroadcastMessage: created.message.slice(0, 180),
          broadcastCount: (target.broadcastCount || 0) + 1,
        });
      }
    }
    return created;
  },
};


