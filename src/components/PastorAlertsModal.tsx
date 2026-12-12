import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  BellRing,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Phone,
  MessageSquare,
  HeartHandshake,
  Trash2,
  Check,
  Sparkles,
  Megaphone,
  Send,
  UserX,
  ShieldAlert,
} from 'lucide-react';
import { ChurchConfig, Member, PastorAbsenceAlert } from '../types';
import { VisitAutomationService } from '../services/visitAutomationService';
import { getAbsenceReasonDef, getVisitDecisionDef } from '../lib/absenceReasons';
import { formatDate } from '../lib/formatters';

interface PastorAlertsModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: ChurchConfig;
  members?: Member[];
  onOpenVisitsAgenda?: () => void;
  onOpenQrScanner?: () => void;
  onDataUpdated?: () => void;
}

export const PastorAlertsModal: React.FC<PastorAlertsModalProps> = ({
  isOpen,
  onClose,
  config,
  onOpenVisitsAgenda,
  onOpenQrScanner,
  onDataUpdated,
}) => {
  const [alerts, setAlerts] = useState<PastorAbsenceAlert[]>(() =>
    VisitAutomationService.getPastorAlerts()
  );
  const [filter, setFilter] = useState<'active' | 'unread' | 'urgent' | 'absent_active' | 'resolved'>(
    'active'
  );

  const reloadAlerts = () => {
    setAlerts(VisitAutomationService.getPastorAlerts());
  };

  useEffect(() => {
    if (isOpen) {
      reloadAlerts();
    }
    const handler = () => reloadAlerts();
    window.addEventListener('ges-pastor-alerts-updated', handler);
    return () => window.removeEventListener('ges-pastor-alerts-updated', handler);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  const counts = useMemo(() => {
    let active = 0;
    let unread = 0;
    let urgent = 0;
    let absentActive = 0;
    let resolved = 0;
    for (const a of alerts) {
      if (a.isResolved) {
        resolved++;
      } else {
        active++;
        if (!a.isRead) unread++;
        if (a.urgency === 'critique' || a.urgency === 'haute') urgent++;
        if (a.alertType === 'active_member_absent' || a.memberStatus === 'actif') absentActive++;
      }
    }
    return { active, unread, urgent, absentActive, resolved };
  }, [alerts]);

  const filteredAlerts = useMemo(() => {
    return alerts.filter((a) => {
      if (filter === 'resolved') return a.isResolved;
      if (a.isResolved) return false;
      if (filter === 'unread') return !a.isRead;
      if (filter === 'urgent') return a.urgency === 'critique' || a.urgency === 'haute';
      if (filter === 'absent_active') {
        return a.alertType === 'active_member_absent' || a.memberStatus === 'actif';
      }
      return true;
    });
  }, [alerts, filter]);

  const pastorWhatsappUrl = useMemo(
    () => VisitAutomationService.buildPastorWhatsAppAlertUrl(alerts, config),
    [alerts, config]
  );

  if (!isOpen) return null;

  const renderUrgencyBadge = (urgency: PastorAbsenceAlert['urgency']) => {
    switch (urgency) {
      case 'critique':
        return (
          <span className="px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-black uppercase flex items-center gap-1">
            <ShieldAlert className="w-3 h-3" />
            <span>Urgence Critique</span>
          </span>
        );
      case 'haute':
        return (
          <span className="px-2.5 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black uppercase flex items-center gap-1">
            <AlertTriangle className="w-3 h-3" />
            <span>Urgence Haute</span>
          </span>
        );
      case 'moyenne':
        return (
          <span className="px-2.5 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold uppercase">
            Priorité Modérée
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-0.5 rounded-full bg-slate-600 text-white text-[10px] font-bold uppercase">
            Info Suivi
          </span>
        );
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[95] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden my-auto"
      >
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-slate-900 via-rose-950 to-slate-900 text-white flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-rose-500/20 border border-rose-400/50 text-rose-300 flex items-center justify-center shrink-0">
              <BellRing className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-bold font-serif">
                  Alertes Pasteur — Membres Actifs Absents & Visites Urgentes
                </h2>
                {counts.unread > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-xs font-black">
                    {counts.unread} Non lue(s)
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-300">
                Suivi automatique des absences de membres actifs et programmation prioritaire des visites pastorales
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>Fermer</span>
          </button>
        </div>

        {/* Action & Filter Toolbar */}
        <div className="p-4 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700 space-y-3 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'active', label: `Actives (${counts.active})` },
                { id: 'unread', label: `Non lues (${counts.unread})` },
                { id: 'urgent', label: `Urgences (${counts.urgent})` },
                { id: 'absent_active', label: `Actifs Absents (${counts.absentActive})` },
                { id: 'resolved', label: `Traitées (${counts.resolved})` },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFilter(t.id as any)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                    filter === t.id
                      ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950'
                      : 'bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {pastorWhatsappUrl && (
                <a
                  href={pastorWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs"
                  title="Transmettre directement la synthèse des alertes au Pasteur sur WhatsApp"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Alerter Pasteur (WhatsApp)</span>
                </a>
              )}
              {counts.unread > 0 && (
                <button
                  type="button"
                  onClick={() => VisitAutomationService.markAllRead()}
                  className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Tout marquer lu</span>
                </button>
              )}
              {counts.resolved > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    VisitAutomationService.clearResolvedAlerts();
                    onDataUpdated?.();
                  }}
                  className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
                >
                  Vider traitées
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Alerts List */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-3">
          {filteredAlerts.length === 0 ? (
            <div className="p-10 text-center rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 space-y-3">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Aucune alerte dans cette catégorie
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 max-w-md mx-auto">
                Dès qu'un membre actif est pointé absent ou qu'une visite urgente est programmée automatiquement, l'alerte pour le Pasteur s'affichera ici.
              </p>
              {onOpenQrScanner && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenQrScanner();
                  }}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Ouvrir le Scanner & Pointage Absences</span>
                </button>
              )}
            </div>
          ) : (
            filteredAlerts.map((alert) => {
              const reasonDef = getAbsenceReasonDef(alert.absenceReason);
              const decisionDef = alert.visitDecision
                ? getVisitDecisionDef(alert.visitDecision)
                : null;
              const cleanPhone = (alert.memberPhone || '').replace(/[^\d]/g, '');
              const memberWaUrl = cleanPhone
                ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
                    `Shalom ${alert.memberName} ! L'équipe pastorale de ${
                      config.acronym || config.churchName
                    } prend de vos nouvelles suite au culte « ${
                      alert.sessionTitle || 'récent'
                    } ». Que le Seigneur vous bénisse et vous fortifie !`
                  )}`
                : null;

              return (
                <div
                  key={alert.id}
                  onClick={() => {
                    if (!alert.isRead) VisitAutomationService.markAlertRead(alert.id);
                  }}
                  className={`p-4 rounded-2xl border transition-all space-y-2.5 ${
                    alert.isResolved
                      ? 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 opacity-75'
                      : alert.urgency === 'critique'
                      ? 'bg-rose-50/80 dark:bg-rose-950/30 border-rose-400 dark:border-rose-700 shadow-xs'
                      : alert.urgency === 'haute'
                      ? 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700 shadow-xs'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        {renderUrgencyBadge(alert.urgency)}
                        {alert.memberStatus === 'actif' && (
                          <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-900 border border-indigo-300 text-[10px] font-bold flex items-center gap-1">
                            <UserX className="w-3 h-3" />
                            <span>Membre Actif Absent</span>
                          </span>
                        )}
                        {reasonDef && (
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${reasonDef.badgeClass}`}
                          >
                            Motif : {reasonDef.shortLabel}
                          </span>
                        )}
                        {decisionDef && alert.visitDecision && (
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${decisionDef.badgeClass}`}
                          >
                            {decisionDef.shortLabel}
                          </span>
                        )}
                        {!alert.isRead && !alert.isResolved && (
                          <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-black">
                            NOUVEAU
                          </span>
                        )}
                      </div>

                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        {alert.title}
                      </h4>
                      <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                        {alert.message}
                      </p>

                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600 dark:text-slate-300 pt-0.5">
                        {alert.autoScheduledDate && (
                          <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-950 border border-amber-300 font-bold flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-amber-700" />
                            Visite auto-programmée : {formatDate(alert.autoScheduledDate)} à{' '}
                            {alert.autoScheduledTime}
                          </span>
                        )}
                        {alert.memberCellGroup && <span>Cellule : {alert.memberCellGroup}</span>}
                        {alert.reportedBy && (
                          <span className="flex items-center gap-1 text-cyan-700 dark:text-cyan-300 font-semibold">
                            <Megaphone className="w-3 h-3" />
                            {alert.reportedBy}
                          </span>
                        )}
                        <span>
                          {new Date(alert.createdAt).toLocaleString('fr-FR', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {alert.memberPhone && (
                        <a
                          href={`tel:${alert.memberPhone}`}
                          className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold flex items-center gap-1"
                        >
                          <Phone className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Appeler</span>
                        </a>
                      )}
                      {memberWaUrl && (
                        <a
                          href={memberWaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center gap-1"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>WhatsApp</span>
                        </a>
                      )}
                      {onOpenVisitsAgenda && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onClose();
                            onOpenVisitsAgenda();
                          }}
                          className="px-2.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <HeartHandshake className="w-3.5 h-3.5" />
                          <span>Agenda Visites</span>
                        </button>
                      )}
                      {!alert.isResolved && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            VisitAutomationService.resolveAlert(alert.id);
                            onDataUpdated?.();
                          }}
                          className="px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Traité</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          VisitAutomationService.deleteAlert(alert.id);
                          onDataUpdated?.();
                        }}
                        className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                        title="Supprimer l'alerte"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300 shrink-0">
          <span>
            Les absences des membres actifs et les visites critiques génèrent automatiquement une alerte pour le Pasteur.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs cursor-pointer"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
