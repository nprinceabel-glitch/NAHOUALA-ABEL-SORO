import { AgeGroupId, Department, Member } from '../types';

export interface AgeGroupMeta {
  id: AgeGroupId;
  label: string;
  pluralLabel: string;
  shortLabel: string;
  rangeLabel: string;
  minAge: number;
  maxAge: number;
  ministryHint: string;
  badgeClass: string;
  cardBorderClass: string;
  cardBgClass: string;
  barGradientClass: string;
  dotColorClass: string;
}

export const ACTIVE_AGE_GROUPS: AgeGroupMeta[] = [
  {
    id: 'enfant',
    label: 'Enfant',
    pluralLabel: 'Enfants',
    shortLabel: 'Enfant',
    rangeLabel: '0 - 12 ans',
    minAge: 0,
    maxAge: 12,
    ministryHint: 'ECODIM / École du Dimanche',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    cardBorderClass: 'border-amber-200 hover:border-amber-400',
    cardBgClass: 'bg-amber-50/70',
    barGradientClass: 'bg-gradient-to-r from-amber-400 to-orange-400',
    dotColorClass: 'bg-amber-500',
  },
  {
    id: 'adolescent',
    label: 'Adolescent(e)',
    pluralLabel: 'Adolescents',
    shortLabel: 'Adolescent(e)',
    rangeLabel: '13 - 17 ans',
    minAge: 13,
    maxAge: 17,
    ministryHint: 'Pré-jeunesse & Ados',
    badgeClass: 'bg-violet-50 text-violet-800 border-violet-200',
    cardBorderClass: 'border-violet-200 hover:border-violet-400',
    cardBgClass: 'bg-violet-50/70',
    barGradientClass: 'bg-gradient-to-r from-violet-400 to-purple-500',
    dotColorClass: 'bg-violet-500',
  },
  {
    id: 'jeune',
    label: 'Jeune',
    pluralLabel: 'Jeunes',
    shortLabel: 'Jeune',
    rangeLabel: '18 - 35 ans',
    minAge: 18,
    maxAge: 35,
    ministryHint: 'Jeunesse (Impact)',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
    cardBorderClass: 'border-sky-200 hover:border-sky-400',
    cardBgClass: 'bg-sky-50/70',
    barGradientClass: 'bg-gradient-to-r from-sky-400 to-blue-500',
    dotColorClass: 'bg-sky-500',
  },
  {
    id: 'adulte',
    label: 'Adulte',
    pluralLabel: 'Adultes',
    shortLabel: 'Adulte',
    rangeLabel: '36 - 59 ans',
    minAge: 36,
    maxAge: 59,
    ministryHint: 'Adultes & Piliers',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    cardBorderClass: 'border-emerald-200 hover:border-emerald-400',
    cardBgClass: 'bg-emerald-50/70',
    barGradientClass: 'bg-gradient-to-r from-emerald-400 to-teal-500',
    dotColorClass: 'bg-emerald-500',
  },
  {
    id: 'personne_agee',
    label: 'Personne âgée',
    pluralLabel: 'Personnes âgées',
    shortLabel: 'Aîné(e)',
    rangeLabel: '60 ans et +',
    minAge: 60,
    maxAge: 130,
    ministryHint: 'Aînés & Sages',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
    cardBorderClass: 'border-rose-200 hover:border-rose-400',
    cardBgClass: 'bg-rose-50/70',
    barGradientClass: 'bg-gradient-to-r from-rose-400 to-pink-500',
    dotColorClass: 'bg-rose-500',
  },
];

export const UNKNOWN_AGE_GROUP: AgeGroupMeta = {
  id: 'non_renseigne',
  label: 'Non renseigné',
  pluralLabel: 'Non renseignés',
  shortLabel: 'Non précisé',
  rangeLabel: 'Âge à compléter',
  minAge: -1,
  maxAge: -1,
  ministryHint: 'Date de naissance manquante',
  badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
  cardBorderClass: 'border-slate-200 hover:border-slate-400',
  cardBgClass: 'bg-slate-50',
  barGradientClass: 'bg-slate-400',
  dotColorClass: 'bg-slate-400',
};

export const ALL_AGE_GROUPS: AgeGroupMeta[] = [...ACTIVE_AGE_GROUPS, UNKNOWN_AGE_GROUP];

/**
 * Computes exact completed years from a YYYY-MM-DD (or ISO) birthDate string.
 * Avoids timezone shift issues by parsing date components directly when possible.
 */
export function calculateExactAge(birthDate?: string, referenceDate: Date = new Date()): number | null {
  if (!birthDate || typeof birthDate !== 'string') return null;
  const trimmed = birthDate.trim();
  if (!trimmed) return null;

  let year: number;
  let month: number;
  let day: number;

  const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(trimmed);
  if (isoMatch) {
    year = parseInt(isoMatch[1], 10);
    month = parseInt(isoMatch[2], 10);
    day = parseInt(isoMatch[3], 10);
  } else {
    const frMatch = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(trimmed);
    if (frMatch) {
      day = parseInt(frMatch[1], 10);
      month = parseInt(frMatch[2], 10);
      year = parseInt(frMatch[3], 10);
    } else {
      const parsed = new Date(trimmed);
      if (isNaN(parsed.getTime())) return null;
      year = parsed.getFullYear();
      month = parsed.getMonth() + 1;
      day = parsed.getDate();
    }
  }

  if (isNaN(year) || isNaN(month) || isNaN(day) || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  let age = referenceDate.getFullYear() - year;
  const currentMonth = referenceDate.getMonth() + 1;
  const currentDay = referenceDate.getDate();
  if (currentMonth < month || (currentMonth === month && currentDay < day)) {
    age--;
  }

  if (age < 0 || age > 125) return null;
  return age;
}

export function getAgeGroupMeta(groupId: AgeGroupId): AgeGroupMeta {
  return ALL_AGE_GROUPS.find((g) => g.id === groupId) || UNKNOWN_AGE_GROUP;
}

export function getAgeGroupForAge(age: number): AgeGroupMeta {
  for (const group of ACTIVE_AGE_GROUPS) {
    if (age >= group.minAge && age <= group.maxAge) {
      return group;
    }
  }
  return UNKNOWN_AGE_GROUP;
}

export interface ClassifiedMemberAge {
  age: number | null;
  groupId: AgeGroupId;
  group: AgeGroupMeta;
  label: string;
  genderedLabel: string;
  mentionText: string;
  rangeLabel: string;
  source: 'birthDate' | 'manual' | 'none';
}

export function getGenderedAgeLabel(groupId: AgeGroupId, gender?: 'M' | 'F'): string {
  switch (groupId) {
    case 'enfant':
      return 'Enfant';
    case 'adolescent':
      return gender === 'F' ? 'Adolescente' : gender === 'M' ? 'Adolescent' : 'Adolescent(e)';
    case 'jeune':
      return 'Jeune';
    case 'adulte':
      return 'Adulte';
    case 'personne_agee':
      return 'Personne âgée';
    default:
      return 'Non renseigné';
  }
}

/**
 * Classifies a member into an exact age bracket.
 * Uses exact age from birthDate first; falls back to manual ageCategory if birthDate is unknown.
 */
export function classifyMemberAge(
  member: Pick<Member, 'birthDate' | 'ageCategory' | 'gender'> | null | undefined,
  referenceDate: Date = new Date()
): ClassifiedMemberAge {
  if (!member) {
    return {
      age: null,
      groupId: 'non_renseigne',
      group: UNKNOWN_AGE_GROUP,
      label: UNKNOWN_AGE_GROUP.label,
      genderedLabel: UNKNOWN_AGE_GROUP.label,
      mentionText: 'Non renseigné',
      rangeLabel: UNKNOWN_AGE_GROUP.rangeLabel,
      source: 'none',
    };
  }

  const exactAge = calculateExactAge(member.birthDate, referenceDate);
  if (exactAge !== null) {
    const group = getAgeGroupForAge(exactAge);
    const genderedLabel = getGenderedAgeLabel(group.id, member.gender);
    return {
      age: exactAge,
      groupId: group.id,
      group,
      label: group.label,
      genderedLabel,
      mentionText: `${genderedLabel} (${exactAge} an${exactAge > 1 ? 's' : ''})`,
      rangeLabel: group.rangeLabel,
      source: 'birthDate',
    };
  }

  if (member.ageCategory && member.ageCategory !== 'non_renseigne') {
    const group = getAgeGroupMeta(member.ageCategory);
    const genderedLabel = getGenderedAgeLabel(group.id, member.gender);
    return {
      age: null,
      groupId: group.id,
      group,
      label: group.label,
      genderedLabel,
      mentionText: `${genderedLabel} (${group.rangeLabel})`,
      rangeLabel: group.rangeLabel,
      source: 'manual',
    };
  }

  return {
    age: null,
    groupId: 'non_renseigne',
    group: UNKNOWN_AGE_GROUP,
    label: UNKNOWN_AGE_GROUP.label,
    genderedLabel: UNKNOWN_AGE_GROUP.label,
    mentionText: 'Non renseigné',
    rangeLabel: UNKNOWN_AGE_GROUP.rangeLabel,
    source: 'none',
  };
}

export interface AgeGroupSummaryRow {
  meta: AgeGroupMeta;
  count: number;
  maleCount: number;
  femaleCount: number;
  percentage: number;
}

export interface AgeGroupsSummary {
  totalMembers: number;
  classifiedCount: number;
  knownBirthDateCount: number;
  unknownCount: number;
  averageAge: number | null;
  groups: AgeGroupSummaryRow[];
  countsById: Record<AgeGroupId, number>;
}

export function computeAgeGroupsSummary(
  members: Member[],
  referenceDate: Date = new Date()
): AgeGroupsSummary {
  const countsMap: Record<AgeGroupId, { count: number; male: number; female: number }> = {
    enfant: { count: 0, male: 0, female: 0 },
    adolescent: { count: 0, male: 0, female: 0 },
    jeune: { count: 0, male: 0, female: 0 },
    adulte: { count: 0, male: 0, female: 0 },
    personne_agee: { count: 0, male: 0, female: 0 },
    non_renseigne: { count: 0, male: 0, female: 0 },
  };

  let sumAges = 0;
  let knownBirthDateCount = 0;
  let classifiedCount = 0;

  for (const m of members) {
    const classified = classifyMemberAge(m, referenceDate);
    countsMap[classified.groupId].count += 1;
    if (m.gender === 'F') {
      countsMap[classified.groupId].female += 1;
    } else {
      countsMap[classified.groupId].male += 1;
    }

    if (classified.age !== null) {
      sumAges += classified.age;
      knownBirthDateCount += 1;
    }
    if (classified.groupId !== 'non_renseigne') {
      classifiedCount += 1;
    }
  }

  const totalMembers = members.length;
  const groups: AgeGroupSummaryRow[] = ALL_AGE_GROUPS.map((meta) => {
    const row = countsMap[meta.id];
    return {
      meta,
      count: row.count,
      maleCount: row.male,
      femaleCount: row.female,
      percentage: totalMembers > 0 ? Math.round((row.count / totalMembers) * 100) : 0,
    };
  });

  return {
    totalMembers,
    classifiedCount,
    knownBirthDateCount,
    unknownCount: countsMap.non_renseigne.count,
    averageAge: knownBirthDateCount > 0 ? Math.round(sumAges / knownBirthDateCount) : null,
    groups,
    countsById: {
      enfant: countsMap.enfant.count,
      adolescent: countsMap.adolescent.count,
      jeune: countsMap.jeune.count,
      adulte: countsMap.adulte.count,
      personne_agee: countsMap.personne_agee.count,
      non_renseigne: countsMap.non_renseigne.count,
    },
  };
}

export const DEMOGRAPHIC_DEPARTMENTS: Department[] = [
  'École du Dimanche (Enfants)',
  'Jeunesse (Impact)',
  'Département des Femmes',
  'Département des Hommes',
];

export function isDemographicDepartment(dept?: Department): boolean {
  if (!dept) return false;
  return DEMOGRAPHIC_DEPARTMENTS.includes(dept);
}

/**
 * Resolves the target church department automatically from member age bracket and gender:
 * - Enfant (0-12 ans) -> École du Dimanche (Enfants)
 * - Adolescent(e) (13-17 ans) & Jeune (18-35 ans) -> Jeunesse (Impact)
 * - Adulte (36-59 ans) & Personne âgée (60+) -> Département des Femmes (F) or Département des Hommes (M)
 * - Âge non renseigné -> Département des Femmes (F) or Département des Hommes (M)
 */
export function getRecommendedDepartmentByAgeAndGender(
  member: Pick<Member, 'birthDate' | 'ageCategory' | 'gender'> | null | undefined,
  referenceDate: Date = new Date()
): Department {
  const gender = member?.gender || 'M';
  const classified = classifyMemberAge(member, referenceDate);

  switch (classified.groupId) {
    case 'enfant':
      return 'École du Dimanche (Enfants)';
    case 'adolescent':
    case 'jeune':
      return 'Jeunesse (Impact)';
    case 'adulte':
    case 'personne_agee':
    case 'non_renseigne':
    default:
      return gender === 'F' ? 'Département des Femmes' : 'Département des Hommes';
  }
}

export function explainDepartmentAssignment(
  member: Pick<Member, 'birthDate' | 'ageCategory' | 'gender'> | null | undefined,
  referenceDate: Date = new Date()
): { department: Department; reason: string } {
  const gender = member?.gender || 'M';
  const classified = classifyMemberAge(member, referenceDate);
  const department = getRecommendedDepartmentByAgeAndGender(member, referenceDate);
  const genderLabel = gender === 'F' ? 'Femme' : 'Homme';

  if (classified.groupId === 'enfant') {
    return {
      department,
      reason: `${classified.mentionText} → École du Dimanche (Enfants)`,
    };
  }
  if (classified.groupId === 'adolescent' || classified.groupId === 'jeune') {
    return {
      department,
      reason: `${classified.mentionText} → Jeunesse (Impact)`,
    };
  }
  if (classified.groupId === 'adulte' || classified.groupId === 'personne_agee') {
    return {
      department,
      reason: `${genderLabel} (${classified.mentionText}) → ${department}`,
    };
  }
  return {
    department,
    reason: `${genderLabel} (âge non précisé) → ${department}`,
  };
}

