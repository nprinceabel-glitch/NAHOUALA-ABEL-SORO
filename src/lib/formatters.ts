import { MemberStatus, Department } from '../types';

export function formatCurrency(amount: number, currency: string = 'FCFA'): string {
  const formatted = new Intl.NumberFormat('fr-FR').format(amount);
  if (currency === 'EUR' || currency === '€') return `${formatted} €`;
  if (currency === 'USD' || currency === '$') return `$ ${formatted}`;
  return `${formatted} ${currency}`;
}

export function formatDate(dateString?: string): string {
  if (!dateString) return '-';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    return new Intl.DateTimeFormat('fr-FR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(d);
  } catch {
    return dateString;
  }
}

export function getStatusBadge(status: MemberStatus): { label: string; color: string; bg: string } {
  switch (status) {
    case 'actif':
      return { label: 'Actif', color: 'text-emerald-700', bg: 'bg-emerald-50 border-emerald-200' };
    case 'ancien':
      return { label: 'Ancien / Leader', color: 'text-amber-800', bg: 'bg-amber-50 border-amber-200' };
    case 'nouveau':
      return { label: 'Nouveau Converti', color: 'text-blue-700', bg: 'bg-blue-50 border-blue-200' };
    case 'visiteur':
      return { label: 'Visiteur', color: 'text-purple-700', bg: 'bg-purple-50 border-purple-200' };
    case 'inactif':
      return { label: 'Inactif', color: 'text-slate-600', bg: 'bg-slate-100 border-slate-200' };
    default:
      return { label: status, color: 'text-slate-700', bg: 'bg-slate-100 border-slate-200' };
  }
}

export function getDepartmentColor(dept: Department): string {
  switch (dept) {
    case 'Pastorale':
      return 'bg-amber-100 text-amber-900 border-amber-200';
    case 'Intercession & Délivrance':
      return 'bg-red-100 text-red-900 border-red-200';
    case 'Louange & Adoration':
      return 'bg-indigo-100 text-indigo-900 border-indigo-200';
    case 'Protocole & Accueil':
      return 'bg-blue-100 text-blue-900 border-blue-200';
    case 'Médias & Communication':
      return 'bg-sky-100 text-sky-900 border-sky-200';
    case 'École du Dimanche (Enfants)':
      return 'bg-emerald-100 text-emerald-900 border-emerald-200';
    case 'Jeunesse (Impact)':
      return 'bg-violet-100 text-violet-900 border-violet-200';
    case 'Département des Femmes':
      return 'bg-pink-100 text-pink-900 border-pink-200';
    case 'Département des Hommes':
      return 'bg-teal-100 text-teal-900 border-teal-200';
    case 'Action Sociale & Diaconat':
      return 'bg-orange-100 text-orange-900 border-orange-200';
    default:
      return 'bg-slate-100 text-slate-800 border-slate-200';
  }
}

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
