import { HomeCell, Member } from '../types';

export type NeighborhoodCoverageStatus =
  | 'nucleus_ready'
  | 'covered_needs_dispatch'
  | 'covered_aligned'
  | 'emerging_zone'
  | 'unknown';

export interface NeighborhoodGroupStat {
  neighborhood: string;
  normalizedKey: string;
  cities: string[];
  members: Member[];
  memberCount: number;
  baptizedCount: number;
  leadersCount: number;
  matchingCells: HomeCell[];
  alignedMembers: Member[];
  misalignedMembers: Member[];
  suggestedLeaders: Member[];
  coverageStatus: NeighborhoodCoverageStatus;
}

export interface NeighborhoodSummaryMetrics {
  totalNeighborhoods: number;
  coveredNeighborhoods: number;
  uncoveredNucleusCount: number;
  membersToReassignCount: number;
  unknownNeighborhoodCount: number;
  groups: NeighborhoodGroupStat[];
}

export function normalizeNeighborhoodKey(value?: string): string {
  if (!value) return '';
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[-'’_/.,]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function formatHomeCellLabel(cell: Pick<HomeCell, 'name' | 'neighborhood'>): string {
  return cell.neighborhood ? `${cell.name} - ${cell.neighborhood}` : cell.name;
}

function cleanAddressToNeighborhood(rawAddress?: string): string {
  if (!rawAddress || !rawAddress.trim()) return '';
  // Take segment before first comma or semicolon
  let candidate = rawAddress.split(/[,;]/)[0].trim();
  // Remove trailing house/lot/street markers if preceded by space
  candidate = candidate
    .replace(/\b(villa|lot|ilot|îlot|appt|appartement|porte|bp|face|pres|près|non loin|derriere|derrière|carrefour)\b.*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!candidate) {
    candidate = rawAddress.split(/[,;]/)[0].trim();
  }
  return candidate;
}

/**
 * Extracts the canonical residential neighborhood for a member:
 * 1. Explicit `member.neighborhood` if filled (canonicalized against known cell neighborhoods when equivalent).
 * 2. Match against existing `homeCells` neighborhoods inside `member.address`.
 * 3. Cleaned primary neighborhood extracted from `member.address`.
 * 4. Fallback to `member.city` or 'Non renseigné'.
 */
export function extractMemberNeighborhood(
  member: Pick<Member, 'neighborhood' | 'address' | 'city'>,
  homeCells: HomeCell[] = []
): string {
  const knownCellNeighborhoods = Array.from(
    new Set(homeCells.map((c) => c.neighborhood?.trim()).filter(Boolean) as string[])
  ).sort((a, b) => b.length - a.length);

  if (member.neighborhood && member.neighborhood.trim()) {
    const explicit = member.neighborhood.trim();
    const normExplicit = normalizeNeighborhoodKey(explicit);
    const exactKnown = knownCellNeighborhoods.find(
      (kn) => normalizeNeighborhoodKey(kn) === normExplicit
    );
    return exactKnown || explicit;
  }

  const rawAddress = (member.address || '').trim();
  if (rawAddress) {
    const normAddr = ` ${normalizeNeighborhoodKey(rawAddress)} `;
    for (const kn of knownCellNeighborhoods) {
      const normKn = normalizeNeighborhoodKey(kn);
      if (normKn && normAddr.includes(` ${normKn} `)) {
        return kn;
      }
    }

    const cleaned = cleanAddressToNeighborhood(rawAddress);
    if (cleaned) {
      const normClean = normalizeNeighborhoodKey(cleaned);
      const exactKnown = knownCellNeighborhoods.find(
        (kn) => normalizeNeighborhoodKey(kn) === normClean
      );
      return exactKnown || cleaned;
    }
  }

  if (member.city && member.city.trim()) {
    return member.city.trim();
  }

  return 'Non renseigné';
}

export function findMatchingCellsForNeighborhood(
  neighborhood: string,
  homeCells: HomeCell[]
): HomeCell[] {
  const normNb = normalizeNeighborhoodKey(neighborhood);
  if (!normNb || normNb === 'non renseigne') return [];

  return homeCells.filter((cell) => {
    if (cell.isActive === false) return false;
    const normCellNb = normalizeNeighborhoodKey(cell.neighborhood);
    if (!normCellNb) return false;
    return (
      normCellNb === normNb ||
      normNb.includes(normCellNb) ||
      normCellNb.includes(normNb)
    );
  });
}

export function isMemberInMatchingCell(
  member: Pick<Member, 'cellGroup'>,
  matchingCells: HomeCell[]
): boolean {
  if (!member.cellGroup || matchingCells.length === 0) return false;
  const normMemberCell = normalizeNeighborhoodKey(member.cellGroup);
  return matchingCells.some((cell) => {
    const normLabel = normalizeNeighborhoodKey(formatHomeCellLabel(cell));
    const normName = normalizeNeighborhoodKey(cell.name);
    const normNb = normalizeNeighborhoodKey(cell.neighborhood);
    return (
      normMemberCell === normLabel ||
      (normName && normMemberCell.includes(normName)) ||
      (normNb && normMemberCell.includes(normNb))
    );
  });
}

export function buildNeighborhoodStats(
  members: Member[],
  homeCells: HomeCell[],
  nucleusThreshold: number = 3
): NeighborhoodSummaryMetrics {
  const groupMap = new Map<
    string,
    {
      displayLabel: string;
      cities: Set<string>;
      members: Member[];
    }
  >();

  for (const m of members) {
    const nb = extractMemberNeighborhood(m, homeCells);
    const key = normalizeNeighborhoodKey(nb) || 'non renseigne';
    const existing = groupMap.get(key);
    if (existing) {
      existing.members.push(m);
      if (m.city && m.city.trim()) existing.cities.add(m.city.trim());
    } else {
      const cities = new Set<string>();
      if (m.city && m.city.trim()) cities.add(m.city.trim());
      groupMap.set(key, {
        displayLabel: nb,
        cities,
        members: [m],
      });
    }
  }

  const groups: NeighborhoodGroupStat[] = [];
  let coveredNeighborhoods = 0;
  let uncoveredNucleusCount = 0;
  let membersToReassignCount = 0;
  let unknownNeighborhoodCount = 0;

  for (const [key, entry] of groupMap.entries()) {
    const isUnknown = key === 'non renseigne';
    const matchingCells = isUnknown
      ? []
      : findMatchingCellsForNeighborhood(entry.displayLabel, homeCells);

    const alignedMembers: Member[] = [];
    const misalignedMembers: Member[] = [];

    if (matchingCells.length > 0) {
      coveredNeighborhoods++;
      for (const m of entry.members) {
        if (isMemberInMatchingCell(m, matchingCells)) {
          alignedMembers.push(m);
        } else {
          misalignedMembers.push(m);
        }
      }
      membersToReassignCount += misalignedMembers.length;
    }

    if (isUnknown) {
      unknownNeighborhoodCount += entry.members.length;
    }

    const baptizedCount = entry.members.filter((m) => m.isBaptized).length;
    const leadersCount = entry.members.filter(
      (m) => m.status === 'ancien' || m.status === 'actif'
    ).length;

    const suggestedLeaders = [...entry.members].sort((a, b) => {
      const rank = (m: Member) =>
        (m.status === 'ancien' ? 40 : m.status === 'actif' ? 20 : 0) +
        (m.isBaptized ? 10 : 0) +
        (m.phone ? 5 : 0);
      return rank(b) - rank(a);
    });

    let coverageStatus: NeighborhoodCoverageStatus;
    if (isUnknown) {
      coverageStatus = 'unknown';
    } else if (matchingCells.length > 0) {
      coverageStatus =
        misalignedMembers.length > 0 ? 'covered_needs_dispatch' : 'covered_aligned';
    } else if (entry.members.length >= nucleusThreshold) {
      coverageStatus = 'nucleus_ready';
      uncoveredNucleusCount++;
    } else {
      coverageStatus = 'emerging_zone';
    }

    groups.push({
      neighborhood: entry.displayLabel,
      normalizedKey: key,
      cities: Array.from(entry.cities),
      members: entry.members,
      memberCount: entry.members.length,
      baptizedCount,
      leadersCount,
      matchingCells,
      alignedMembers,
      misalignedMembers,
      suggestedLeaders,
      coverageStatus,
    });
  }

  const priorityOrder: Record<NeighborhoodCoverageStatus, number> = {
    nucleus_ready: 0,
    covered_needs_dispatch: 1,
    emerging_zone: 2,
    covered_aligned: 3,
    unknown: 4,
  };

  groups.sort((a, b) => {
    const pDiff = priorityOrder[a.coverageStatus] - priorityOrder[b.coverageStatus];
    if (pDiff !== 0) return pDiff;
    if (b.memberCount !== a.memberCount) return b.memberCount - a.memberCount;
    return a.neighborhood.localeCompare(b.neighborhood, 'fr');
  });

  return {
    totalNeighborhoods: groups.filter((g) => g.coverageStatus !== 'unknown').length,
    coveredNeighborhoods,
    uncoveredNucleusCount,
    membersToReassignCount,
    unknownNeighborhoodCount,
    groups,
  };
}

const SUGGESTED_CELL_NAMES = [
  'Cellule Espérance',
  'Cellule Lumière',
  'Cellule Shalom',
  'Cellule Canaan',
  'Cellule Bénédiction',
  'Cellule Gloire',
  'Cellule Alliance',
  'Cellule Siloé',
  'Cellule Galilée',
  'Cellule Jourdain',
];

export function suggestNewCellName(neighborhood: string, existingCells: HomeCell[]): string {
  const usedNames = new Set(existingCells.map((c) => normalizeNeighborhoodKey(c.name)));
  const available = SUGGESTED_CELL_NAMES.find(
    (name) => !usedNames.has(normalizeNeighborhoodKey(name))
  );
  if (available) return available;
  const cleanZone = neighborhood.split(/\s+/)[0] || 'Nouveau';
  return `Cellule ${cleanZone}`;
}

export function getKnownNeighborhoodSuggestions(
  members: Member[],
  homeCells: HomeCell[]
): string[] {
  const seen = new Map<string, string>();
  for (const c of homeCells) {
    if (c.neighborhood?.trim()) {
      const k = normalizeNeighborhoodKey(c.neighborhood);
      if (k && !seen.has(k)) seen.set(k, c.neighborhood.trim());
    }
  }
  for (const m of members) {
    const nb = extractMemberNeighborhood(m, homeCells);
    const k = normalizeNeighborhoodKey(nb);
    if (k && k !== 'non renseigne' && !seen.has(k)) {
      seen.set(k, nb);
    }
  }
  return Array.from(seen.values()).sort((a, b) => a.localeCompare(b, 'fr'));
}
