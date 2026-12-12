import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Camera,
  Mic,
  BellRing,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  RefreshCw,
  ArrowRight,
  Lock,
  Smartphone,
  Laptop,
  Sparkles,
  Volume2,
  Video,
  Info,
  Play,
  Square,
} from 'lucide-react';
import { AlarmSound } from '../services/alarmSound';

export type HardwarePermissionState =
  | 'granted'
  | 'denied'
  | 'prompt'
  | 'unsupported'
  | 'checking';

interface DevicePermissionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialFocus?: 'all' | 'camera' | 'microphone' | 'notifications';
  onPermissionsUpdated?: () => void;
}

export const DevicePermissionsModal: React.FC<DevicePermissionsModalProps> = ({
  isOpen,
  onClose,
  initialFocus = 'all',
  onPermissionsUpdated,
}) => {
  const [cameraStatus, setCameraStatus] = useState<HardwarePermissionState>('checking');
  const [micStatus, setMicStatus] = useState<HardwarePermissionState>('checking');
  const [notifStatus, setNotifStatus] = useState<NotificationPermission | 'unsupported'>('default');

  const [cameraDevicesCount, setCameraDevicesCount] = useState<number | null>(null);
  const [micDevicesCount, setMicDevicesCount] = useState<number | null>(null);

  const [isTestingCamera, setIsTestingCamera] = useState(false);
  const [isTestingMic, setIsTestingMic] = useState(false);
  const [micVolumeLevel, setMicVolumeLevel] = useState<number>(0);
  const [isRunningWizard, setIsRunningWizard] = useState(false);
  const [busyTarget, setBusyTarget] = useState<string | null>(null);

  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);

  const [expandedGuide, setExpandedGuide] = useState<'camera' | 'microphone' | 'notifications' | null>(
    null
  );

  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const camStreamRef = useRef<MediaStream | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const micAnimRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const stopCameraTest = useCallback(() => {
    if (camStreamRef.current) {
      camStreamRef.current.getTracks().forEach((t) => t.stop());
      camStreamRef.current = null;
    }
    if (previewVideoRef.current) {
      previewVideoRef.current.srcObject = null;
    }
    setIsTestingCamera(false);
  }, []);

  const stopMicTest = useCallback(() => {
    if (micAnimRef.current !== null) {
      cancelAnimationFrame(micAnimRef.current);
      micAnimRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setIsTestingMic(false);
    setMicVolumeLevel(0);
  }, []);

  const stopAllTests = useCallback(() => {
    stopCameraTest();
    stopMicTest();
  }, [stopCameraTest, stopMicTest]);

  const queryPermissionSafe = async (
    name: 'camera' | 'microphone'
  ): Promise<HardwarePermissionState> => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      return 'unsupported';
    }
    try {
      if (navigator.permissions && navigator.permissions.query) {
        const res = await navigator.permissions.query({ name: name as PermissionName });
        if (res.state === 'granted' || res.state === 'denied' || res.state === 'prompt') {
          return res.state;
        }
      }
    } catch {
      // Safari / some browsers don't support camera/microphone in permissions.query
    }
    // Fallback: inspect persisted flag or check device labels (labels are non-empty when granted)
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const kind = name === 'camera' ? 'videoinput' : 'audioinput';
      const matching = devices.filter((d) => d.kind === kind);
      if (matching.some((d) => Boolean(d.label && d.label.trim().length > 0))) {
        return 'granted';
      }
    } catch {
      // ignore
    }
    return 'prompt';
  };

  const refreshAllStatuses = useCallback(async () => {
    if (typeof window === 'undefined') return;

    if ('Notification' in window) {
      setNotifStatus(Notification.permission);
    } else {
      setNotifStatus('unsupported');
    }

    const [camPerm, micPerm] = await Promise.all([
      queryPermissionSafe('camera'),
      queryPermissionSafe('microphone'),
    ]);
    setCameraStatus(camPerm);
    setMicStatus(micPerm);

    if (navigator.mediaDevices?.enumerateDevices) {
      try {
        const list = await navigator.mediaDevices.enumerateDevices();
        setCameraDevicesCount(list.filter((d) => d.kind === 'videoinput').length);
        setMicDevicesCount(list.filter((d) => d.kind === 'audioinput').length);
      } catch {
        setCameraDevicesCount(null);
        setMicDevicesCount(null);
      }
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      setFeedback(null);
      refreshAllStatuses();
      if (initialFocus !== 'all') {
        setExpandedGuide(initialFocus);
      } else {
        setExpandedGuide(null);
      }
    } else {
      stopAllTests();
    }
  }, [isOpen, initialFocus, refreshAllStatuses, stopAllTests]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopAllTests();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose, stopAllTests]);

  useEffect(() => {
    return () => stopAllTests();
  }, [stopAllTests]);

  const notifyGlobalPermissionsChanged = () => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('ges-device-permissions-changed'));
    }
    onPermissionsUpdated?.();
  };

  // Request & test Camera
  const handleRequestCamera = async (keepPreview: boolean = true) => {
    stopAllTests();
    setBusyTarget('camera');
    setFeedback(null);

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraStatus('unsupported');
      setFeedback({
        type: 'error',
        text: "Ce navigateur ne prend pas en charge l'accès caméra en direct. Essayez Chrome, Edge ou Safari sur une connexion HTTPS.",
      });
      setBusyTarget(null);
      return false;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });

      setCameraStatus('granted');
      setExpandedGuide(null);

      if (keepPreview) {
        camStreamRef.current = stream;
        setIsTestingCamera(true);
        setTimeout(() => {
          if (previewVideoRef.current) {
            previewVideoRef.current.srcObject = stream;
            previewVideoRef.current.play().catch(() => {});
          }
        }, 60);
      } else {
        stream.getTracks().forEach((t) => t.stop());
      }

      setFeedback({
        type: 'success',
        text: 'Caméra autorisée avec succès ! Vous pouvez désormais scanner les QR Codes et photographier les fiches membres.',
      });
      await refreshAllStatuses();
      notifyGlobalPermissionsChanged();
      setBusyTarget(null);
      return true;
    } catch (err: any) {
      const name = err?.name || '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setCameraStatus('denied');
        setExpandedGuide('camera');
        setFeedback({
          type: 'error',
          text: "Accès à la caméra refusé ou bloqué. Suivez les étapes de déblocage ci-dessous puis cliquez sur « Réessayer ».",
        });
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setFeedback({
          type: 'error',
          text: "Aucune caméra n'a été détectée sur cet appareil (ou elle est utilisée par une autre application).",
        });
      } else {
        setFeedback({
          type: 'error',
          text: `Impossible d'activer la caméra (${err?.message || name || 'erreur appareil'}).`,
        });
      }
      setBusyTarget(null);
      return false;
    }
  };

  // Request & test Microphone (with real-time audio meter)
  const handleRequestMicrophone = async (keepMeter: boolean = true) => {
    stopAllTests();
    setBusyTarget('microphone');
    setFeedback(null);

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setMicStatus('unsupported');
      setFeedback({
        type: 'error',
        text: "Ce navigateur ne prend pas en charge l'accès au microphone. Utilisez Chrome, Edge ou Safari.",
      });
      setBusyTarget(null);
      return false;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: false,
      });

      setMicStatus('granted');
      setExpandedGuide(null);

      if (keepMeter) {
        micStreamRef.current = stream;
        setIsTestingMic(true);

        try {
          const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
          if (AudioCtx) {
            const ctx = new AudioCtx();
            audioCtxRef.current = ctx;
            const source = ctx.createMediaStreamSource(stream);
            const analyser = ctx.createAnalyser();
            analyser.fftSize = 256;
            source.connect(analyser);
            const dataArray = new Uint8Array(analyser.frequencyBinCount);

            const updateMeter = () => {
              if (!micStreamRef.current) return;
              analyser.getByteFrequencyData(dataArray);
              const avg = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
              setMicVolumeLevel(Math.min(100, Math.round((avg / 90) * 100)));
              micAnimRef.current = requestAnimationFrame(updateMeter);
            };
            updateMeter();
          }
        } catch {
          // Ignore visualizer errors, permission itself succeeded
        }
      } else {
        stream.getTracks().forEach((t) => t.stop());
      }

      setFeedback({
        type: 'success',
        text: 'Microphone autorisé avec succès ! La dictée vocale est prête pour l\'enregistrement des fiches et notes.',
      });
      await refreshAllStatuses();
      notifyGlobalPermissionsChanged();
      setBusyTarget(null);
      return true;
    } catch (err: any) {
      const name = err?.name || '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setMicStatus('denied');
        setExpandedGuide('microphone');
        setFeedback({
          type: 'error',
          text: "Accès au microphone refusé ou bloqué. Suivez le guide ci-dessous pour réactiver le micro dans votre navigateur.",
        });
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setFeedback({
          type: 'error',
          text: "Aucun microphone n'est connecté ou détecté sur cet appareil.",
        });
      } else {
        setFeedback({
          type: 'error',
          text: `Impossible d'activer le microphone (${err?.message || name || 'erreur appareil'}).`,
        });
      }
      setBusyTarget(null);
      return false;
    }
  };

  // Request Notifications
  const handleRequestNotifications = async () => {
    setBusyTarget('notifications');
    setFeedback(null);
    try {
      const res = await AlarmSound.requestNotificationPermission();
      setNotifStatus(res.status);
      if (res.granted) {
        setExpandedGuide(null);
        setFeedback({
          type: 'success',
          text: 'Notifications autorisées ! Les rappels de prière et visites pastorales s\'afficheront en direct.',
        });
      } else if (res.status === 'denied') {
        setExpandedGuide('notifications');
        setFeedback({
          type: 'error',
          text: 'Les notifications sont bloquées par le navigateur. Suivez les étapes ci-dessous pour les débloquer.',
        });
      } else {
        setFeedback({
          type: 'info',
          text: 'La demande de notification a été fermée sans choix. Réessayez et cliquez sur « Autoriser ».',
        });
      }
      notifyGlobalPermissionsChanged();
    } catch {
      setFeedback({
        type: 'error',
        text: 'Impossible de demander la permission de notifications sur ce navigateur.',
      });
    } finally {
      setBusyTarget(null);
    }
  };

  // Guided All-In-One Step-by-Step Wizard (Camera -> Micro -> Notifications)
  const handleRunGuidedWizard = async () => {
    stopAllTests();
    setIsRunningWizard(true);
    setFeedback({
      type: 'info',
      text: 'Étape 1/3 : Validation des autorisations Caméra & Microphone... Cliquez sur « Autoriser » dans la fenêtre du navigateur.',
    });

    let camOk = cameraStatus === 'granted';
    let micOk = micStatus === 'granted';

    // Try combined video+audio first for single clean popup if neither is granted
    if (!camOk && !micOk && navigator.mediaDevices?.getUserMedia) {
      try {
        const both = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        both.getTracks().forEach((t) => t.stop());
        camOk = true;
        micOk = true;
        setCameraStatus('granted');
        setMicStatus('granted');
      } catch {
        // Fallback individually if device lacks camera or user wants step-by-step
      }
    }

    if (!camOk) {
      camOk = await handleRequestCamera(false);
    }
    if (!micOk) {
      micOk = await handleRequestMicrophone(false);
    }

    if (notifStatus === 'default') {
      setFeedback({
        type: 'info',
        text: 'Étape finale : Cliquez sur « Autoriser » pour activer les rappels de visites et notifications.',
      });
      await handleRequestNotifications();
    }

    await refreshAllStatuses();
    notifyGlobalPermissionsChanged();
    setIsRunningWizard(false);

    if (camOk && micOk) {
      setFeedback({
        type: 'success',
        text: 'Toutes les autorisations essentielles (Caméra & Microphone) ont été configurées sur cet appareil !',
      });
    }
  };

  if (!isOpen) return null;

  const isInIframe = typeof window !== 'undefined' && window.self !== window.top;
  const isSecure = typeof window !== 'undefined' ? window.isSecureContext : true;

  const renderBadge = (status: HardwarePermissionState | NotificationPermission | 'default') => {
    if (status === 'granted') {
      return (
        <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 text-[11px] font-black shrink-0">
          ✅ Autorisée
        </span>
      );
    }
    if (status === 'denied') {
      return (
        <span className="px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 border border-rose-300 text-[11px] font-black shrink-0">
          🚫 Bloquée
        </span>
      );
    }
    if (status === 'unsupported') {
      return (
        <span className="px-2.5 py-1 rounded-full bg-slate-200 text-slate-700 border border-slate-300 text-[11px] font-bold shrink-0">
          Non supporté
        </span>
      );
    }
    return (
      <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-black shrink-0">
        ⏳ À autoriser
      </span>
    );
  };

  const renderUnlockSteps = (resourceLabel: string) => (
    <div className="mt-3 p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-300 dark:border-rose-700 space-y-2.5 text-xs">
      <div className="flex items-center gap-2 text-rose-900 dark:text-rose-200 font-black uppercase text-[11px]">
        <Lock className="w-4 h-4 shrink-0" />
        <span>Guide de déblocage ({resourceLabel}) :</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-[11px] text-slate-800 dark:text-slate-200">
        <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-1">
          <div className="font-bold flex items-center gap-1.5 text-slate-900 dark:text-white">
            <Laptop className="w-3.5 h-3.5 text-indigo-600" />
            <span>Ordinateur (Chrome / Edge)</span>
          </div>
          <ol className="list-decimal list-inside space-y-0.5 text-slate-600 dark:text-slate-300">
            <li>Cliquez sur le <strong>cadenas 🔒</strong> (ou réglages) à gauche de l'adresse web.</li>
            <li>Passez <strong>{resourceLabel}</strong> sur <strong>« Autoriser »</strong>.</li>
            <li>Cliquez sur <em>Actualiser</em> ci-dessous.</li>
          </ol>
        </div>

        <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-1">
          <div className="font-bold flex items-center gap-1.5 text-slate-900 dark:text-white">
            <Smartphone className="w-3.5 h-3.5 text-emerald-600" />
            <span>Android (Chrome / App)</span>
          </div>
          <ol className="list-decimal list-inside space-y-0.5 text-slate-600 dark:text-slate-300">
            <li>Menu <strong>⋮</strong> en haut à droite &gt; <strong>Paramètres</strong> &gt; <strong>Paramètres des sites</strong>.</li>
            <li>Ouvrez <strong>{resourceLabel}</strong> et autorisez ce site.</li>
            <li>Ou dans <em>Réglages Android &gt; Applications &gt; Autorisations</em>.</li>
          </ol>
        </div>

        <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-1">
          <div className="font-bold flex items-center gap-1.5 text-slate-900 dark:text-white">
            <Smartphone className="w-3.5 h-3.5 text-blue-600" />
            <span>iPhone / iPad (Safari)</span>
          </div>
          <ol className="list-decimal list-inside space-y-0.5 text-slate-600 dark:text-slate-300">
            <li>Touchez <strong>aA</strong> (ou l'icône réglages) dans la barre d'adresse.</li>
            <li>Touchez <strong>Réglages du site web</strong> &gt; <strong>{resourceLabel}</strong> &gt; <strong>Autoriser</strong>.</li>
            <li>Vérifiez aussi <em>Réglages iOS &gt; Safari</em>.</li>
          </ol>
        </div>
      </div>
    </div>
  );

  return createPortal(
    <div
      onClick={() => {
        stopAllTests();
        onClose();
      }}
      className="fixed inset-0 z-[95] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-3xl max-h-[94vh] flex flex-col overflow-hidden my-auto animate-in zoom-in-95 duration-150"
      >
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-500/20 border border-amber-400/50 text-amber-400 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold font-serif text-white">
                Assistant d'Autorisations de l'Appareil
              </h2>
              <p className="text-xs text-slate-300">
                Guide pas-à-pas pour autoriser Caméra, Microphone et Notifications
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              stopAllTests();
              onClose();
            }}
            className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>Fermer</span>
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4">
          {/* Guided Top Banner */}
          <div className="p-4 rounded-2xl bg-amber-50/90 dark:bg-amber-950/35 border border-amber-300 dark:border-amber-600/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-600" />
                <span>Comment activer vos autorisations facilement :</span>
              </h3>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                Cliquez sur le bouton d'autorisation ci-dessous. Une fenêtre système apparaîtra en haut de l'écran : choisissez <strong>« Autoriser »</strong> (ou <em>« Pendant l'utilisation »</em>).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleRunGuidedWizard}
                disabled={isRunningWizard}
                className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-md cursor-pointer disabled:opacity-60"
              >
                {isRunningWizard ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <ArrowRight className="w-4 h-4" />
                )}
                <span>Tout autoriser (Guidé)</span>
              </button>
              <button
                type="button"
                onClick={refreshAllStatuses}
                title="Actualiser l'état des permissions"
                className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-100 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {!isSecure && (
            <div className="p-3 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 text-xs flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                Attention : l'accès caméra/micro exige une connexion sécurisée <strong>HTTPS</strong>.
              </span>
            </div>
          )}

          {feedback && (
            <div
              className={`p-3.5 rounded-2xl text-xs font-bold flex items-start gap-2.5 border ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                  : feedback.type === 'error'
                  ? 'bg-rose-50 border-rose-300 text-rose-900'
                  : 'bg-blue-50 border-blue-300 text-blue-900'
              }`}
            >
              {feedback.type === 'success' && (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              )}
              {feedback.type === 'error' && (
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              )}
              {feedback.type === 'info' && (
                <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              )}
              <span className="flex-1">{feedback.text}</span>
            </div>
          )}

          {/* 1. CAMERA PERMISSION CARD */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-2xl bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 flex items-center justify-center shrink-0">
                  <Camera className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      1. Caméra de l'appareil
                    </h4>
                    {renderBadge(cameraStatus)}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                    Indispensable pour le <strong>Scanner QR des présences</strong>, les photos des fidèles et la capture des pièces d'identité.
                  </p>
                  {cameraDevicesCount !== null && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Matériel détecté : {cameraDevicesCount} caméra(s) sur cet appareil.
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {isTestingCamera ? (
                  <button
                    type="button"
                    onClick={stopCameraTest}
                    className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Square className="w-3.5 h-3.5" />
                    <span>Arrêter le test</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleRequestCamera(true)}
                    disabled={busyTarget === 'camera'}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-60"
                  >
                    <Video className="w-4 h-4" />
                    <span>
                      {cameraStatus === 'granted' ? 'Tester la Caméra' : 'Autoriser la Caméra'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() =>
                    setExpandedGuide((prev) => (prev === 'camera' ? null : 'camera'))
                  }
                  className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer"
                >
                  Aide
                </button>
              </div>
            </div>

            {isTestingCamera && (
              <div className="p-3 rounded-2xl bg-slate-950 border border-emerald-500/50 space-y-2">
                <div className="flex items-center justify-between text-xs text-emerald-300 font-bold">
                  <span>Aperçu en direct — Caméra opérationnelle</span>
                  <button
                    type="button"
                    onClick={stopCameraTest}
                    className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                  >
                    Fermer l'aperçu
                  </button>
                </div>
                <video
                  ref={previewVideoRef}
                  autoPlay
                  muted
                  playsInline
                  className="w-full max-h-48 object-cover rounded-xl bg-black"
                />
              </div>
            )}

            {(cameraStatus === 'denied' || expandedGuide === 'camera') &&
              renderUnlockSteps('Caméra')}
          </div>

          {/* 2. MICROPHONE PERMISSION CARD */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                  <Mic className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      2. Microphone de l'appareil
                    </h4>
                    {renderBadge(micStatus)}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                    Utilisé pour la <strong>dictée vocale rapide</strong> des noms, numéros, adresses et notes pastorales lors de l'enregistrement.
                  </p>
                  {micDevicesCount !== null && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Matériel détecté : {micDevicesCount} microphone(s) sur cet appareil.
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {isTestingMic ? (
                  <button
                    type="button"
                    onClick={stopMicTest}
                    className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Square className="w-3.5 h-3.5" />
                    <span>Arrêter le test</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleRequestMicrophone(true)}
                    disabled={busyTarget === 'microphone'}
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-60"
                  >
                    <Mic className="w-4 h-4" />
                    <span>
                      {micStatus === 'granted' ? 'Tester le Micro' : 'Autoriser le Micro'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() =>
                    setExpandedGuide((prev) => (prev === 'microphone' ? null : 'microphone'))
                  }
                  className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer"
                >
                  Aide
                </button>
              </div>
            </div>

            {isTestingMic && (
              <div className="p-3 rounded-2xl bg-slate-900 text-white border border-amber-500/40 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-amber-300 flex items-center gap-1.5">
                    <Volume2 className="w-4 h-4 animate-pulse" />
                    Parlez pour tester votre microphone :
                  </span>
                  <button
                    type="button"
                    onClick={stopMicTest}
                    className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white font-bold cursor-pointer"
                  >
                    Terminer le test
                  </button>
                </div>
                <div className="w-full h-3 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 via-amber-400 to-rose-500 transition-all duration-75"
                    style={{ width: `${Math.max(5, micVolumeLevel)}%` }}
                  />
                </div>
              </div>
            )}

            {(micStatus === 'denied' || expandedGuide === 'microphone') &&
              renderUnlockSteps('Microphone')}
          </div>

          {/* 3. NOTIFICATIONS PERMISSION CARD */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                  <BellRing className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      3. Notifications & Alertes Pastorales
                    </h4>
                    {renderBadge(notifStatus)}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                    Permet de recevoir les alarmes des <strong>visites pastorales</strong>, heures de prière et rappels aux absents.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {notifStatus === 'granted' ? (
                  <button
                    type="button"
                    onClick={() =>
                      AlarmSound.sendNotification(
                        '🔔 Autorisation vérifiée • GES-E-PRO',
                        'Les notifications système sont actives sur cet appareil.'
                      )
                    }
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Tester alerte</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleRequestNotifications}
                    disabled={busyTarget === 'notifications' || notifStatus === 'unsupported'}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-50"
                  >
                    <BellRing className="w-4 h-4" />
                    <span>Autoriser Notifications</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() =>
                    setExpandedGuide((prev) =>
                      prev === 'notifications' ? null : 'notifications'
                    )
                  }
                  className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer"
                >
                  Aide
                </button>
              </div>
            </div>

            {(notifStatus === 'denied' || expandedGuide === 'notifications') &&
              renderUnlockSteps('Notifications')}
          </div>

          {isInIframe && (
            <div className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-[11px] text-slate-700 dark:text-slate-300 flex items-start gap-2">
              <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                Astuce : sur certains navigateurs mobiles, ouvrir l'application installée sur l'écran d'accueil ou directement dans son propre onglet facilite la mémorisation permanente du Micro et de la Caméra.
              </span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Toutes vos autorisations restent strictement locales sur cet appareil.
          </span>
          <button
            type="button"
            onClick={() => {
              stopAllTests();
              onClose();
            }}
            className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
