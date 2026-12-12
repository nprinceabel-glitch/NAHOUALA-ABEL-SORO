import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import jsQR from 'jsqr';
import QRCode from 'qrcode';
import {
  Member,
  ChurchEvent,
  ChurchConfig,
  AttendanceScanSession,
  AbsentFollowUpTask,
  MemberCheckInEntry,
  EventCategory,
  VisitLocationType,
  VisitType,
  ServiceAttendance,
  AbsenceReasonCode,
  AbsenceVisitDecision,
} from '../types';
import { StorageService } from '../services/storage';
import { VisitAutomationService } from '../services/visitAutomationService';
import { formatDate } from '../lib/formatters';
import {
  ABSENCE_REASONS,
  VISIT_DECISIONS,
  getAbsenceReasonDef,
  getVisitDecisionDef,
} from '../lib/absenceReasons';
import {
  X,
  QrCode,
  Camera,
  CameraOff,
  Upload,
  Search,
  CheckCircle2,
  XCircle,
  Users,
  UserCheck,
  UserX,
  Phone,
  Calendar,
  MapPin,
  MessageSquare,
  SwitchCamera,
  Sparkles,
  FileCheck2,
  HeartHandshake,
  PhoneCall,
  Trash2,
  Printer,
  Check,
  AlertCircle,
  Keyboard,
  Volume2,
  VolumeX,
  ListChecks,
  Maximize2,
  Eye,
  ShieldCheck,
  ClipboardList,
  Megaphone,
  BellRing,
  Zap,
  Clock,
  AlertTriangle,
} from 'lucide-react';

const parseEventStartTime = (timeStr?: string): string => {
  if (!timeStr) return '09:00';
  const m = timeStr.match(/(\d{1,2})\s*[h:]\s*(\d{2})/i);
  if (m) {
    const h = Math.min(23, Math.max(0, parseInt(m[1], 10)));
    const min = Math.min(59, Math.max(0, parseInt(m[2], 10)));
    return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
  }
  return '09:00';
};

const toMinutesFromHHMM = (hhmm: string): number => {
  const parts = (hhmm || '09:00').split(':');
  const h = parseInt(parts[0] || '9', 10);
  const m = parseInt(parts[1] || '0', 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return 9 * 60;
  return h * 60 + m;
};

const formatLocalHHMM = (date: Date = new Date()): string => {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
};

const extractEntryArrivalHHMM = (entry?: MemberCheckInEntry): string => {
  if (!entry || entry.status !== 'present') return '';
  if (entry.arrivalTime && /^\d{2}:\d{2}$/.test(entry.arrivalTime)) {
    return entry.arrivalTime;
  }
  if (entry.scannedAt) {
    const d = new Date(entry.scannedAt);
    if (!Number.isNaN(d.getTime())) {
      return formatLocalHHMM(d);
    }
  }
  return '';
};

const computePunctuality = (
  arrivalHHMM: string,
  startHHMM: string,
  graceMins: number
): { isLate: boolean; lateMinutes: number } => {
  if (!arrivalHHMM || !/^\d{2}:\d{2}$/.test(arrivalHHMM)) {
    return { isLate: false, lateMinutes: 0 };
  }
  const diff = toMinutesFromHHMM(arrivalHHMM) - toMinutesFromHHMM(startHHMM);
  if (diff > graceMins) {
    return { isLate: true, lateMinutes: diff };
  }
  return { isLate: false, lateMinutes: 0 };
};

interface QrAttendanceScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  members: Member[];
  events: ChurchEvent[];
  config: ChurchConfig;
  onDataUpdated?: () => void;
  onOpenVisitsAgenda?: (member?: Member) => void;
  onOpenDevicePermissions?: () => void;
  onOpenPastorAlerts?: () => void;
}

type FloatingWindowType = 'camera' | 'roster' | 'followups' | null;

export const QrAttendanceScannerModal: React.FC<QrAttendanceScannerModalProps> = ({
  isOpen,
  onClose,
  members,
  events,
  config,
  onDataUpdated,
  onOpenVisitsAgenda,
  onOpenDevicePermissions,
  onOpenPastorAlerts,
}) => {
  // Floating sub-window state ("fenêtres flottantes" closable immediately after use)
  const [floatingWindow, setFloatingWindow] = useState<FloatingWindowType>(null);

  // Automatic visit scheduling & Pastor alerts toggles
  const [autoAlertActiveAbsents, setAutoAlertActiveAbsents] = useState<boolean>(true);
  const [autoScheduleByUrgency, setAutoScheduleByUrgency] = useState<boolean>(true);
  const [unreadPastorAlertsCount, setUnreadPastorAlertsCount] = useState<number>(() =>
    VisitAutomationService.getUnreadCount()
  );

  useEffect(() => {
    const syncAlertCount = () => {
      setUnreadPastorAlertsCount(VisitAutomationService.getUnreadCount());
    };
    window.addEventListener('ges-pastor-alerts-updated', syncAlertCount);
    return () => window.removeEventListener('ges-pastor-alerts-updated', syncAlertCount);
  }, []);

  // Quick focus filter for inline view ('all' keeps everything visible at once!)
  const [visibleSection, setVisibleSection] = useState<
    'all' | 'scanner' | 'roster' | 'followups' | 'punctuality'
  >('all');

  // Active Service / Session state
  const todayStr = new Date().toISOString().slice(0, 10);
  const [selectedEventId, setSelectedEventId] = useState<string>(() => events[0]?.id || '');
  const [sessionTitle, setSessionTitle] = useState<string>(
    () => events[0]?.title || 'Grand Culte Dominical'
  );
  const [sessionCategory, setSessionCategory] = useState<EventCategory | 'Autre Culte'>(
    () => events[0]?.category || 'Culte Dominical'
  );
  const [sessionDate, setSessionDate] = useState<string>(todayStr);
  const [sessionStartTime, setSessionStartTime] = useState<string>(() =>
    parseEventStartTime(events[0]?.time)
  );
  const [graceMinutes, setGraceMinutes] = useState<number>(10);
  const [sessionOfficiant, setSessionOfficiant] = useState<string>(
    () => events[0]?.preacherOrHost || config.leadPastor || 'Pasteur Principal'
  );

  // Saved sessions & follow-ups
  const [sessions, setSessions] = useState<AttendanceScanSession[]>(() =>
    StorageService.getAttendanceSessions()
  );
  const [followUps, setFollowUps] = useState<AbsentFollowUpTask[]>(() =>
    StorageService.getAbsentFollowUps()
  );

  // Scanner controls
  const [scanMode, setScanMode] = useState<'present' | 'absent'>('present');
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [cameraFacing, setCameraFacing] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [manualInput, setManualInput] = useState<string>('');
  const [lastScannedResult, setLastScannedResult] = useState<{
    member: Member;
    status: 'present' | 'absent';
    method: string;
    timestamp: string;
    arrivalTime?: string;
    isLate?: boolean;
    lateMinutes?: number;
    alreadyMarked?: boolean;
  } | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);

  // Roster filters
  const [rosterFilter, setRosterFilter] = useState<
    'all' | 'present' | 'late' | 'frequent_late' | 'absent' | 'unmarked' | 'needs_visit' | 'no_reason'
  >('all');
  const [rosterSearch, setRosterSearch] = useState<string>('');
  const [rosterDept, setRosterDept] = useState<string>('all');
  const [rosterReasonFilter, setRosterReasonFilter] = useState<string>('all');

  // Follow-ups filter
  const [followUpFilter, setFollowUpFilter] = useState<'all' | 'call' | 'visit' | 'pending' | 'done'>('all');
  const [followUpSearch, setFollowUpSearch] = useState<string>('');

  // Quick Scheduler Modal State (for individual or batch absent calls/visits)
  const [schedulerTarget, setSchedulerTarget] = useState<{
    members: Member[];
    actionType: 'call' | 'visit';
  } | null>(null);
  const [schedDate, setSchedDate] = useState<string>(() => {
    const tomorrow = new Date(Date.now() + 86400000);
    return tomorrow.toISOString().slice(0, 10);
  });
  const [schedTime, setSchedTime] = useState<string>('10:00');
  const [schedAssignedTo, setSchedAssignedTo] = useState<string>(
    config.leadPastor || 'Pasteur & Équipe Suivi'
  );
  const [schedLocationType, setSchedLocationType] = useState<VisitLocationType>('domicile');
  const [schedVisitType, setSchedVisitType] = useState<VisitType>('encouragement');
  const [schedAbsenceReason, setSchedAbsenceReason] = useState<AbsenceReasonCode | ''>('');
  const [schedAbsenceReasonDetail, setSchedAbsenceReasonDetail] = useState<string>('');
  const [schedVisitDecision, setSchedVisitDecision] = useState<AbsenceVisitDecision>('a_decider');
  const [schedReportedBy, setSchedReportedBy] = useState<string>('Service Communication');
  const [schedNotes, setSchedNotes] = useState<string>(
    'Suivi fraternel suite à une absence constatée au culte.'
  );

  // Dedicated Service Communication Absence Reason Qualification Modal
  const [reasonModalTarget, setReasonModalTarget] = useState<{
    member: Member;
    linkedTask?: AbsentFollowUpTask;
  } | null>(null);
  const [reasonCodeInput, setReasonCodeInput] = useState<AbsenceReasonCode>('malade');
  const [reasonDetailInput, setReasonDetailInput] = useState<string>('');
  const [reasonDecisionInput, setReasonDecisionInput] = useState<AbsenceVisitDecision>('visite_recommandee');
  const [reasonReporterInput, setReasonReporterInput] = useState<string>('Service Communication');

  // QR Pass Preview Modal for any member
  const [qrPreviewMember, setQrPreviewMember] = useState<Member | null>(null);
  const [qrPreviewUrl, setQrPreviewUrl] = useState<string>('');

  const inlineVideoRef = useRef<HTMLVideoElement | null>(null);
  const floatingVideoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanLoopRef = useRef<number | null>(null);
  const lastScanCooldownRef = useRef<{ text: string; at: number }>({ text: '', at: 0 });
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  const showBanner = useCallback((type: 'success' | 'error' | 'info', text: string) => {
    setFeedbackBanner({ type, text });
    setTimeout(() => {
      setFeedbackBanner((prev) => (prev?.text === text ? null : prev));
    }, 4000);
  }, []);

  // Load current session key
  const currentSessionId = useMemo(() => {
    const slug = (selectedEventId || sessionTitle || 'culte')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .slice(0, 32);
    return `scan-${sessionDate}-${slug}`;
  }, [sessionDate, selectedEventId, sessionTitle]);

  const currentSession: AttendanceScanSession = useMemo(() => {
    const found = sessions.find((s) => s.id === currentSessionId);
    if (found) return found;
    return {
      id: currentSessionId,
      eventId: selectedEventId || undefined,
      title: sessionTitle,
      category: sessionCategory,
      date: sessionDate,
      serviceStartTime: sessionStartTime,
      graceMinutes,
      officiant: sessionOfficiant,
      presentMemberIds: [],
      absentMemberIds: [],
      checkIns: [],
      createdAt: new Date().toISOString(),
    };
  }, [
    sessions,
    currentSessionId,
    selectedEventId,
    sessionTitle,
    sessionCategory,
    sessionDate,
    sessionStartTime,
    graceMinutes,
    sessionOfficiant,
  ]);

  const syncedScheduleSessionRef = useRef<string>('');
  useEffect(() => {
    if (syncedScheduleSessionRef.current === currentSessionId) return;
    syncedScheduleSessionRef.current = currentSessionId;
    const found = sessions.find((s) => s.id === currentSessionId);
    if (found) {
      if (found.serviceStartTime) setSessionStartTime(found.serviceStartTime);
      if (typeof found.graceMinutes === 'number') setGraceMinutes(found.graceMinutes);
    } else {
      const ev = events.find((e) => e.id === selectedEventId);
      setSessionStartTime(parseEventStartTime(ev?.time));
      setGraceMinutes(10);
    }
  }, [currentSessionId, sessions, events, selectedEventId]);

  const presentSet = useMemo<Set<string>>(
    () => new Set<string>(currentSession.presentMemberIds || []),
    [currentSession.presentMemberIds]
  );
  const absentSet = useMemo<Set<string>>(
    () => new Set<string>(currentSession.absentMemberIds || []),
    [currentSession.absentMemberIds]
  );

  // Stop camera stream cleanly
  const stopCamera = useCallback(() => {
    if (scanLoopRef.current !== null) {
      cancelAnimationFrame(scanLoopRef.current);
      scanLoopRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (inlineVideoRef.current) {
      inlineVideoRef.current.srcObject = null;
    }
    if (floatingVideoRef.current) {
      floatingVideoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  }, []);

  // Refresh state when opening, clean up when closing
  useEffect(() => {
    if (isOpen) {
      setSessions(StorageService.getAttendanceSessions());
      setFollowUps(StorageService.getAbsentFollowUps());
    } else {
      stopCamera();
      setFloatingWindow(null);
    }
  }, [isOpen, stopCamera]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (reasonModalTarget) {
          setReasonModalTarget(null);
        } else if (schedulerTarget) {
          setSchedulerTarget(null);
        } else if (qrPreviewMember) {
          setQrPreviewMember(null);
        } else if (floatingWindow) {
          if (floatingWindow === 'camera') {
            stopCamera();
          }
          setFloatingWindow(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, reasonModalTarget, schedulerTarget, qrPreviewMember, floatingWindow, stopCamera]);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  // Attach active MediaStream to whichever video element is currently mounted
  useEffect(() => {
    if (!isCameraActive || !streamRef.current) return;
    const targetVideo =
      floatingWindow === 'camera' ? floatingVideoRef.current : inlineVideoRef.current;
    if (targetVideo && targetVideo.srcObject !== streamRef.current) {
      targetVideo.srcObject = streamRef.current;
      targetVideo.setAttribute('playsinline', 'true');
      targetVideo.play().catch(() => {});
    }
  }, [isCameraActive, floatingWindow, visibleSection]);

  // Generate QR preview when user inspects a member's QR Pass
  useEffect(() => {
    if (!qrPreviewMember) {
      setQrPreviewUrl('');
      return;
    }
    const payload = JSON.stringify({
      app: 'GES-E-PRO',
      type: 'MEMBER_CARD',
      id: qrPreviewMember.id,
      mat: qrPreviewMember.matricule,
      name: `${qrPreviewMember.firstName} ${qrPreviewMember.lastName}`.trim(),
      church: config.acronym || config.churchName,
      verified: true,
    });
    QRCode.toDataURL(payload, { width: 220, margin: 1, errorCorrectionLevel: 'M' })
      .then((url) => setQrPreviewUrl(url))
      .catch(() => setQrPreviewUrl(''));
  }, [qrPreviewMember, config.acronym, config.churchName]);

  // Audio beep on scan
  const playBeep = useCallback(
    (isSuccess: boolean) => {
      if (!soundEnabled || typeof window === 'undefined') return;
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = isSuccess ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(isSuccess ? 880 : 320, ctx.currentTime);
        gain.gain.setValueAtTime(0.14, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.17);
      } catch {
        // Ignore audio errors
      }
    },
    [soundEnabled]
  );

  // Resolve QR string / matricule / phone / name to a Member
  const resolveMemberFromQrOrText = useCallback(
    (rawInput: string): Member | null => {
      const trimmed = (rawInput || '').trim();
      if (!trimmed) return null;

      let targetId = '';
      let targetMat = '';
      let targetName = '';
      let targetPhone = '';

      if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
        try {
          const parsed = JSON.parse(trimmed);
          targetId = String(parsed.id || parsed.memberId || '').trim();
          targetMat = String(parsed.mat || parsed.matricule || '').trim();
          targetName = String(
            parsed.name ||
              (parsed.firstName || parsed.lastName
                ? `${parsed.firstName || ''} ${parsed.lastName || ''}`
                : '')
          ).trim();
          targetPhone = String(parsed.phone || parsed.telephone || '').trim();
        } catch {
          // Not valid JSON, continue
        }
      }

      if (!targetMat && !targetId && /^https?:\/\//i.test(trimmed)) {
        try {
          const url = new URL(trimmed);
          targetMat = url.searchParams.get('matricule') || url.searchParams.get('mat') || '';
          targetId = url.searchParams.get('memberId') || url.searchParams.get('id') || '';
        } catch {
          // Ignore invalid URL
        }
      }

      const norm = (s: string) =>
        (s || '')
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase()
          .trim();
      const normCode = (s: string) => norm(s).replace(/\s+/g, '');
      const digitsOnly = (s: string) => (s || '').replace(/[^\d]/g, '');

      if (targetId) {
        const byId = members.find((m) => m.id === targetId);
        if (byId) return byId;
      }

      const matCandidate = targetMat || trimmed;
      const byMat = members.find((m) => normCode(m.matricule) === normCode(matCandidate));
      if (byMat) return byMat;

      const phoneDigits = digitsOnly(targetPhone || trimmed);
      if (phoneDigits.length >= 6) {
        const byPhone = members.find((m) => {
          const mp = digitsOnly(m.phone);
          return mp && (mp === phoneDigits || mp.endsWith(phoneDigits) || phoneDigits.endsWith(mp));
        });
        if (byPhone) return byPhone;
      }

      const nameCandidate = norm(targetName || trimmed);
      if (nameCandidate.length >= 2) {
        const exactName = members.find((m) => {
          const f1 = norm(`${m.firstName} ${m.lastName}`);
          const f2 = norm(`${m.lastName} ${m.firstName}`);
          return f1 === nameCandidate || f2 === nameCandidate;
        });
        if (exactName) return exactName;

        const partialMatches = members.filter((m) => {
          const full = norm(`${m.firstName} ${m.lastName} ${m.matricule}`);
          return full.includes(nameCandidate);
        });
        if (partialMatches.length === 1) return partialMatches[0];
      }

      return null;
    },
    [members]
  );

  // Persist a check-in update cleanly
  const saveUpdatedSession = useCallback(
    (updatedSession: AttendanceScanSession) => {
      const saved = StorageService.upsertAttendanceSession(updatedSession);
      setSessions((prev) => {
        const exists = prev.some((s) => s.id === saved.id);
        return exists ? prev.map((s) => (s.id === saved.id ? saved : s)) : [saved, ...prev];
      });
      onDataUpdated?.();
    },
    [onDataUpdated]
  );

  // Mark a member as present or absent
  const markMemberAttendance = useCallback(
    (
      member: Member,
      status: 'present' | 'absent',
      method: MemberCheckInEntry['method'] = 'manual'
    ) => {
      const prevPresent = new Set<string>(currentSession.presentMemberIds || []);
      const prevAbsent = new Set<string>(currentSession.absentMemberIds || []);
      const alreadyMarked =
        (status === 'present' && prevPresent.has(member.id)) ||
        (status === 'absent' && prevAbsent.has(member.id));

      if (status === 'present') {
        prevPresent.add(member.id);
        prevAbsent.delete(member.id);
      } else {
        prevAbsent.add(member.id);
        prevPresent.delete(member.id);
      }

      const nowDate = new Date();
      const arrivalTime = status === 'present' ? formatLocalHHMM(nowDate) : undefined;
      const punctuality =
        status === 'present' && arrivalTime
          ? computePunctuality(arrivalTime, sessionStartTime, graceMinutes)
          : { isLate: false, lateMinutes: 0 };

      const existingEntry = (currentSession.checkIns || []).find((c) => c.memberId === member.id);
      const existingCheckIns = (currentSession.checkIns || []).filter(
        (c) => c.memberId !== member.id
      );
      const entry: MemberCheckInEntry = {
        memberId: member.id,
        matricule: member.matricule,
        fullName: `${member.firstName} ${member.lastName}`.trim(),
        status,
        scannedAt: nowDate.toISOString(),
        arrivalTime,
        isLate: status === 'present' ? punctuality.isLate : undefined,
        lateMinutes: status === 'present' ? punctuality.lateMinutes : undefined,
        method,
        absenceReason: status === 'absent' ? existingEntry?.absenceReason : undefined,
        absenceReasonDetail: status === 'absent' ? existingEntry?.absenceReasonDetail : undefined,
        absenceReportedBy: status === 'absent' ? existingEntry?.absenceReportedBy : undefined,
        absenceReportedAt: status === 'absent' ? existingEntry?.absenceReportedAt : undefined,
        visitDecision: status === 'absent' ? existingEntry?.visitDecision : undefined,
      };

      const nextSession: AttendanceScanSession = {
        ...currentSession,
        title: sessionTitle,
        category: sessionCategory,
        date: sessionDate,
        serviceStartTime: sessionStartTime,
        graceMinutes,
        officiant: sessionOfficiant,
        presentMemberIds: Array.from(prevPresent),
        absentMemberIds: Array.from(prevAbsent),
        checkIns: [entry, ...existingCheckIns],
      };

      saveUpdatedSession(nextSession);

      // Automatic Pastor alert when an ACTIVE church member is absent
      if (status === 'absent' && autoAlertActiveAbsents && member.status === 'actif') {
        VisitAutomationService.alertPastorForActiveMemberAbsence({
          member,
          sessionId: currentSession.id,
          sessionTitle,
          sessionDate,
          reason: existingEntry?.absenceReason,
          reasonDetail: existingEntry?.absenceReasonDetail,
          reportedBy: 'Scanner & Contrôle Présences',
        });
      }

      setLastScannedResult({
        member,
        status,
        method:
          method === 'qr_camera'
            ? 'Scanner Caméra QR'
            : method === 'qr_image'
            ? 'Image QR Code'
            : 'Pointage Manuel',
        timestamp: nowDate.toLocaleTimeString('fr-FR', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
        arrivalTime,
        isLate: punctuality.isLate,
        lateMinutes: punctuality.lateMinutes,
        alreadyMarked,
      });
    },
    [
      currentSession,
      sessionTitle,
      sessionCategory,
      sessionDate,
      sessionStartTime,
      graceMinutes,
      sessionOfficiant,
      saveUpdatedSession,
      autoAlertActiveAbsents,
    ]
  );

  // Update arrival time for an already-present member (and recompute punctuality)
  const updateMemberArrivalTime = useCallback(
    (member: Member, newArrivalHHMM: string) => {
      if (!newArrivalHHMM || !/^\d{2}:\d{2}$/.test(newArrivalHHMM)) return;
      const prevPresent = new Set<string>(currentSession.presentMemberIds || []);
      const prevAbsent = new Set<string>(currentSession.absentMemberIds || []);
      prevPresent.add(member.id);
      prevAbsent.delete(member.id);

      const punctuality = computePunctuality(newArrivalHHMM, sessionStartTime, graceMinutes);
      const existingEntry = (currentSession.checkIns || []).find((c) => c.memberId === member.id);
      const otherEntries = (currentSession.checkIns || []).filter((c) => c.memberId !== member.id);

      const updatedEntry: MemberCheckInEntry = {
        memberId: member.id,
        matricule: member.matricule,
        fullName: `${member.firstName} ${member.lastName}`.trim(),
        status: 'present',
        scannedAt: existingEntry?.scannedAt || new Date().toISOString(),
        arrivalTime: newArrivalHHMM,
        isLate: punctuality.isLate,
        lateMinutes: punctuality.lateMinutes,
        method: existingEntry?.method || 'manual',
      };

      saveUpdatedSession({
        ...currentSession,
        title: sessionTitle,
        category: sessionCategory,
        date: sessionDate,
        serviceStartTime: sessionStartTime,
        graceMinutes,
        officiant: sessionOfficiant,
        presentMemberIds: Array.from(prevPresent),
        absentMemberIds: Array.from(prevAbsent),
        checkIns: [updatedEntry, ...otherEntries],
      });

      showBanner(
        'info',
        `Heure d'arrivée mise à jour pour ${member.firstName} ${member.lastName} : ${newArrivalHHMM} (${
          punctuality.isLate ? `En retard +${punctuality.lateMinutes} min` : "À l'heure"
        }).`
      );
    },
    [
      currentSession,
      sessionTitle,
      sessionCategory,
      sessionDate,
      sessionStartTime,
      graceMinutes,
      sessionOfficiant,
      saveUpdatedSession,
      showBanner,
    ]
  );

  // Update session official start time / grace minutes & recalculate current check-ins
  const handleUpdateServiceSchedule = useCallback(
    (nextStart: string, nextGrace: number) => {
      setSessionStartTime(nextStart);
      setGraceMinutes(nextGrace);
      const savedExisting = sessions.find((s) => s.id === currentSessionId);
      if (!savedExisting) return;

      const updatedCheckIns = (savedExisting.checkIns || []).map((c) => {
        if (c.status !== 'present') return c;
        const arr = extractEntryArrivalHHMM(c);
        if (!arr) return c;
        const p = computePunctuality(arr, nextStart, nextGrace);
        return {
          ...c,
          arrivalTime: arr,
          isLate: p.isLate,
          lateMinutes: p.lateMinutes,
        };
      });

      saveUpdatedSession({
        ...savedExisting,
        serviceStartTime: nextStart,
        graceMinutes: nextGrace,
        checkIns: updatedCheckIns,
      });
    },
    [sessions, currentSessionId, saveUpdatedSession]
  );

  // Handle decoded QR string
  const handleQrDecoded = useCallback(
    (rawText: string, method: 'qr_camera' | 'qr_image' | 'manual') => {
      const now = Date.now();
      if (
        method === 'qr_camera' &&
        lastScanCooldownRef.current.text === rawText &&
        now - lastScanCooldownRef.current.at < 2600
      ) {
        return;
      }
      lastScanCooldownRef.current = { text: rawText, at: now };

      const matched = resolveMemberFromQrOrText(rawText);
      if (!matched) {
        playBeep(false);
        showBanner(
          'error',
          `QR / identifiant non reconnu dans le registre des membres : « ${rawText.slice(0, 48)} »`
        );
        return;
      }

      playBeep(true);
      markMemberAttendance(matched, scanMode, method);
      if (scanMode === 'present') {
        const hhmm = formatLocalHHMM(new Date());
        const p = computePunctuality(hhmm, sessionStartTime, graceMinutes);
        showBanner(
          'success',
          `${matched.firstName} ${matched.lastName} (${matched.matricule}) pointé(e) PRÉSENT(E) à ${hhmm} — ${
            p.isLate ? `En retard (+${p.lateMinutes} min)` : "À l'heure"
          }.`
        );
      } else {
        showBanner(
          'success',
          `${matched.firstName} ${matched.lastName} (${matched.matricule}) pointé(e) ABSENT(E).`
        );
      }
    },
    [
      resolveMemberFromQrOrText,
      playBeep,
      markMemberAttendance,
      scanMode,
      sessionStartTime,
      graceMinutes,
      showBanner,
    ]
  );

  // Camera scanning loop using whichever video element is active
  const scanFrame = useCallback(() => {
    const video =
      floatingWindow === 'camera' && floatingVideoRef.current
        ? floatingVideoRef.current
        : inlineVideoRef.current || floatingVideoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !streamRef.current) return;

    if (video.readyState === video.HAVE_ENOUGH_DATA && video.videoWidth > 0 && video.videoHeight > 0) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'attemptBoth',
        });
        if (code && code.data) {
          handleQrDecoded(code.data, 'qr_camera');
        }
      }
    }

    scanLoopRef.current = requestAnimationFrame(scanFrame);
  }, [handleQrDecoded, floatingWindow]);

  const startCamera = useCallback(
    async (facing: 'environment' | 'user' = cameraFacing) => {
      stopCamera();
      setCameraError(null);

      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setCameraError(
          "La caméra en direct n'est pas disponible sur ce navigateur. Utilisez l'import d'image QR ou la saisie manuelle / douchette."
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facing }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        streamRef.current = stream;
        setIsCameraActive(true);

        setTimeout(() => {
          const vid = floatingVideoRef.current || inlineVideoRef.current;
          if (vid) {
            vid.srcObject = stream;
            vid.setAttribute('playsinline', 'true');
            vid
              .play()
              .then(() => {
                scanLoopRef.current = requestAnimationFrame(scanFrame);
              })
              .catch(() => {
                scanLoopRef.current = requestAnimationFrame(scanFrame);
              });
          } else {
            scanLoopRef.current = requestAnimationFrame(scanFrame);
          }
        }, 80);
      } catch (err: any) {
        const msg =
          err?.name === 'NotAllowedError'
            ? "Permission d'accès à la caméra refusée. Autorisez la caméra dans votre navigateur ou importez une image QR."
            : "Aucune caméra détectée ou caméra occupée. Vous pouvez importer une image de QR code ou saisir le matricule.";
        setCameraError(msg);
        setIsCameraActive(false);
      }
    },
    [cameraFacing, stopCamera, scanFrame]
  );

  // Open Floating Camera Window & auto-start camera
  const handleOpenFloatingCamera = () => {
    setFloatingWindow('camera');
    if (!isCameraActive) {
      setTimeout(() => {
        startCamera(cameraFacing);
      }, 100);
    }
  };

  // Decode QR from uploaded image file
  const handleImageFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'attemptBoth',
        });
        if (code && code.data) {
          handleQrDecoded(code.data, 'qr_image');
        } else {
          playBeep(false);
          showBanner('error', "Aucun QR Code valide détecté sur cette image.");
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Manual / USB barcode gun submit
  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    handleQrDecoded(manualInput.trim(), 'manual');
    setManualInput('');
  };

  // Mark all unmarked active members as absent
  const handleCloseRollAndMarkAbsents = () => {
    const eligible = members.filter((m) => m.status !== 'inactif');
    const presentIds = new Set<string>(currentSession.presentMemberIds || []);
    const nextAbsentIds = new Set<string>(currentSession.absentMemberIds || []);
    const nextCheckIns = [...(currentSession.checkIns || [])];

    let newlyMarkedCount = 0;
    const newlyMarkedActiveMembers: Member[] = [];
    for (const m of eligible) {
      if (!presentIds.has(m.id) && !nextAbsentIds.has(m.id)) {
        nextAbsentIds.add(m.id);
        newlyMarkedCount++;
        if (m.status === 'actif') {
          newlyMarkedActiveMembers.push(m);
        }
        nextCheckIns.push({
          memberId: m.id,
          matricule: m.matricule,
          fullName: `${m.firstName} ${m.lastName}`.trim(),
          status: 'absent',
          scannedAt: new Date().toISOString(),
          method: 'auto_absent',
        });
      }
    }

    const updated: AttendanceScanSession = {
      ...currentSession,
      title: sessionTitle,
      category: sessionCategory,
      date: sessionDate,
      officiant: sessionOfficiant,
      presentMemberIds: Array.from(presentIds),
      absentMemberIds: Array.from(nextAbsentIds),
      checkIns: nextCheckIns,
    };
    saveUpdatedSession(updated);

    let alertsSent = 0;
    if (autoAlertActiveAbsents && newlyMarkedActiveMembers.length > 0) {
      for (const activeMember of newlyMarkedActiveMembers) {
        const res = VisitAutomationService.alertPastorForActiveMemberAbsence({
          member: activeMember,
          sessionId: updated.id,
          sessionTitle,
          sessionDate,
          reportedBy: 'Clôture Appel Présences',
        });
        if (res) alertsSent++;
      }
    }

    showBanner(
      'info',
      `${newlyMarkedCount} membre(s) non pointé(s) marqué(s) absent(s).${
        alertsSent > 0
          ? ` 🔔 ${alertsSent} alerte(s) envoyée(s) au Pasteur pour les membres actifs absents.`
          : ' Vous pouvez programmer les appels et visites.'
      }`
    );
    setRosterFilter('absent');
    setVisibleSection('all');
  };

  // Run automatic urgency-based visit programming & Pastor alerts for current session
  const handleRunAutoVisitProgram = () => {
    const result = VisitAutomationService.runAutoVisitProgramForSession({
      session: {
        ...currentSession,
        title: sessionTitle,
        category: sessionCategory,
        date: sessionDate,
        officiant: sessionOfficiant,
      },
      members,
      config,
    });
    setFollowUps(StorageService.getAbsentFollowUps());
    onDataUpdated?.();
    showBanner(
      'success',
      `Programme Auto Urgences exécuté : ${result.visitsCreated} visite(s) créée(s) (${result.critiqueCount} critique(s), ${result.hauteCount} haute(s), ${result.moyenneCount} modérée(s)), ${result.callsScheduled} appel(s) et ${result.activeAlertsSent} alerte(s) Pasteur.`
    );
  };

  // Sync checked-in members with ServiceAttendance report
  const handleSyncToWeeklyReport = () => {
    const presentMembers = members.filter((m) => presentSet.has(m.id));
    let menCount = 0;
    let womenCount = 0;
    let youthCount = 0;
    let childrenCount = 0;
    let visitorsCount = 0;

    const currentYear = new Date().getFullYear();

    for (const m of presentMembers) {
      let age = 30;
      if (m.birthDate) {
        const y = parseInt(m.birthDate.slice(0, 4), 10);
        if (!Number.isNaN(y) && y > 1900) age = currentYear - y;
      }

      if (m.status === 'visiteur') {
        visitorsCount++;
      }

      if (age < 13 || m.department.toLowerCase().includes('enfant')) {
        childrenCount++;
      } else if ((age >= 13 && age <= 25) || m.department.toLowerCase().includes('jeunesse')) {
        youthCount++;
      } else if (m.gender === 'F') {
        womenCount++;
      } else {
        menCount++;
      }
    }

    const existingList = StorageService.getAttendances();
    const existingAtt = existingList.find(
      (a) =>
        a.date === sessionDate &&
        (a.eventId === selectedEventId ||
          a.serviceTitle.toLowerCase() === sessionTitle.toLowerCase())
    );

    const presentIdsList: string[] = Array.from(presentSet).map(String);
    const absentIdsList: string[] = Array.from(absentSet).map(String);

    const payload: Omit<ServiceAttendance, 'id'> = {
      eventId: selectedEventId || undefined,
      serviceTitle: String(sessionTitle || 'Culte'),
      category: sessionCategory,
      date: String(sessionDate),
      dayOfWeek: new Intl.DateTimeFormat('fr-FR', { weekday: 'long' }).format(
        new Date(sessionDate + 'T12:00:00')
      ),
      menCount,
      womenCount,
      youthCount,
      childrenCount,
      visitorsCount,
      conversionsCount: existingAtt?.conversionsCount || 0,
      officiant: String(sessionOfficiant || ''),
      notes: `Pointage QR Code : ${presentMembers.length} présent(s), ${absentIdsList.length} absent(s).`,
      recordedBy: 'Scanner QR Protocole',
      totalAttendance: menCount + womenCount + youthCount + childrenCount,
      presentMemberIds: presentIdsList,
      absentMemberIds: absentIdsList,
      checkInMethod: 'qr_scan',
    };

    if (existingAtt) {
      StorageService.updateAttendance({
        ...existingAtt,
        ...payload,
      });
    } else {
      StorageService.addAttendance(payload);
    }

    onDataUpdated?.();
    showBanner(
      'success',
      `Rapport des présences synchronisé : ${presentMembers.length} présent(s) enregistré(s) pour le ${formatDate(sessionDate)}.`
    );
  };

  // Lookup maps for quick absence qualification display
  const checkInByMemberId = useMemo(() => {
    const map = new Map<string, MemberCheckInEntry>();
    for (const c of currentSession.checkIns || []) {
      if (!map.has(c.memberId)) {
        map.set(c.memberId, c);
      }
    }
    return map;
  }, [currentSession.checkIns]);

  const openSchedulerWithMembers = useCallback(
    (targetMembers: Member[], actionType: 'call' | 'visit') => {
      if (targetMembers.length === 1) {
        const m = targetMembers[0];
        const ci = checkInByMemberId.get(m.id);
        const existingTask = followUps.find(
          (t) => t.memberId === m.id && t.sessionId === currentSession.id && t.absenceReason
        );
        const reason = ci?.absenceReason || existingTask?.absenceReason || '';
        const detail = ci?.absenceReasonDetail || existingTask?.absenceReasonDetail || '';
        const decision =
          ci?.visitDecision ||
          existingTask?.visitDecision ||
          (reason ? getAbsenceReasonDef(reason)?.defaultDecision : undefined) ||
          (actionType === 'visit' ? 'visite_recommandee' : 'a_decider');
        const reportedBy =
          ci?.absenceReportedBy || existingTask?.absenceReportedBy || 'Service Communication';

        setSchedAbsenceReason(reason);
        setSchedAbsenceReasonDetail(detail);
        setSchedVisitDecision(decision);
        setSchedReportedBy(reportedBy);

        if (reason) {
          const def = getAbsenceReasonDef(reason);
          if (def) {
            setSchedVisitType(def.suggestedVisitType);
            setSchedLocationType(def.suggestedLocationType);
            setSchedNotes(
              detail
                ? `${def.label} — ${detail}`
                : `${def.label}. ${def.decisionSummary}`
            );
          }
        } else {
          setSchedVisitType('encouragement');
          setSchedLocationType('domicile');
          setSchedNotes('Suivi fraternel suite à une absence constatée au culte.');
        }
      } else {
        setSchedAbsenceReason('');
        setSchedAbsenceReasonDetail('');
        setSchedVisitDecision(actionType === 'visit' ? 'visite_recommandee' : 'a_decider');
        setSchedReportedBy('Service Communication');
        setSchedVisitType('encouragement');
        setSchedLocationType('domicile');
        setSchedNotes('Suivi fraternel suite à une absence constatée au culte.');
      }

      setSchedulerTarget({ members: targetMembers, actionType });
    },
    [checkInByMemberId, followUps, currentSession.id]
  );

  const openReasonModal = useCallback(
    (member: Member, linkedTask?: AbsentFollowUpTask) => {
      const ci = checkInByMemberId.get(member.id);
      const initialReason: AbsenceReasonCode =
        linkedTask?.absenceReason || ci?.absenceReason || 'malade';
      const reasonDef = getAbsenceReasonDef(initialReason);
      setReasonCodeInput(initialReason);
      setReasonDetailInput(linkedTask?.absenceReasonDetail || ci?.absenceReasonDetail || '');
      setReasonDecisionInput(
        linkedTask?.visitDecision ||
          ci?.visitDecision ||
          reasonDef?.defaultDecision ||
          'visite_recommandee'
      );
      setReasonReporterInput(
        linkedTask?.absenceReportedBy || ci?.absenceReportedBy || 'Service Communication'
      );
      setReasonModalTarget({ member, linkedTask });
    },
    [checkInByMemberId]
  );

  const handleSaveAbsenceReason = (andScheduleVisit: boolean = false) => {
    if (!reasonModalTarget) return;
    const { member, linkedTask } = reasonModalTarget;
    const reasonDef = getAbsenceReasonDef(reasonCodeInput);
    const decisionDef = getVisitDecisionDef(reasonDecisionInput);
    const reporter = reasonReporterInput.trim() || 'Service Communication';
    const detail = reasonDetailInput.trim();
    const nowIso = new Date().toISOString();

    // 1. Update session check-in & mark absent if not already marked
    const prevPresent = new Set<string>(currentSession.presentMemberIds || []);
    const prevAbsent = new Set<string>(currentSession.absentMemberIds || []);
    if (!prevPresent.has(member.id)) {
      prevAbsent.add(member.id);
    }

    const existingEntry = (currentSession.checkIns || []).find((c) => c.memberId === member.id);
    const otherEntries = (currentSession.checkIns || []).filter((c) => c.memberId !== member.id);
    const updatedEntry: MemberCheckInEntry = {
      memberId: member.id,
      matricule: member.matricule,
      fullName: `${member.firstName} ${member.lastName}`.trim(),
      status: existingEntry?.status || 'absent',
      scannedAt: existingEntry?.scannedAt || nowIso,
      method: existingEntry?.method || 'manual',
      absenceReason: reasonCodeInput,
      absenceReasonDetail: detail || undefined,
      absenceReportedBy: reporter,
      absenceReportedAt: nowIso,
      visitDecision: reasonDecisionInput,
    };

    const nextSession: AttendanceScanSession = {
      ...currentSession,
      title: sessionTitle,
      category: sessionCategory,
      date: sessionDate,
      officiant: sessionOfficiant,
      presentMemberIds: Array.from(prevPresent),
      absentMemberIds: Array.from(prevAbsent),
      checkIns: [updatedEntry, ...otherEntries],
    };
    saveUpdatedSession(nextSession);

    // 2. Sync with matching follow-up tasks (or linkedTask) & linked PastoralVisit
    const allFollowUps = StorageService.getAbsentFollowUps();
    let updatedAnyTask = false;
    const updatedTasks = allFollowUps.map((t) => {
      const isMatch =
        (linkedTask && t.id === linkedTask.id) ||
        (t.memberId === member.id && t.sessionId === currentSession.id);
      if (!isMatch) return t;
      updatedAnyTask = true;
      const summaryNote = detail
        ? `${reasonDef?.label || reasonCodeInput} — ${detail} (Décision : ${decisionDef.shortLabel})`
        : `${reasonDef?.label || reasonCodeInput} (Décision : ${decisionDef.shortLabel})`;
      if (t.linkedVisitId) {
        const visit = StorageService.getPastoralVisits().find((v) => v.id === t.linkedVisitId);
        if (visit) {
          StorageService.updatePastoralVisit({
            ...visit,
            absenceReason: reasonCodeInput,
            absenceReasonDetail: detail || undefined,
            visitDecision: reasonDecisionInput,
            communicationReportedBy: reporter,
            visitType: reasonDef?.suggestedVisitType || visit.visitType,
          });
        }
      }
      return {
        ...t,
        absenceReason: reasonCodeInput,
        absenceReasonDetail: detail || undefined,
        absenceReportedBy: reporter,
        visitDecision: reasonDecisionInput,
        reasonOrNotes: summaryNote,
        updatedAt: nowIso,
      };
    });

    if (updatedAnyTask) {
      StorageService.saveAbsentFollowUps(updatedTasks);
      setFollowUps(updatedTasks);
    }

    onDataUpdated?.();
    setReasonModalTarget(null);

    const plan = VisitAutomationService.computeAutoVisitPlan({
      member,
      reason: reasonCodeInput,
      decision: reasonDecisionInput,
      sessionDate,
      config,
    });

    if ((autoScheduleByUrgency || andScheduleVisit) && plan.shouldScheduleVisit) {
      const autoRes = VisitAutomationService.autoScheduleVisitForMember({
        member,
        sessionId: currentSession.id,
        sessionTitle,
        sessionDate,
        reason: reasonCodeInput,
        reasonDetail: detail || undefined,
        decision: reasonDecisionInput,
        reportedBy: reporter,
        config,
      });
      setFollowUps(StorageService.getAbsentFollowUps());
      onDataUpdated?.();
      showBanner(
        'success',
        `Motif enregistré (${reasonDef?.shortLabel}) → Visite auto-programmée (${autoRes.plan.urgencyLabel}) le ${formatDate(
          autoRes.visit?.date || autoRes.plan.scheduledDate
        )} à ${autoRes.visit?.time || autoRes.plan.scheduledTime} + Alerte Pasteur envoyée.`
      );
      return;
    }

    if (autoAlertActiveAbsents && member.status === 'actif') {
      VisitAutomationService.alertPastorForActiveMemberAbsence({
        member,
        sessionId: currentSession.id,
        sessionTitle,
        sessionDate,
        reason: reasonCodeInput,
        reasonDetail: detail || undefined,
        reportedBy: reporter,
      });
    }

    showBanner(
      'success',
      `Motif enregistré pour ${member.firstName} ${member.lastName} : ${reasonDef?.shortLabel} → ${decisionDef.shortLabel}.${
        autoAlertActiveAbsents && member.status === 'actif' ? ' Alerte Pasteur envoyée.' : ''
      }`
    );

    if (andScheduleVisit) {
      setSchedAbsenceReason(reasonCodeInput);
      setSchedAbsenceReasonDetail(detail);
      setSchedVisitDecision(reasonDecisionInput);
      setSchedReportedBy(reporter);
      if (reasonDef) {
        setSchedVisitType(reasonDef.suggestedVisitType);
        setSchedLocationType(reasonDef.suggestedLocationType);
        setSchedNotes(
          detail
            ? `${reasonDef.label} — ${detail}`
            : `${reasonDef.label}. ${reasonDef.decisionSummary}`
        );
      }
      setSchedulerTarget({ members: [member], actionType: 'visit' });
    }
  };

  // Schedule Call or Visit for 1 or multiple absent members
  const handleConfirmSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!schedulerTarget || schedulerTarget.members.length === 0) return;

    const { members: targetMembers, actionType } = schedulerTarget;
    const reasonCode = schedAbsenceReason || undefined;
    const reasonDef = reasonCode ? getAbsenceReasonDef(reasonCode) : null;
    const detail = schedAbsenceReasonDetail.trim() || undefined;
    const reporter = schedReportedBy.trim() || 'Service Communication';
    const decision: AbsenceVisitDecision =
      schedVisitDecision ||
      (actionType === 'visit' ? 'visite_recommandee' : reasonDef?.defaultDecision || 'a_decider');
    const nowIso = new Date().toISOString();

    const updatedCheckIns = [...(currentSession.checkIns || [])];
    const nextAbsentSet = new Set<string>(currentSession.absentMemberIds || []);

    for (const m of targetMembers) {
      const fullName = `${m.firstName} ${m.lastName}`.trim();
      let linkedVisitId: string | undefined;

      if (reasonCode) {
        if (!presentSet.has(m.id)) {
          nextAbsentSet.add(m.id);
        }
        const existingIdx = updatedCheckIns.findIndex((c) => c.memberId === m.id);
        const enrichedEntry: MemberCheckInEntry = {
          ...(existingIdx >= 0
            ? updatedCheckIns[existingIdx]
            : {
                memberId: m.id,
                matricule: m.matricule,
                fullName,
                status: 'absent',
                scannedAt: nowIso,
                method: 'manual',
              }),
          absenceReason: reasonCode,
          absenceReasonDetail: detail,
          absenceReportedBy: reporter,
          absenceReportedAt: nowIso,
          visitDecision: decision,
        };
        if (existingIdx >= 0) {
          updatedCheckIns[existingIdx] = enrichedEntry;
        } else {
          updatedCheckIns.unshift(enrichedEntry);
        }
      }

      const reasonSummary = reasonDef
        ? `[Motif : ${reasonDef.shortLabel}${detail ? ` — ${detail}` : ''}] `
        : '';

      if (actionType === 'visit') {
        const createdVisit = StorageService.addPastoralVisit({
          memberId: m.id,
          memberName: fullName,
          memberPhone: m.phone || '',
          memberAddress: m.address || m.city || '',
          date: schedDate,
          time: schedTime,
          locationType: schedLocationType,
          address: m.address || m.city || '',
          visitType: schedVisitType,
          visitorName: schedAssignedTo.trim() || config.leadPastor || 'Pasteur Principal',
          status: 'planifiee',
          absenceReason: reasonCode,
          absenceReasonDetail: detail,
          visitDecision: decision,
          communicationReportedBy: reasonCode ? reporter : undefined,
          notes: `${reasonSummary}[Absence au culte « ${sessionTitle} » du ${formatDate(sessionDate)}] ${schedNotes}`.trim(),
          alarmEnabled: false,
        });
        linkedVisitId = createdVisit.id;
      }

      StorageService.addAbsentFollowUp({
        memberId: m.id,
        memberName: fullName,
        memberPhone: m.phone,
        memberAddress: m.address || m.city,
        sessionId: currentSession.id,
        sessionTitle,
        sessionDate,
        actionType,
        scheduledDate: schedDate,
        scheduledTime: schedTime,
        assignedTo: schedAssignedTo.trim() || config.leadPastor || 'Équipe Pastorale',
        status: 'programme',
        reasonOrNotes: `${reasonSummary}${schedNotes.trim()}`.trim(),
        absenceReason: reasonCode,
        absenceReasonDetail: detail,
        absenceReportedBy: reasonCode ? reporter : undefined,
        visitDecision: decision,
        linkedVisitId,
      });
    }

    if (reasonCode) {
      saveUpdatedSession({
        ...currentSession,
        absentMemberIds: Array.from(nextAbsentSet),
        checkIns: updatedCheckIns,
      });
    }

    setFollowUps(StorageService.getAbsentFollowUps());
    onDataUpdated?.();
    setSchedulerTarget(null);
    showBanner(
      'success',
      actionType === 'visit'
        ? `${targetMembers.length} visite(s) aux absents programmée(s) et ajoutée(s) à l'Agenda Pastoral.`
        : `${targetMembers.length} appel(s) aux absents programmé(s).`
    );
  };

  const handleUpdateFollowUpStatus = (
    task: AbsentFollowUpTask,
    status: AbsentFollowUpTask['status']
  ) => {
    StorageService.updateAbsentFollowUp({ ...task, status });
    if (task.linkedVisitId && status === 'effectue') {
      const visit = StorageService.getPastoralVisits().find((v) => v.id === task.linkedVisitId);
      if (visit) {
        StorageService.updatePastoralVisit({ ...visit, status: 'effectuee' });
      }
    }
    setFollowUps(StorageService.getAbsentFollowUps());
    onDataUpdated?.();
  };

  const handleDeleteFollowUp = (id: string) => {
    StorageService.deleteAbsentFollowUp(id);
    setFollowUps(StorageService.getAbsentFollowUps());
    onDataUpdated?.();
  };

  // Current session late member IDs + Cross-session punctuality stats to spot habitual latecomers
  const currentSessionLateIds = useMemo(() => {
    const lateSet = new Set<string>();
    for (const c of currentSession.checkIns || []) {
      if (c.status !== 'present') continue;
      const arr = extractEntryArrivalHHMM(c);
      const p = arr
        ? computePunctuality(arr, sessionStartTime, graceMinutes)
        : { isLate: Boolean(c.isLate), lateMinutes: c.lateMinutes || 0 };
      if (p.isLate) {
        lateSet.add(c.memberId);
      }
    }
    return lateSet;
  }, [currentSession.checkIns, sessionStartTime, graceMinutes]);

  const punctualityStatsByMember = useMemo(() => {
    interface MemberPunctualityStats {
      totalPresents: number;
      lateCount: number;
      onTimeCount: number;
      totalLateMinutes: number;
      avgLateMinutes: number;
      lateRate: number;
      lastArrivalTime?: string;
      isHabitualLate: boolean;
      recentArrivals: {
        date: string;
        title: string;
        arrivalTime: string;
        isLate: boolean;
        lateMinutes: number;
      }[];
    }
    const statsMap = new Map<string, MemberPunctualityStats>();
    const sortedSessions = [...sessions].sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    for (const sess of sortedSessions) {
      const sStart = sess.id === currentSession.id ? sessionStartTime : sess.serviceStartTime || '09:00';
      const sGrace = sess.id === currentSession.id ? graceMinutes : sess.graceMinutes ?? 10;

      for (const ci of sess.checkIns || []) {
        if (ci.status !== 'present') continue;
        const arr = extractEntryArrivalHHMM(ci);
        const p = arr
          ? computePunctuality(arr, sStart, sGrace)
          : { isLate: Boolean(ci.isLate), lateMinutes: ci.lateMinutes || 0 };

        let cur = statsMap.get(ci.memberId);
        if (!cur) {
          cur = {
            totalPresents: 0,
            lateCount: 0,
            onTimeCount: 0,
            totalLateMinutes: 0,
            avgLateMinutes: 0,
            lateRate: 0,
            lastArrivalTime: arr || undefined,
            isHabitualLate: false,
            recentArrivals: [],
          };
          statsMap.set(ci.memberId, cur);
        }

        cur.totalPresents++;
        if (!cur.lastArrivalTime && arr) cur.lastArrivalTime = arr;
        if (p.isLate) {
          cur.lateCount++;
          cur.totalLateMinutes += p.lateMinutes;
        } else {
          cur.onTimeCount++;
        }
        if (arr && cur.recentArrivals.length < 6) {
          cur.recentArrivals.push({
            date: sess.date,
            title: sess.title,
            arrivalTime: arr,
            isLate: p.isLate,
            lateMinutes: p.lateMinutes,
          });
        }
      }
    }

    statsMap.forEach((st) => {
      st.avgLateMinutes = st.lateCount > 0 ? Math.round(st.totalLateMinutes / st.lateCount) : 0;
      st.lateRate = st.totalPresents > 0 ? Math.round((st.lateCount / st.totalPresents) * 100) : 0;
      st.isHabitualLate = st.lateCount >= 2 || (st.totalPresents >= 2 && st.lateRate >= 50);
    });

    return statsMap;
  }, [sessions, currentSession.id, sessionStartTime, graceMinutes]);

  const habitualLateMembersList = useMemo(() => {
    return members
      .map((m) => ({
        member: m,
        stats: punctualityStatsByMember.get(m.id),
      }))
      .filter((item): item is { member: Member; stats: NonNullable<typeof item.stats> } =>
        Boolean(item.stats && item.stats.lateCount > 0)
      )
      .sort((a, b) => {
        if (b.stats.lateCount !== a.stats.lateCount) return b.stats.lateCount - a.stats.lateCount;
        if (b.stats.lateRate !== a.stats.lateRate) return b.stats.lateRate - a.stats.lateRate;
        return b.stats.avgLateMinutes - a.stats.avgLateMinutes;
      });
  }, [members, punctualityStatsByMember]);

  const habitualLateCount = useMemo(
    () => habitualLateMembersList.filter((item) => item.stats.isHabitualLate).length,
    [habitualLateMembersList]
  );

  // Filtered roster members
  const filteredRoster = useMemo(() => {
    return members.filter((m) => {
      const q = rosterSearch.toLowerCase().trim();
      const ci = checkInByMemberId.get(m.id);
      const reasonDef = ci?.absenceReason ? getAbsenceReasonDef(ci.absenceReason) : null;
      const matchSearch =
        !q ||
        m.firstName.toLowerCase().includes(q) ||
        m.lastName.toLowerCase().includes(q) ||
        m.matricule.toLowerCase().includes(q) ||
        (m.phone && m.phone.includes(q)) ||
        (m.cellGroup && m.cellGroup.toLowerCase().includes(q)) ||
        (reasonDef && reasonDef.label.toLowerCase().includes(q)) ||
        (ci?.absenceReasonDetail && ci.absenceReasonDetail.toLowerCase().includes(q));

      if (!matchSearch) return false;
      if (rosterDept !== 'all' && m.department !== rosterDept) return false;
      if (rosterReasonFilter !== 'all') {
        if (rosterReasonFilter === 'none') {
          if (ci?.absenceReason) return false;
        } else if (ci?.absenceReason !== rosterReasonFilter) {
          return false;
        }
      }

      const isPresent = presentSet.has(m.id);
      const isAbsent = absentSet.has(m.id);
      if (rosterFilter === 'present') return isPresent;
      if (rosterFilter === 'late') return isPresent && currentSessionLateIds.has(m.id);
      if (rosterFilter === 'frequent_late') {
        return Boolean(punctualityStatsByMember.get(m.id)?.isHabitualLate);
      }
      if (rosterFilter === 'absent') return isAbsent;
      if (rosterFilter === 'unmarked') return !isPresent && !isAbsent;
      if (rosterFilter === 'needs_visit') {
        return (
          ci?.visitDecision === 'visite_urgente' ||
          ci?.visitDecision === 'visite_recommandee' ||
          ci?.visitDecision === 'action_sociale'
        );
      }
      if (rosterFilter === 'no_reason') {
        return isAbsent && !ci?.absenceReason;
      }
      return true;
    });
  }, [
    members,
    rosterSearch,
    rosterDept,
    rosterReasonFilter,
    rosterFilter,
    presentSet,
    absentSet,
    checkInByMemberId,
    currentSessionLateIds,
    punctualityStatsByMember,
  ]);

  const absentMembersList = useMemo(
    () => members.filter((m) => absentSet.has(m.id)),
    [members, absentSet]
  );

  const communicationStats = useMemo(() => {
    let qualified = 0;
    let needsVisit = 0;
    let callOnly = 0;
    let travelOrDeferred = 0;
    let noReasonAbsents = 0;

    for (const m of absentMembersList) {
      const ci = checkInByMemberId.get(m.id);
      if (!ci?.absenceReason) {
        noReasonAbsents++;
      } else {
        qualified++;
        if (
          ci.visitDecision === 'visite_urgente' ||
          ci.visitDecision === 'visite_recommandee' ||
          ci.visitDecision === 'action_sociale'
        ) {
          needsVisit++;
        } else if (ci.visitDecision === 'appel_suffisant' || ci.visitDecision === 'non_requise') {
          callOnly++;
        } else if (ci.visitDecision === 'reportee_retour') {
          travelOrDeferred++;
        }
      }
    }

    return { qualified, needsVisit, callOnly, travelOrDeferred, noReasonAbsents };
  }, [absentMembersList, checkInByMemberId]);

  const unmarkedActiveMembers = useMemo(
    () =>
      members.filter((m) => m.status !== 'inactif' && !presentSet.has(m.id) && !absentSet.has(m.id)),
    [members, presentSet, absentSet]
  );

  // Filtered follow-ups
  const filteredFollowUps = useMemo(() => {
    return followUps.filter((t) => {
      const q = followUpSearch.toLowerCase().trim();
      const reasonDef = t.absenceReason ? getAbsenceReasonDef(t.absenceReason) : null;
      const matchSearch =
        !q ||
        t.memberName.toLowerCase().includes(q) ||
        (t.memberPhone && t.memberPhone.includes(q)) ||
        (t.assignedTo && t.assignedTo.toLowerCase().includes(q)) ||
        (t.sessionTitle && t.sessionTitle.toLowerCase().includes(q)) ||
        (reasonDef && reasonDef.label.toLowerCase().includes(q)) ||
        (t.absenceReasonDetail && t.absenceReasonDetail.toLowerCase().includes(q));
      if (!matchSearch) return false;

      if (followUpFilter === 'call') return t.actionType === 'call';
      if (followUpFilter === 'visit') return t.actionType === 'visit';
      if (followUpFilter === 'pending') return t.status === 'programme' || t.status === 'injoignable';
      if (followUpFilter === 'done') return t.status === 'effectue';
      return true;
    });
  }, [followUps, followUpSearch, followUpFilter]);

  const buildWhatsAppLink = (m: { phone?: string; firstName?: string; name?: string }) => {
    const cleanPhone = (m.phone || '').replace(/[^\d]/g, '');
    const first = m.firstName || m.name || 'bien-aimé(e)';
    const msg = encodeURIComponent(
      `Shalom ${first} ! L'église ${config.acronym || config.churchName} prend de vos nouvelles suite au culte « ${sessionTitle} » du ${formatDate(sessionDate)}. Que le Seigneur vous bénisse et vous fortifie !`
    );
    return cleanPhone ? `https://wa.me/${cleanPhone}?text=${msg}` : '';
  };

  if (!isOpen) return null;

  // Reusable Camera Scanner UI Block (never clipped, bright video, clear controls)
  const renderCameraViewport = (isFloatingMode: boolean) => (
    <div className="space-y-3">
      {/* Mode selector */}
      <div className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold text-slate-900 dark:text-white">
          Action au scan du QR Code :
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setScanMode('present')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
              scanMode === 'present'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-600'
            }`}
          >
            <UserCheck className="w-4 h-4" />
            <span>Pointer PRÉSENT</span>
          </button>
          <button
            type="button"
            onClick={() => setScanMode('absent')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
              scanMode === 'absent'
                ? 'bg-rose-600 text-white shadow-sm'
                : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-600'
            }`}
          >
            <UserX className="w-4 h-4" />
            <span>Pointer ABSENT</span>
          </button>
        </div>
      </div>

      {/* Camera Video Box - min-h ensures it is NEVER hidden or clipped */}
      <div className="relative rounded-2xl bg-slate-950 border-2 border-slate-700 min-h-[260px] sm:min-h-[300px] flex flex-col items-center justify-center p-3">
        {isCameraActive ? (
          <div className="relative w-full flex items-center justify-center">
            <video
              ref={isFloatingMode ? floatingVideoRef : inlineVideoRef}
              autoPlay
              muted
              playsInline
              className="w-full min-h-[250px] max-h-[380px] object-cover rounded-xl bg-black"
            />
            {/* Clean aiming corners (without darkening the video feed) */}
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
              <div className="w-48 h-48 sm:w-56 sm:h-56 border-2 border-amber-400 rounded-2xl relative shadow-lg">
                <span className="absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap px-3 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[11px] font-black uppercase shadow-sm">
                  Placez le QR Code ici
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-4 sm:p-6 text-center space-y-3 text-slate-200 w-full">
            <div className="w-14 h-14 rounded-2xl bg-slate-800 border border-amber-500/40 flex items-center justify-center mx-auto text-amber-400">
              <Camera className="w-7 h-7" />
            </div>
            <div>
              <p className="text-sm sm:text-base font-bold text-white">
                Lecteur QR Code Caméra en Direct
              </p>
              <p className="text-xs text-slate-300 mt-1 max-w-md mx-auto leading-relaxed">
                Activez la caméra pour scanner instantanément la carte ou le badge QR des membres, ou ouvrez la caméra en fenêtre flottante.
              </p>
            </div>
            {cameraError && (
              <div className="p-3 rounded-xl bg-rose-950/90 border border-rose-500/50 text-rose-100 text-xs max-w-md mx-auto font-medium space-y-2">
                <p>{cameraError}</p>
                {onOpenDevicePermissions && (
                  <button
                    type="button"
                    onClick={onOpenDevicePermissions}
                    className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Ouvrir le Guide d'Autorisation Caméra</span>
                  </button>
                )}
              </div>
            )}
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => startCamera(cameraFacing)}
                className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs inline-flex items-center gap-2 shadow-md cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>Démarrer la Caméra QR</span>
              </button>
              {!isFloatingMode && (
                <button
                  type="button"
                  onClick={handleOpenFloatingCamera}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/40 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Maximize2 className="w-4 h-4" />
                  <span>Ouvrir Caméra Flottante</span>
                </button>
              )}
              {onOpenDevicePermissions && (
                <button
                  type="button"
                  onClick={onOpenDevicePermissions}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-500/40 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Autoriser Caméra / Micro</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Camera Action Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        {isCameraActive ? (
          <>
            <button
              type="button"
              onClick={stopCamera}
              className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <CameraOff className="w-4 h-4" />
              <span>Arrêter Caméra</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const next = cameraFacing === 'environment' ? 'user' : 'environment';
                setCameraFacing(next);
                startCamera(next);
              }}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <SwitchCamera className="w-4 h-4 text-amber-400" />
              <span>Changer Caméra</span>
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => startCamera(cameraFacing)}
            className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Camera className="w-4 h-4 text-amber-400" />
            <span>Activer Caméra</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => imageInputRef.current?.click()}
          className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
        >
          <Upload className="w-4 h-4" />
          <span>Scanner depuis une Image QR</span>
        </button>

        <button
          type="button"
          onClick={() => setSoundEnabled((prev) => !prev)}
          className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-100 font-bold text-xs flex items-center gap-1.5 cursor-pointer ml-auto"
          title="Activer / Couper le bip sonore"
        >
          {soundEnabled ? (
            <Volume2 className="w-4 h-4 text-emerald-600" />
          ) : (
            <VolumeX className="w-4 h-4 text-slate-400" />
          )}
          <span>{soundEnabled ? 'Bip ON' : 'Bip OFF'}</span>
        </button>
      </div>

      {/* Manual / USB Scanner Input */}
      <form
        onSubmit={handleManualSubmit}
        className="p-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 space-y-2"
      >
        <label className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
          <Keyboard className="w-4 h-4 text-amber-600 shrink-0" />
          <span>Douchette USB / Saisie rapide (Matricule, Téléphone ou Nom) :</span>
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
            placeholder="Ex : GES-2023-001, Kouassi Emmanuel ou contenu QR..."
            className="flex-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-mono"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs cursor-pointer shrink-0"
          >
            Pointer
          </button>
        </div>
      </form>
    </div>
  );

  // Reusable Member Roster Section (100% visible, readable, with actions)
  const renderRosterSection = (inFloatingWindow: boolean) => (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="p-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setRosterFilter('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              rosterFilter === 'all'
                ? 'bg-slate-900 text-white'
                : 'bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-200'
            }`}
          >
            Tous ({members.length})
          </button>
          <button
            type="button"
            onClick={() => setRosterFilter('present')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              rosterFilter === 'present'
                ? 'bg-emerald-600 text-white'
                : 'bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
            }`}
          >
            Présents ({presentSet.size})
          </button>
          <button
            type="button"
            onClick={() => setRosterFilter('late')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              rosterFilter === 'late'
                ? 'bg-orange-600 text-white'
                : 'bg-white dark:bg-slate-900 border border-orange-300 dark:border-orange-700 text-orange-700 dark:text-orange-300'
            }`}
          >
            En retard aujourd'hui ({currentSessionLateIds.size})
          </button>
          <button
            type="button"
            onClick={() => setRosterFilter('frequent_late')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              rosterFilter === 'frequent_late'
                ? 'bg-amber-600 text-white'
                : 'bg-white dark:bg-slate-900 border border-amber-400 dark:border-amber-700 text-amber-800 dark:text-amber-300'
            }`}
          >
            Souvent en retard ({habitualLateCount})
          </button>
          <button
            type="button"
            onClick={() => setRosterFilter('absent')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              rosterFilter === 'absent'
                ? 'bg-rose-600 text-white'
                : 'bg-white dark:bg-slate-900 border border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-300'
            }`}
          >
            Absents ({absentSet.size})
          </button>
          <button
            type="button"
            onClick={() => setRosterFilter('unmarked')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              rosterFilter === 'unmarked'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-200'
            }`}
          >
            Non pointés ({unmarkedActiveMembers.length})
          </button>
          <button
            type="button"
            onClick={() => setRosterFilter('needs_visit')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              rosterFilter === 'needs_visit'
                ? 'bg-purple-600 text-white'
                : 'bg-white dark:bg-slate-900 border border-purple-300 dark:border-purple-700 text-purple-700 dark:text-purple-300'
            }`}
          >
            Visite recommandée ({communicationStats.needsVisit})
          </button>
          <button
            type="button"
            onClick={() => setRosterFilter('no_reason')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              rosterFilter === 'no_reason'
                ? 'bg-cyan-600 text-white'
                : 'bg-white dark:bg-slate-900 border border-cyan-300 dark:border-cyan-700 text-cyan-700 dark:text-cyan-300'
            }`}
          >
            Sans motif ({communicationStats.noReasonAbsents})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-52">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={rosterSearch}
              onChange={(e) => setRosterSearch(e.target.value)}
              placeholder="Nom, matricule, motif..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs"
            />
          </div>
          <select
            value={rosterReasonFilter}
            onChange={(e) => setRosterReasonFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-medium"
          >
            <option value="all">Tous motifs d'absence</option>
            <option value="none">Motif non renseigné</option>
            {ABSENCE_REASONS.map((r) => (
              <option key={r.code} value={r.code}>
                {r.shortLabel}
              </option>
            ))}
          </select>
          <select
            value={rosterDept}
            onChange={(e) => setRosterDept(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-medium"
          >
            <option value="all">Tous départements</option>
            {Array.from(new Set(members.map((m) => m.department))).map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Service Communication Absence Qualification Summary Bar */}
      <div className="p-3.5 rounded-2xl bg-cyan-50/80 dark:bg-cyan-950/30 border border-cyan-300 dark:border-cyan-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-cyan-600 text-white flex items-center justify-center shrink-0">
            <Megaphone className="w-4 h-4" />
          </div>
          <div className="text-xs">
            <p className="font-bold text-slate-900 dark:text-white">
              Service Communication — Qualification des Motifs d'Absence & Décision de Visite
            </p>
            <p className="text-slate-600 dark:text-slate-300">
              Cliquez sur « Motif Absence » pour indiquer si le membre est malade, en deuil, en voyage ou occupé, afin d'orienter l'équipe de visite.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold shrink-0">
          <span className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-cyan-300 dark:border-cyan-700 text-cyan-800 dark:text-cyan-200">
            {communicationStats.qualified} Motif(s) renseigné(s)
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 border border-amber-300">
            {communicationStats.needsVisit} Visite(s) à prévoir
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-blue-100 text-blue-900 border border-blue-300">
            {communicationStats.callOnly} Appel suffit
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-sky-100 text-sky-900 border border-sky-300">
            {communicationStats.travelOrDeferred} En voyage
          </span>
          {absentMembersList.length > 0 && (
            <button
              type="button"
              onClick={handleRunAutoVisitProgram}
              className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black flex items-center gap-1.5 shadow-xs cursor-pointer"
              title="Programmer automatiquement toutes les visites selon l'urgence et envoyer les alertes au Pasteur pour les membres actifs absents"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Programme Auto Urgences ({absentMembersList.length})</span>
            </button>
          )}
        </div>
      </div>

      {/* Bulk Absent Scheduling Bar */}
      {absentMembersList.length > 0 && (
        <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-amber-950 dark:text-amber-100">
            <strong>{absentMembersList.length} absent(s)</strong> identifié(s) pour « {sessionTitle} » :
            programmez des appels ou visites pastorales en un clic.
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openSchedulerWithMembers(absentMembersList, 'call')}
              className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span>Programmer Appel Groupé ({absentMembersList.length})</span>
            </button>
            <button
              type="button"
              onClick={() => openSchedulerWithMembers(absentMembersList, 'visit')}
              className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <HeartHandshake className="w-3.5 h-3.5" />
              <span>Programmer Visite Groupée ({absentMembersList.length})</span>
            </button>
          </div>
        </div>
      )}

      {/* Roster List */}
      <div
        className={`space-y-2.5 ${
          inFloatingWindow ? '' : 'max-h-[460px] overflow-y-auto pr-1'
        }`}
      >
        {filteredRoster.length === 0 ? (
          <div className="p-8 text-center rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300">
            Aucun membre ne correspond à ce filtre ({members.length} membre(s) au total).
          </div>
        ) : (
          filteredRoster.map((m) => {
            const isPresent = presentSet.has(m.id);
            const isAbsent = absentSet.has(m.id);
            const waUrl = buildWhatsAppLink(m);
            const checkIn = checkInByMemberId.get(m.id);
            const reasonDef = checkIn?.absenceReason
              ? getAbsenceReasonDef(checkIn.absenceReason)
              : null;
            const decisionDef = checkIn?.visitDecision
              ? getVisitDecisionDef(checkIn.visitDecision)
              : null;
            const arrivalHHMM = isPresent ? extractEntryArrivalHHMM(checkIn) : '';
            const currentPunctuality =
              isPresent && arrivalHHMM
                ? computePunctuality(arrivalHHMM, sessionStartTime, graceMinutes)
                : { isLate: false, lateMinutes: 0 };
            const memberPunctStats = punctualityStatsByMember.get(m.id);

            return (
              <div
                key={m.id}
                className={`p-3.5 rounded-2xl border flex flex-col lg:flex-row lg:items-center justify-between gap-3 transition-all ${
                  isPresent
                    ? currentPunctuality.isLate
                      ? 'bg-orange-50/70 dark:bg-orange-950/25 border-orange-300 dark:border-orange-700'
                      : 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-700'
                    : isAbsent
                    ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-300 dark:border-rose-700'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  {m.photoUrl ? (
                    <img
                      src={m.photoUrl}
                      alt={m.firstName}
                      className="w-11 h-11 rounded-xl object-cover border border-slate-300 shrink-0"
                    />
                  ) : (
                    <div
                      className={`w-11 h-11 rounded-xl ${
                        m.avatarBg || 'bg-slate-700'
                      } text-white flex items-center justify-center font-bold text-sm shrink-0`}
                    >
                      {m.firstName.charAt(0)}
                      {m.lastName.charAt(0)}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                        {m.firstName} {m.lastName}
                      </h4>
                      <span className="px-2 py-0.5 rounded-md bg-slate-200 dark:bg-slate-800 font-mono text-[11px] font-bold text-slate-800 dark:text-slate-200">
                        {m.matricule}
                      </span>
                      {isPresent && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold">
                          Présent{arrivalHHMM ? ` • ${arrivalHHMM}` : ''}
                        </span>
                      )}
                      {isPresent && arrivalHHMM && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1 ${
                            currentPunctuality.isLate
                              ? 'bg-orange-600 text-white'
                              : 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                          }`}
                        >
                          <Clock className="w-3 h-3" />
                          {currentPunctuality.isLate
                            ? `En retard (+${currentPunctuality.lateMinutes} min)`
                            : "À l'heure"}
                        </span>
                      )}
                      {memberPunctStats?.isHabitualLate && (
                        <span
                          className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black inline-flex items-center gap-1"
                          title={`Ce membre est arrivé en retard ${memberPunctStats.lateCount} fois sur ${memberPunctStats.totalPresents} cultes enregistrés`}
                        >
                          <AlertTriangle className="w-3 h-3" />
                          Souvent en retard ({memberPunctStats.lateCount}/{memberPunctStats.totalPresents})
                        </span>
                      )}
                      {!memberPunctStats?.isHabitualLate && memberPunctStats && memberPunctStats.lateCount === 1 && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-bold">
                          1 retard ({memberPunctStats.totalPresents} prés.)
                        </span>
                      )}
                      {isAbsent && (
                        <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-bold">
                          Absent
                        </span>
                      )}
                      {reasonDef && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${reasonDef.badgeClass}`}
                        >
                          Motif : {reasonDef.shortLabel}
                        </span>
                      )}
                      {decisionDef && checkIn?.visitDecision && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${decisionDef.badgeClass}`}
                        >
                          {decisionDef.shortLabel}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      <span>
                        {m.department} • {m.cellGroup} {m.phone ? `• ${m.phone}` : ''}
                      </span>
                      {isPresent && (
                        <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 px-2 py-0.5 rounded-lg border border-slate-300 dark:border-slate-600">
                          <Clock className="w-3 h-3 text-amber-600" />
                          <span>Heure d'arrivée :</span>
                          <input
                            type="time"
                            value={arrivalHHMM || formatLocalHHMM()}
                            onChange={(e) => updateMemberArrivalTime(m, e.target.value)}
                            className="bg-transparent font-mono font-bold text-slate-900 dark:text-white focus:outline-none text-[11px]"
                            title="Modifier l'heure exacte d'arrivée si nécessaire"
                          />
                        </label>
                      )}
                    </div>
                    {(checkIn?.absenceReasonDetail || reasonDef) && (
                      <p className="text-[11px] text-slate-700 dark:text-slate-200 mt-1 bg-white/80 dark:bg-slate-950/60 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700">
                        <strong>Communication ({checkIn?.absenceReportedBy || 'Équipe'}) :</strong>{' '}
                        {checkIn?.absenceReasonDetail || reasonDef?.decisionSummary}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setQrPreviewMember(m)}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 border border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-100 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    title="Afficher le QR Code individuel de ce membre"
                  >
                    <QrCode className="w-3.5 h-3.5 text-amber-600" />
                    <span>QR</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => markMemberAttendance(m, 'present', 'manual')}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                      isPresent
                        ? 'bg-emerald-600 text-white'
                        : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Présent</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => markMemberAttendance(m, 'absent', 'manual')}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                      isAbsent
                        ? 'bg-rose-600 text-white'
                        : 'bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-300'
                    }`}
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Absent</span>
                  </button>

                  {(isAbsent || (!isPresent && m.status !== 'inactif')) && (
                    <>
                      <button
                        type="button"
                        onClick={() => openReasonModal(m)}
                        className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                          reasonDef
                            ? 'bg-cyan-700 hover:bg-cyan-600 text-white'
                            : 'bg-cyan-50 hover:bg-cyan-100 text-cyan-900 border border-cyan-400'
                        }`}
                        title="Renseigner le motif d'absence (Malade, Deuil, Voyage, Occupation...) pour décider de la visite"
                      >
                        <ClipboardList className="w-3.5 h-3.5" />
                        <span>{reasonDef ? 'Modifier Motif' : 'Motif Absence'}</span>
                      </button>

                      {m.phone && (
                        <a
                          href={`tel:${m.phone}`}
                          className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold flex items-center gap-1"
                          title={`Appeler ${m.firstName}`}
                        >
                          <Phone className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Appeler</span>
                        </a>
                      )}
                      {waUrl && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center gap-1"
                          title="Envoyer un message WhatsApp de suivi"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>WhatsApp</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => openSchedulerWithMembers([m], 'call')}
                        className="px-2.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <PhoneCall className="w-3.5 h-3.5" />
                        <span>Prog. Appel</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openSchedulerWithMembers([m], 'visit')}
                        className="px-2.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <HeartHandshake className="w-3.5 h-3.5" />
                        <span>Prog. Visite</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );

  // Reusable Follow-Ups Section
  const renderFollowUpsSection = () => (
    <div className="space-y-4">
      <div className="p-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: `Tous (${followUps.length})` },
            {
              id: 'call',
              label: `Appels (${followUps.filter((t) => t.actionType === 'call').length})`,
            },
            {
              id: 'visit',
              label: `Visites (${followUps.filter((t) => t.actionType === 'visit').length})`,
            },
            {
              id: 'pending',
              label: `À faire (${followUps.filter((t) => t.status === 'programme' || t.status === 'injoignable').length})`,
            },
            {
              id: 'done',
              label: `Effectués (${followUps.filter((t) => t.status === 'effectue').length})`,
            },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFollowUpFilter(tab.id as any)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                followUpFilter === tab.id
                  ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950'
                  : 'bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative flex-1 sm:w-48">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={followUpSearch}
              onChange={(e) => setFollowUpSearch(e.target.value)}
              placeholder="Chercher un suivi..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs"
            />
          </div>
          {onOpenVisitsAgenda && (
            <button
              type="button"
              onClick={() => onOpenVisitsAgenda()}
              className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Agenda Visites</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-100 font-bold text-xs flex items-center gap-1 cursor-pointer shrink-0 no-print"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Imprimer</span>
          </button>
        </div>
      </div>

      {filteredFollowUps.length === 0 ? (
        <div className="p-8 text-center rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 space-y-2">
          <HeartHandshake className="w-9 h-9 text-amber-500 mx-auto" />
          <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">
            Aucun appel ou visite d'absent programmé
          </h4>
          <p className="text-xs text-slate-600 dark:text-slate-300 max-w-md mx-auto">
            Cliquez sur « Prog. Appel » ou « Prog. Visite » sur n'importe quel membre absent ci-dessus pour planifier son suivi.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredFollowUps.map((task) => {
            const waUrl = buildWhatsAppLink({
              phone: task.memberPhone,
              name: task.memberName,
            });
            const taskMember = members.find((m) => m.id === task.memberId);
            const reasonDef = task.absenceReason
              ? getAbsenceReasonDef(task.absenceReason)
              : null;
            const decisionDef = task.visitDecision
              ? getVisitDecisionDef(task.visitDecision)
              : null;

            return (
              <div
                key={task.id}
                className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3"
              >
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                        task.actionType === 'visit'
                          ? 'bg-amber-100 text-amber-900 border border-amber-300'
                          : 'bg-blue-100 text-blue-900 border border-blue-300'
                      }`}
                    >
                      {task.actionType === 'visit' ? 'Visite Pastorale' : 'Appel Téléphonique'}
                    </span>
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                      {task.memberName}
                    </h4>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        task.status === 'effectue'
                          ? 'bg-emerald-100 text-emerald-800'
                          : task.status === 'injoignable'
                          ? 'bg-orange-100 text-orange-800'
                          : task.status === 'annule'
                          ? 'bg-slate-200 text-slate-700'
                          : 'bg-indigo-100 text-indigo-800'
                      }`}
                    >
                      {task.status === 'effectue'
                        ? 'Effectué'
                        : task.status === 'injoignable'
                        ? 'Injoignable'
                        : task.status === 'annule'
                        ? 'Annulé'
                        : 'Programmé'}
                    </span>
                    {reasonDef && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${reasonDef.badgeClass}`}
                      >
                        Motif : {reasonDef.shortLabel}
                      </span>
                    )}
                    {decisionDef && task.visitDecision && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${decisionDef.badgeClass}`}
                      >
                        {decisionDef.shortLabel}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
                    <span className="flex items-center gap-1 font-semibold text-slate-800 dark:text-slate-200">
                      <Calendar className="w-3.5 h-3.5 text-amber-600" />
                      {formatDate(task.scheduledDate)} à {task.scheduledTime}
                    </span>
                    {task.memberPhone && (
                      <span className="flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5 text-emerald-600" />
                        <a href={`tel:${task.memberPhone}`} className="hover:underline font-mono">
                          {task.memberPhone}
                        </a>
                      </span>
                    )}
                    {task.memberAddress && (
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        {task.memberAddress}
                      </span>
                    )}
                    <span className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      Responsable : {task.assignedTo}
                    </span>
                    {task.absenceReportedBy && (
                      <span className="flex items-center gap-1 text-cyan-700 dark:text-cyan-300 font-semibold">
                        <Megaphone className="w-3.5 h-3.5" />
                        Renseigné par : {task.absenceReportedBy}
                      </span>
                    )}
                  </div>

                  {(task.sessionTitle || task.reasonOrNotes || task.absenceReasonDetail) && (
                    <p className="text-xs text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700">
                      {task.sessionTitle && (
                        <strong className="text-slate-900 dark:text-white">
                          Absence ({task.sessionTitle} du {formatDate(task.sessionDate || todayStr)}) :{' '}
                        </strong>
                      )}
                      {task.absenceReasonDetail ? `${task.absenceReasonDetail} • ` : ''}
                      {task.reasonOrNotes}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {taskMember && (
                    <button
                      type="button"
                      onClick={() => openReasonModal(taskMember, task)}
                      className="px-2.5 py-1.5 rounded-xl bg-cyan-50 hover:bg-cyan-100 text-cyan-900 border border-cyan-300 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                      title="Service Communication : Renseigner le motif d'absence et décider de la visite"
                    >
                      <ClipboardList className="w-3.5 h-3.5" />
                      <span>{reasonDef ? 'Modifier Motif' : 'Motif / Décision'}</span>
                    </button>
                  )}
                  {task.actionType === 'call' && taskMember && !task.linkedVisitId && (
                    <button
                      type="button"
                      onClick={() => openSchedulerWithMembers([taskMember], 'visit')}
                      className="px-2.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                      title="Décider et programmer une visite pastorale suite à l'appel"
                    >
                      <HeartHandshake className="w-3.5 h-3.5" />
                      <span>Planifier Visite</span>
                    </button>
                  )}
                  {task.memberPhone && (
                    <a
                      href={`tel:${task.memberPhone}`}
                      className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold flex items-center gap-1"
                    >
                      <Phone className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Appeler</span>
                    </a>
                  )}
                  {waUrl && (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center gap-1"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>
                  )}
                  {task.status !== 'effectue' && (
                    <button
                      type="button"
                      onClick={() => handleUpdateFollowUpStatus(task, 'effectue')}
                      className="px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Effectué</span>
                    </button>
                  )}
                  {task.status === 'programme' && (
                    <button
                      type="button"
                      onClick={() => handleUpdateFollowUpStatus(task, 'injoignable')}
                      className="px-2.5 py-1.5 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-800 border border-orange-300 text-[11px] font-bold cursor-pointer"
                    >
                      Injoignable
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDeleteFollowUp(task.id)}
                    className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                    title="Supprimer ce suivi"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  return createPortal(
    <div
      className="fixed inset-0 z-[80] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      {/* Shared hidden canvas & file input */}
      <canvas ref={canvasRef} className="hidden" />
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        onChange={handleImageFileUpload}
        className="hidden"
      />

      <div
        className="relative bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-7xl max-h-[95vh] flex flex-col overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="px-4 sm:px-6 py-3.5 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white border-b border-slate-800 flex items-center justify-between gap-3 flex-wrap shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-400/50 text-amber-400 flex items-center justify-center shrink-0">
              <QrCode className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold font-serif text-white">
                Lecteur & Scanner QR — Présences & Absences
              </h2>
              <p className="text-xs text-slate-300">
                Tout est visible directement ci-dessous ou ouvrable en fenêtre flottante refermable en 1 clic
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onOpenPastorAlerts && (
              <button
                type="button"
                onClick={onOpenPastorAlerts}
                className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                title="Voir les alertes membres actifs absents et visites urgentes envoyées au Pasteur"
              >
                <BellRing className="w-4 h-4" />
                <span>Alertes Pasteur</span>
                {unreadPastorAlertsCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black">
                    {unreadPastorAlertsCount}
                  </span>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={handleSyncToWeeklyReport}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
              title="Enregistrer le total des présents dans le Rapport des Cultes"
            >
              <FileCheck2 className="w-4 h-4" />
              <span>Enregistrer au Rapport</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Fermer"
            >
              <X className="w-4 h-4" />
              <span className="hidden sm:inline">Fermer</span>
            </button>
          </div>
        </div>

        {/* Feedback Banner */}
        {feedbackBanner && (
          <div
            className={`px-5 py-2.5 border-b text-xs font-bold flex items-center justify-between gap-2 shrink-0 ${
              feedbackBanner.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : feedbackBanner.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-900'
                : 'bg-blue-50 border-blue-200 text-blue-900'
            }`}
          >
            <div className="flex items-center gap-2">
              {feedbackBanner.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : feedbackBanner.type === 'error' ? (
                <AlertCircle className="w-4 h-4 shrink-0" />
              ) : (
                <Sparkles className="w-4 h-4 shrink-0" />
              )}
              <span>{feedbackBanner.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedbackBanner(null)}
              className="p-1 rounded hover:bg-black/10 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Single Scrollable Workspace (Session settings + Floating Launchers + Camera + Roster + Follow-ups ALL visible & accessible) */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-6">
          {/* 1. Session Controls + Floating Window Quick Launchers */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                  Culte / Réunion à pointer
                </label>
                <div className="flex gap-2">
                  <select
                    value={selectedEventId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setSelectedEventId(id);
                      const ev = events.find((item) => item.id === id);
                      if (ev) {
                        setSessionTitle(ev.title);
                        setSessionCategory(ev.category);
                        setSessionStartTime(parseEventStartTime(ev.time));
                        if (ev.preacherOrHost) setSessionOfficiant(ev.preacherOrHost);
                      }
                    }}
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-semibold"
                  >
                    <option value="">-- Culte personnalisé --</option>
                    {events.map((ev) => (
                      <option key={ev.id} value={ev.id}>
                        {ev.dayOfWeek ? `${ev.dayOfWeek} : ` : ''}
                        {ev.title}
                      </option>
                    ))}
                  </select>
                  {!selectedEventId && (
                    <input
                      type="text"
                      value={sessionTitle}
                      onChange={(e) => setSessionTitle(e.target.value)}
                      placeholder="Titre du culte"
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-semibold"
                    />
                  )}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                  Date de séance
                </label>
                <input
                  type="date"
                  value={sessionDate}
                  onChange={(e) => setSessionDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-semibold"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                  Début du culte / Tolérance
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="time"
                    value={sessionStartTime}
                    onChange={(e) => handleUpdateServiceSchedule(e.target.value, graceMinutes)}
                    className="w-24 px-2 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-mono font-bold"
                    title="Heure officielle de début du culte"
                  />
                  <select
                    value={graceMinutes}
                    onChange={(e) =>
                      handleUpdateServiceSchedule(sessionStartTime, parseInt(e.target.value, 10) || 0)
                    }
                    className="flex-1 px-2 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-semibold"
                    title="Marge de tolérance avant d'être compté en retard"
                  >
                    <option value={0}>+0 min</option>
                    <option value={5}>+5 min</option>
                    <option value={10}>+10 min</option>
                    <option value={15}>+15 min</option>
                    <option value={20}>+20 min</option>
                  </select>
                </div>
              </div>

              <div className="lg:col-span-2">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                  Compteurs en direct
                </label>
                <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold pt-0.5">
                  <span className="px-2.5 py-1.5 rounded-xl bg-emerald-100 text-emerald-900 border border-emerald-300">
                    {presentSet.size} Présent(s)
                  </span>
                  <span className="px-2.5 py-1.5 rounded-xl bg-orange-100 text-orange-900 border border-orange-300">
                    {currentSessionLateIds.size} En retard
                  </span>
                  <span className="px-2.5 py-1.5 rounded-xl bg-rose-100 text-rose-900 border border-rose-300">
                    {absentSet.size} Absent(s)
                  </span>
                  <span className="px-2.5 py-1.5 rounded-xl bg-amber-100 text-amber-900 border border-amber-300">
                    {followUps.filter((f) => f.status === 'programme').length} Suivi(s)
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Floating Window Buttons + Display Filter */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 mr-1">
                  Fenêtres flottantes (fermables en 1 clic) :
                </span>
                <button
                  type="button"
                  onClick={handleOpenFloatingCamera}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 border border-amber-500/50 text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <Camera className="w-4 h-4 text-amber-400" />
                  <span>Caméra QR Flottante</span>
                  <Maximize2 className="w-3 h-3 opacity-80" />
                </button>

                <button
                  type="button"
                  onClick={() => setFloatingWindow('roster')}
                  className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <ListChecks className="w-4 h-4" />
                  <span>Liste des Membres Flottante ({members.length})</span>
                  <Maximize2 className="w-3 h-3 opacity-80" />
                </button>

                <button
                  type="button"
                  onClick={() => setFloatingWindow('followups')}
                  className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <PhoneCall className="w-4 h-4" />
                  <span>Appels & Visites Flottants ({followUps.length})</span>
                  <Maximize2 className="w-3 h-3 opacity-80" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {absentMembersList.length > 0 && (
                  <button
                    type="button"
                    onClick={handleRunAutoVisitProgram}
                    className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                    title="Programmer automatiquement les visites selon l'urgence et alerter le Pasteur pour les membres actifs absents"
                  >
                    <Zap className="w-4 h-4" />
                    <span>Programme Auto Visites & Alertes Pasteur</span>
                  </button>
                )}

                {unmarkedActiveMembers.length > 0 && (
                  <button
                    type="button"
                    onClick={handleCloseRollAndMarkAbsents}
                    className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                    title="Marquer tous les membres actifs non encore scannés comme absents pour programmer leur suivi"
                  >
                    <UserX className="w-4 h-4" />
                    <span>Marquer {unmarkedActiveMembers.length} non-pointés Absents</span>
                  </button>
                )}
              </div>
            </div>

            {/* Automatic Rules Toggles */}
            <div className="flex flex-wrap items-center gap-4 text-xs pt-1">
              <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-slate-700 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={autoScheduleByUrgency}
                  onChange={(e) => setAutoScheduleByUrgency(e.target.checked)}
                  className="rounded border-slate-300 text-amber-500 focus:ring-amber-500"
                />
                <span>Programmer automatiquement les visites selon l'urgence (Critique = Aujourd'hui, Haute = Demain, Modérée = 48h)</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-rose-700 dark:text-rose-300">
                <input
                  type="checkbox"
                  checked={autoAlertActiveAbsents}
                  onChange={(e) => setAutoAlertActiveAbsents(e.target.checked)}
                  className="rounded border-slate-300 text-rose-600 focus:ring-rose-500"
                />
                <span>Alerter automatiquement le Pasteur lorsqu'un membre actif est absent</span>
              </label>
            </div>

            {/* View Focus Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mr-1 flex items-center gap-1">
                <Eye className="w-3.5 h-3.5" />
                Affichage page :
              </span>
              {[
                { id: 'all', label: 'Tout afficher ensemble' },
                { id: 'scanner', label: 'Caméra & Scanner QR uniquement' },
                { id: 'roster', label: `Liste des Membres (${members.length})` },
                { id: 'followups', label: `Appels & Visites (${followUps.length})` },
                { id: 'punctuality', label: `Ponctualité & Retards (${habitualLateMembersList.length})` },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setVisibleSection(opt.id as any)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                    visibleSection === opt.id
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* 2. SECTION CAMERA & SCANNER QR */}
          {(visibleSection === 'all' || visibleSection === 'scanner') && (
            <section className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Camera className="w-5 h-5 text-amber-600" />
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    1. Caméra & Lecteur QR Code
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={handleOpenFloatingCamera}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Ouvrir en Fenêtre Flottante</span>
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Left Column: Live Camera + Image Upload + Manual Entry */}
                <div className="lg:col-span-7">
                  {renderCameraViewport(false)}
                </div>

                {/* Right Column: Last Scanned Member + Recent Scans Log */}
                <div className="lg:col-span-5 space-y-4">
                  {/* Last Scanned Card */}
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                    <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-2.5">
                      Dernier Fidèle Pointé
                    </span>
                    {lastScannedResult ? (
                      <div className="space-y-3">
                        <div className="flex items-center gap-3">
                          {lastScannedResult.member.photoUrl ? (
                            <img
                              src={lastScannedResult.member.photoUrl}
                              alt={lastScannedResult.member.firstName}
                              className="w-14 h-14 rounded-2xl object-cover border-2 border-amber-400 shrink-0"
                            />
                          ) : (
                            <div
                              className={`w-14 h-14 rounded-2xl ${
                                lastScannedResult.member.avatarBg || 'bg-amber-600'
                              } text-white flex items-center justify-center font-bold text-lg shrink-0`}
                            >
                              {lastScannedResult.member.firstName.charAt(0)}
                              {lastScannedResult.member.lastName.charAt(0)}
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <h4 className="font-bold text-sm text-slate-900 dark:text-white truncate">
                              {lastScannedResult.member.firstName} {lastScannedResult.member.lastName}
                            </h4>
                            <p className="text-xs font-mono text-amber-600 dark:text-amber-400 font-bold">
                              {lastScannedResult.member.matricule}
                            </p>
                            <p className="text-xs text-slate-600 dark:text-slate-300 truncate">
                              {lastScannedResult.member.department} • {lastScannedResult.member.cellGroup}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-700 text-xs">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`px-2.5 py-1 rounded-full font-bold ${
                                lastScannedResult.status === 'present'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {lastScannedResult.status === 'present'
                                ? `✓ PRÉSENT${
                                    lastScannedResult.arrivalTime
                                      ? ` à ${lastScannedResult.arrivalTime}`
                                      : ''
                                  }`
                                : '✕ ABSENT'}
                            </span>
                            {lastScannedResult.status === 'present' && lastScannedResult.arrivalTime && (
                              <span
                                className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                                  lastScannedResult.isLate
                                    ? 'bg-orange-600 text-white'
                                    : 'bg-emerald-600 text-white'
                                }`}
                              >
                                {lastScannedResult.isLate
                                  ? `En retard (+${lastScannedResult.lateMinutes} min)`
                                  : "À l'heure"}
                              </span>
                            )}
                          </div>
                          <span className="text-xs text-slate-600 dark:text-slate-300">
                            {lastScannedResult.method} • {lastScannedResult.timestamp}
                          </span>
                        </div>
                        {punctualityStatsByMember.get(lastScannedResult.member.id)?.isHabitualLate && (
                          <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700 text-[11px] font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            <span>
                              Attention : arrive souvent en retard (
                              {punctualityStatsByMember.get(lastScannedResult.member.id)?.lateCount}/
                              {punctualityStatsByMember.get(lastScannedResult.member.id)?.totalPresents} cultes)
                            </span>
                          </div>
                        )}

                        {lastScannedResult.status === 'absent' && (
                          <div className="space-y-2 pt-1">
                            <button
                              type="button"
                              onClick={() => openReasonModal(lastScannedResult.member)}
                              className="w-full py-2 px-2.5 rounded-xl bg-cyan-700 hover:bg-cyan-600 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <ClipboardList className="w-3.5 h-3.5" />
                              <span>Renseigner Motif d'Absence (Communication)</span>
                            </button>
                            <div className="grid grid-cols-2 gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  openSchedulerWithMembers([lastScannedResult.member], 'call')
                                }
                                className="py-2 px-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <PhoneCall className="w-3.5 h-3.5" />
                                <span>Programmer Appel</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  openSchedulerWithMembers([lastScannedResult.member], 'visit')
                                }
                                className="py-2 px-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <HeartHandshake className="w-3.5 h-3.5" />
                                <span>Programmer Visite</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="py-5 text-center text-xs text-slate-500 dark:text-slate-400">
                        Aucun QR Code scanné pour cette séance pour l'instant.
                      </div>
                    )}
                  </div>

                  {/* Recent Check-Ins Feed */}
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        Historique des pointages ({currentSession.checkIns?.length || 0})
                      </span>
                      <button
                        type="button"
                        onClick={() => setFloatingWindow('roster')}
                        className="text-xs font-bold text-amber-600 hover:underline cursor-pointer"
                      >
                        Ouvrir la liste flottante →
                      </button>
                    </div>

                    <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
                      {(currentSession.checkIns || []).length === 0 ? (
                        <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-4">
                          En attente du premier scan...
                        </p>
                      ) : (
                        (currentSession.checkIns || []).slice(0, 15).map((entry) => {
                          const entryArr = extractEntryArrivalHHMM(entry);
                          const entryPunct =
                            entry.status === 'present' && entryArr
                              ? computePunctuality(entryArr, sessionStartTime, graceMinutes)
                              : { isLate: false, lateMinutes: 0 };

                          return (
                            <div
                              key={`${entry.memberId}-${entry.scannedAt}`}
                              className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 text-xs"
                            >
                              <div className="min-w-0">
                                <p className="font-bold text-slate-900 dark:text-white truncate">
                                  {entry.fullName}
                                </p>
                                <p className="text-[11px] font-mono text-slate-600 dark:text-slate-300">
                                  {entry.matricule} • Arrivée{' '}
                                  {entryArr ||
                                    (entry.scannedAt
                                      ? new Date(entry.scannedAt).toLocaleTimeString('fr-FR', {
                                          hour: '2-digit',
                                          minute: '2-digit',
                                        })
                                      : '--:--')}
                                </p>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                {entry.status === 'present' && entryArr && (
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                      entryPunct.isLate
                                        ? 'bg-orange-100 text-orange-900 border border-orange-300'
                                        : 'bg-slate-100 text-slate-700 border border-slate-200'
                                    }`}
                                  >
                                    {entryPunct.isLate
                                      ? `Retard +${entryPunct.lateMinutes}m`
                                      : "À l'heure"}
                                  </span>
                                )}
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    entry.status === 'present'
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : 'bg-rose-100 text-rose-800'
                                  }`}
                                >
                                  {entry.status === 'present' ? 'Présent' : 'Absent'}
                                </span>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* 3. SECTION LISTE DES MEMBRES (PRÉSENTS & ABSENTS) */}
          {(visibleSection === 'all' || visibleSection === 'roster') && (
            <section className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <ListChecks className="w-5 h-5 text-indigo-600" />
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    2. Liste des Membres — Pointage Direct, Présents & Absents ({filteredRoster.length}/{members.length})
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setFloatingWindow('roster')}
                  className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Afficher en Fenêtre Flottante</span>
                </button>
              </div>
              {renderRosterSection(false)}
            </section>
          )}

          {/* 4. SECTION APPELS & VISITES AUX ABSENTS */}
          {(visibleSection === 'all' || visibleSection === 'followups') && (
            <section className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <PhoneCall className="w-5 h-5 text-blue-600" />
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    3. Appels & Visites Programmés aux Absents ({followUps.length})
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setFloatingWindow('followups')}
                  className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Afficher en Fenêtre Flottante</span>
                </button>
              </div>
              {renderFollowUpsSection()}
            </section>
          )}

          {/* 5. SECTION PONCTUALITÉ & SUIVI DES MEMBRES SOUVENT EN RETARD */}
          {(visibleSection === 'all' || visibleSection === 'punctuality') && (
            <section className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-orange-600" />
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                      4. Suivi Ponctualité — Membres Venant Souvent ou Toujours en Retard ({habitualLateMembersList.length})
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Basé sur l'heure exacte d'arrivée lors de chaque pointage (Début : {sessionStartTime}, tolérance : +{graceMinutes} min)
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs font-bold">
                  <span className="px-2.5 py-1 rounded-xl bg-amber-100 text-amber-900 border border-amber-300">
                    {habitualLateCount} Retardataire(s) fréquent(s)
                  </span>
                </div>
              </div>

              {habitualLateMembersList.length === 0 ? (
                <div className="p-6 text-center rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300">
                  Aucun retard enregistré pour le moment sur les cultes pointés. Dès qu'un membre est pointé après {sessionStartTime} (+{graceMinutes} min), son historique de ponctualité apparaîtra ici.
                </div>
              ) : (
                <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                  {habitualLateMembersList.map(({ member: m, stats }) => {
                    const msg = encodeURIComponent(
                      `Shalom ${m.firstName} ! L'église ${config.acronym || config.churchName} vous salue avec joie. Nous vous encourageons à arriver à l'heure au culte (début à ${sessionStartTime}) pour vivre pleinement chaque instant de louange et de Parole. Que Dieu vous bénisse !`
                    );
                    const cleanPhone = (m.phone || '').replace(/[^\d]/g, '');
                    const waEncourage = cleanPhone ? `https://wa.me/${cleanPhone}?text=${msg}` : '';

                    return (
                      <div
                        key={m.id}
                        className={`p-3.5 rounded-2xl border flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${
                          stats.isHabitualLate
                            ? 'bg-orange-50/80 dark:bg-orange-950/30 border-orange-300 dark:border-orange-700'
                            : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <div className="space-y-1 flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                              {m.firstName} {m.lastName}
                            </h4>
                            <span className="px-2 py-0.5 rounded-md bg-slate-200 dark:bg-slate-900 font-mono text-[11px] font-bold text-slate-800 dark:text-slate-200">
                              {m.matricule}
                            </span>
                            {stats.isHabitualLate ? (
                              <span className="px-2.5 py-0.5 rounded-full bg-orange-600 text-white text-[10px] font-black inline-flex items-center gap-1">
                                <AlertTriangle className="w-3 h-3" />
                                {stats.lateRate >= 80
                                  ? 'Toujours en retard'
                                  : 'Souvent en retard'}
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-bold">
                                Retard ponctuel
                              </span>
                            )}
                            <span className="px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-[10px] font-bold text-slate-800 dark:text-slate-100">
                              {stats.lateCount} retard(s) / {stats.totalPresents} présence(s) ({stats.lateRate}%)
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-900 text-[10px] font-bold">
                              Moyenne : +{stats.avgLateMinutes} min
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600 dark:text-slate-300">
                            <span>{m.department}</span>
                            {stats.lastArrivalTime && (
                              <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                                • Dernière arrivée : {stats.lastArrivalTime}
                              </span>
                            )}
                            <span className="text-slate-400">•</span>
                            <div className="flex flex-wrap items-center gap-1">
                              {stats.recentArrivals.slice(0, 4).map((ra, idx) => (
                                <span
                                  key={idx}
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
                                    ra.isLate
                                      ? 'bg-orange-100 text-orange-900 font-bold'
                                      : 'bg-emerald-100 text-emerald-900'
                                  }`}
                                  title={`${ra.title} (${formatDate(ra.date)})`}
                                >
                                  {ra.date.slice(5)}: {ra.arrivalTime}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          {m.phone && (
                            <a
                              href={`tel:${m.phone}`}
                              className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold flex items-center gap-1"
                            >
                              <Phone className="w-3.5 h-3.5 text-emerald-400" />
                              <span>Appeler</span>
                            </a>
                          )}
                          {waEncourage && (
                            <a
                              href={waEncourage}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center gap-1"
                              title="Envoyer un message d'encouragement à la ponctualité"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              <span>Encourager WhatsApp</span>
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300 shrink-0">
          <span>
            Les QR Codes des cartes de membre, certificats de baptême et badges officiels sont tous compatibles.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs cursor-pointer"
          >
            Fermer
          </button>
        </div>

        {/* ================================================================ */}
        {/* FLOATING WINDOW 1 : CAMÉRA QR EN DIRECT (FERMABLE IMMÉDIATEMENT) */}
        {/* ================================================================ */}
        {floatingWindow === 'camera' && (
          <div
            className="fixed inset-0 z-[95] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
            onClick={() => {
              stopCamera();
              setFloatingWindow(null);
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-3xl border-2 border-amber-400/70 shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[92vh] my-auto animate-in fade-in zoom-in-95"
            >
              <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between gap-3 border-b border-slate-800 shrink-0">
                <div className="flex items-center gap-2.5">
                  <Camera className="w-5 h-5 text-amber-400" />
                  <div>
                    <h4 className="text-sm font-bold">Fenêtre Flottante — Caméra Scanner QR</h4>
                    <p className="text-[11px] text-slate-300">
                      {sessionTitle} • {presentSet.size} Présent(s) / {absentSet.size} Absent(s)
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    stopCamera();
                    setFloatingWindow(null);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                  <span>Fermer</span>
                </button>
              </div>

              <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
                {renderCameraViewport(true)}

                {lastScannedResult && (
                  <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">
                        Dernier scan : {lastScannedResult.member.firstName}{' '}
                        {lastScannedResult.member.lastName} ({lastScannedResult.member.matricule})
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300">
                        {lastScannedResult.method} à{' '}
                        {lastScannedResult.arrivalTime || lastScannedResult.timestamp}
                        {lastScannedResult.status === 'present' && lastScannedResult.arrivalTime
                          ? lastScannedResult.isLate
                            ? ` • En retard (+${lastScannedResult.lateMinutes} min)`
                            : " • À l'heure"
                          : ''}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full font-bold shrink-0 ${
                        lastScannedResult.status === 'present'
                          ? lastScannedResult.isLate
                            ? 'bg-orange-600 text-white'
                            : 'bg-emerald-600 text-white'
                          : 'bg-rose-600 text-white'
                      }`}
                    >
                      {lastScannedResult.status === 'present'
                        ? lastScannedResult.isLate
                          ? 'PRÉSENT (RETARD)'
                          : 'PRÉSENT'
                        : 'ABSENT'}
                    </span>
                  </div>
                )}
              </div>

              <div className="px-5 py-3 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Fermez la caméra dès que le pointage est terminé.
                </span>
                <button
                  type="button"
                  onClick={() => {
                    stopCamera();
                    setFloatingWindow(null);
                  }}
                  className="px-4 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                >
                  Fermer la Caméra
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* FLOATING WINDOW 2 : LISTE DES MEMBRES (FERMABLE IMMÉDIATEMENT)  */}
        {/* ================================================================ */}
        {floatingWindow === 'roster' && (
          <div
            className="fixed inset-0 z-[95] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
            onClick={() => setFloatingWindow(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-3xl border-2 border-indigo-400/70 shadow-2xl w-full max-w-5xl overflow-hidden flex flex-col max-h-[92vh] my-auto animate-in fade-in zoom-in-95"
            >
              <div className="px-5 py-3.5 bg-indigo-950 text-white flex items-center justify-between gap-3 border-b border-indigo-900 shrink-0">
                <div className="flex items-center gap-2.5">
                  <ListChecks className="w-5 h-5 text-amber-400" />
                  <div>
                    <h4 className="text-sm font-bold">
                      Fenêtre Flottante — Liste des Membres ({filteredRoster.length}/{members.length})
                    </h4>
                    <p className="text-[11px] text-indigo-200">
                      {sessionTitle} ({formatDate(sessionDate)}) • {presentSet.size} Présent(s),{' '}
                      {absentSet.size} Absent(s)
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setFloatingWindow(null)}
                  className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                  <span>Fermer</span>
                </button>
              </div>

              <div className="p-4 sm:p-5 overflow-y-auto flex-1">
                {renderRosterSection(true)}
              </div>

              <div className="px-5 py-3 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
                <button
                  type="button"
                  onClick={handleOpenFloatingCamera}
                  className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Basculer vers Caméra QR</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFloatingWindow(null)}
                  className="px-4 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                >
                  Fermer la Liste
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* FLOATING WINDOW 3 : APPELS & VISITES ABSENTS (FERMABLE EN 1 CLIC)*/}
        {/* ================================================================ */}
        {floatingWindow === 'followups' && (
          <div
            className="fixed inset-0 z-[95] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
            onClick={() => setFloatingWindow(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-3xl border-2 border-blue-400/70 shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col max-h-[92vh] my-auto animate-in fade-in zoom-in-95"
            >
              <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between gap-3 border-b border-slate-800 shrink-0">
                <div className="flex items-center gap-2.5">
                  <PhoneCall className="w-5 h-5 text-blue-400" />
                  <div>
                    <h4 className="text-sm font-bold">
                      Fenêtre Flottante — Appels & Visites aux Absents ({followUps.length})
                    </h4>
                    <p className="text-[11px] text-slate-300">
                      Suivi pastoral des membres absents aux cultes et réunions
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setFloatingWindow(null)}
                  className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                  <span>Fermer</span>
                </button>
              </div>

              <div className="p-4 sm:p-5 overflow-y-auto flex-1">
                {renderFollowUpsSection()}
              </div>

              <div className="px-5 py-3 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end shrink-0">
                <button
                  type="button"
                  onClick={() => setFloatingWindow(null)}
                  className="px-4 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Sub-Modal: Service Communication — Renseigner Motif d'Absence & Décision Visite */}
        {reasonModalTarget && (
          <div
            className="fixed inset-0 z-[105] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3 overflow-y-auto"
            onClick={() => setReasonModalTarget(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl border-2 border-cyan-500/60 shadow-2xl w-full max-w-2xl p-5 space-y-4 my-auto animate-in fade-in zoom-in-95"
            >
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-cyan-600 text-white flex items-center justify-center shrink-0">
                    <Megaphone className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-bold">
                      Service Communication — Motif d'Absence & Décision de Visite
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      Membre : <strong>{reasonModalTarget.member.firstName} {reasonModalTarget.member.lastName}</strong> ({reasonModalTarget.member.matricule})
                      {reasonModalTarget.member.phone ? ` • ${reasonModalTarget.member.phone}` : ''}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setReasonModalTarget(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* 1. Motif Grid Selection */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                  1. Quel est le motif d'absence renseigné par le membre ou ses proches ?
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-60 overflow-y-auto pr-1">
                  {ABSENCE_REASONS.map((r) => {
                    const selected = reasonCodeInput === r.code;
                    return (
                      <button
                        key={r.code}
                        type="button"
                        onClick={() => {
                          setReasonCodeInput(r.code);
                          setReasonDecisionInput(r.defaultDecision);
                        }}
                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                          selected
                            ? 'border-cyan-600 bg-cyan-50 dark:bg-cyan-950/60 ring-2 ring-cyan-500/40'
                            : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:border-slate-400'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold text-slate-900 dark:text-white">
                            {r.shortLabel}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase ${
                              r.urgency === 'haute'
                                ? 'bg-rose-600 text-white'
                                : r.urgency === 'moyenne'
                                ? 'bg-amber-500 text-slate-950'
                                : 'bg-sky-600 text-white'
                            }`}
                          >
                            {r.urgency === 'haute' ? 'Priorité' : r.urgency === 'moyenne' ? 'Modéré' : 'Info'}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">
                          {r.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Recommendation Banner based on selected reason */}
              {(() => {
                const def = getAbsenceReasonDef(reasonCodeInput);
                if (!def) return null;
                return (
                  <div className={`p-3 rounded-xl border text-xs ${def.cardClass}`}>
                    <p className="font-bold text-slate-900 dark:text-white">
                      Orientation conseillée : {def.decisionSummary}
                    </p>
                  </div>
                );
              })()}

              {/* 2. Décision concernant la visite + Responsable */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-bold mb-1">
                    2. Décision pour la visite pastorale *
                  </label>
                  <select
                    value={reasonDecisionInput}
                    onChange={(e) => setReasonDecisionInput(e.target.value as AbsenceVisitDecision)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950 text-slate-900 dark:text-white font-semibold"
                  >
                    {VISIT_DECISIONS.map((d) => (
                      <option key={d.code} value={d.code}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold mb-1">
                    Renseigné par (Service / Agent)
                  </label>
                  <input
                    type="text"
                    value={reasonReporterInput}
                    onChange={(e) => setReasonReporterInput(e.target.value)}
                    placeholder="Ex : Service Communication — Sœur Sarah"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {/* 3. Précisions libres */}
              <div className="text-xs">
                <label className="block font-bold mb-1">
                  3. Précisions (lieu d'hospitalisation, ville & date de retour de voyage, besoin de prière...)
                </label>
                <textarea
                  rows={2}
                  value={reasonDetailInput}
                  onChange={(e) => setReasonDetailInput(e.target.value)}
                  placeholder="Ex : En voyage à Bouaké jusqu'au dimanche prochain / Fièvre depuis 2 jours, demande de prière..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setReasonModalTarget(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-600 text-xs font-bold cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveAbsenceReason(false)}
                  className="px-4 py-2 rounded-xl bg-cyan-700 hover:bg-cyan-600 text-white text-xs font-bold cursor-pointer"
                >
                  Enregistrer le Motif & Décision
                </button>
                {getVisitDecisionDef(reasonDecisionInput).needsPhysicalVisit && (
                  <button
                    type="button"
                    onClick={() => handleSaveAbsenceReason(true)}
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer"
                  >
                    <HeartHandshake className="w-4 h-4" />
                    <span>Enregistrer & Programmer Visite</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Sub-Modal: Schedule Call or Visit */}
        {schedulerTarget && (
          <div
            className="fixed inset-0 z-[100] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 overflow-y-auto"
            onClick={() => setSchedulerTarget(null)}
          >
            <form
              onSubmit={handleConfirmSchedule}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl w-full max-w-lg p-5 space-y-4 my-auto animate-in fade-in zoom-in-95"
            >
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                      schedulerTarget.actionType === 'visit'
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-blue-100 text-blue-700'
                    }`}
                  >
                    {schedulerTarget.actionType === 'visit' ? (
                      <HeartHandshake className="w-5 h-5" />
                    ) : (
                      <PhoneCall className="w-5 h-5" />
                    )}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold">
                      {schedulerTarget.actionType === 'visit'
                        ? 'Programmer une Visite aux Absents'
                        : 'Programmer un Appel aux Absents'}
                    </h3>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300">
                      {schedulerTarget.members.length === 1
                        ? `${schedulerTarget.members[0].firstName} ${schedulerTarget.members[0].lastName}`
                        : `${schedulerTarget.members.length} membres absents sélectionnés`}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSchedulerTarget(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-bold mb-1">Date prévue *</label>
                  <input
                    type="date"
                    required
                    value={schedDate}
                    onChange={(e) => setSchedDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Heure prévue *</label>
                  <input
                    type="time"
                    required
                    value={schedTime}
                    onChange={(e) => setSchedTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Service Communication Motif & Visit Decision */}
              <div className="p-3 rounded-xl bg-cyan-50/70 dark:bg-cyan-950/30 border border-cyan-300 dark:border-cyan-800 space-y-2.5 text-xs">
                <div className="font-bold text-cyan-900 dark:text-cyan-200 flex items-center gap-1.5">
                  <Megaphone className="w-3.5 h-3.5" />
                  <span>Motif d'absence (Service Communication) & Décision</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-semibold mb-1">Motif d'absence</label>
                    <select
                      value={schedAbsenceReason}
                      onChange={(e) => {
                        const code = e.target.value as AbsenceReasonCode | '';
                        setSchedAbsenceReason(code);
                        if (code) {
                          const def = getAbsenceReasonDef(code);
                          if (def) {
                            setSchedVisitDecision(def.defaultDecision);
                            setSchedVisitType(def.suggestedVisitType);
                            setSchedLocationType(def.suggestedLocationType);
                          }
                        }
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    >
                      <option value="">-- Non encore renseigné --</option>
                      {ABSENCE_REASONS.map((r) => (
                        <option key={r.code} value={r.code}>
                          {r.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Décision de visite</label>
                    <select
                      value={schedVisitDecision}
                      onChange={(e) =>
                        setSchedVisitDecision(e.target.value as AbsenceVisitDecision)
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    >
                      {VISIT_DECISIONS.map((d) => (
                        <option key={d.code} value={d.code}>
                          {d.shortLabel}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                {schedAbsenceReason && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={schedAbsenceReasonDetail}
                      onChange={(e) => setSchedAbsenceReasonDetail(e.target.value)}
                      placeholder="Précision (ex: hôpital, ville voyage...)"
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    />
                    <input
                      type="text"
                      value={schedReportedBy}
                      onChange={(e) => setSchedReportedBy(e.target.value)}
                      placeholder="Renseigné par..."
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    />
                  </div>
                )}
              </div>

              <div className="text-xs">
                <label className="block font-bold mb-1">
                  Responsable ({schedulerTarget.actionType === 'visit' ? 'Visiteur' : 'Appelant'})
                </label>
                <input
                  type="text"
                  value={schedAssignedTo}
                  onChange={(e) => setSchedAssignedTo(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                />
              </div>

              {schedulerTarget.actionType === 'visit' && (
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-bold mb-1">Lieu</label>
                    <select
                      value={schedLocationType}
                      onChange={(e) => setSchedLocationType(e.target.value as VisitLocationType)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    >
                      <option value="domicile">À Domicile</option>
                      <option value="hopital">Hôpital / Santé</option>
                      <option value="lieu_travail">Lieu de travail</option>
                      <option value="eglise">Au Temple</option>
                      <option value="telephone">Visite Téléphonique</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Type de visite</label>
                    <select
                      value={schedVisitType}
                      onChange={(e) => setSchedVisitType(e.target.value as VisitType)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    >
                      <option value="encouragement">Encouragement & Suivi</option>
                      <option value="maladie">Maladie</option>
                      <option value="priere">Prière & Soutien</option>
                      <option value="deuil">Deuil</option>
                      <option value="regularisation">Médiation / Affermissement</option>
                      <option value="autre">Autre</option>
                    </select>
                  </div>
                </div>
              )}

              <div className="text-xs">
                <label className="block font-bold mb-1">Notes / Sujet d'encouragement</label>
                <textarea
                  rows={2}
                  value={schedNotes}
                  onChange={(e) => setSchedNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSchedulerTarget(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-600 text-xs font-bold cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className={`px-4 py-2 rounded-xl text-xs font-black cursor-pointer ${
                    schedulerTarget.actionType === 'visit'
                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                      : 'bg-blue-600 hover:bg-blue-500 text-white'
                  }`}
                >
                  Confirmer la Programmation
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Sub-Modal: Member QR Pass Preview */}
        {qrPreviewMember && (
          <div
            className="fixed inset-0 z-[100] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3"
            onClick={() => setQrPreviewMember(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl w-full max-w-xs p-5 text-center space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-amber-600">Pass QR Membre</span>
                <button
                  type="button"
                  onClick={() => setQrPreviewMember(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {qrPreviewUrl && (
                <div className="bg-white p-3 rounded-2xl border border-slate-200 inline-block qr-code-box">
                  <img src={qrPreviewUrl} alt={qrPreviewMember.matricule} className="w-44 h-44 mx-auto" />
                </div>
              )}
              <div>
                <h4 className="font-bold text-sm">
                  {qrPreviewMember.firstName} {qrPreviewMember.lastName}
                </h4>
                <p className="text-xs font-mono font-bold text-amber-600">
                  {qrPreviewMember.matricule}
                </p>
              </div>
              {qrPreviewUrl && (
                <a
                  href={qrPreviewUrl}
                  download={`QR_${qrPreviewMember.matricule}_${qrPreviewMember.lastName}.png`}
                  className="w-full py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                >
                  Télécharger le QR Code
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};
