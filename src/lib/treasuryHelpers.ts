import { 
  Contribution, 
  ChurchExpense, 
  ChurchConfig, 
  ContributionType, 
  ExpenseCategory, 
  PaymentMethod 
} from '../types';
import { formatCurrency, formatDate } from './formatters';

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

export function getAllContributionTypes(config?: ChurchConfig): string[] {
  const custom = config?.customContributionTypes || [];
  const set = new Set([...DEFAULT_CONTRIBUTION_TYPES, ...custom]);
  return Array.from(set);
}

export function getAllExpenseCategories(config?: ChurchConfig): string[] {
  const custom = config?.customExpenseCategories || [];
  const set = new Set([...DEFAULT_EXPENSE_CATEGORIES, ...custom]);
  return Array.from(set);
}

export function getAllPaymentMethods(config?: ChurchConfig): string[] {
  const custom = config?.customPaymentMethods || [];
  const set = new Set([...DEFAULT_PAYMENT_METHODS, ...custom]);
  return Array.from(set);
}

export type TreasuryPeriod = 'daily' | 'weekly' | 'monthly' | 'yearly';
export type TreasuryPeriodType = TreasuryPeriod;

export interface PeriodicTreasuryReport {
  periodType: TreasuryPeriod;
  periodLabel: string;
  startDate: string;
  endDate: string;
  contributions: Contribution[];
  expenses: ChurchExpense[];
  contributionsCount: number;
  expensesCount: number;
  totalIncome: number;
  totalExpense: number;
  totalExpenses: number;
  netBalance: number;
  incomeByType: { [type: string]: number };
  expenseByCategory: { [cat: string]: number };
  expensesByCategory: { [cat: string]: number };
  incomeByPaymentMethod: { [pm: string]: number };
  expenseByPaymentMethod: { [pm: string]: number };
}

/**
 * Filter entries and compute periodic report
 */
export function buildPeriodicTreasuryReport(
  contributions: Contribution[],
  expenses: ChurchExpense[],
  periodType: TreasuryPeriod,
  referenceDateStr: string // YYYY-MM-DD
): PeriodicTreasuryReport {
  const fallbackDateStr = new Date().toISOString().slice(0, 10);
  const rawDate = new Date(referenceDateStr || fallbackDateStr);
  const refDate = Number.isNaN(rawDate.getTime()) ? new Date() : rawDate;
  const safeDateStr = Number.isNaN(rawDate.getTime()) ? fallbackDateStr : (referenceDateStr || fallbackDateStr);
  let startDate = '';
  let endDate = '';
  let periodLabel = '';

  const pad = (n: number) => String(n).padStart(2, '0');

  if (periodType === 'daily') {
    startDate = safeDateStr;
    endDate = safeDateStr;
    periodLabel = `Journalier - ${formatDate(safeDateStr)}`;
  } else if (periodType === 'weekly') {
    // Get Monday of current week
    const day = refDate.getDay();
    const diffToMonday = day === 0 ? -6 : 1 - day;
    const monday = new Date(refDate);
    monday.setDate(refDate.getDate() + diffToMonday);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);

    startDate = `${monday.getFullYear()}-${pad(monday.getMonth() + 1)}-${pad(monday.getDate())}`;
    endDate = `${sunday.getFullYear()}-${pad(sunday.getMonth() + 1)}-${pad(sunday.getDate())}`;
    periodLabel = `Semaine du ${formatDate(startDate)} au ${formatDate(endDate)}`;
  } else if (periodType === 'monthly') {
    const year = refDate.getFullYear();
    const month = refDate.getMonth(); // 0-indexed
    const lastDayOfMonth = new Date(year, month + 1, 0).getDate();
    startDate = `${year}-${pad(month + 1)}-01`;
    endDate = `${year}-${pad(month + 1)}-${pad(lastDayOfMonth)}`;
    const monthNames = [
      'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
      'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'
    ];
    periodLabel = `Mensuel - ${monthNames[month]} ${year}`;
  } else {
    // yearly
    const year = refDate.getFullYear();
    startDate = `${year}-01-01`;
    endDate = `${year}-12-31`;
    periodLabel = `Annuel - Exercice ${year}`;
  }

  // Filter within bounds
  const filteredContribs = contributions.filter((c) => {
    return c.date >= startDate && c.date <= endDate;
  });

  const filteredExpenses = expenses.filter((e) => {
    return e.date >= startDate && e.date <= endDate;
  });

  const totalIncome = filteredContribs.reduce((sum, c) => sum + c.amount, 0);
  const totalExpense = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);
  const netBalance = totalIncome - totalExpense;

  const incomeByType: { [type: string]: number } = {};
  const incomeByPaymentMethod: { [pm: string]: number } = {};
  filteredContribs.forEach((c) => {
    incomeByType[c.type] = (incomeByType[c.type] || 0) + c.amount;
    incomeByPaymentMethod[c.paymentMethod] = (incomeByPaymentMethod[c.paymentMethod] || 0) + c.amount;
  });

  const expenseByCategory: { [cat: string]: number } = {};
  const expenseByPaymentMethod: { [pm: string]: number } = {};
  filteredExpenses.forEach((e) => {
    expenseByCategory[e.category] = (expenseByCategory[e.category] || 0) + e.amount;
    expenseByPaymentMethod[e.paymentMethod] = (expenseByPaymentMethod[e.paymentMethod] || 0) + e.amount;
  });

  return {
    periodType,
    periodLabel,
    startDate,
    endDate,
    contributions: filteredContribs,
    expenses: filteredExpenses,
    contributionsCount: filteredContribs.length,
    expensesCount: filteredExpenses.length,
    totalIncome,
    totalExpense,
    totalExpenses: totalExpense,
    netBalance,
    incomeByType,
    expenseByCategory,
    expensesByCategory: expenseByCategory,
    incomeByPaymentMethod,
    expenseByPaymentMethod,
  };
}

/**
 * Generate CSV for Periodic Treasury Report
 */
export function exportPeriodicTreasuryCSV(report: PeriodicTreasuryReport, config: ChurchConfig): void {
  const currency = config.currency || 'FCFA';
  const lines: string[] = [];

  // Header information
  lines.push(`"ÉTAT PÉRIODIQUE DE TRÉSORERIE - ${config.churchName || 'Église'} (${config.acronym || 'GES-E-PRO'})"`);
  lines.push(`"Période : ${report.periodLabel}"`);
  lines.push(`"Date de début : ${report.startDate} | Date de fin : ${report.endDate}"`);
  lines.push(`"Devise : ${currency}"`);
  lines.push(`"Généré le : ${new Date().toLocaleString('fr-FR')}"`);
  lines.push('');

  // Summary
  lines.push('"SYNTHÈSE FINANCIÈRE"');
  lines.push(`"Total Recettes (Entrées)";"${report.totalIncome} ${currency}"`);
  lines.push(`"Total Dépenses (Sorties)";"${report.totalExpense} ${currency}"`);
  lines.push(`"Solde Net Périodique";"${report.netBalance} ${currency}"`);
  lines.push('');

  // Income details
  lines.push('"DÉTAIL DES RECETTES & ENTRÉES"');
  lines.push('"Date";"N° Reçu";"Donateur / Membre";"Type d\'Entrée";"Mode de Règlement";"Montant (' + currency + ')";"Culte / Occasion"');
  report.contributions.forEach((c) => {
    lines.push(
      `"${c.date}";"${c.receiptNumber}";"${c.donorName}";"${c.type}";"${c.paymentMethod}";"${c.amount}";"${c.serviceOrCulte || ''}"`
    );
  });
  lines.push('');

  // Expenses details
  lines.push('"DÉTAIL DES DÉPENSES & SORTIES"');
  lines.push('"Date";"N° Pièce";"Motif de la Dépense";"Catégorie";"Bénéficiaire";"Mode de Paiement";"Montant (' + currency + ')"');
  report.expenses.forEach((e) => {
    lines.push(
      `"${e.date}";"${e.expenseNumber}";"${e.title}";"${e.category}";"${e.beneficiary || ''}";"${e.paymentMethod}";"${e.amount}"`
    );
  });

  const csvContent = '\uFEFF' + lines.join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  const cleanLabel = report.periodLabel.toLowerCase().replace(/[^a-z0-9_-]/g, '_');
  link.setAttribute('download', `tresorerie_${report.periodType}_${cleanLabel}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
