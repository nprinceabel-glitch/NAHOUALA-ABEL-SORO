import { BuiltInAlarmSound, CustomAlarmSound, AlarmSettings, PastoralVisit } from '../types';

export interface SoundPresetInfo {
  id: BuiltInAlarmSound;
  name: string;
  category: string;
  description: string;
  icon: string;
}

export const BUILT_IN_SOUND_PRESETS: SoundPresetInfo[] = [
  {
    id: 'harmonic_chime',
    name: 'Carillon Pastoral Harmonieux',
    category: 'Cloches & Carillons',
    description: 'Carillon 3 tons doux et harmonieux (Sol-Do-Mi), idéal pour les rappels de prière et visites.',
    icon: '🔔',
  },
  {
    id: 'church_bells',
    name: 'Cloches d\'Église Solennelles',
    category: 'Cloches & Carillons',
    description: 'Volée de cloches d\'église avec harmoniques profondes et résonance ample.',
    icon: '⛪',
  },
  {
    id: 'shofar_horn',
    name: 'Trompette & Shofar de Louange',
    category: 'Biblique & Triomphal',
    description: 'Sonnerie biblique majestueuse rappelant le rassemblement de la communauté.',
    icon: '🎺',
  },
  {
    id: 'celestial_harp',
    name: 'Harpe Céleste & Angélique',
    category: 'Apaisant & Céleste',
    description: 'Cascade d\'accords arpégés doux et célestes, discret et spirituel.',
    icon: '🎼',
  },
  {
    id: 'modern_digital',
    name: 'Bip Numérique & Carillon Moderne',
    category: 'Moderne',
    description: 'Double carillon clair et distinctif pour attirer l\'attention en milieu bruyant.',
    icon: '⏰',
  },
];

const SETTINGS_KEY = 'ges_alarm_settings_v1';
const CUSTOM_SOUNDS_KEY = 'ges_custom_alarm_sounds_v1';

class AlarmSoundService {
  private audioCtx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeAudioElements: Set<HTMLAudioElement> = new Set();
  private activeTimeouts: Set<number> = new Set();
  private activeIntervals: Set<number> = new Set();
  private activeOscillators: Set<OscillatorNode> = new Set();
  private previewAudioEl: HTMLAudioElement | null = null;
  private alarmAudioEl: HTMLAudioElement | null = null;
  private isAlarmPlaying = false;
  private isPreviewPlaying = false;
  private currentPreviewKey: string | null = null;
  private alarmInterval: number | null = null;
  private activeAlarmVisit: PastoralVisit | null = null;

  // Cached settings
  private settings: AlarmSettings = {
    soundSource: 'builtin',
    selectedBuiltIn: 'harmonic_chime',
    volume: 0.85,
    repeatCount: 0,
    vibrate: true,
  };

  constructor() {
    this.loadSettings();
    if (typeof window !== 'undefined') {
      const unlock = () => {
        this.unlockAudio();
        window.removeEventListener('click', unlock);
        window.removeEventListener('touchstart', unlock);
      };
      window.addEventListener('click', unlock, { once: true, passive: true });
      window.addEventListener('touchstart', unlock, { once: true, passive: true });

      // Immediate stop via Escape key
      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && this.isAlarmActive()) {
          this.stopAll();
        }
      });

      // Listen for background alarm stop requests from Service Worker
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.addEventListener('message', (event) => {
          if (event.data?.type === 'STOP_ALL_ALARMS') {
            this.stopAll();
          }
        });
      }
    }
  }

  // Track any HTMLAudioElement so it can be terminated immediately on stop
  private trackAudio(audio: HTMLAudioElement): HTMLAudioElement {
    this.activeAudioElements.add(audio);
    const cleanup = () => this.activeAudioElements.delete(audio);
    audio.addEventListener('ended', cleanup, { once: true });
    audio.addEventListener('pause', () => {
      if (audio.currentTime === 0 || audio.ended) cleanup();
    });
    return audio;
  }

  // Track oscillator nodes so they can be immediately cut off on stop
  public trackOscillator(osc: OscillatorNode): OscillatorNode {
    this.activeOscillators.add(osc);
    osc.onended = () => {
      this.activeOscillators.delete(osc);
    };
    return osc;
  }

  // Safe timeout tracked for immediate clearing on stop
  private safeTimeout(fn: () => void, ms: number): number {
    const tid = window.setTimeout(() => {
      this.activeTimeouts.delete(tid);
      fn();
    }, ms);
    this.activeTimeouts.add(tid);
    return tid;
  }

  // Safe recurring interval tracked for immediate clearing on stop
  private safeInterval(fn: () => void, ms: number): number {
    const iid = window.setInterval(() => {
      if (!this.isAlarmPlaying && !this.isPreviewPlaying) {
        clearInterval(iid);
        this.activeIntervals.delete(iid);
        return;
      }
      fn();
    }, ms);
    this.activeIntervals.add(iid);
    return iid;
  }

  // Unlock AudioContext on mobile & browser
  unlockAudio(): void {
    try {
      const ctx = this.getAudioContext();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
    } catch {
      // ignore
    }
  }

  // --- Web Audio Context with Master Gain ---
  private getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.audioCtx || this.audioCtx.state === 'closed') {
      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtxClass) {
        try {
          this.audioCtx = new AudioCtxClass();
          this.masterGain = this.audioCtx.createGain();
          this.masterGain.gain.setValueAtTime(1, this.audioCtx.currentTime);
          this.masterGain.connect(this.audioCtx.destination);
        } catch {
          this.audioCtx = null;
          this.masterGain = null;
        }
      }
    }
    return this.audioCtx;
  }

  private ensureContextActive(fn: (ctx: AudioContext, destination: AudioNode) => void) {
    if (!this.isAlarmPlaying && !this.isPreviewPlaying) return;
    const ctx = this.getAudioContext();
    if (!ctx || ctx.state === 'closed') return;
    const dest = this.masterGain || ctx.destination;
    if (ctx.state === 'suspended') {
      ctx.resume().then(() => {
        if (!this.isAlarmPlaying && !this.isPreviewPlaying) return;
        try { fn(ctx, dest); } catch (e) { console.warn('Audio play error:', e); }
      }).catch(() => {
        if (!this.isAlarmPlaying && !this.isPreviewPlaying) return;
        try { fn(ctx, dest); } catch {}
      });
    } else {
      try { fn(ctx, dest); } catch (e) { console.warn('Audio play error:', e); }
    }
  }

  // --- Settings Persistence ---
  getSettings(): AlarmSettings {
    this.loadSettings();
    return { ...this.settings };
  }

  saveSettings(newSettings: Partial<AlarmSettings>): AlarmSettings {
    this.settings = { ...this.settings, ...newSettings };
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
      window.dispatchEvent(new CustomEvent('ges-alarm-settings-changed', { detail: this.settings }));
    } catch (e) {
      console.warn('Failed to save alarm settings:', e);
    }
    return { ...this.settings };
  }

  private loadSettings(): void {
    if (typeof window === 'undefined') return;
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        this.settings = { ...this.settings, ...parsed };
      }
    } catch {
      // keep defaults
    }
  }

  // --- Custom Audio Files (from device / folders) ---
  getCustomSounds(): CustomAlarmSound[] {
    if (typeof window === 'undefined') return [];
    try {
      const raw = localStorage.getItem(CUSTOM_SOUNDS_KEY);
      if (!raw) return [];
      return JSON.parse(raw);
    } catch {
      return [];
    }
  }

  saveCustomSounds(sounds: CustomAlarmSound[]): void {
    try {
      localStorage.setItem(CUSTOM_SOUNDS_KEY, JSON.stringify(sounds));
      window.dispatchEvent(new CustomEvent('ges-custom-sounds-changed'));
    } catch (e) {
      console.error('Failed to save custom sounds to localStorage:', e);
      throw new Error('Impossible d\'enregistrer le fichier audio (mémoire locale saturée). Essayez un fichier plus court.');
    }
  }

  /**
   * Imports an audio file selected by the user from their device or folders.
   * Converts it to a base64 Data URL and saves it in local custom library.
   */
  async addCustomSoundFromFile(file: File): Promise<CustomAlarmSound> {
    if (!file.type.startsWith('audio/') && !file.name.match(/\.(mp3|wav|ogg|m4a|aac|flac|weba)$/i)) {
      throw new Error('Le fichier sélectionné n\'est pas un fichier audio valide (.mp3, .wav, .ogg, .m4a, .aac).');
    }

    // Maximum recommended file size for localStorage reliability is 12MB
    const MAX_SIZE = 12 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      throw new Error('Le fichier audio est trop volumineux (max 12 Mo). Veuillez choisir une sonnerie ou un extrait plus court.');
    }

    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = async () => {
        try {
          const dataUrl = reader.result as string;

          // Compute duration if possible
          let durationSec: number | undefined;
          try {
            const tempAudio = new Audio();
            tempAudio.src = dataUrl;
            await new Promise<void>((res) => {
              tempAudio.onloadedmetadata = () => {
                if (!isNaN(tempAudio.duration) && isFinite(tempAudio.duration)) {
                  durationSec = Math.round(tempAudio.duration);
                }
                res();
              };
              tempAudio.onerror = () => res();
              setTimeout(res, 800);
            });
          } catch {
            // Duration non blocking
          }

          // Clean display name
          const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' ');

          const newSound: CustomAlarmSound = {
            id: `custom-sound-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name: cleanName || file.name,
            dataUrl,
            fileSize: file.size,
            durationSec,
            addedAt: new Date().toISOString(),
          };

          const list = this.getCustomSounds();
          list.unshift(newSound);
          this.saveCustomSounds(list);

          // Automatically set as active alarm sound!
          this.saveSettings({
            soundSource: 'custom',
            selectedCustomId: newSound.id,
          });

          resolve(newSound);
        } catch (err) {
          reject(err);
        }
      };

      reader.onerror = () => {
        reject(new Error('Erreur de lecture du fichier audio sur votre appareil.'));
      };

      reader.readAsDataURL(file);
    });
  }

  deleteCustomSound(id: string): void {
    const list = this.getCustomSounds().filter((s) => s.id !== id);
    this.saveCustomSounds(list);

    // If current selected was deleted, revert to builtin
    if (this.settings.selectedCustomId === id) {
      this.saveSettings({
        soundSource: 'builtin',
        selectedBuiltIn: 'harmonic_chime',
        selectedCustomId: undefined,
      });
    }
  }

  renameCustomSound(id: string, newName: string): void {
    const list = this.getCustomSounds().map((s) => (s.id === id ? { ...s, name: newName.trim() } : s));
    this.saveCustomSounds(list);
  }

  getCustomSoundById(id?: string): CustomAlarmSound | undefined {
    if (!id) return undefined;
    return this.getCustomSounds().find((s) => s.id === id);
  }

  // --- Synthesized Web Audio Presets ---
  private playHarmonicChime(vol = 0.8) {
    this.ensureContextActive((ctx, dest) => {
      const now = ctx.currentTime;
      const notes = [
        { freq: 783.99, start: 0, dur: 0.9 },     // G5
        { freq: 1046.50, start: 0.2, dur: 1.0 },   // C6
        { freq: 1318.51, start: 0.4, dur: 1.5 },   // E6
      ];

      notes.forEach(({ freq, start, dur }) => {
        const osc = this.trackOscillator(ctx.createOscillator());
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + start);

        gain.gain.setValueAtTime(0.001, now + start);
        gain.gain.exponentialRampToValueAtTime(Math.max(0.01, 0.3 * vol), now + start + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);

        osc.connect(gain);
        gain.connect(dest);
        osc.start(now + start);
        osc.stop(now + start + dur + 0.1);
      });
    });
  }

  private playChurchBells(vol = 0.8) {
    this.ensureContextActive((ctx, dest) => {
      const now = ctx.currentTime;
      const bellStrikes = [0, 0.65, 1.35];
      const baseFreq = 349.23; // F4

      bellStrikes.forEach((strikeTime) => {
        const partials = [
          { mult: 0.5, amp: 0.25, decay: 2.2 }, // Hum tone
          { mult: 1.0, amp: 0.35, decay: 2.0 }, // Fundamental
          { mult: 1.2, amp: 0.2, decay: 1.5 },  // Minor third
          { mult: 1.5, amp: 0.15, decay: 1.3 }, // Fifth
          { mult: 2.0, amp: 0.15, decay: 1.0 }, // Octave
        ];

        partials.forEach((p) => {
          const osc = this.trackOscillator(ctx.createOscillator());
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(baseFreq * p.mult, now + strikeTime);

          gain.gain.setValueAtTime(0.001, now + strikeTime);
          gain.gain.exponentialRampToValueAtTime(Math.max(0.01, p.amp * vol), now + strikeTime + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + strikeTime + p.decay);

          osc.connect(gain);
          gain.connect(dest);
          osc.start(now + strikeTime);
          osc.stop(now + strikeTime + p.decay + 0.1);
        });
      });
    });
  }

  private playShofarHorn(vol = 0.8) {
    this.ensureContextActive((ctx, dest) => {
      const now = ctx.currentTime;
      const notes = [
        { freq: 293.66, start: 0, dur: 0.3 },   // D4
        { freq: 440.00, start: 0.28, dur: 0.4 }, // A4
        { freq: 587.33, start: 0.65, dur: 0.8 }, // D5
      ];

      notes.forEach(({ freq, start, dur }) => {
        const osc = this.trackOscillator(ctx.createOscillator());
        const osc2 = this.trackOscillator(ctx.createOscillator());
        const gain = ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now + start);

        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(freq * 1.002, now + start);

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1400, now + start);

        gain.gain.setValueAtTime(0.001, now + start);
        gain.gain.exponentialRampToValueAtTime(Math.max(0.01, 0.28 * vol), now + start + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);

        osc.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(dest);

        osc.start(now + start);
        osc2.start(now + start);
        osc.stop(now + start + dur + 0.05);
        osc2.stop(now + start + dur + 0.05);
      });
    });
  }

  private playCelestialHarp(vol = 0.8) {
    this.ensureContextActive((ctx, dest) => {
      const now = ctx.currentTime;
      const harpNotes = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50, 1318.51];

      harpNotes.forEach((freq, idx) => {
        const start = idx * 0.12;
        const dur = 1.4;
        const osc = this.trackOscillator(ctx.createOscillator());
        const gain = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + start);

        gain.gain.setValueAtTime(0.001, now + start);
        gain.gain.exponentialRampToValueAtTime(Math.max(0.01, 0.25 * vol), now + start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);

        osc.connect(gain);
        gain.connect(dest);

        osc.start(now + start);
        osc.stop(now + start + dur + 0.1);
      });
    });
  }

  private playModernDigital(vol = 0.8) {
    this.ensureContextActive((ctx, dest) => {
      const now = ctx.currentTime;
      const beeps = [
        { freq: 880, start: 0, dur: 0.15 },
        { freq: 1760, start: 0.18, dur: 0.25 },
        { freq: 880, start: 0.55, dur: 0.15 },
        { freq: 1760, start: 0.73, dur: 0.35 },
      ];

      beeps.forEach(({ freq, start, dur }) => {
        const osc = this.trackOscillator(ctx.createOscillator());
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + start);

        gain.gain.setValueAtTime(0.001, now + start);
        gain.gain.exponentialRampToValueAtTime(Math.max(0.01, 0.35 * vol), now + start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);

        osc.connect(gain);
        gain.connect(dest);
        osc.start(now + start);
        osc.stop(now + start + dur + 0.05);
      });
    });
  }

  // --- Generic Sound Player (Silenced: Alarms permanently removed) ---
  playSound(_source: 'builtin' | 'custom', _idOrPreset: string, _volume = this.settings.volume) {
    this.stopAll();
  }

  // --- Preview Player (Silenced: Alarms permanently removed) ---
  previewSound(_source: 'builtin' | 'custom', _idOrPreset: string, onEnded?: () => void) {
    this.stopAll();
    if (onEnded) onEnded();
  }

  playActiveSound(_customSoundId?: string, _builtInPreset?: BuiltInAlarmSound): void {
    this.stopAll();
  }

  stopPreview(): void {
    if (this.previewAudioEl) {
      this.previewAudioEl.pause();
      this.previewAudioEl.currentTime = 0;
      this.previewAudioEl = null;
    }
    this.isPreviewPlaying = false;
    this.currentPreviewKey = null;
  }

  isPlayingPreviewKey(_source: 'builtin' | 'custom', _idOrPreset: string): boolean {
    return false;
  }

  isAnyPreviewPlaying(): boolean {
    return false;
  }

  // --- Active Visit Alarm (Permanently disabled) ---
  startVisitAlarm(_visit?: PastoralVisit, _onAlarmBeep?: () => void) {
    this.stopAll();
  }

  stopVisitAlarm(): void {
    this.stopAll();
  }

  // --- Active Prayer Alarm (Permanently disabled) ---
  startPrayerAlarm(_reminder: any, _onAlarmBeep?: () => void) {
    this.stopAll();
  }

  stopPrayerAlarm(): void {
    this.stopAll();
  }

  // Comprehensive Stop: Halts any visit alarm, prayer alarm, or preview sound immediately and completely
  stopAll(): void {
    this.isAlarmPlaying = false;
    this.isPreviewPlaying = false;
    this.currentPreviewKey = null;
    this.activeAlarmVisit = null;

    // 1. Clear recurring alarm intervals
    if (this.alarmInterval) {
      clearInterval(this.alarmInterval);
      this.alarmInterval = null;
    }
    this.activeIntervals.forEach((iid) => clearInterval(iid));
    this.activeIntervals.clear();

    // 2. Clear all pending timeouts
    this.activeTimeouts.forEach((tid) => clearTimeout(tid));
    this.activeTimeouts.clear();

    // 3. Immediately silence and disconnect all active oscillators
    this.activeOscillators.forEach((osc) => {
      try {
        osc.stop(0);
        osc.disconnect();
      } catch {}
    });
    this.activeOscillators.clear();

    // 4. Immediately silence master gain and close AudioContext
    if (this.masterGain && this.audioCtx) {
      try {
        this.masterGain.gain.cancelScheduledValues(this.audioCtx.currentTime);
        this.masterGain.gain.setValueAtTime(0, this.audioCtx.currentTime);
        this.masterGain.disconnect();
      } catch {}
    }

    if (this.audioCtx) {
      try {
        this.audioCtx.close().catch(() => {});
      } catch {}
      this.audioCtx = null;
      this.masterGain = null;
    }

    // 5. Force pause and destroy all tracked HTMLAudioElements
    this.activeAudioElements.forEach((audio) => {
      try {
        audio.pause();
        audio.currentTime = 0;
        audio.src = '';
        audio.load();
      } catch {}
    });
    this.activeAudioElements.clear();

    // Search and pause any <audio> elements in the document
    if (typeof document !== 'undefined') {
      try {
        const docAudios = document.querySelectorAll('audio');
        docAudios.forEach((a) => {
          try {
            a.pause();
            a.currentTime = 0;
          } catch {}
        });
      } catch {}
    }

    if (this.alarmAudioEl) {
      try {
        this.alarmAudioEl.pause();
        this.alarmAudioEl.currentTime = 0;
        this.alarmAudioEl.src = '';
      } catch {}
      this.alarmAudioEl = null;
    }

    if (this.previewAudioEl) {
      try {
        this.previewAudioEl.pause();
        this.previewAudioEl.currentTime = 0;
        this.previewAudioEl.src = '';
      } catch {}
      this.previewAudioEl = null;
    }

    // 6. Cancel SpeechSynthesis if any
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }

    // 7. Stop mobile vibration
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(0);
      } catch {}
    }

    // 8. Record silenced timestamp in localStorage to prevent daemon immediate re-trigger
    try {
      localStorage.setItem('ges_alarm_last_stopped_at', Date.now().toString());
    } catch {}

    // 9. Dispatch events to ensure all UI elements reflect the stopped state
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('ges-alarm-stopped'));
      window.dispatchEvent(new CustomEvent('ges-prayer-alarm-stopped'));
      window.dispatchEvent(new CustomEvent('ges-all-alarms-stopped'));

      // Dismiss any open alarm notifications in service worker
      if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage({ type: 'CLOSE_ALARM_NOTIFICATIONS' });
      }
    }
  }

  isAlarmActive(): boolean {
    return false;
  }

  getActiveVisit(): PastoralVisit | null {
    return null;
  }

  // Test alarm sound (Silenced: Alarms permanently removed)
  testSound(): void {
    this.stopAll();
  }

  // Notification status check
  getNotificationPermission(): NotificationPermission | 'unsupported' {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  }

  // Request browser notification permission with sound confirmation & test push
  async requestNotificationPermission(): Promise<{ granted: boolean; status: NotificationPermission | 'unsupported' }> {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return { granted: false, status: 'unsupported' };
    }
    try {
      if (Notification.permission === 'granted') {
        window.dispatchEvent(new CustomEvent('ges-notification-permission-changed', { detail: { status: 'granted' } }));
        return { granted: true, status: 'granted' };
      }

      const perm = await Notification.requestPermission();
      const isGranted = perm === 'granted';

      window.dispatchEvent(new CustomEvent('ges-notification-permission-changed', { detail: { status: perm } }));

      if (isGranted) {
        // Play a short pleasant test chime
        this.previewSound('builtin', 'harmonic_chime');
        // Dispatch test notification
        this.sendNotification(
          '🔔 Notifications Activées • GES-E-PRO',
          'Parfait ! Vous recevrez désormais les alertes sonores et rappels de visites pastorales sur cet appareil, même fermé.'
        );
      }

      return { granted: isGranted, status: perm };
    } catch {
      const status = ('Notification' in window) ? Notification.permission : 'unsupported';
      return { granted: false, status };
    }
  }

  // Send desktop/device push notification with Stop action
  async sendNotification(title: string, body: string, icon = '/pwa-192x192.png') {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      if (Notification.permission === 'granted') {
        // Try service worker notification (recommended on mobile/Android PWA)
        if ('serviceWorker' in navigator) {
          try {
            const reg = await navigator.serviceWorker.getRegistration();
            if (reg && reg.showNotification) {
              await reg.showNotification(title, {
                body,
                icon,
                badge: '/favicon.png',
                vibrate: [500, 200, 500, 200, 500],
                tag: 'ges-pastoral-alarm',
                requireInteraction: true,
                renotify: true,
                actions: [
                  { action: 'stop', title: '⏹️ Arrêter l\'alarme' },
                  { action: 'open', title: '📖 Ouvrir l\'application' },
                ],
              } as any);
              return;
            }
          } catch {
            // fallback to standard Notification
          }
        }

        new Notification(title, {
          body,
          icon,
          badge: '/favicon.png',
          vibrate: [500, 200, 500, 200, 500],
          requireInteraction: true,
        } as any);
      }
    } catch (e) {
      console.warn('Notification warning:', e);
    }
  }
}

export const AlarmSound = new AlarmSoundService();
