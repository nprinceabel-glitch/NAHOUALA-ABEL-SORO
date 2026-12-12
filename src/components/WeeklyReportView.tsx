import React, { useState, useMemo } from 'react';
import {
  Member,
  Contribution,
  ChurchEvent,
  ChurchConfig,
  ServiceAttendance,
} from '../types';
import { useTranslation } from '../lib/i18n';
import {
  Calendar,
  DollarSign,
  Users,
  Printer,
  Copy,
  ChevronLeft,
  ChevronRight,
  Plus,
  CheckCircle2,
  Sparkles,
  TrendingUp,
  Award,
  BookOpen,
  Church,
  Clock,
  MapPin,
  UserCheck,
  CreditCard,
  Banknote,
  FileText,
  Share2,
  Download,
  Edit,
  Trash2,
  AlertCircle,
  PenTool,
  QrCode,
  Lock,
  Layers,
} from 'lucide-react';
import { SignatureQuickModal } from './SignatureQuickModal';
import { SignatureService } from '../services/signatureService';
import { GroupedActionMenu } from './GroupedActionMenu';

interface WeeklyReportViewProps {
  members: Member[];
  contributions: Contribution[];
  events: ChurchEvent[];
  attendances: ServiceAttendance[];
  config: ChurchConfig;
  onAddAttendance: (defaultDate?: string, defaultTitle?: string) => void;
  onEditAttendance: (attendance: ServiceAttendance) => void;
  onDeleteAttendance: (id: string) => void;
  onAddContribution: () => void;
  onViewReceipt: (contribution: Contribution) => void;
  onOpenQrScanner?: () => void;
  canViewFinances?: boolean;
  canManageAttendance?: boolean;
  canManageContributions?: boolean;
}

export const WeeklyReportView: React.FC<WeeklyReportViewProps> = ({
  members,
  contributions,
  events,
  attendances,
  config,
  onAddAttendance,
  onEditAttendance,
  onDeleteAttendance,
  onAddContribution,
  onViewReceipt,
  onOpenQrScanner,
  canViewFinances = true,
  canManageAttendance = true,
  canManageContributions = true,
}) => {
  const canSignSlots = canManageAttendance || canManageContributions;
  const protocolCollab = useMemo(() => SignatureService.resolveCollaboratorForRole('protocole'), []);
  const treasurerCollab = useMemo(() => SignatureService.resolveCollaboratorForRole('tresorier'), []);
  const [protocolSigUrl, setProtocolSigUrl] = useState<string | undefined>(() =>
    SignatureService.resolveRoleSignature('protocole', config, undefined, 'weekly-report-protocol')
  );
  const [treasurerSigUrl, setTreasurerSigUrl] = useState<string | undefined>(() =>
    SignatureService.resolveRoleSignature('tresorier', config, undefined, 'weekly-report-treasurer')
  );
  const [pastorSigUrl, setPastorSigUrl] = useState<string | undefined>(() =>
    SignatureService.resolveRoleSignature('pasteur', config, config.leadPastor, 'weekly-report-pastor')
  );
  const protocolStampUrl = useMemo(
    () =>
      SignatureService.resolveRoleStamp('protocole', config, {
        collaboratorId: protocolCollab?.id,
        collaboratorName: protocolCollab?.name,
      }),
    [config, protocolCollab]
  );
  const treasurerStampUrl = useMemo(
    () =>
      SignatureService.resolveRoleStamp('tresorier', config, {
        collaboratorId: treasurerCollab?.id,
        collaboratorName: treasurerCollab?.name,
      }),
    [config, treasurerCollab]
  );
  const pastorStampUrl = useMemo(
    () => SignatureService.resolveRoleStamp('pasteur', config, { collaboratorName: config.leadPastor }),
    [config]
  );
  const [activeSigSlot, setActiveSigSlot] = useState<'protocol' | 'treasurer' | 'pastor' | null>(null);
  const { t } = useTranslation();
  // We calculate week starting on Monday and ending on Sunday
  const getInitialMonday = () => {
    const today = new Date();
    // If today is Monday (1), use today, else go back to previous Monday
    const day = today.getDay(); // 0 is Sun, 1 is Mon...
    const diff = today.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(today.setDate(diff));
    return monday.toISOString().split('T')[0];
  };

  const [currentWeekMonday, setCurrentWeekMonday] = useState<string>(() => {
    // If we have attendances or contributions, check if 2026 or 2024 has latest data
    // Default to current week's Monday
    return getInitialMonday();
  });

  const [activeSection, setActiveSection] = useState<'all' | 'cultes' | 'finances' | 'effectifs'>('all');
  const [copiedToast, setCopiedToast] = useState(false);

  const effectiveSection = !canViewFinances && activeSection === 'finances' ? 'all' : activeSection;

  // Compute Sunday from Monday
  const weekRange = useMemo(() => {
    const monday = new Date(currentWeekMonday);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);

    const mondayStr = monday.toISOString().split('T')[0];
    const sundayStr = sunday.toISOString().split('T')[0];

    const formatter = new Intl.DateTimeFormat('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

    const shortFormatter = new Intl.DateTimeFormat('fr-FR', {
      day: 'numeric',
      month: 'short',
    });

    // Week number calculation
    const d = new Date(Date.UTC(monday.getFullYear(), monday.getMonth(), monday.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);

    return {
      monday,
      sunday,
      mondayStr,
      sundayStr,
      weekNo,
      displayFull: `Semaine ${weekNo} : Du ${formatter.format(monday)} au ${formatter.format(sunday)}`,
      displayShort: `${shortFormatter.format(monday)} - ${formatter.format(sunday)}`,
    };
  }, [currentWeekMonday]);

  // Navigation handlers
  const handlePrevWeek = () => {
    const current = new Date(currentWeekMonday);
    current.setDate(current.getDate() - 7);
    setCurrentWeekMonday(current.toISOString().split('T')[0]);
  };

  const handleNextWeek = () => {
    const current = new Date(currentWeekMonday);
    current.setDate(current.getDate() + 7);
    setCurrentWeekMonday(current.toISOString().split('T')[0]);
  };

  const handleCurrentWeek = () => {
    setCurrentWeekMonday(getInitialMonday());
  };

  const handleJumpToHistoricData = () => {
    // Jump to the rich sample week of Sept 2024
    setCurrentWeekMonday('2024-09-02');
  };

  // 1. FILTER ATTENDANCE FOR THE WEEK
  const weeklyAttendances = useMemo(() => {
    return attendances.filter((att) => {
      return att.date >= weekRange.mondayStr && att.date <= weekRange.sundayStr;
    }).sort((a, b) => a.date.localeCompare(b.date));
  }, [attendances, weekRange]);

  // 2. FILTER CONTRIBUTIONS FOR THE WEEK
  const weeklyContributions = useMemo(() => {
    return contributions.filter((c) => {
      return c.date >= weekRange.mondayStr && c.date <= weekRange.sundayStr;
    }).sort((a, b) => b.date.localeCompare(a.date));
  }, [contributions, weekRange]);

  // 3. MAP CULTES & EVENTS FOR THE WEEK
  // A church week includes regular recurring events (Lundi à Dimanche) plus any specific events dated in this week
  const dayNameMapping: Record<number, string> = {
    1: 'Lundi',
    2: 'Mardi',
    3: 'Mercredi',
    4: 'Jeudi',
    5: 'Vendredi',
    6: 'Samedi',
    0: 'Dimanche',
  };

  const weeklySchedule = useMemo(() => {
    // For each day of this week (Monday to Sunday), find matching events and attendances
    const days = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date(weekRange.monday);
      date.setDate(date.getDate() + i);
      const dateStr = date.toISOString().split('T')[0];
      const dayOfWeekName = dayNameMapping[date.getDay()];

      // Matching recurring events or punctual events for this date
      const matchedEvents = events.filter((ev) => {
        if (ev.date === dateStr) return true;
        if (ev.recurrence === 'hebdomadaire' && ev.dayOfWeek === dayOfWeekName) return true;
        if (ev.recurrence === 'quotidien') return true;
        return false;
      });

      // Matching attendances recorded for this date
      const dayAttendances = weeklyAttendances.filter((att) => att.date === dateStr);

      // Matching contributions collected on this date
      const dayContributions = weeklyContributions.filter((c) => c.date === dateStr);
      const dayTotalFunds = dayContributions.reduce((sum, c) => sum + c.amount, 0);

      days.push({
        dateStr,
        dayOfWeekName,
        dateObj: date,
        events: matchedEvents,
        attendances: dayAttendances,
        contributions: dayContributions,
        totalFunds: dayTotalFunds,
      });
    }
    return days;
  }, [weekRange, events, weeklyAttendances, weeklyContributions]);

  // Aggregate stats for the week
  const stats = useMemo(() => {
    const totalAttendance = weeklyAttendances.reduce((sum, a) => sum + a.totalAttendance, 0);
    const menTotal = weeklyAttendances.reduce((sum, a) => sum + a.menCount, 0);
    const womenTotal = weeklyAttendances.reduce((sum, a) => sum + a.womenCount, 0);
    const youthTotal = weeklyAttendances.reduce((sum, a) => sum + a.youthCount, 0);
    const childrenTotal = weeklyAttendances.reduce((sum, a) => sum + a.childrenCount, 0);
    const visitorsTotal = weeklyAttendances.reduce((sum, a) => sum + a.visitorsCount, 0);
    const conversionsTotal = weeklyAttendances.reduce((sum, a) => sum + (a.conversionsCount || 0), 0);

    const totalCollected = weeklyContributions.reduce((sum, c) => sum + c.amount, 0);
    const tithesTotal = weeklyContributions
      .filter((c) => c.type === 'Dîme')
      .reduce((sum, c) => sum + c.amount, 0);
    const offeringsTotal = weeklyContributions
      .filter((c) => c.type === 'Offrande Ordinaire')
      .reduce((sum, c) => sum + c.amount, 0);
    const specialDonationsTotal = weeklyContributions
      .filter((c) => c.type === 'Don Spécial')
      .reduce((sum, c) => sum + c.amount, 0);
    const projectsTotal = weeklyContributions
      .filter((c) => c.type === 'Projet de Construction')
      .reduce((sum, c) => sum + c.amount, 0);
    const socialTotal = weeklyContributions
      .filter((c) => c.type === 'Action Sociale')
      .reduce((sum, c) => sum + c.amount, 0);
    const missionsTotal = weeklyContributions
      .filter((c) => c.type === 'Soutien Missionnaire')
      .reduce((sum, c) => sum + c.amount, 0);

    // Breakdown by payment method
    const paymentMethodsSummary: Record<string, number> = {};
    weeklyContributions.forEach((c) => {
      paymentMethodsSummary[c.paymentMethod] = (paymentMethodsSummary[c.paymentMethod] || 0) + c.amount;
    });

    const servicesHeldCount = weeklyAttendances.length;

    // Membership stats
    const totalActiveMembers = members.filter((m) => m.status === 'actif' || m.status === 'ancien').length;
    const newMembersThisWeek = members.filter((m) => m.joinDate >= weekRange.mondayStr && m.joinDate <= weekRange.sundayStr).length;

    return {
      totalAttendance,
      menTotal,
      womenTotal,
      youthTotal,
      childrenTotal,
      visitorsTotal,
      conversionsTotal,
      totalCollected,
      tithesTotal,
      offeringsTotal,
      specialDonationsTotal,
      projectsTotal,
      socialTotal,
      missionsTotal,
      paymentMethodsSummary,
      servicesHeldCount,
      totalActiveMembers,
      newMembersThisWeek,
    };
  }, [weeklyAttendances, weeklyContributions, members, weekRange]);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('fr-FR').format(val) + ` ${config.currency}`;
  };

  // Copy WhatsApp summary handler
  const handleCopyWhatsApp = () => {
    const financialBlock = canViewFinances
      ? `
━━━━━━━━━━━━━━━━━━━
💰 *2. POINT FINANCIER DE LA SEMAINE*
• *Total Recouvrement :* ${formatCurrency(stats.totalCollected)}
   - Dîmes : ${formatCurrency(stats.tithesTotal)}
   - Offrandes Ordinaires : ${formatCurrency(stats.offeringsTotal)}
   - Dons Spéciaux : ${formatCurrency(stats.specialDonationsTotal)}
   - Projets de Construction : ${formatCurrency(stats.projectsTotal)}
   - Action Sociale : ${formatCurrency(stats.socialTotal)}
   - Missions : ${formatCurrency(stats.missionsTotal)}
`
      : '';

    const text = `📊 *RAPPORT HEBDOMADAIRE — ${config.acronym.toUpperCase()}*
_${config.churchName}_
📅 *Période :* ${weekRange.displayFull}

━━━━━━━━━━━━━━━━━━━
⛪ *1. CULTES & EFFECTIFS DE LA SEMAINE*
• *Cultes célébrés :* ${stats.servicesHeldCount} réunion(s)
• *Effectif total cumulé :* ${stats.totalAttendance} fidèles
   - Hommes : ${stats.menTotal}
   - Femmes : ${stats.womenTotal}
   - Jeunes : ${stats.youthTotal}
   - Enfants (ECODIM) : ${stats.childrenTotal}
• *Nouveaux Visiteurs accueillis :* ${stats.visitorsTotal}
• *Âmes gagnées à Christ :* ${stats.conversionsTotal}
${financialBlock}
━━━━━━━━━━━━━━━━━━━
👥 *${canViewFinances ? '3' : '2'}. MOBILISATION & REGISTRE*
• Membres actifs enregistrés : ${stats.totalActiveMembers}
• Nouveaux membres inscrits : ${stats.newMembersThisWeek}

« ${config.tagline} »
_Généré par ${config.acronym}_`;

    navigator.clipboard.writeText(text);
    setCopiedToast(true);
    setTimeout(() => setCopiedToast(false), 3000);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Toast confirmation for WhatsApp copy */}
      {copiedToast && (
        <div className="fixed bottom-6 right-6 z-50 bg-emerald-700 text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-2 text-sm border border-emerald-500 animate-in slide-in-from-bottom-4">
          <CheckCircle2 className="w-5 h-5 text-emerald-200" />
          <span>Synthèse WhatsApp copiée dans le presse-papier !</span>
        </div>
      )}

      {/* Screen Header / Week Selector Bar */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4 sm:p-6 no-print">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-600">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold font-serif text-slate-900">
                  {t('weekly_report_banner_title')}
                </h1>
                <p className="text-xs sm:text-sm text-slate-500">
                  {t('weekly_report_banner_desc')}
                </p>
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <GroupedActionMenu
              buttonId="report-toolbar-menu-btn"
              label="Actions & Partage"
              icon={<Layers className="w-4 h-4 text-amber-600 dark:text-amber-400" />}
              menuWidthClass="w-72"
              sections={[
                {
                  title: 'Diffusion & Suivi',
                  items: [
                    {
                      id: 'report-qr-scanner',
                      label: 'Scanner QR Présences',
                      description: 'Pointer les présences et suivre les absents',
                      icon: <QrCode className="w-4 h-4 text-emerald-600" />,
                      onClick: () => onOpenQrScanner?.(),
                      hidden: !onOpenQrScanner,
                    },
                    {
                      id: 'report-copy-whatsapp',
                      label: 'Partager (WhatsApp)',
                      description: 'Copier la synthèse hebdomadaire prête à envoyer',
                      icon: <Share2 className="w-4 h-4 text-emerald-600" />,
                      onClick: handleCopyWhatsApp,
                    },
                  ],
                },
                {
                  title: 'Impression & Export',
                  items: [
                    {
                      id: 'report-print',
                      label: 'Imprimer le Bilan A4',
                      description: 'Aperçu officiel avec signatures et cachets',
                      icon: <Printer className="w-4 h-4 text-slate-600 dark:text-slate-300" />,
                      onClick: handlePrint,
                    },
                    {
                      id: 'report-export-json',
                      label: 'Exporter JSON',
                      description: 'Télécharger les données de cette semaine',
                      icon: <Download className="w-4 h-4 text-amber-600" />,
                      onClick: () => {
                        const sanitizedStats = canViewFinances
                          ? stats
                          : {
                              totalAttendance: stats.totalAttendance,
                              menTotal: stats.menTotal,
                              womenTotal: stats.womenTotal,
                              youthTotal: stats.youthTotal,
                              childrenTotal: stats.childrenTotal,
                              visitorsTotal: stats.visitorsTotal,
                              conversionsTotal: stats.conversionsTotal,
                              servicesHeldCount: stats.servicesHeldCount,
                              totalActiveMembers: stats.totalActiveMembers,
                              newMembersThisWeek: stats.newMembersThisWeek,
                            };
                        const reportData: Record<string, any> = {
                          weekMonday: weekRange.mondayStr,
                          weekSunday: weekRange.sundayStr,
                          church: config.churchName,
                          stats: sanitizedStats,
                          weeklyAttendances,
                          exportDate: new Date().toISOString(),
                        };
                        if (canViewFinances) {
                          reportData.currency = config.currency;
                          reportData.weeklyContributions = weeklyContributions;
                        }
                        const dataStr =
                          'data:text/json;charset=utf-8,' +
                          encodeURIComponent(JSON.stringify(reportData, null, 2));
                        const downloadAnchor = document.createElement('a');
                        downloadAnchor.setAttribute('href', dataStr);
                        downloadAnchor.setAttribute(
                          'download',
                          `rapport_hebdo_ges_epro_${weekRange.mondayStr}.json`
                        );
                        document.body.appendChild(downloadAnchor);
                        downloadAnchor.click();
                        downloadAnchor.remove();
                      },
                    },
                  ],
                },
              ]}
            />

            {canManageAttendance ? (
              <button
                id="report-add-attendance-btn"
                type="button"
                onClick={() => onAddAttendance(weekRange.sundayStr, 'Grand Culte Dominical')}
                className="flex items-center gap-1.5 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded-xl shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>Saisir un Effectif</span>
              </button>
            ) : (
              <span className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 border border-slate-200 text-slate-500 text-xs font-semibold rounded-xl whitespace-nowrap shrink-0">
                <Lock className="w-3.5 h-3.5 text-slate-400" />
                <span>Consultation seule</span>
              </span>
            )}
          </div>
        </div>

        {/* Week Selector Bar */}
        <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              id="prev-week-btn"
              onClick={handlePrevWeek}
              className="p-2 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-700 transition-colors cursor-pointer"
              title="Semaine précédente"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 bg-slate-50 border border-slate-300 px-3 py-1.5 rounded-xl">
              <Calendar className="w-4 h-4 text-amber-600" />
              <input
                type="date"
                value={currentWeekMonday}
                onChange={(e) => {
                  if (e.target.value) {
                    // Normalize to monday of that picked date
                    const chosen = new Date(e.target.value);
                    const day = chosen.getDay();
                    const diff = chosen.getDate() - day + (day === 0 ? -6 : 1);
                    chosen.setDate(diff);
                    setCurrentWeekMonday(chosen.toISOString().split('T')[0]);
                  }
                }}
                className="text-xs sm:text-sm font-semibold text-slate-800 bg-transparent border-none focus:outline-none"
              />
            </div>

            <button
              id="next-week-btn"
              onClick={handleNextWeek}
              className="p-2 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-700 transition-colors cursor-pointer"
              title="Semaine suivante"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <span className="font-semibold text-xs text-slate-600 sm:ml-2">
              {weekRange.displayFull}
            </span>
          </div>

          {/* Quick preset pills */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <button
              onClick={handleCurrentWeek}
              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium transition-colors"
            >
              Cette semaine
            </button>
            <button
              onClick={handleJumpToHistoricData}
              className="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 font-semibold transition-colors"
              title="Semaine d'exemples de Septembre 2024"
            >
              Exemple Sept. 2024
            </button>
          </div>
        </div>

        {/* Section Tabs inside Report */}
        <div className="mt-4 flex items-center gap-1 border-b border-slate-200 pt-1 overflow-x-auto">
          <button
            onClick={() => setActiveSection('all')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-t-lg transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              effectiveSection === 'all'
                ? 'border-b-2 border-amber-500 text-amber-700 bg-amber-50/50'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Synthèse Générale</span>
          </button>

          <button
            onClick={() => setActiveSection('cultes')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-t-lg transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              effectiveSection === 'cultes'
                ? 'border-b-2 border-amber-500 text-amber-700 bg-amber-50/50'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Church className="w-3.5 h-3.5" />
            <span>Cultes & Événements ({weeklyAttendances.length} saisis)</span>
          </button>

          {canViewFinances && (
            <button
              onClick={() => setActiveSection('finances')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-t-lg transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                effectiveSection === 'finances'
                  ? 'border-b-2 border-amber-500 text-amber-700 bg-amber-50/50'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <DollarSign className="w-3.5 h-3.5" />
              <span>Point Financier ({weeklyContributions.length} écritures)</span>
            </button>
          )}

          <button
            onClick={() => setActiveSection('effectifs')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-t-lg transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              effectiveSection === 'effectifs'
                ? 'border-b-2 border-amber-500 text-amber-700 bg-amber-50/50'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Effectifs & Présences ({stats.totalAttendance} fidèles)</span>
          </button>
        </div>
      </div>

      {/* PRINTABLE LETTERHEAD (Visible only on print) */}
      <div className="hidden print:block mb-8 border-b-2 border-slate-900 pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {config.logoUrl && (
              <img src={config.logoUrl} alt={config.acronym} className="w-16 h-16 object-contain" referrerPolicy="no-referrer" />
            )}
            <div>
              <h1 className="text-2xl font-bold font-serif text-slate-900 tracking-wide">
                {config.churchName.toUpperCase()}
              </h1>
              <p className="text-sm font-semibold text-amber-800">
                {config.acronym} — « {config.tagline} »
              </p>
              <p className="text-xs text-slate-600">
                {config.address} • Tél : {config.phone} • Email : {config.email}
              </p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-xs font-mono uppercase bg-slate-100 border border-slate-300 px-2.5 py-1 rounded">
              DOCUMENT OFFICIEL
            </span>
            <p className="text-xs font-semibold text-slate-700 mt-2">
              {config.leadPastor}
            </p>
          </div>
        </div>
        <div className="mt-4 bg-slate-900 text-white text-center py-2 font-bold uppercase tracking-wider text-sm">
          {canViewFinances
            ? "RAPPORT HEBDOMADAIRE D'ACTIVITÉ, DE CULTES ET DE GESTION FINANCIÈRE"
            : "RAPPORT HEBDOMADAIRE DES CULTES ET EFFECTIFS"}
        </div>
        <p className="text-xs text-center text-slate-600 mt-1 font-semibold">
          {weekRange.displayFull}
        </p>
      </div>

      {/* SUMMARY STAT CARDS */}
      <div className={`grid grid-cols-1 sm:grid-cols-2 ${canViewFinances ? 'lg:grid-cols-4' : 'lg:grid-cols-3'} gap-4`}>
        {/* Total Attendance */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Effectif Total Présent
            </span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-bold text-slate-900 font-serif">
              {stats.totalAttendance}
              <span className="text-xs font-normal text-slate-500 ml-1.5">fidèles</span>
            </div>
            <div className="flex items-center gap-1.5 mt-2 flex-wrap text-[11px] text-slate-600">
              <span className="bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded font-medium">
                {stats.menTotal} H
              </span>
              <span className="bg-rose-50 text-rose-700 px-1.5 py-0.5 rounded font-medium">
                {stats.womenTotal} F
              </span>
              <span className="bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded font-medium">
                {stats.youthTotal} J
              </span>
              <span className="bg-amber-50 text-amber-700 px-1.5 py-0.5 rounded font-medium">
                {stats.childrenTotal} Enf.
              </span>
            </div>
          </div>
        </div>

        {/* New visitors & conversions */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Visiteurs & Âmes Gagnées
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-bold text-emerald-700 font-serif">
                {stats.visitorsTotal}
              </span>
              <span className="text-xs font-semibold text-slate-500">nouveaux venus</span>
            </div>
            <div className="flex items-center gap-2 mt-2 text-xs">
              <span className="inline-flex items-center gap-1 text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full font-semibold border border-amber-200">
                <Sparkles className="w-3 h-3 text-amber-600" />
                {stats.conversionsTotal} décision(s) pour Christ
              </span>
            </div>
          </div>
        </div>

        {/* Total Financial Recovery */}
        {canViewFinances && (
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Point Financier Hebdo
              </span>
              <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                <DollarSign className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-xl sm:text-2xl font-bold text-slate-900 font-mono">
                {formatCurrency(stats.totalCollected)}
              </div>
              <div className="flex items-center gap-2 mt-2 text-[11px] text-slate-500">
                <span>Dîmes : {formatCurrency(stats.tithesTotal)}</span>
                <span>•</span>
                <span>Offrandes : {formatCurrency(stats.offeringsTotal)}</span>
              </div>
            </div>
          </div>
        )}

        {/* Cultes & Réunions de la semaine */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Cultes & Réunions
            </span>
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
              <Church className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-bold text-slate-900 font-serif">
              {stats.servicesHeldCount}
              <span className="text-xs font-normal text-slate-500 ml-1.5">cultes renseignés</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-2">
              Agenda régulier : Culte Dominical, Mercredi Délivrance, Vendredi Étude
            </p>
          </div>
        </div>
      </div>

      {/* SECTION 1: CULTES & ÉVÉNEMENTS DE LA SEMAINE */}
      {(effectiveSection === 'all' || effectiveSection === 'cultes') && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Church className="w-5 h-5 text-amber-400" />
              <div>
                <h2 className="text-base font-bold font-serif">
                  1. Cultes et Événements de la Semaine
                </h2>
                <p className="text-xs text-slate-400">
                  {canViewFinances
                    ? 'Déroulement chronologique du Lundi au Dimanche avec présences et fonds collectés'
                    : 'Déroulement chronologique du Lundi au Dimanche avec effectifs et présences'}
                </p>
              </div>
            </div>
            {canManageAttendance && (
              <button
                onClick={() => onAddAttendance(weekRange.sundayStr)}
                className="no-print self-start sm:self-auto flex items-center gap-1.5 px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold rounded-lg transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Saisir Effectif d'un Culte</span>
              </button>
            )}
          </div>

          <div className="divide-y divide-slate-100">
            {weeklySchedule.map((dayItem) => {
              const hasEventsOrAttendance =
                dayItem.events.length > 0 || dayItem.attendances.length > 0;

              return (
                <div
                  key={dayItem.dateStr}
                  className={`p-4 sm:p-5 transition-colors ${
                    hasEventsOrAttendance ? 'bg-white' : 'bg-slate-50/50'
                  }`}
                >
                  {/* Day Heading */}
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-1 rounded-md bg-slate-800 text-amber-300 font-bold text-xs">
                        {dayItem.dayOfWeekName}
                      </span>
                      <span className="text-xs font-semibold text-slate-700">
                        {new Intl.DateTimeFormat('fr-FR', {
                          day: 'numeric',
                          month: 'long',
                        }).format(dayItem.dateObj)}
                      </span>
                    </div>

                    {canViewFinances && dayItem.totalFunds > 0 && (
                      <span className="text-xs font-mono font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                        Collecté ce jour : {formatCurrency(dayItem.totalFunds)}
                      </span>
                    )}
                  </div>

                  {/* If nothing scheduled or recorded */}
                  {!hasEventsOrAttendance && (
                    <div className="text-xs text-slate-400 italic py-1 flex items-center justify-between">
                      <span>Aucun culte ou réunion officielle ce jour.</span>
                      {canManageAttendance && (
                        <button
                          onClick={() => onAddAttendance(dayItem.dateStr)}
                          className="no-print text-amber-600 hover:text-amber-700 hover:underline text-xs flex items-center gap-1"
                        >
                          <Plus className="w-3 h-3" /> Ajouter un culte exceptionnel
                        </button>
                      )}
                    </div>
                  )}

                  {/* Scheduled events on this day */}
                  {dayItem.events.length > 0 && (
                    <div className="space-y-3">
                      {dayItem.events.map((ev) => {
                        // Find if attendance is recorded for this event
                        const matchedAtt = dayItem.attendances.find(
                          (a) => a.eventId === ev.id || a.serviceTitle === ev.title
                        );

                        return (
                          <div
                            key={ev.id}
                            className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 hover:border-amber-300 transition-colors"
                          >
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                              <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-bold text-slate-900 text-sm">
                                    {ev.title}
                                  </span>
                                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-200 text-slate-800 font-medium">
                                    {ev.category}
                                  </span>
                                  {ev.startTime && (
                                    <span className="text-xs text-slate-500 flex items-center gap-1">
                                      <Clock className="w-3 h-3" />
                                      {ev.startTime} - {ev.endTime}
                                    </span>
                                  )}
                                </div>

                                {ev.theme && (
                                  <p className="text-xs text-amber-800 italic mt-1">
                                    Thème : « {ev.theme} »{' '}
                                    {ev.biblePassage && (
                                      <span className="font-semibold text-slate-600 font-sans">
                                        ({ev.biblePassage})
                                      </span>
                                    )}
                                  </p>
                                )}

                                <p className="text-xs text-slate-600 mt-1">
                                  <span className="font-medium text-slate-700">Officiant :</span>{' '}
                                  {ev.preacherOrHost} •{' '}
                                  <span className="font-medium text-slate-700">Lieu :</span>{' '}
                                  {ev.location}
                                </p>
                              </div>

                              {/* Attendance status badge */}
                              <div className="flex items-center gap-2 shrink-0">
                                {matchedAtt ? (
                                  <div className="text-right">
                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-100 text-emerald-900 font-bold text-xs rounded-lg border border-emerald-300">
                                      <UserCheck className="w-3.5 h-3.5 text-emerald-700" />
                                      {matchedAtt.totalAttendance} présents
                                    </span>
                                    <div className="text-[10px] text-slate-500 mt-0.5">
                                      {matchedAtt.menCount}H • {matchedAtt.womenCount}F •{' '}
                                      {matchedAtt.youthCount}J • {matchedAtt.childrenCount}E
                                    </div>
                                  </div>
                                ) : (
                                  <span className="text-[11px] text-slate-400 italic bg-slate-100 px-2 py-1 rounded-lg">
                                    Effectif non renseigné
                                  </span>
                                )}

                                {canManageAttendance && (
                                  <button
                                    onClick={() => {
                                      if (matchedAtt) {
                                        onEditAttendance(matchedAtt);
                                      } else {
                                        onAddAttendance(dayItem.dateStr, ev.title);
                                      }
                                    }}
                                    className="no-print px-2.5 py-1 rounded-lg border border-slate-300 hover:bg-white text-xs font-semibold text-slate-700 transition-colors"
                                  >
                                    {matchedAtt ? 'Modifier effectif' : 'Saisir effectif'}
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Extra attendances on this day not mapped to events */}
                  {dayItem.attendances
                    .filter((a) => !dayItem.events.some((e) => e.id === a.eventId || e.title === a.serviceTitle))
                    .map((extraAtt) => (
                      <div
                        key={extraAtt.id}
                        className="mt-2 bg-amber-50/50 border border-amber-200 rounded-xl p-3 flex items-center justify-between"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900 text-sm">
                              {extraAtt.serviceTitle}
                            </span>
                            <span className="text-[10px] bg-amber-200/60 text-amber-900 px-2 py-0.5 rounded font-semibold">
                              {extraAtt.category}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 mt-0.5">
                            Prédicateur : {extraAtt.officiant || 'Non spécifié'} • Enregistré par :{' '}
                            {extraAtt.recordedBy || 'Protocole'}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-lg">
                            {extraAtt.totalAttendance} présents
                          </span>
                          {canManageAttendance && (
                            <>
                              <button
                                onClick={() => onEditAttendance(extraAtt)}
                                className="no-print p-1.5 text-slate-500 hover:text-slate-800 rounded"
                              >
                                <Edit className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => onDeleteAttendance(extraAtt.id)}
                                className="no-print p-1.5 text-rose-500 hover:text-rose-700 rounded"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SECTION 2: LE POINT FINANCIER DE LA SEMAINE */}
      {canViewFinances && (effectiveSection === 'all' || effectiveSection === 'finances') && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <DollarSign className="w-5 h-5 text-amber-400" />
              <div>
                <h2 className="text-base font-bold font-serif">
                  2. Le Point Financier de la Semaine
                </h2>
                <p className="text-xs text-slate-400">
                  Dîmes, offrandes ordinaires, dons spéciaux, projets et modes de règlement
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold text-amber-400 bg-slate-800 px-3 py-1 rounded-lg border border-slate-700">
                Total : {formatCurrency(stats.totalCollected)}
              </span>
              {canManageContributions && (
                <button
                  onClick={onAddContribution}
                  className="no-print flex items-center gap-1.5 px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold rounded-lg transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Enregistrer un Don</span>
                </button>
              )}
            </div>
          </div>

          <div className="p-6 space-y-6">
            {/* Financial Breakdown by Type Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                  Dîmes
                </span>
                <span className="text-base sm:text-lg font-bold text-slate-900 font-mono block mt-1">
                  {formatCurrency(stats.tithesTotal)}
                </span>
                <span className="text-[10px] text-slate-500">
                  {stats.totalCollected > 0
                    ? `${Math.round((stats.tithesTotal / stats.totalCollected) * 100)}% du total`
                    : '0%'}
                </span>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                  Offrandes
                </span>
                <span className="text-base sm:text-lg font-bold text-slate-900 font-mono block mt-1">
                  {formatCurrency(stats.offeringsTotal)}
                </span>
                <span className="text-[10px] text-slate-500">
                  {stats.totalCollected > 0
                    ? `${Math.round((stats.offeringsTotal / stats.totalCollected) * 100)}% du total`
                    : '0%'}
                </span>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                  Dons Spéciaux
                </span>
                <span className="text-base sm:text-lg font-bold text-slate-900 font-mono block mt-1">
                  {formatCurrency(stats.specialDonationsTotal)}
                </span>
                <span className="text-[10px] text-slate-500">Actions de grâce</span>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                  Construction
                </span>
                <span className="text-base sm:text-lg font-bold text-slate-900 font-mono block mt-1">
                  {formatCurrency(stats.projectsTotal)}
                </span>
                <span className="text-[10px] text-slate-500">Bâtiment du temple</span>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                  Action Sociale
                </span>
                <span className="text-base sm:text-lg font-bold text-slate-900 font-mono block mt-1">
                  {formatCurrency(stats.socialTotal)}
                </span>
                <span className="text-[10px] text-slate-500">Veuves & orphelins</span>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                  Missions
                </span>
                <span className="text-base sm:text-lg font-bold text-slate-900 font-mono block mt-1">
                  {formatCurrency(stats.missionsTotal)}
                </span>
                <span className="text-[10px] text-slate-500">Évangélisation</span>
              </div>
            </div>

            {/* Methods of Payment row */}
            <div className="bg-amber-50/40 border border-amber-200/80 rounded-xl p-4">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5 text-amber-600" />
                Répartition par Moyen de Paiement
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
                {Object.keys(stats.paymentMethodsSummary).length > 0 ? (
                  Object.entries(stats.paymentMethodsSummary).map(([method, amt]) => (
                    <div
                      key={method}
                      className="bg-white border border-amber-200/60 rounded-lg p-2.5"
                    >
                      <span className="text-[11px] font-semibold text-slate-600 block truncate">
                        {method}
                      </span>
                      <span className="text-xs font-bold text-slate-900 font-mono block mt-0.5">
                        {formatCurrency(Number(amt))}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-500 italic col-span-6">
                    Aucune écriture financière enregistrée pour cette semaine.
                  </p>
                )}
              </div>
            </div>

            {/* Ledger of Contributions this week */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Journal Détaillé des Écritures ({weeklyContributions.length})
                </h3>
              </div>

              {weeklyContributions.length > 0 ? (
                <div className="border border-slate-200 rounded-xl overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider">
                      <tr>
                        <th className="py-2.5 px-3">Date</th>
                        <th className="py-2.5 px-3">N° Reçu</th>
                        <th className="py-2.5 px-3">Donateur</th>
                        <th className="py-2.5 px-3">Type</th>
                        <th className="py-2.5 px-3">Culte / Réunion</th>
                        <th className="py-2.5 px-3">Moyen</th>
                        <th className="py-2.5 px-3 text-right">Montant</th>
                        <th className="py-2.5 px-3 text-center no-print">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {weeklyContributions.map((contrib) => (
                        <tr key={contrib.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-2 px-3 whitespace-nowrap font-medium text-slate-700">
                            {contrib.date}
                          </td>
                          <td className="py-2 px-3 whitespace-nowrap font-mono text-slate-500">
                            {contrib.receiptNumber}
                          </td>
                          <td className="py-2 px-3 font-semibold text-slate-900">
                            {contrib.donorName}
                          </td>
                          <td className="py-2 px-3">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-800">
                              {contrib.type}
                            </span>
                          </td>
                          <td className="py-2 px-3 text-slate-600 whitespace-nowrap">
                            {contrib.serviceOrCulte}
                          </td>
                          <td className="py-2 px-3 text-slate-600 whitespace-nowrap">
                            {contrib.paymentMethod}
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-bold text-slate-900 whitespace-nowrap">
                            {formatCurrency(contrib.amount)}
                          </td>
                          <td className="py-2 px-3 text-center no-print whitespace-nowrap">
                            <button
                              onClick={() => onViewReceipt(contrib)}
                              className="text-amber-600 hover:text-amber-800 hover:underline font-semibold text-[11px]"
                            >
                              Voir Reçu
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-6 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                  <p className="text-xs text-slate-500">
                    Aucune contribution financière enregistrée pour la semaine sélectionnée.
                  </p>
                  {canManageContributions && (
                    <button
                      onClick={onAddContribution}
                      className="no-print mt-2 text-xs text-amber-700 font-bold hover:underline"
                    >
                      + Enregistrer une dîme ou offrande
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 3: LES EFFECTIFS & STATISTIQUES PASTORALES */}
      {(effectiveSection === 'all' || effectiveSection === 'effectifs') && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Users className="w-5 h-5 text-amber-400" />
              <div>
                <h2 className="text-base font-bold font-serif">
                  {canViewFinances ? '3' : '2'}. Les Effectifs, Présences et Mobilisation
                </h2>
                <p className="text-xs text-slate-400">
                  Répartition démographique, visiteurs accueillis, décisions spirituelles et registre
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-emerald-400 bg-slate-800 px-3 py-1 rounded-lg border border-slate-700">
                Cumul Présents : {stats.totalAttendance}
              </span>
            </div>
          </div>

          <div className="p-6 space-y-6">
            {/* Demographic Distribution Bar */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Distribution Démographique de l'Assemblée
                </span>
                <span className="text-xs text-slate-500 font-semibold">
                  100% = {stats.totalAttendance} personnes
                </span>
              </div>

              {stats.totalAttendance > 0 ? (
                <div>
                  <div className="h-4 w-full rounded-full overflow-hidden flex bg-slate-100">
                    <div
                      style={{ width: `${(stats.menTotal / stats.totalAttendance) * 100}%` }}
                      className="bg-blue-600 transition-all"
                      title={`Hommes: ${stats.menTotal}`}
                    />
                    <div
                      style={{ width: `${(stats.womenTotal / stats.totalAttendance) * 100}%` }}
                      className="bg-rose-500 transition-all"
                      title={`Femmes: ${stats.womenTotal}`}
                    />
                    <div
                      style={{ width: `${(stats.youthTotal / stats.totalAttendance) * 100}%` }}
                      className="bg-emerald-500 transition-all"
                      title={`Jeunes: ${stats.youthTotal}`}
                    />
                    <div
                      style={{ width: `${(stats.childrenTotal / stats.totalAttendance) * 100}%` }}
                      className="bg-amber-400 transition-all"
                      title={`Enfants: ${stats.childrenTotal}`}
                    />
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-blue-600 shrink-0" />
                      <span className="text-xs text-slate-700">
                        <strong className="text-slate-900">{stats.menTotal}</strong> Hommes (
                        {Math.round((stats.menTotal / stats.totalAttendance) * 100)}%)
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-rose-500 shrink-0" />
                      <span className="text-xs text-slate-700">
                        <strong className="text-slate-900">{stats.womenTotal}</strong> Femmes (
                        {Math.round((stats.womenTotal / stats.totalAttendance) * 100)}%)
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-emerald-500 shrink-0" />
                      <span className="text-xs text-slate-700">
                        <strong className="text-slate-900">{stats.youthTotal}</strong> Jeunes (
                        {Math.round((stats.youthTotal / stats.totalAttendance) * 100)}%)
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-amber-400 shrink-0" />
                      <span className="text-xs text-slate-700">
                        <strong className="text-slate-900">{stats.childrenTotal}</strong> ECODIM (
                        {Math.round((stats.childrenTotal / stats.totalAttendance) * 100)}%)
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500 italic py-2">
                  Aucun dénombrement n'a encore été enregistré pour cette semaine.
                </p>
              )}
            </div>

            {/* Attendance Table by Service */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Dénombrement par Culte / Assemblée
                </h3>
              </div>

              {weeklyAttendances.length > 0 ? (
                <div className="border border-slate-200 rounded-xl overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider">
                      <tr>
                        <th className="py-2.5 px-3">Date</th>
                        <th className="py-2.5 px-3">Culte / Réunion</th>
                        <th className="py-2.5 px-3 text-center">Hommes</th>
                        <th className="py-2.5 px-3 text-center">Femmes</th>
                        <th className="py-2.5 px-3 text-center">Jeunes</th>
                        <th className="py-2.5 px-3 text-center">Enfants</th>
                        <th className="py-2.5 px-3 text-center">Visiteurs</th>
                        <th className="py-2.5 px-3 text-center font-bold text-slate-900">Total</th>
                        {canManageAttendance && (
                          <th className="py-2.5 px-3 text-center no-print">Actions</th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {weeklyAttendances.map((att) => (
                        <tr key={att.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-2.5 px-3 font-semibold text-slate-700 whitespace-nowrap">
                            {att.date}{' '}
                            {att.dayOfWeek && (
                              <span className="text-[10px] text-slate-400">({att.dayOfWeek})</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="font-bold text-slate-900 block">{att.serviceTitle}</span>
                            <span className="text-[10px] text-slate-500">{att.category}</span>
                          </td>
                          <td className="py-2.5 px-3 text-center font-medium text-slate-700">
                            {att.menCount}
                          </td>
                          <td className="py-2.5 px-3 text-center font-medium text-slate-700">
                            {att.womenCount}
                          </td>
                          <td className="py-2.5 px-3 text-center font-medium text-slate-700">
                            {att.youthCount}
                          </td>
                          <td className="py-2.5 px-3 text-center font-medium text-slate-700">
                            {att.childrenCount}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <span className="px-2 py-0.5 rounded font-bold text-emerald-800 bg-emerald-50">
                              {att.visitorsCount}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-center font-bold text-slate-900 bg-slate-50/50">
                            {att.totalAttendance}
                          </td>
                          {canManageAttendance && (
                            <td className="py-2.5 px-3 text-center no-print whitespace-nowrap">
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  onClick={() => onEditAttendance(att)}
                                  className="p-1 text-slate-600 hover:text-slate-900 rounded"
                                  title="Modifier"
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => onDeleteAttendance(att.id)}
                                  className="p-1 text-rose-500 hover:text-rose-700 rounded"
                                  title="Supprimer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-6 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                  <p className="text-xs text-slate-500">
                    Aucun relevé d'effectif enregistré pour cette semaine.
                  </p>
                  {canManageAttendance && (
                    <button
                      onClick={() => onAddAttendance(weekRange.sundayStr)}
                      className="no-print mt-2 text-xs text-amber-700 font-bold hover:underline"
                    >
                      + Saisir l'effectif du culte
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* General Church Register Snapshot */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3">
                État Général du Registre des Membres
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
                <div className="bg-white border border-slate-200/80 rounded-lg p-3">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase block">
                    Membres Enregistrés
                  </span>
                  <span className="text-xl font-bold text-slate-900 block mt-1">
                    {members.length}
                  </span>
                </div>

                <div className="bg-white border border-slate-200/80 rounded-lg p-3">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase block">
                    Membres Actifs
                  </span>
                  <span className="text-xl font-bold text-emerald-700 block mt-1">
                    {stats.totalActiveMembers}
                  </span>
                </div>

                <div className="bg-white border border-slate-200/80 rounded-lg p-3">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase block">
                    Baptisés du Saint-Esprit & Eau
                  </span>
                  <span className="text-xl font-bold text-blue-700 block mt-1">
                    {members.filter((m) => m.isBaptized).length}
                  </span>
                </div>

                <div className="bg-white border border-slate-200/80 rounded-lg p-3">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase block">
                    Nouveaux Inscrits (Semaine)
                  </span>
                  <span className="text-xl font-bold text-amber-600 block mt-1">
                    +{stats.newMembersThisWeek}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* OFFICIAL PASTORAL VALIDATION & SIGNATURE BLOCK (Always visible on print and at bottom) */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
        <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
          <Award className="w-4 h-4 text-amber-600" />
          Validation Pastorale & Visas du Conseil d'Administration
        </h3>

        <div className={`grid grid-cols-1 ${canViewFinances ? 'md:grid-cols-3' : 'md:grid-cols-2'} gap-6 pt-2`}>
          <div className="border border-dashed border-slate-300 rounded-xl p-4 text-center min-h-[160px] flex flex-col justify-between">
            <span className="text-xs font-bold text-slate-700 uppercase block">
              Le Responsable du Protocole
            </span>
            {canSignSlots ? (
              <button
                type="button"
                onClick={() => setActiveSigSlot('protocol')}
                title="Cliquer pour signer ou choisir une signature conservée"
                className="h-16 flex items-center justify-center gap-2 cursor-pointer group my-1"
              >
                {protocolStampUrl && (
                  <img src={protocolStampUrl} alt="Tampon Protocole" className="h-14 w-14 object-contain opacity-90 -rotate-3" />
                )}
                {protocolSigUrl ? (
                  <img src={protocolSigUrl} alt="Signature Protocole" className="max-h-12 max-w-[130px] object-contain" />
                ) : (
                  <span className="text-[11px] text-slate-400 italic flex items-center gap-1">
                    <span>Visa effectifs</span>
                    <PenTool className="w-3.5 h-3.5 text-blue-600 no-print opacity-75 group-hover:opacity-100" />
                  </span>
                )}
              </button>
            ) : (
              <div className="h-16 flex items-center justify-center gap-2 my-1">
                {protocolStampUrl && (
                  <img src={protocolStampUrl} alt="Tampon Protocole" className="h-14 w-14 object-contain opacity-90 -rotate-3" />
                )}
                {protocolSigUrl ? (
                  <img src={protocolSigUrl} alt="Signature Protocole" className="max-h-12 max-w-[130px] object-contain" />
                ) : (
                  <span className="text-[11px] text-slate-400 italic">Visa effectifs</span>
                )}
              </div>
            )}
            <div className="border-t border-slate-200 pt-2 text-xs text-slate-600">
              {protocolCollab?.name || 'Service Protocole & Accueil'}
            </div>
          </div>

          {canViewFinances && (
            <div className="border border-dashed border-slate-300 rounded-xl p-4 text-center min-h-[160px] flex flex-col justify-between">
              <span className="text-xs font-bold text-slate-700 uppercase block">
                Le Trésorier Général
              </span>
              {canSignSlots ? (
                <button
                  type="button"
                  onClick={() => setActiveSigSlot('treasurer')}
                  title="Cliquer pour signer ou choisir une signature conservée"
                  className="h-16 flex items-center justify-center gap-2 cursor-pointer group my-1"
                >
                  {treasurerStampUrl && (
                    <img src={treasurerStampUrl} alt="Tampon Trésorerie Générale" className="h-14 w-14 object-contain opacity-90 -rotate-3" />
                  )}
                  {treasurerSigUrl ? (
                    <img src={treasurerSigUrl} alt="Signature Trésorier" className="max-h-12 max-w-[130px] object-contain" />
                  ) : (
                    <span className="text-[11px] text-slate-400 italic flex items-center gap-1">
                      <span>Visa caisse</span>
                      <PenTool className="w-3.5 h-3.5 text-blue-600 no-print opacity-75 group-hover:opacity-100" />
                    </span>
                  )}
                </button>
              ) : (
                <div className="h-16 flex items-center justify-center gap-2 my-1">
                  {treasurerStampUrl && (
                    <img src={treasurerStampUrl} alt="Tampon Trésorerie Générale" className="h-14 w-14 object-contain opacity-90 -rotate-3" />
                  )}
                  {treasurerSigUrl ? (
                    <img src={treasurerSigUrl} alt="Signature Trésorier" className="max-h-12 max-w-[130px] object-contain" />
                  ) : (
                    <span className="text-[11px] text-slate-400 italic">Visa caisse</span>
                  )}
                </div>
              )}
              <div className="border-t border-slate-200 pt-2 text-xs text-slate-600">
                {treasurerCollab?.name || 'Trésorerie Générale'}
              </div>
            </div>
          )}

          <div className="border border-dashed border-slate-300 rounded-xl p-4 text-center min-h-[160px] flex flex-col justify-between bg-amber-50/30">
            <span className="text-xs font-bold text-slate-900 uppercase block">
              Le Pasteur Principal
            </span>
            {canSignSlots ? (
              <button
                type="button"
                onClick={() => setActiveSigSlot('pastor')}
                title="Cliquer pour signer ou choisir une signature conservée"
                className="h-16 flex items-center justify-center gap-2 cursor-pointer group my-1"
              >
                {pastorStampUrl && (
                  <img src={pastorStampUrl} alt="Sceau Direction Pastorale" className="h-14 w-14 object-contain opacity-85" />
                )}
                {pastorSigUrl ? (
                  <img src={pastorSigUrl} alt="Signature Pasteur" className="max-h-12 max-w-[140px] object-contain" />
                ) : (
                  <span className="text-[11px] text-amber-800 font-medium flex items-center gap-1">
                    <span>{config.leadPastor}</span>
                    <PenTool className="w-3.5 h-3.5 text-amber-700 no-print opacity-75 group-hover:opacity-100" />
                  </span>
                )}
              </button>
            ) : (
              <div className="h-16 flex items-center justify-center gap-2 my-1">
                {pastorStampUrl && (
                  <img src={pastorStampUrl} alt="Sceau Direction Pastorale" className="h-14 w-14 object-contain opacity-85" />
                )}
                {pastorSigUrl ? (
                  <img src={pastorSigUrl} alt="Signature Pasteur" className="max-h-12 max-w-[140px] object-contain" />
                ) : (
                  <span className="text-[11px] text-amber-800 font-medium">{config.leadPastor}</span>
                )}
              </div>
            )}
            <div className="border-t border-slate-200 pt-2 text-xs text-slate-600">
              Sceau & Approbation Pastorale
            </div>
          </div>
        </div>
      </div>

      <SignatureQuickModal
        isOpen={activeSigSlot !== null}
        onClose={() => setActiveSigSlot(null)}
        title={
          activeSigSlot === 'protocol'
            ? 'Signature — Responsable du Protocole'
            : activeSigSlot === 'treasurer'
            ? 'Signature — Trésorier Général'
            : 'Signature — Pasteur Principal'
        }
        subtitle="Signez ou sélectionnez une signature conservée pour les rapports hebdomadaires."
        initialSignatureUrl={
          activeSigSlot === 'protocol'
            ? protocolSigUrl
            : activeSigSlot === 'treasurer'
            ? treasurerSigUrl
            : pastorSigUrl
        }
        config={config}
        ownerLabel={
          activeSigSlot === 'protocol'
            ? (protocolCollab?.name || 'Responsable du Protocole')
            : activeSigSlot === 'treasurer'
            ? (treasurerCollab?.name || 'Trésorier Général')
            : (config.leadPastor || 'Pasteur Principal')
        }
        ownerRole={
          activeSigSlot === 'protocol'
            ? 'Protocole'
            : activeSigSlot === 'treasurer'
            ? 'Trésorerie'
            : 'Direction Pastorale'
        }
        onApplySignature={(url) => {
          if (activeSigSlot === 'protocol') {
            setProtocolSigUrl(url);
            SignatureService.saveRoleSignature('protocole', url, {
              collaboratorId: protocolCollab?.id,
              collaboratorName: protocolCollab?.name,
              config,
              docSlotKey: 'weekly-report-protocol',
            });
          } else if (activeSigSlot === 'treasurer') {
            setTreasurerSigUrl(url);
            SignatureService.saveRoleSignature('tresorier', url, {
              collaboratorId: treasurerCollab?.id,
              collaboratorName: treasurerCollab?.name,
              config,
              docSlotKey: 'weekly-report-treasurer',
            });
          } else if (activeSigSlot === 'pastor') {
            setPastorSigUrl(url);
            SignatureService.saveRoleSignature('pasteur', url, {
              collaboratorName: config.leadPastor,
              config,
              docSlotKey: 'weekly-report-pastor',
            });
          }
        }}
      />
    </div>
  );
};
