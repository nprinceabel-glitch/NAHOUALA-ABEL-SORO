import React, { useState, useEffect } from 'react';
import { Member, ChurchConfig, Contribution, ChurchExpense, ChurchEvent, TrainingProgram } from '../types';
import { StorageService } from '../services/storage';
import { FileStorageService } from '../services/fileStorageService';
import { formatDate, formatCurrency } from '../lib/formatters';
import { 
  X, 
  Download, 
  FileCode, 
  FileSpreadsheet, 
  FileText, 
  Printer, 
  Check, 
  Layers, 
  Sparkles,
  ShieldCheck,
  Calendar,
  Users,
  FolderOpen,
  HardDrive,
  HandCoins,
  GraduationCap,
  Heart
} from 'lucide-react';

export type ExportRubric = 'members' | 'treasury' | 'events' | 'trainings' | 'full';
export type ExportFormat = 'csv' | 'json' | 'word' | 'pdf';

interface UnifiedExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  members: Member[];
  config: ChurchConfig;
  contributions?: Contribution[];
  expenses?: ChurchExpense[];
  events?: ChurchEvent[];
  trainings?: TrainingProgram[];
  initialRubric?: ExportRubric;
  allowedRubrics?: ExportRubric[];
  onOpenPrintA4?: () => void;
  onOpenStorageFolder?: () => void;
}

export const UnifiedExportModal: React.FC<UnifiedExportModalProps> = ({
  isOpen,
  onClose,
  members,
  config,
  contributions = [],
  expenses = [],
  events = [],
  trainings = [],
  initialRubric = 'members',
  allowedRubrics,
  onOpenPrintA4,
  onOpenStorageFolder,
}) => {
  const effectiveAllowed = allowedRubrics && allowedRubrics.length > 0 ? allowedRubrics : undefined;
  const [selectedRubric, setSelectedRubric] = useState<ExportRubric>(() => {
    if (effectiveAllowed && !effectiveAllowed.includes(initialRubric)) return effectiveAllowed[0];
    return initialRubric;
  });
  const [selectedFormat, setSelectedFormat] = useState<ExportFormat>('csv');
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (effectiveAllowed && !effectiveAllowed.includes(initialRubric)) {
      setSelectedRubric(effectiveAllowed[0]);
    } else if (initialRubric) {
      setSelectedRubric(initialRubric);
    }
  }, [initialRubric, isOpen, effectiveAllowed]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const dateStr = new Date().toISOString().slice(0, 10);
  const safeChurchName = (config.acronym || config.churchName || 'EGLISE').replace(/[^a-zA-Z0-9]/g, '_');

  // 1. Export CSV
  const handleExportCSV = () => {
    let headers: string[] = [];
    let rows: (string | number)[][] = [];
    let fileName = '';
    let description = '';

    if (selectedRubric === 'members') {
      fileName = `Membres_${safeChurchName}_${dateStr}.csv`;
      description = `Export Membres & Fidèles (${members.length} enregistrements)`;
      headers = [
        'Matricule', 'Nom', 'Prénom', 'Genre', 'Téléphone', 'Email', 'Ville', 'Adresse',
        'Profession', 'Statut', 'Département', 'Cellule de Maison', 'Baptisé', 'Date Baptême', 'Lieu Baptême', 'Pasteur Baptême',
        'Communauté d\'origine', 'Ville d\'origine', 'Motif de départ', 'Contact référent', 'Temps de séjour'
      ];
      rows = members.map((m) => [
        `"${m.matricule || ''}"`, `"${m.lastName || ''}"`, `"${m.firstName || ''}"`, `"${m.gender || ''}"`,
        `"${m.phone || ''}"`, `"${m.email || ''}"`, `"${m.city || ''}"`, `"${m.address || ''}"`,
        `"${m.profession || ''}"`, `"${m.status || ''}"`, `"${m.department || ''}"`, `"${m.cellGroup || ''}"`,
        `"${m.isBaptized ? 'OUI' : 'NON'}"`, `"${m.baptismDate || ''}"`, `"${m.baptismLocation || ''}"`, `"${m.baptismOfficiant || ''}"`,
        `"${m.originChurchName || ''}"`, `"${m.originCity || ''}"`, `"${m.departureReason || ''}"`,
        `"${m.originContactPerson || ''}"`, `"${m.stayDuration || ''}"`
      ]);
    } else if (selectedRubric === 'treasury') {
      fileName = `Tresorerie_${safeChurchName}_${dateStr}.csv`;
      description = `Export Trésorerie & Recettes (${contributions.length} recettes, ${expenses.length} dépenses)`;
      headers = ['Type Flux', 'Numéro Reçu/Réf', 'Donateur/Bénéficiaire', 'Type/Motif', 'Moyen Paiement', 'Montant', 'Devise', 'Date', 'Notes'];
      const cRows = contributions.map((c) => [
        '"RECETTE"', `"${c.receiptNumber || ''}"`, `"${c.donorName || ''}"`, `"${c.type || ''}"`,
        `"${c.paymentMethod || ''}"`, c.amount, `"${config.currency}"`, `"${c.date || ''}"`, `"${c.notes || ''}"`
      ]);
      const eRows = expenses.map((e) => [
        '"DEPENSE"', `"${e.receiptNumber || ''}"`, `"${e.beneficiary || ''}"`, `"${e.category || ''}"`,
        `"${e.paymentMethod || ''}"`, -e.amount, `"${config.currency}"`, `"${e.date || ''}"`, `"${e.description || ''}"`
      ]);
      rows = [...cRows, ...eRows];
    } else if (selectedRubric === 'events') {
      fileName = `Cultes_Agenda_${safeChurchName}_${dateStr}.csv`;
      description = `Export Cultes & Événements (${events.length} événements)`;
      headers = ['Titre Culte/Événement', 'Type', 'Date Début', 'Heure', 'Lieu', 'Orateur Principal', 'Description'];
      rows = events.map((ev) => [
        `"${ev.title || ''}"`, `"${ev.type || ''}"`, `"${ev.startDate || ''}"`, `"${ev.startTime || ''}"`,
        `"${ev.location || ''}"`, `"${ev.speaker || ''}"`, `"${ev.description || ''}"`
      ]);
    } else if (selectedRubric === 'trainings') {
      fileName = `Formations_${safeChurchName}_${dateStr}.csv`;
      description = `Export Formations & Discipulat (${trainings.length} programmes)`;
      headers = ['Titre Formation', 'Description', 'Formateur', 'Durée', 'Niveau', 'Modules'];
      rows = trainings.map((t) => [
        `"${t.title || ''}"`, `"${t.description || ''}"`, `"${t.instructor || ''}"`,
        `"${t.duration || ''}"`, `"${t.level || ''}"`, `"${t.modules?.length || 0} modules"`
      ]);
    } else {
      // Full CSV consolidated
      fileName = `Sauvegarde_Consolidee_${safeChurchName}_${dateStr}.csv`;
      description = `Sauvegarde consolidée système GES-E-PRO`;
      headers = ['Rubrique', 'Identifiant/Réf', 'Désignation', 'Détails', 'Date'];
      const mRows = members.map(m => ['"MEMBRE"', `"${m.matricule}"`, `"${m.lastName} ${m.firstName}"`, `"${m.phone} - ${m.department}"`, `"${m.joinDate}"`]);
      const cRows = contributions.map(c => ['"TRESORERIE"', `"${c.receiptNumber}"`, `"${c.donorName} (${c.amount} ${config.currency})"`, `"${c.type}"`, `"${c.date}"`]);
      const evRows = events.map(ev => ['"CULTE_AGENDA"', `"${ev.id}"`, `"${ev.title}"`, `"${ev.location || ''}"`, `"${ev.startDate}"`]);
      rows = [...mRows, ...cRows, ...evRows];
    }

    const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map(r => r.join(';'))].join('\n');
    FileStorageService.downloadAndArchive({
      fileName,
      content: csvContent,
      mimeType: 'text/csv;charset=utf-8;',
      format: 'csv',
      recordCount: rows.length,
      description,
    });
  };

  // 2. Export JSON
  const handleExportJSON = () => {
    let payload: any = {};
    let fileName = '';
    let description = '';

    if (selectedRubric === 'members') {
      fileName = `Membres_${safeChurchName}_${dateStr}.json`;
      description = `Export JSON Membres (${members.length} membres)`;
      payload = { exportType: 'GES_E_PRO_MEMBERS', generatedAt: new Date().toISOString(), church: config, totalMembers: members.length, members };
    } else if (selectedRubric === 'treasury') {
      fileName = `Tresorerie_${safeChurchName}_${dateStr}.json`;
      description = `Export JSON Trésorerie (${contributions.length} recettes, ${expenses.length} dépenses)`;
      payload = { exportType: 'GES_E_PRO_TREASURY', generatedAt: new Date().toISOString(), church: config, contributions, expenses };
    } else if (selectedRubric === 'events') {
      fileName = `Cultes_Agenda_${safeChurchName}_${dateStr}.json`;
      description = `Export JSON Cultes & Agenda (${events.length} événements)`;
      payload = { exportType: 'GES_E_PRO_EVENTS', generatedAt: new Date().toISOString(), church: config, events };
    } else if (selectedRubric === 'trainings') {
      fileName = `Formations_${safeChurchName}_${dateStr}.json`;
      description = `Export JSON Formations (${trainings.length} cours)`;
      payload = { exportType: 'GES_E_PRO_TRAININGS', generatedAt: new Date().toISOString(), church: config, trainings };
    } else {
      fileName = `Sauvegarde_Complete_${safeChurchName}_${dateStr}.json`;
      description = `Sauvegarde Complète Intégrale GES-E-PRO`;
      payload = { exportType: 'GES_E_PRO_FULL_BACKUP', generatedAt: new Date().toISOString(), church: config, members, contributions, expenses, events, trainings };
    }

    const jsonStr = JSON.stringify(payload, null, 2);
    FileStorageService.downloadAndArchive({
      fileName,
      content: jsonStr,
      mimeType: 'application/json;charset=utf-8;',
      format: 'json',
      recordCount: Array.isArray(payload.members) ? payload.members.length : 1,
      description,
    });
  };

  // 3. Export Word (.doc)
  const handleExportWord = () => {
    let title = '';
    let tableHeaders: string[] = [];
    let tableRows: string[] = [];
    let fileName = '';
    let description = '';

    if (selectedRubric === 'members') {
      fileName = `Repertoire_Membres_${safeChurchName}_${dateStr}.doc`;
      description = `Rapport Officiel Word des Membres (${members.length} fidèles)`;
      title = 'RÉPERTOIRE OFFICIEL DES MEMBRES & FIDÈLES';
      tableHeaders = ['N°', 'Matricule', 'Nom & Prénom', 'Téléphone', 'Ville', 'Département', 'Cellule', 'Statut'];
      tableRows = members.map((m, i) => `
        <tr>
          <td>${i + 1}</td>
          <td><b>${m.matricule}</b></td>
          <td><b>${m.lastName}</b> ${m.firstName}</td>
          <td>${m.phone || '-'}</td>
          <td>${m.city || '-'}</td>
          <td>${m.department || '-'}</td>
          <td>${m.cellGroup || '-'}</td>
          <td>${m.status}</td>
        </tr>
      `);
    } else if (selectedRubric === 'treasury') {
      fileName = `Livre_Tresorerie_${safeChurchName}_${dateStr}.doc`;
      description = `État Officiel Word de Trésorerie (${contributions.length} reçus)`;
      title = 'LIVRE JOURNALIER DE TRÉSORERIE & FINANCES';
      tableHeaders = ['Date', 'Reçu/Réf', 'Nature Flux', 'Donateur/Bénéficiaire', 'Montant', 'Moyen'];
      const cRows = contributions.map(c => `
        <tr>
          <td>${c.date}</td>
          <td><b>${c.receiptNumber}</b></td>
          <td style="color: #166534; font-weight: bold;">+ RECETTE (${c.type})</td>
          <td>${c.donorName}</td>
          <td style="color: #166534; font-weight: bold;">+${c.amount.toLocaleString('fr-FR')} ${config.currency}</td>
          <td>${c.paymentMethod}</td>
        </tr>
      `);
      tableRows = cRows;
    } else if (selectedRubric === 'events') {
      fileName = `Agenda_Cultes_${safeChurchName}_${dateStr}.doc`;
      description = `Programme Officiel des Cultes et Réunions`;
      title = 'PROGRAMME OFFICIEL DES CULTES & ACTIVITÉS';
      tableHeaders = ['Date', 'Horaire', 'Culte / Réunion', 'Lieu', 'Orateur', 'Description'];
      tableRows = events.map(ev => `
        <tr>
          <td>${ev.startDate}</td>
          <td>${ev.startTime || '09:00'}</td>
          <td><b>${ev.title}</b></td>
          <td>${ev.location || 'Temple'}</td>
          <td>${ev.speaker || 'Pasteur'}</td>
          <td>${ev.description || '-'}</td>
        </tr>
      `);
    } else {
      fileName = `Rapport_Global_${safeChurchName}_${dateStr}.doc`;
      description = `Rapport Global de Synthèse Paroissiale`;
      title = 'SYNTHÈSE COMPLÈTE DE LA PAROISSE';
      tableHeaders = ['Rubrique', 'Statistiques', 'Détails'];
      tableRows = [
        `<tr><td>Membres</td><td>${members.length} fidèles</td><td>Enregistrés dans le répertoire central</td></tr>`,
        `<tr><td>Recettes</td><td>${contributions.length} reçus émis</td><td>Dîmes, offrandes et souscriptions</td></tr>`,
        `<tr><td>Dépenses</td><td>${expenses.length} dépenses</td><td>Charges, loyers et soutiens</td></tr>`,
        `<tr><td>Cultes & Agenda</td><td>${events.length} événements</td><td>Programmes et réunions spirituelles</td></tr>`,
      ];
    }

    const wordContent = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head>
        <meta charset='utf-8'>
        <title>${title} - ${config.churchName}</title>
        <style>
          body { font-family: Calibri, Arial, sans-serif; margin: 25px; color: #0f172a; }
          .header { text-align: center; border-bottom: 2px solid #b45309; padding-bottom: 15px; margin-bottom: 20px; }
          .church-name { font-size: 20pt; font-weight: bold; color: #0f172a; text-transform: uppercase; }
          .title { font-size: 14pt; color: #b45309; font-weight: bold; margin-top: 5px; }
          table { width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 11px; }
          th { background-color: #0f172a; color: #ffffff; padding: 6px; text-align: left; }
          td { border: 1px solid #cbd5e1; padding: 6px; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="church-name">${config.churchName.toUpperCase()}</div>
          <div class="title">${title}</div>
          <p style="font-size: 10px; color: #64748b;">Édité le ${new Date().toLocaleDateString('fr-FR')} • Système GES-E-PRO</p>
        </div>
        <table>
          <thead>
            <tr>${tableHeaders.map(h => `<th>${h}</th>`).join('')}</tr>
          </thead>
          <tbody>
            ${tableRows.join('')}
          </tbody>
        </table>
      </body>
      </html>
    `;

    FileStorageService.downloadAndArchive({
      fileName,
      content: wordContent,
      mimeType: 'application/msword;charset=utf-8',
      format: 'word',
      recordCount: tableRows.length,
      description,
    });
  };

  // 4. Export PDF / Printable A4
  const handleExportPDF = () => {
    if (onOpenPrintA4) {
      onClose();
      onOpenPrintA4();
    } else {
      window.print();
    }
  };

  const handleTriggerExport = () => {
    setIsExporting(true);
    setTimeout(() => {
      try {
        if (selectedFormat === 'csv') handleExportCSV();
        else if (selectedFormat === 'json') handleExportJSON();
        else if (selectedFormat === 'word') handleExportWord();
        else if (selectedFormat === 'pdf') handleExportPDF();

        setExportSuccess(`Fichier ${selectedFormat.toUpperCase()} téléchargé et sauvegardé dans le stockage.`);
        setTimeout(() => setExportSuccess(null), 4000);
      } catch (err: any) {
        alert('Erreur lors de l’export : ' + (err?.message || 'Inconnue'));
      } finally {
        setIsExporting(false);
      }
    }, 250);
  };

  return (
    <div 
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 animate-in fade-in"
      onClick={onClose}
    >
      <div 
        className="relative bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-3xl overflow-hidden my-auto flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white p-5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/30 text-amber-400 flex items-center justify-center">
              <Download className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black font-serif flex items-center gap-2">
                <span>Centre d'Exportation Multi-Rubriques</span>
                <span className="bg-amber-500/20 text-amber-300 text-[10px] font-bold px-2 py-0.5 rounded-full border border-amber-500/30">
                  Tous Formats
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Exportez vos données vers Excel, Word, JSON ou PDF avec archivage automatique
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Success Alert */}
        {exportSuccess && (
          <div className="bg-emerald-600 text-white text-xs px-4 py-2.5 font-bold flex items-center justify-center gap-2 animate-in slide-in-from-top">
            <Check className="w-4 h-4 stroke-[3]" />
            <span>{exportSuccess}</span>
          </div>
        )}

        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1 min-h-0 text-xs">
          
          {/* Rubric Selector */}
          <div className="space-y-2">
            <label className="text-xs font-black uppercase text-slate-700 tracking-wider flex items-center gap-2">
              <Layers className="w-4 h-4 text-amber-600" />
              <span>1. Choisir la Rubrique à Exporter</span>
            </label>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {(!effectiveAllowed || effectiveAllowed.includes('members')) && (
                <button
                  type="button"
                  onClick={() => setSelectedRubric('members')}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                    selectedRubric === 'members'
                      ? 'bg-amber-50 border-amber-500 ring-2 ring-amber-400/40 shadow-xs'
                      : 'bg-white border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Users className={`w-5 h-5 mb-1.5 ${selectedRubric === 'members' ? 'text-amber-600' : 'text-slate-500'}`} />
                  <div className="font-bold text-slate-900 text-xs">Membres</div>
                  <div className="text-[10px] text-slate-500">{members.length} fidèles</div>
                </button>
              )}

              {(!effectiveAllowed || effectiveAllowed.includes('treasury')) && (
                <button
                  type="button"
                  onClick={() => setSelectedRubric('treasury')}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                    selectedRubric === 'treasury'
                      ? 'bg-amber-50 border-amber-500 ring-2 ring-amber-400/40 shadow-xs'
                      : 'bg-white border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <HandCoins className={`w-5 h-5 mb-1.5 ${selectedRubric === 'treasury' ? 'text-amber-600' : 'text-slate-500'}`} />
                  <div className="font-bold text-slate-900 text-xs">Trésorerie</div>
                  <div className="text-[10px] text-slate-500">{contributions.length + expenses.length} flux</div>
                </button>
              )}

              {(!effectiveAllowed || effectiveAllowed.includes('events')) && (
                <button
                  type="button"
                  onClick={() => setSelectedRubric('events')}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                    selectedRubric === 'events'
                      ? 'bg-amber-50 border-amber-500 ring-2 ring-amber-400/40 shadow-xs'
                      : 'bg-white border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Calendar className={`w-5 h-5 mb-1.5 ${selectedRubric === 'events' ? 'text-amber-600' : 'text-slate-500'}`} />
                  <div className="font-bold text-slate-900 text-xs">Cultes & Agenda</div>
                  <div className="text-[10px] text-slate-500">{events.length} événements</div>
                </button>
              )}

              {(!effectiveAllowed || effectiveAllowed.includes('trainings')) && (
                <button
                  type="button"
                  onClick={() => setSelectedRubric('trainings')}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                    selectedRubric === 'trainings'
                      ? 'bg-amber-50 border-amber-500 ring-2 ring-amber-400/40 shadow-xs'
                      : 'bg-white border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <GraduationCap className={`w-5 h-5 mb-1.5 ${selectedRubric === 'trainings' ? 'text-amber-600' : 'text-slate-500'}`} />
                  <div className="font-bold text-slate-900 text-xs">Formations</div>
                  <div className="text-[10px] text-slate-500">{trainings.length} cours</div>
                </button>
              )}

              {(!effectiveAllowed || effectiveAllowed.includes('full')) && (
                <button
                  type="button"
                  onClick={() => setSelectedRubric('full')}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                    selectedRubric === 'full'
                      ? 'bg-amber-50 border-amber-500 ring-2 ring-amber-400/40 shadow-xs'
                      : 'bg-white border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <ShieldCheck className={`w-5 h-5 mb-1.5 ${selectedRubric === 'full' ? 'text-amber-600' : 'text-slate-500'}`} />
                  <div className="font-bold text-slate-900 text-xs">Base Complète</div>
                  <div className="text-[10px] text-slate-500">Sauvegarde TOTALE</div>
                </button>
              )}
            </div>
          </div>

          {/* Format Selector */}
          <div className="space-y-2">
            <label className="text-xs font-black uppercase text-slate-700 tracking-wider flex items-center gap-2">
              <Download className="w-4 h-4 text-amber-600" />
              <span>2. Choisir le Format de Fichier</span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* CSV */}
              <button
                type="button"
                onClick={() => setSelectedFormat('csv')}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-start gap-3 ${
                  selectedFormat === 'csv'
                    ? 'bg-emerald-50/70 border-emerald-500 ring-2 ring-emerald-400/30'
                    : 'bg-white border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0 font-bold">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-slate-900 text-xs">Tableur Excel & CSV (.csv)</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Compatible Excel, Numbers, Google Sheets avec séparateurs</div>
                </div>
              </button>

              {/* Word */}
              <button
                type="button"
                onClick={() => setSelectedFormat('word')}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-start gap-3 ${
                  selectedFormat === 'word'
                    ? 'bg-blue-50/70 border-blue-500 ring-2 ring-blue-400/30'
                    : 'bg-white border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center shrink-0 font-bold">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-slate-900 text-xs">Document Word Officiel (.doc)</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Mise en page certifiée avec entête et logo de l'église</div>
                </div>
              </button>

              {/* JSON */}
              <button
                type="button"
                onClick={() => setSelectedFormat('json')}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-start gap-3 ${
                  selectedFormat === 'json'
                    ? 'bg-amber-50/70 border-amber-500 ring-2 ring-amber-400/30'
                    : 'bg-white border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0 font-bold">
                  <FileCode className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-slate-900 text-xs">Format JSON Universel (.json)</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Structure de données complète pour transfert et restauration</div>
                </div>
              </button>

              {/* PDF */}
              <button
                type="button"
                onClick={() => setSelectedFormat('pdf')}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-start gap-3 ${
                  selectedFormat === 'pdf'
                    ? 'bg-purple-50/70 border-purple-500 ring-2 ring-purple-400/30'
                    : 'bg-white border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-800 flex items-center justify-center shrink-0 font-bold">
                  <Printer className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-slate-900 text-xs">Fiche A4 & PDF Imprimable (.pdf)</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Aperçu direct avant impression et enregistrement en PDF</div>
                </div>
              </button>
            </div>
          </div>

          {/* Storage Box Notice */}
          <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-black shrink-0">
                <FolderOpen className="w-4 h-4" />
              </div>
              <div>
                <span className="font-bold text-slate-900 text-xs block">
                  Enregistrement dans la Boîte de Stockage de l'Appareil
                </span>
                <span className="text-[11px] text-slate-600 block">
                  Chaque fichier généré est automatiquement archivé dans votre dossier interne pour ne rien perdre.
                </span>
              </div>
            </div>

            {onOpenStorageFolder && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenStorageFolder();
                }}
                className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-amber-300 text-amber-900 font-bold text-xs shrink-0 cursor-pointer shadow-2xs"
              >
                Ouvrir le Dossier
              </button>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 font-semibold text-xs cursor-pointer"
          >
            Fermer
          </button>

          <button
            type="button"
            disabled={isExporting}
            onClick={handleTriggerExport}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white font-black text-xs flex items-center gap-2 shadow-sm cursor-pointer disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>{isExporting ? 'Génération en cours...' : `Télécharger (${selectedFormat.toUpperCase()})`}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
