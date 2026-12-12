import React, { useState, useMemo } from 'react';
import { Member, Contribution, ChurchConfig } from '../types';
import { formatCurrency, formatDate } from '../lib/formatters';
import { FileStorageService } from '../services/fileStorageService';
import { 
  Users, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Search, 
  Plus, 
  Download, 
  Printer, 
  Send, 
  Heart, 
  Building2, 
  Filter, 
  TrendingUp, 
  Sparkles,
  DollarSign
} from 'lucide-react';

interface EventContributionsTrackerProps {
  members: Member[];
  contributions: Contribution[];
  config: ChurchConfig;
  canManageTreasury?: boolean;
  onAddContributionForMember?: (member: Member, eventTitle: string, remainingAmount: number) => void;
  onOpenStorageFolder?: () => void;
}

const DEFAULT_PROJECT_TEMPLATES = [
  'Mariage Frère Jean & Sœur Marie',
  'Mariage Diacre Emmanuel & Sœur Grâce',
  'Cotisation Fête de la Moisson',
  'Achat de Chaises & Bâches de Mission',
  'Soutien Missionnaire & Évangélisation',
];

export const EventContributionsTracker: React.FC<EventContributionsTrackerProps> = ({
  members,
  contributions,
  config,
  canManageTreasury = true,
  onAddContributionForMember,
  onOpenStorageFolder,
}) => {
  // Campaign selection
  const [selectedCampaign, setSelectedCampaign] = useState<string>(DEFAULT_PROJECT_TEMPLATES[0]);
  const [customCampaignInput, setCustomCampaignInput] = useState('');
  const [showAddCampaign, setShowAddCampaign] = useState(false);
  const [campaignList, setCampaignList] = useState<string[]>(DEFAULT_PROJECT_TEMPLATES);

  // Expected amount per member
  const [targetPerMember, setTargetPerMember] = useState<number>(10000);

  // Filter & search
  const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'partial' | 'unpaid'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Add custom campaign
  const handleAddCampaign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customCampaignInput.trim()) return;
    const clean = customCampaignInput.trim();
    if (!campaignList.includes(clean)) {
      setCampaignList([clean, ...campaignList]);
    }
    setSelectedCampaign(clean);
    setCustomCampaignInput('');
    setShowAddCampaign(false);
  };

  // Compute contributions grouped by member for this campaign
  const memberProgressList = useMemo(() => {
    const campaignKeywords = selectedCampaign.toLowerCase().split(' ').filter(w => w.length > 2);

    return members.map((member) => {
      // Find all contributions for this member matching notes or type with the campaign
      const memberContributions = contributions.filter((c) => {
        const isMemberMatch = c.memberId === member.id || c.donorName.toLowerCase().includes(member.lastName.toLowerCase());
        if (!isMemberMatch) return false;

        const note = (c.notes || '').toLowerCase();
        const type = (c.type || '').toLowerCase();
        const campaignLower = selectedCampaign.toLowerCase();

        // Exact or keyword match
        return note.includes(campaignLower) || type.includes(campaignLower) || 
               campaignKeywords.some(k => note.includes(k));
      });

      const totalPaid = memberContributions.reduce((sum, c) => sum + c.amount, 0);
      const remaining = Math.max(0, targetPerMember - totalPaid);
      const percentage = targetPerMember > 0 ? Math.min(100, Math.round((totalPaid / targetPerMember) * 100)) : 100;

      let status: 'paid' | 'partial' | 'unpaid' = 'unpaid';
      if (totalPaid >= targetPerMember && targetPerMember > 0) {
        status = 'paid';
      } else if (totalPaid > 0) {
        status = 'partial';
      }

      return {
        member,
        totalPaid,
        remaining,
        percentage,
        status,
        contributions: memberContributions,
        lastPaymentDate: memberContributions.length > 0 ? memberContributions[0].date : null,
      };
    });
  }, [members, contributions, selectedCampaign, targetPerMember]);

  // Summary statistics
  const stats = useMemo(() => {
    const totalMembers = memberProgressList.length;
    const paidList = memberProgressList.filter((m) => m.status === 'paid');
    const partialList = memberProgressList.filter((m) => m.status === 'partial');
    const unpaidList = memberProgressList.filter((m) => m.status === 'unpaid');

    const totalCollected = memberProgressList.reduce((sum, m) => sum + m.totalPaid, 0);
    const totalExpected = targetPerMember * totalMembers;
    const totalRemaining = Math.max(0, totalExpected - totalCollected);
    const globalRate = totalExpected > 0 ? Math.round((totalCollected / totalExpected) * 100) : 0;

    return {
      totalMembers,
      paidCount: paidList.length,
      partialCount: partialList.length,
      unpaidCount: unpaidList.length,
      totalCollected,
      totalExpected,
      totalRemaining,
      globalRate,
    };
  }, [memberProgressList, targetPerMember]);

  // Filtered view
  const filteredList = useMemo(() => {
    return memberProgressList.filter((item) => {
      const matchFilter = statusFilter === 'all' || item.status === statusFilter;
      const q = searchQuery.toLowerCase();
      const matchSearch =
        item.member.firstName.toLowerCase().includes(q) ||
        item.member.lastName.toLowerCase().includes(q) ||
        item.member.matricule.toLowerCase().includes(q) ||
        item.member.phone.includes(q);
      return matchFilter && matchSearch;
    });
  }, [memberProgressList, statusFilter, searchQuery]);

  // Export to CSV
  const handleExportCSV = () => {
    const headers = [
      'Matricule',
      'Nom',
      'Prénom',
      'Téléphone',
      'Événement / Projet',
      'Montant Attendu',
      'Montant Versé',
      'Reste à Payer',
      'Statut',
      'Dernier Versement',
    ];

    const rows = filteredList.map((item) => [
      `"${item.member.matricule}"`,
      `"${item.member.lastName}"`,
      `"${item.member.firstName}"`,
      `"${item.member.phone}"`,
      `"${selectedCampaign}"`,
      item.totalPaid >= 0 ? targetPerMember : 0,
      item.totalPaid,
      item.remaining,
      item.status === 'paid' ? 'Totalité Payée' : item.status === 'partial' ? 'Paiement Partiel' : 'Non Payé',
      item.lastPaymentDate ? `"${formatDate(item.lastPaymentDate)}"` : 'Aucun',
    ]);

    const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n');
    FileStorageService.downloadAndArchive({
      fileName: `Cotisations_${selectedCampaign.replace(/\s+/g, '_')}.csv`,
      content: csvContent,
      mimeType: 'text/csv;charset=utf-8;',
      format: 'csv',
      recordCount: filteredList.length,
      description: `Rapport de cotisations pour ${selectedCampaign} (${stats.paidCount} payés, ${stats.partialCount} partiels, ${stats.unpaidCount} impayés)`,
    });
  };

  // Export to Word (.doc)
  const handleExportWord = () => {
    const htmlContent = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head>
        <meta charset='utf-8'>
        <title>Rapport de Cotisation - ${selectedCampaign}</title>
        <style>
          body { font-family: Calibri, Arial, sans-serif; margin: 25px; }
          .header { text-align: center; border-bottom: 2px solid #ea580c; padding-bottom: 15px; margin-bottom: 20px; }
          .title { font-size: 20px; font-weight: bold; color: #1e293b; }
          .subtitle { font-size: 14px; color: #ea580c; font-weight: bold; }
          .stats-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
          .stats-table td { padding: 8px; border: 1px solid #cbd5e1; font-size: 12px; }
          .main-table { width: 100%; border-collapse: collapse; font-size: 11px; }
          .main-table th { background: #f8fafc; border: 1px solid #94a3b8; padding: 6px; text-align: left; }
          .main-table td { border: 1px solid #cbd5e1; padding: 6px; }
          .status-paid { background-color: #dcfce7; color: #166534; font-weight: bold; }
          .status-partial { background-color: #fef9c3; color: #854d0e; font-weight: bold; }
          .status-unpaid { background-color: #fee2e2; color: #991b1b; font-weight: bold; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="title">${config.churchName.toUpperCase()}</div>
          <div class="subtitle">ÉTAT DE SUIVI DES COTISATIONS : ${selectedCampaign.toUpperCase()}</div>
          <p style="font-size: 11px; color: #64748b;">Édité le ${new Date().toLocaleDateString('fr-FR')} • Objectif par membre : ${targetPerMember.toLocaleString('fr-FR')} ${config.currency}</p>
        </div>

        <table class="stats-table">
          <tr>
            <td><strong>Total Membres :</strong> ${stats.totalMembers}</td>
            <td><strong>Total Collecté :</strong> ${stats.totalCollected.toLocaleString('fr-FR')} ${config.currency}</td>
            <td><strong>Reste à Recouvrer :</strong> ${stats.totalRemaining.toLocaleString('fr-FR')} ${config.currency}</td>
            <td><strong>Taux de Recouvrement :</strong> ${stats.globalRate}%</td>
          </tr>
          <tr>
            <td class="status-paid">Totalité Payée : ${stats.paidCount} membres</td>
            <td class="status-partial">Paiements Partiels : ${stats.partialCount} membres</td>
            <td class="status-unpaid">Non Payés : ${stats.unpaidCount} membres</td>
            <td><strong>Devise :</strong> ${config.currency}</td>
          </tr>
        </table>

        <table class="main-table">
          <thead>
            <tr>
              <th>Matricule</th>
              <th>Nom & Prénom</th>
              <th>Téléphone</th>
              <th>Attendu</th>
              <th>Versé</th>
              <th>Solde Dû</th>
              <th>Statut</th>
            </tr>
          </thead>
          <tbody>
            ${filteredList.map((item) => `
              <tr>
                <td>${item.member.matricule}</td>
                <td><strong>${item.member.lastName}</strong> ${item.member.firstName}</td>
                <td>${item.member.phone}</td>
                <td>${targetPerMember.toLocaleString('fr-FR')} ${config.currency}</td>
                <td style="font-weight: bold; color: ${item.totalPaid >= targetPerMember ? '#166534' : '#1e293b'};">${item.totalPaid.toLocaleString('fr-FR')} ${config.currency}</td>
                <td style="color: ${item.remaining > 0 ? '#991b1b' : '#166534'}; font-weight: bold;">${item.remaining.toLocaleString('fr-FR')} ${config.currency}</td>
                <td class="${item.status === 'paid' ? 'status-paid' : item.status === 'partial' ? 'status-partial' : 'status-unpaid'}">
                  ${item.status === 'paid' ? 'TOTALITÉ' : item.status === 'partial' ? 'PARTIEL' : 'NON PAYÉ'}
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </body>
      </html>
    `;

    FileStorageService.downloadAndArchive({
      fileName: `Rapport_Cotisation_${selectedCampaign.replace(/\s+/g, '_')}.doc`,
      content: htmlContent,
      mimeType: 'application/msword;charset=utf-8',
      format: 'word',
      recordCount: filteredList.length,
      description: `Rapport officiel Word de cotisation pour ${selectedCampaign}`,
    });
  };

  return (
    <div className="space-y-6">
      {/* Campaign Selector Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex-1 space-y-1">
            <label className="text-xs font-black uppercase text-slate-800 tracking-wider flex items-center gap-2">
              <Heart className="w-4 h-4 text-rose-500" />
              <span>Campagne / Projet de Cotisation Spécifique</span>
            </label>
            <div className="flex items-center gap-2 flex-wrap">
              <select
                value={selectedCampaign}
                onChange={(e) => setSelectedCampaign(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-xs font-bold text-slate-900 focus:ring-2 focus:ring-amber-500 outline-none max-w-md"
              >
                {campaignList.map((camp) => (
                  <option key={camp} value={camp}>
                    {camp}
                  </option>
                ))}
              </select>

              {canManageTreasury && (
                <button
                  type="button"
                  onClick={() => setShowAddCampaign(!showAddCampaign)}
                  className="px-3 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Nouveau Mariage / Projet</span>
                </button>
              )}
            </div>
          </div>

          {/* Target Amount */}
          <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 p-2.5 rounded-xl shrink-0">
            <div>
              <span className="text-[10.5px] uppercase font-bold text-slate-500 block">
                Montant Attendu par Membre
              </span>
              <div className="flex items-center gap-1.5 mt-0.5">
                {canManageTreasury ? (
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    value={targetPerMember}
                    onChange={(e) => setTargetPerMember(Number(e.target.value) || 0)}
                    className="w-24 px-2 py-1 rounded-lg bg-white border border-slate-300 font-bold text-xs text-slate-900 text-right focus:ring-2 focus:ring-amber-500 outline-none"
                  />
                ) : (
                  <span className="px-2 py-1 rounded-lg bg-slate-100 border border-slate-200 font-bold text-xs text-slate-800">
                    {targetPerMember.toLocaleString('fr-FR')}
                  </span>
                )}
                <span className="text-xs font-bold text-slate-700">{config.currency}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Add Campaign Inline Form */}
        {canManageTreasury && showAddCampaign && (
          <form onSubmit={handleAddCampaign} className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center gap-2 animate-in fade-in">
            <input
              type="text"
              required
              placeholder="Ex: Mariage Frère David & Sœur Esther..."
              value={customCampaignInput}
              onChange={(e) => setCustomCampaignInput(e.target.value)}
              className="flex-1 px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-xs text-slate-900 focus:ring-2 focus:ring-amber-500 outline-none"
            />
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs cursor-pointer"
            >
              Ajouter
            </button>
            <button
              type="button"
              onClick={() => setShowAddCampaign(false)}
              className="px-3 py-1.5 rounded-lg bg-slate-200 text-slate-700 font-semibold text-xs cursor-pointer"
            >
              Annuler
            </button>
          </form>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total Collecté</span>
          <p className="text-lg font-black text-emerald-600">
            {stats.totalCollected.toLocaleString('fr-FR')} {config.currency}
          </p>
          <div className="text-[11px] text-slate-500 flex items-center gap-1">
            <span>Taux de recouvrement :</span>
            <strong className="text-slate-800">{stats.globalRate}%</strong>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 shadow-2xs space-y-1">
          <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Totalité Payée</span>
          </span>
          <p className="text-lg font-black text-emerald-900">
            {stats.paidCount} <span className="text-xs font-semibold text-emerald-700">membres</span>
          </p>
          <div className="text-[11px] text-emerald-700">
            Montant soldé à 100%
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 shadow-2xs space-y-1">
          <span className="text-[11px] font-bold text-amber-800 uppercase tracking-wider flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            <span>Paiements Partiels</span>
          </span>
          <p className="text-lg font-black text-amber-900">
            {stats.partialCount} <span className="text-xs font-semibold text-amber-700">membres</span>
          </p>
          <div className="text-[11px] text-amber-700">
            Avances versées, solde attendu
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 shadow-2xs space-y-1">
          <span className="text-[11px] font-bold text-rose-800 uppercase tracking-wider flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
            <span>Non Payés</span>
          </span>
          <p className="text-lg font-black text-rose-900">
            {stats.unpaidCount} <span className="text-xs font-semibold text-rose-700">membres</span>
          </p>
          <div className="text-[11px] text-rose-700">
            Reste à recouvrer : {stats.totalRemaining.toLocaleString('fr-FR')} {config.currency}
          </div>
        </div>
      </div>

      {/* Filter and Action Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {/* Status Tab Buttons */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              statusFilter === 'all'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            Tous les Membres ({stats.totalMembers})
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('paid')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              statusFilter === 'paid'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800'
            }`}
          >
            ✓ Totalité Payée ({stats.paidCount})
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('partial')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              statusFilter === 'partial'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'bg-amber-50 hover:bg-amber-100 text-amber-800'
            }`}
          >
            ⏳ Partiel ({stats.partialCount})
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('unpaid')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              statusFilter === 'unpaid'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-rose-50 hover:bg-rose-100 text-rose-800'
            }`}
          >
            ✕ Non Payé ({stats.unpaidCount})
          </button>
        </div>

        {/* Search & Export Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative flex-1 sm:w-60">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Rechercher membre..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-50 border border-slate-300 text-xs text-slate-900 focus:ring-2 focus:ring-amber-500 outline-none"
            />
          </div>

          <button
            type="button"
            onClick={handleExportCSV}
            className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            title="Exporter la liste de cotisation en Excel CSV"
          >
            <Download className="w-3.5 h-3.5 text-emerald-600" />
            <span>Excel / CSV</span>
          </button>

          <button
            type="button"
            onClick={handleExportWord}
            className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            title="Exporter en document officiel Word"
          >
            <Printer className="w-3.5 h-3.5 text-blue-600" />
            <span>Word (.doc)</span>
          </button>
        </div>
      </div>

      {/* Table of Members */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[11px]">
                <th className="py-3 px-4">Membre & Matricule</th>
                <th className="py-3 px-4">Téléphone</th>
                <th className="py-3 px-4 text-right">Attendu</th>
                <th className="py-3 px-4 text-right">Versé</th>
                <th className="py-3 px-4 text-right">Solde Dû</th>
                <th className="py-3 px-4 text-center">Progression</th>
                <th className="py-3 px-4 text-center">Statut</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredList.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500 text-xs">
                    Aucun membre ne correspond à ces critères.
                  </td>
                </tr>
              ) : (
                filteredList.map((item) => (
                  <tr key={item.member.id} className="hover:bg-slate-50/80 transition-colors">
                    {/* Name & Matricule */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-800 font-black flex items-center justify-center text-xs shrink-0">
                          {item.member.firstName[0]}{item.member.lastName[0]}
                        </div>
                        <div>
                          <p className="font-black text-slate-900 text-xs">
                            {item.member.lastName} {item.member.firstName}
                          </p>
                          <p className="text-[10.5px] font-mono text-slate-500">
                            {item.member.matricule} • {item.member.cellGroup || 'Sans cellule'}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Phone */}
                    <td className="py-3 px-4 font-mono text-xs">
                      {item.member.phone || 'Non renseigné'}
                    </td>

                    {/* Target Amount */}
                    <td className="py-3 px-4 text-right font-medium text-slate-600">
                      {targetPerMember.toLocaleString('fr-FR')} {config.currency}
                    </td>

                    {/* Paid */}
                    <td className="py-3 px-4 text-right font-black text-emerald-700">
                      {item.totalPaid.toLocaleString('fr-FR')} {config.currency}
                    </td>

                    {/* Remaining */}
                    <td className="py-3 px-4 text-right font-black">
                      {item.remaining === 0 ? (
                        <span className="text-emerald-600">0 {config.currency} (Soldé)</span>
                      ) : (
                        <span className="text-rose-600">
                          {item.remaining.toLocaleString('fr-FR')} {config.currency}
                        </span>
                      )}
                    </td>

                    {/* Progress Bar */}
                    <td className="py-3 px-4">
                      <div className="w-24 mx-auto space-y-1">
                        <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              item.percentage >= 100
                                ? 'bg-emerald-500'
                                : item.percentage > 0
                                ? 'bg-amber-500'
                                : 'bg-rose-400'
                            }`}
                            style={{ width: `${item.percentage}%` }}
                          />
                        </div>
                        <div className="text-[10px] text-center font-bold text-slate-600">
                          {item.percentage}%
                        </div>
                      </div>
                    </td>

                    {/* Status Badge */}
                    <td className="py-3 px-4 text-center">
                      {item.status === 'paid' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>TOTALITÉ PAYÉE</span>
                        </span>
                      )}
                      {item.status === 'partial' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-amber-100 text-amber-800">
                          <Clock className="w-3 h-3 text-amber-600" />
                          <span>PARTIEL</span>
                        </span>
                      )}
                      {item.status === 'unpaid' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-rose-100 text-rose-800">
                          <AlertCircle className="w-3 h-3 text-rose-600" />
                          <span>NON PAYÉ</span>
                        </span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* Add payment */}
                        {onAddContributionForMember && (
                          <button
                            type="button"
                            onClick={() => onAddContributionForMember(item.member, selectedCampaign, item.remaining)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                            title="Enregistrer un versement pour ce membre"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Verser</span>
                          </button>
                        )}

                        {/* WhatsApp reminder */}
                        {item.member.phone && (
                          <a
                            href={`https://wa.me/${item.member.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                              item.status === 'paid'
                                ? `Bonjour Frère/Sœur ${item.member.firstName},\nNous vous remercions chaleureusement pour votre cotisation complète pour « ${selectedCampaign} » (${targetPerMember} ${config.currency}). Que Dieu vous bénisse abondamment ! (${config.churchName})`
                                : `Bonjour Frère/Sœur ${item.member.firstName},\nRappel fraternel concernant la cotisation pour « ${selectedCampaign} ».\n- Montant attendu : ${targetPerMember} ${config.currency}\n- Déjà versé : ${item.totalPaid} ${config.currency}\n- Solde restant : ${item.remaining} ${config.currency}.\nMerci pour votre engagement auprès de l'assemblée (${config.churchName}).`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-800 transition-colors"
                            title="Envoyer un rappel ou remerciement par WhatsApp"
                          >
                            <Send className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
