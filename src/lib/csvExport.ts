import { Member, Contribution, ChurchExpense } from '../types';
import { classifyMemberAge } from './ageGroups';
import { extractMemberNeighborhood } from './neighborhoods';

/**
 * Utility to trigger browser download of a CSV file with UTF-8 BOM
 * to ensure perfect accents and special characters in Excel, Numbers and Calc.
 */
export function downloadCSV(filename: string, csvContent: string): void {
  const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function escapeCSV(value: any): string {
  if (value === null || value === undefined) return '""';
  const str = String(value).replace(/"/g, '""');
  return `"${str}"`;
}

/**
 * Export the complete list of all church members with ALL registration fields
 */
export function exportMembersFullCSV(members: Member[], churchAcronym: string = 'GES-E-PRO'): void {
  const headers = [
    'Matricule',
    'Nom',
    'Prénom',
    'Genre',
    'Date de Naissance',
    'Âge (ans)',
    "Tranche d'Âge / Catégorie",
    'Profession',
    'Situation Matrimoniale',
    'Téléphone',
    'Email',
    "Quartier d'Habitation",
    'Adresse Géographique',
    'Ville',
    'Statut Ecclésiastique',
    'Département / Ministère',
    'Cellule de Maison',
    'Baptême par Immersion',
    'Date de Baptême',
    'Lieu de Baptême',
    'Pasteur du Baptême',
    "Date d'Adhésion",
    "Contact d'Urgence",
    'Requêtes de Prière',
    'Notes Pastorales',
  ];

  const rows = members.map((m) => {
    const ageInfo = classifyMemberAge(m);
    return [
      escapeCSV(m.matricule),
      escapeCSV(m.lastName.toUpperCase()),
      escapeCSV(m.firstName),
      escapeCSV(m.gender === 'F' ? 'Femme' : 'Homme'),
      escapeCSV(m.birthDate || ''),
      escapeCSV(ageInfo.age !== null ? String(ageInfo.age) : ''),
      escapeCSV(ageInfo.genderedLabel),
      escapeCSV(m.profession || ''),
      escapeCSV(m.maritalStatus || ''),
      escapeCSV(m.phone || ''),
      escapeCSV(m.email || ''),
      escapeCSV(extractMemberNeighborhood(m)),
      escapeCSV(m.address || ''),
      escapeCSV(m.city || ''),
      escapeCSV(m.status),
      escapeCSV(m.department),
      escapeCSV(m.cellGroup),
      escapeCSV(m.isBaptized ? 'Oui' : 'Non'),
      escapeCSV(m.baptismDate || ''),
      escapeCSV(m.baptismLocation || ''),
      escapeCSV(m.baptismOfficiant || ''),
      escapeCSV(m.joinDate),
      escapeCSV(m.emergencyContact || ''),
      escapeCSV(m.prayerRequests || ''),
      escapeCSV(m.pastoralNotes || ''),
    ];
  });

  const csvContent = [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\r\n');
  const dateStr = new Date().toISOString().slice(0, 10);
  downloadCSV(`membres_complet_${churchAcronym.toLowerCase()}_${dateStr}.csv`, csvContent);
}

/**
 * Export an individual member's registration record in CSV format
 */
export function exportSingleMemberRegistrationCSV(member: Member, churchAcronym: string = 'GES-E-PRO'): void {
  const ageInfo = classifyMemberAge(member);
  const headers = ['Champ', 'Information Membre'];
  const rows = [
    ['Matricule', member.matricule],
    ['Nom de famille', member.lastName.toUpperCase()],
    ['Prénom(s)', member.firstName],
    ['Genre', member.gender === 'F' ? 'Femme' : 'Homme'],
    ['Date de naissance', member.birthDate || '-'],
    ['Âge exact', ageInfo.age !== null ? `${ageInfo.age} ans` : '-'],
    ["Tranche d'âge / Catégorie", ageInfo.mentionText],
    ['Profession / Activité', member.profession || '-'],
    ['Situation matrimoniale', member.maritalStatus || '-'],
    ['Téléphone portable', member.phone || '-'],
    ['Email', member.email || '-'],
    ["Quartier d'habitation", extractMemberNeighborhood(member)],
    ['Adresse géographique', member.address || '-'],
    ['Ville de résidence', member.city || '-'],
    ['Statut ecclésiastique', member.status],
    ['Département / Ministère', member.department],
    ['Cellule de maison', member.cellGroup],
    ['Baptême par immersion', member.isBaptized ? 'OUI' : 'NON'],
    ['Date de baptême', member.baptismDate || '-'],
    ['Lieu de baptême', member.baptismLocation || '-'],
    ['Pasteur ayant fait le baptême', member.baptismOfficiant || '-'],
    ["Date d'adhésion", member.joinDate],
    ["Contact d'urgence", member.emergencyContact || '-'],
    ['Requêtes de prière', member.prayerRequests || '-'],
    ['Notes pastorales', member.pastoralNotes || '-'],
  ];

  const csvContent = [headers.join(';'), ...rows.map(([k, v]) => `${escapeCSV(k)};${escapeCSV(v)}`)].join('\r\n');
  const cleanName = `${member.lastName}_${member.firstName}`.replace(/[^a-zA-Z0-9_-]/g, '_');
  downloadCSV(`fiche_inscription_${cleanName}_${member.matricule}.csv`, csvContent);
}

/**
 * Export the complete list of contributions / treasury income
 */
export function exportContributionsFullCSV(contributions: Contribution[], churchAcronym: string = 'GES-E-PRO'): void {
  const headers = [
    'N° Reçu',
    'Date',
    'Donateur / Contributeur',
    "Type d'Entrée",
    'Mode de Paiement',
    'Compte Récepteur',
    'Réf Transaction / Paiement',
    'Montant',
    'Devise',
    'Culte / Réunion',
    'Statut',
    'Enregistré par',
    'Notes & Remarques',
  ];

  const rows = contributions.map((c) => [
    escapeCSV(c.receiptNumber),
    escapeCSV(c.date),
    escapeCSV(c.donorName),
    escapeCSV(c.type),
    escapeCSV(c.paymentMethod),
    escapeCSV(c.paymentAccount || ''),
    escapeCSV(c.transactionRef || ''),
    c.amount,
    escapeCSV(c.currency),
    escapeCSV(c.serviceOrCulte),
    escapeCSV(c.status),
    escapeCSV(c.recordedBy),
    escapeCSV(c.notes || ''),
  ]);

  const csvContent = [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\r\n');
  const dateStr = new Date().toISOString().slice(0, 10);
  downloadCSV(`tresorerie_recettes_${churchAcronym.toLowerCase()}_${dateStr}.csv`, csvContent);
}

/**
 * Export the complete list of church expenses
 */
export function exportExpensesFullCSV(expenses: ChurchExpense[], churchAcronym: string = 'GES-E-PRO'): void {
  const headers = [
    'N° Dépense',
    'Date',
    'Motif / Libellé de la Dépense',
    'Catégorie de Dépense',
    'Montant',
    'Devise',
    'Mode de Paiement',
    'Bénéficiaire / Fournisseur',
    'N° Facture / Pièce Justificative',
    'Culte / Occasion',
    'Statut',
    'Enregistré par',
    'Validé par',
    'Notes & Observations',
  ];

  const rows = expenses.map((e) => [
    escapeCSV(e.expenseNumber),
    escapeCSV(e.date),
    escapeCSV(e.title),
    escapeCSV(e.category),
    e.amount,
    escapeCSV(e.currency),
    escapeCSV(e.paymentMethod),
    escapeCSV(e.beneficiary || ''),
    escapeCSV(e.receiptRef || ''),
    escapeCSV(e.serviceOrOccasion || ''),
    escapeCSV(e.status),
    escapeCSV(e.recordedBy),
    escapeCSV(e.approvedBy || ''),
    escapeCSV(e.notes || ''),
  ]);

  const csvContent = [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\r\n');
  const dateStr = new Date().toISOString().slice(0, 10);
  downloadCSV(`depenses_eglise_${churchAcronym.toLowerCase()}_${dateStr}.csv`, csvContent);
}

/**
 * Export full chronological treasury general ledger combining both Income and Expenses
 */
export function exportTreasuryLedgerFullCSV(
  contributions: Contribution[],
  expenses: ChurchExpense[],
  churchAcronym: string = 'GES-E-PRO'
): void {
  type LedgerItem = {
    date: string;
    ref: string;
    nature: 'RECETTE' | 'DÉPENSE';
    title: string;
    categoryOrType: string;
    beneficiaryOrDonor: string;
    method: string;
    inflow: number;
    outflow: number;
    status: string;
    notes: string;
  };

  const ledger: LedgerItem[] = [];

  contributions.forEach((c) => {
    ledger.push({
      date: c.date,
      ref: c.receiptNumber,
      nature: 'RECETTE',
      title: `Contribution - ${c.type}`,
      categoryOrType: c.type,
      beneficiaryOrDonor: c.donorName,
      method: c.paymentMethod,
      inflow: c.amount,
      outflow: 0,
      status: c.status,
      notes: c.notes || '',
    });
  });

  expenses.forEach((e) => {
    ledger.push({
      date: e.date,
      ref: e.expenseNumber,
      nature: 'DÉPENSE',
      title: e.title,
      categoryOrType: e.category,
      beneficiaryOrDonor: e.beneficiary || '',
      method: e.paymentMethod,
      inflow: 0,
      outflow: e.amount,
      status: e.status,
      notes: e.notes || '',
    });
  });

  // Sort chronologically ascending
  ledger.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  let runningBalance = 0;

  const headers = [
    'Date',
    'N° Pièce',
    'Flux',
    'Libellé / Opération',
    'Catégorie / Type',
    'Tiers (Donateur ou Bénéficiaire)',
    'Moyen de Règlement',
    'Recette (+)',
    'Dépense (-)',
    'Solde Cumulé',
    'Statut',
    'Notes',
  ];

  const rows = ledger.map((item) => {
    runningBalance += item.inflow - item.outflow;
    return [
      escapeCSV(item.date),
      escapeCSV(item.ref),
      escapeCSV(item.nature),
      escapeCSV(item.title),
      escapeCSV(item.categoryOrType),
      escapeCSV(item.beneficiaryOrDonor),
      escapeCSV(item.method),
      item.inflow > 0 ? item.inflow : 0,
      item.outflow > 0 ? item.outflow : 0,
      runningBalance,
      escapeCSV(item.status),
      escapeCSV(item.notes),
    ];
  });

  const csvContent = [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\r\n');
  const dateStr = new Date().toISOString().slice(0, 10);
  downloadCSV(`grand_livre_tresorerie_${churchAcronym.toLowerCase()}_${dateStr}.csv`, csvContent);
}
