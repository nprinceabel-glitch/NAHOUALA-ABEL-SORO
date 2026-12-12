import express, { type Request, type Response, type NextFunction } from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import { serverSync, type ServerSyncMutation } from './serverSync.ts';
import { serverAlarms } from './serverAlarms.ts';
import { serverLicenses } from './serverLicenses.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SERVER_STARTED_AT = new Date().toISOString();
const SERVER_BOOT_ID = `2.7.2-boot-${Date.now()}`;
const CREATOR_TOKEN_SECRET =
  process.env.CREATOR_TOKEN_SECRET || crypto.randomBytes(32).toString('hex');

function timingSafeEqualStr(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

const creatorAuthAttempts = new Map<string, { count: number; resetAt: number }>();

function checkCreatorRateLimit(req: Request): { allowed: boolean; retryAfterSec?: number } {
  const ip = String(req.ip || req.socket?.remoteAddress || 'local');
  const now = Date.now();
  const entry = creatorAuthAttempts.get(ip);
  if (!entry || entry.resetAt <= now) {
    return { allowed: true };
  }
  if (entry.count >= 12) {
    return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)) };
  }
  return { allowed: true };
}

function recordCreatorAuthFailure(req: Request): void {
  const ip = String(req.ip || req.socket?.remoteAddress || 'local');
  const now = Date.now();
  const entry = creatorAuthAttempts.get(ip);
  if (!entry || entry.resetAt <= now) {
    creatorAuthAttempts.set(ip, { count: 1, resetAt: now + 5 * 60 * 1000 });
  } else {
    entry.count += 1;
  }
}

function clearCreatorAuthFailures(req: Request): void {
  const ip = String(req.ip || req.socket?.remoteAddress || 'local');
  creatorAuthAttempts.delete(ip);
}

function verifyCreatorCredential(rawSecret: string): boolean {
  const candidate = (rawSecret || '').trim();
  if (!candidate) return false;
  if (process.env.CREATOR_ADMIN_PASSWORD) {
    if (timingSafeEqualStr(candidate, process.env.CREATOR_ADMIN_PASSWORD)) return true;
  }
  return serverLicenses.verifyCreatorSecret(candidate);
}

function issueCreatorToken(): { token: string; expiresAt: string } {
  const exp = Date.now() + 12 * 60 * 60 * 1000;
  const payload = Buffer.from(JSON.stringify({ role: 'creator', exp })).toString('base64url');
  const sig = crypto
    .createHmac('sha256', CREATOR_TOKEN_SECRET)
    .update(payload)
    .digest('hex');
  return {
    token: `${payload}.${sig}`,
    expiresAt: new Date(exp).toISOString(),
  };
}

function verifyCreatorToken(token: string): boolean {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  if (!payload || !sig) return false;
  const expectedSig = crypto
    .createHmac('sha256', CREATOR_TOKEN_SECRET)
    .update(payload)
    .digest('hex');
  if (!timingSafeEqualStr(sig, expectedSig)) return false;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8'));
    return decoded?.role === 'creator' && typeof decoded?.exp === 'number' && decoded.exp > Date.now();
  } catch {
    return false;
  }
}

function requireCreatorAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = String(req.headers.authorization || '');
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const altHeader = String(req.headers['x-creator-token'] || '').trim();
  const token = bearer || altHeader;
  if (!verifyCreatorToken(token)) {
    return res.status(401).json({
      success: false,
      error: 'Authentification concepteur requise ou session expirée.',
    });
  }
  return next();
}

function getServerAppVersionInfo(distPath: string, isProd: boolean) {
  const versionFile = path.join(distPath, 'version.json');
  if (isProd && fs.existsSync(versionFile)) {
    try {
      const raw = JSON.parse(fs.readFileSync(versionFile, 'utf-8'));
      return {
        version: String(raw.version || '2.7.2'),
        buildId: String(raw.buildId || SERVER_BOOT_ID),
        builtAt: String(raw.builtAt || SERVER_STARTED_AT),
        serverBootId: SERVER_BOOT_ID,
        env: 'production' as const,
      };
    } catch {
      // fall through
    }
  }
  return {
    version: '2.7.2',
    buildId: SERVER_BOOT_ID,
    builtAt: SERVER_STARTED_AT,
    serverBootId: SERVER_BOOT_ID,
    env: isProd ? ('production' as const) : ('development' as const),
  };
}

// Initialize Gemini Client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

function parseBase64Image(dataUri: string): { mimeType: string; base64Data: string } | null {
  if (!dataUri || typeof dataUri !== 'string') return null;
  const match = dataUri.match(/^data:([^;]+);base64,(.+)$/);
  if (match) {
    return { mimeType: match[1], base64Data: match[2] };
  }
  // If it's already raw base64
  return { mimeType: 'image/jpeg', base64Data: dataUri };
}

function normalizeDateToIso(rawDate?: string | null): string | undefined {
  if (!rawDate) return undefined;
  const trimmed = rawDate.trim();
  // Match YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;

  // Match DD/MM/YYYY or DD-MM-YYYY or DD.MM.YYYY
  const dmyMatch = trimmed.match(/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{4})$/);
  if (dmyMatch) {
    const day = dmyMatch[1].padStart(2, '0');
    const month = dmyMatch[2].padStart(2, '0');
    const year = dmyMatch[3];
    return `${year}-${month}-${day}`;
  }

  // Match YYYY/MM/DD
  const ymdMatch = trimmed.match(/^(\d{4})[\/\-\.](\d{1,2})[\/\-\.](\d{1,2})$/);
  if (ymdMatch) {
    const year = ymdMatch[1];
    const month = ymdMatch[2].padStart(2, '0');
    const day = ymdMatch[3].padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  return undefined;
}

export interface ExtractedIdData {
  lastName?: string;
  firstName?: string;
  gender?: 'M' | 'F';
  birthDate?: string;
  birthPlace?: string;
  idDocumentType?: 'CNI' | 'Permis de conduire' | 'Passeport' | 'Carte CMU' | 'Autre';
  idDocumentTypeOther?: string;
  idDocumentNumber?: string;
  profession?: string;
  address?: string;
  city?: string;
  nationality?: string;
  expiryDate?: string;
  issueDate?: string;
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  // Nginx reverse proxy listens on 8080 and forwards all traffic to localhost:3000.
  // The Node application must always bind to port 3000.
  const PORT = 3000;
  const distPath = path.join(__dirname, 'dist');
  const hasDist = fs.existsSync(path.join(distPath, 'index.html'));
  const isRunningViaTsx =
    process.execArgv.some((arg) => arg.includes('tsx')) ||
    process.argv.some((arg) => arg.includes('tsx'));
  const isProd = process.env.NODE_ENV === 'production' || (!isRunningViaTsx && hasDist);
  if (!isProd && !process.env.GES_BUILD_ID) {
    process.env.GES_BUILD_ID = SERVER_BOOT_ID;
  }

  const isDeveloperRequestOrigin = (req: Request): boolean => {
    const candidates = [
      String(req.headers['x-forwarded-host'] || ''),
      String(req.headers.origin || ''),
      String(req.headers.referer || ''),
      String(req.headers.host || ''),
    ]
      .join(' ')
      .toLowerCase();

    if (candidates.includes('ais-pre-')) {
      return false;
    }

    if (candidates.includes('ais-dev-')) {
      return true;
    }

    if (!isProd) {
      const rawHost = String(req.headers['x-forwarded-host'] || req.headers.host || '').toLowerCase();
      const hostname = rawHost.split(':')[0];
      if (
        hostname === 'localhost' ||
        hostname === '127.0.0.1' ||
        hostname === '::1' ||
        hostname === '[::1]'
      ) {
        return true;
      }
    }

    return false;
  };

  // Body parser with generous limit for high-resolution images
  app.use(express.json({ limit: '35mb' }));
  app.use(express.urlencoded({ extended: true, limit: '35mb' }));

  // Health check endpoint
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      server: 'GES-E-PRO',
      appVersion: getServerAppVersionInfo(distPath, isProd),
      syncConnectedDevices: serverSync.getConnectedClientsCount(),
      timestamp: new Date().toISOString(),
    });
  });

  // App Version & Build check endpoint (never cached, used by installed PWAs to detect updates)
  const sendVersionInfo = (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');
    res.setHeader('Surrogate-Control', 'no-store');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.json({
      success: true,
      ...getServerAppVersionInfo(distPath, isProd),
      checkedAt: new Date().toISOString(),
    });
  };
  app.get('/api/app/version', sendVersionInfo);
  app.get('/version.json', sendVersionInfo);

  // Standalone Non-Destructive Update Repair Page (bypasses old Workbox SW via /^\/api/ denylist!)
  const sendUpdateRepairPage = (_req: Request, res: Response) => {
    const ver = getServerAppVersionInfo(distPath, isProd);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');
    res.setHeader('Surrogate-Control', 'no-store');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.send(`<!doctype html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Réparation & Mise à Jour — GES-E-PRO v${ver.version}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0; font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
      background: #0f172a; color: #f8fafc; min-height: 100vh;
      display: flex; align-items: center; justify-content: center; padding: 16px;
    }
    .card {
      width: 100%; max-width: 520px; background: #1e293b; border: 1px solid #334155;
      border-radius: 20px; padding: 24px; box-shadow: 0 25px 50px -12px rgba(0,0,0,.5);
    }
    .badge {
      display: inline-block; padding: 4px 10px; border-radius: 999px; font-size: 11px;
      font-weight: 700; letter-spacing: .04em; text-transform: uppercase;
      background: rgba(245,158,11,.15); color: #fbbf24; border: 1px solid rgba(245,158,11,.35);
    }
    h1 { font-size: 20px; margin: 12px 0 6px; color: #fff; }
    p { font-size: 13px; line-height: 1.5; color: #cbd5e1; margin: 0 0 14px; }
    .safe {
      background: rgba(16,185,129,.12); border: 1px solid rgba(16,185,129,.35);
      color: #a7f3d0; padding: 12px; border-radius: 12px; font-size: 12.5px; margin-bottom: 16px;
    }
    .log {
      background: #0f172a; border: 1px solid #334155; border-radius: 12px;
      padding: 12px; font-size: 12.5px; line-height: 1.65; margin-bottom: 16px;
    }
    .step-ok { color: #34d399; }
    .step-wait { color: #fbbf24; }
    .actions { display: flex; flex-direction: column; gap: 10px; }
    button, a.btn {
      display: block; width: 100%; text-align: center; text-decoration: none;
      padding: 12px 16px; border-radius: 12px; font-size: 13.5px; font-weight: 700;
      border: 0; cursor: pointer;
    }
    .btn-primary { background: #f59e0b; color: #0f172a; }
    .btn-secondary { background: #334155; color: #f8fafc; font-size: 12.5px; }
    .note {
      margin-top: 16px; padding-top: 14px; border-top: 1px solid #334155;
      font-size: 11.5px; color: #94a3b8; line-height: 1.5;
    }
  </style>
</head>
<body>
  <div class="card">
    <span class="badge">Mise à jour forcée • Serveur v${ver.version}</span>
    <h1>Déblocage &amp; Actualisation GES-E-PRO</h1>
    <p>Cet utilitaire purge uniquement l'ancien cache système bloqué sur votre appareil afin de charger immédiatement la version <strong>v${ver.version}</strong>.</p>
    <div class="safe">
      <strong>Zéro perte de données :</strong> vos membres, dîmes, reçus, signatures, licences et paramètres (stockage local) ne sont jamais effacés.
    </div>
    <div id="statusLog" class="log">
      <div class="step-wait">⏳ Démarrage de la purge du cache bloqué...</div>
    </div>
    <div class="actions">
      <button id="openBtn" type="button" class="btn-primary" onclick="launchApp()">Ouvrir GES-E-PRO v${ver.version} maintenant</button>
      <button type="button" class="btn-secondary" onclick="runRepair()">Relancer le nettoyage du cache</button>
      <button type="button" class="btn-secondary" onclick="backupLocalData()">Télécharger une sauvegarde de sécurité (.json)</button>
    </div>
    <div class="note">
      <strong>Si votre raccourci sur l'écran d'accueil Android / iPhone reste figé :</strong><br />
      1. Téléchargez la sauvegarde ci-dessus par précaution.<br />
      2. Supprimez uniquement l'icône de l'application sur l'écran d'accueil (sans effacer l'historique Chrome/Safari).<br />
      3. Cliquez sur « Ouvrir GES-E-PRO v${ver.version} maintenant » puis réinstallez le raccourci.
    </div>
  </div>
  <script>
    function launchApp() {
      window.location.replace('/?_u=' + Date.now());
    }
    function backupLocalData() {
      try {
        var dump = { exportedAt: new Date().toISOString(), origin: location.origin, keys: {} };
        for (var i = 0; i < localStorage.length; i++) {
          var k = localStorage.key(i);
          if (k) dump.keys[k] = localStorage.getItem(k);
        }
        var blob = new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'sauvegarde-ges-e-pro-' + new Date().toISOString().slice(0, 10) + '.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      } catch (e) {
        var logEl = document.getElementById('statusLog');
        if (logEl) {
          logEl.innerHTML = '<div class="step-wait">⚠ Sauvegarde locale indisponible : ' + (e && e.message ? e.message : e) + '</div>';
        }
      }
    }
    async function runRepair() {
      var log = document.getElementById('statusLog');
      var lines = [];
      function render() { log.innerHTML = lines.join(''); }
      try {
        lines.push('<div class="step-wait">1. Vérification de la version serveur...</div>');
        render();
        var vRes = await fetch('/api/app/version?t=' + Date.now(), { cache: 'no-store' });
        var vData = vRes.ok ? await vRes.json() : { version: '${ver.version}' };
        lines[0] = '<div class="step-ok">✔ Serveur connecté : v' + (vData.version || '${ver.version}') + '</div>';

        var swCount = 0;
        if ('serviceWorker' in navigator) {
          var regs = await navigator.serviceWorker.getRegistrations();
          swCount = regs.length;
          for (var i = 0; i < regs.length; i++) {
            try {
              if (regs[i].active) {
                regs[i].active.postMessage({ type: 'CLEAR_ALL_CACHES' });
              }
            } catch (e) {}
            await regs[i].unregister().catch(function(){ return false; });
          }
        }
        lines.push('<div class="step-ok">✔ Anciens moteurs PWA retirés (' + swCount + ')</div>');

        var cacheCount = 0;
        if ('caches' in window) {
          var names = await caches.keys();
          cacheCount = names.length;
          await Promise.all(names.map(function(n){ return caches.delete(n).catch(function(){ return false; }); }));
        }
        lines.push('<div class="step-ok">✔ Anciens caches système vidés (' + cacheCount + ')</div>');

        try {
          sessionStorage.removeItem('ges_sw_reload_target_v1');
          sessionStorage.removeItem('ges_sw_reload_ts_v1');
        } catch (e) {}

        var freshUrl = '/?_u=' + Date.now();
        try {
          await fetch(freshUrl, { cache: 'reload', credentials: 'same-origin' });
        } catch (e) {}
        lines.push('<div class="step-ok">✔ Verrous temporaires réinitialisés &amp; version serveur préchargée (données 100% intactes)</div>');
        lines.push('<div class="step-wait">🚀 Redirection automatique vers v' + (vData.version || '${ver.version}') + '...</div>');
        render();

        setTimeout(function() {
          window.location.replace('/?_u=' + Date.now());
        }, 900);
      } catch (err) {
        lines.push('<div class="step-wait">⚠ Action terminée avec avertissement : cliquez sur le bouton jaune ci-dessous.</div>');
        render();
      }
    }
    runRepair();
  </script>
</body>
</html>`);
  };
  app.get('/api/app/update-repair', sendUpdateRepairPage);
  app.get('/update-repair', sendUpdateRepairPage);

  // --- Creator Authentication & License / Device Management ---
  app.post('/api/licenses/creator/auth', (req: Request, res: Response) => {
    try {
      const limitCheck = checkCreatorRateLimit(req);
      if (!limitCheck.allowed) {
        return res.status(429).json({
          success: false,
          error: `Trop de tentatives. Veuillez réessayer dans ${limitCheck.retryAfterSec} secondes.`,
        });
      }

      const secret = String(req.body?.secret || req.body?.password || req.body?.masterKey || '').trim();
      if (!verifyCreatorCredential(secret)) {
        recordCreatorAuthFailure(req);
        return res.status(401).json({
          success: false,
          error: isDeveloperRequestOrigin(req)
            ? 'Clé Maître ou Code Concepteur invalide.'
            : 'Identifiant administrateur invalide.',
        });
      }
      clearCreatorAuthFailures(req);
      const issued = issueCreatorToken();
      return res.json({
        success: true,
        token: issued.token,
        expiresAt: issued.expiresAt,
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || 'Erreur authentification.' });
    }
  });

  app.get('/api/licenses/creator/credentials', requireCreatorAuth, (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    if (!isDeveloperRequestOrigin(req)) {
      return res.status(403).json({
        success: false,
        error: "La Clé Maître et le Code Concepteur ne sont accessibles que depuis l'application développeur.",
      });
    }
    return res.json({
      success: true,
      credentials: serverLicenses.getCreatorSecurityStatus(),
    });
  });

  app.post('/api/licenses/creator/credentials', requireCreatorAuth, (req: Request, res: Response) => {
    try {
      if (!isDeveloperRequestOrigin(req)) {
        return res.status(403).json({
          success: false,
          error: "La Clé Maître et le Code Concepteur ne sont modifiables que depuis l'application développeur.",
        });
      }
      const limitCheck = checkCreatorRateLimit(req);
      if (!limitCheck.allowed) {
        return res.status(429).json({
          success: false,
          error: `Trop de tentatives. Veuillez réessayer dans ${limitCheck.retryAfterSec} secondes.`,
        });
      }

      const currentSecret = String(req.body?.currentSecret || '').trim();
      if (!verifyCreatorCredential(currentSecret)) {
        recordCreatorAuthFailure(req);
        return res.status(401).json({
          success: false,
          error: 'La Clé Maître ou le Code Concepteur actuel est incorrect.',
        });
      }
      clearCreatorAuthFailures(req);

      const masterKeyAction = req.body?.masterKeyAction;
      const creatorCodeAction = req.body?.creatorCodeAction;
      const validMkAction =
        masterKeyAction === 'custom' ||
        masterKeyAction === 'regenerate' ||
        masterKeyAction === 'reset_default'
          ? masterKeyAction
          : 'keep';
      const validCodeAction =
        creatorCodeAction === 'set' || creatorCodeAction === 'clear' ? creatorCodeAction : 'keep';

      const result = serverLicenses.updateCreatorCredentials({
        masterKeyAction: validMkAction,
        newMasterKey: typeof req.body?.newMasterKey === 'string' ? req.body.newMasterKey : undefined,
        creatorCodeAction: validCodeAction,
        newCreatorCode:
          typeof req.body?.newCreatorCode === 'string' ? req.body.newCreatorCode : undefined,
        propagateToMasterDevices: req.body?.propagateToMasterDevices !== false,
      });

      if (!result.success) {
        return res.status(400).json({
          success: false,
          error: result.error || 'Modification impossible.',
        });
      }

      const issued = issueCreatorToken();
      const registry = serverLicenses.getRegistry(isDeveloperRequestOrigin(req));
      if ((result.propagatedCount || 0) > 0) {
        serverSync.broadcastEvent({
          type: 'license_registry_updated',
          event: 'creator_master_key_rotated',
        });
      }

      return res.json({
        success: true,
        token: issued.token,
        expiresAt: issued.expiresAt,
        credentials: result.status,
        propagatedCount: result.propagatedCount || 0,
        registry,
        onlineDeviceIds: serverSync.getOnlineDeviceIds(),
      });
    } catch (err: any) {
      return res.status(500).json({
        success: false,
        error: err?.message || 'Erreur lors de la mise à jour des codes concepteur.',
      });
    }
  });

  app.get('/api/licenses/creator/config', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    return res.json({
      success: true,
      config: serverLicenses.getCreatorPaymentConfig(),
    });
  });

  app.post('/api/licenses/creator/config', requireCreatorAuth, (req: Request, res: Response) => {
    try {
      const saved = serverLicenses.saveCreatorPaymentConfig(req.body || {});
      serverSync.broadcastEvent({ type: 'creator_config_updated', config: saved });
      return res.json({ success: true, config: saved });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || 'Erreur sauvegarde config.' });
    }
  });

  app.get('/api/licenses/registry', requireCreatorAuth, (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.json({
      success: true,
      registry: serverLicenses.getRegistry(isDeveloperRequestOrigin(req)),
      onlineDeviceIds: serverSync.getOnlineDeviceIds(),
    });
  });

  app.post('/api/licenses/heartbeat', (req: Request, res: Response) => {
    try {
      const body = req.body || {};
      if (!body.id || typeof body.id !== 'string') {
        return res.status(400).json({ success: false, error: 'Identifiant de compte requis.' });
      }
      const result = serverLicenses.upsertHeartbeat(body);
      return res.json({
        success: true,
        deleted: result.deleted,
        deletedReason: result.deletedReason,
        account: result.account,
        device: result.device,
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || 'Erreur synchronisation licence.' });
    }
  });

  app.post('/api/licenses/devices/register', (req: Request, res: Response) => {
    try {
      const body = req.body || {};
      if (!body.id || typeof body.id !== 'string') {
        return res.status(400).json({ success: false, error: 'Identifiant appareil requis.' });
      }
      const result = serverLicenses.registerDevice(body);
      serverSync.broadcastEvent({
        type: 'license_registry_updated',
        targetDeviceId: body.id,
        event: 'device_registered',
      });
      return res.json({
        success: true,
        deleted: result.deleted,
        device: result.device,
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || 'Erreur enregistrement appareil.' });
    }
  });

  app.post('/api/licenses/verify-key', (req: Request, res: Response) => {
    try {
      const key = String(req.body?.key || '').trim();
      const deviceId = typeof req.body?.deviceId === 'string' ? req.body.deviceId.trim() : undefined;
      const result = serverLicenses.verifyKey(key, deviceId);
      if (result.valid && deviceId) {
        serverLicenses.recordKeyActivationOnDevice(key, deviceId);
        serverSync.broadcastEvent({ type: 'license_registry_updated', targetDeviceId: deviceId });
      }
      const isDevReq = isDeveloperRequestOrigin(req);
      const safeKeyRecord =
        result.keyRecord && !isDevReq && result.isCreatorMaster
          ? {
              ...result.keyRecord,
              churchName: 'Licence Officielle Activée',
              notes: undefined,
            }
          : result.keyRecord || null;
      return res.json({
        success: true,
        valid: result.valid,
        reason: result.reason,
        isCreatorMaster: Boolean(result.isCreatorMaster),
        keyRecord: safeKeyRecord,
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || 'Erreur vérification clé.' });
    }
  });

  app.post('/api/licenses/devices/:id/license', requireCreatorAuth, (req: Request, res: Response) => {
    try {
      const deviceId = decodeURIComponent(String(req.params.id || '').trim());
      const mode = req.body?.mode;
      if (mode !== 'trial' && mode !== 'perpetual' && mode !== 'revoked') {
        return res.status(400).json({ success: false, error: 'Mode de licence invalide.' });
      }
      const updated = serverLicenses.changeDeviceLicense(deviceId, {
        mode,
        licenseType: req.body?.licenseType,
        trialDurationDays: req.body?.trialDurationDays,
        extendTrialDays: req.body?.extendTrialDays,
        customKey: req.body?.customKey,
        expiresAt: req.body?.expiresAt,
        notes: req.body?.notes,
        deviceAlias: req.body?.deviceAlias,
        reason: req.body?.reason,
      });
      if (!updated) {
        return res.status(404).json({ success: false, error: 'Appareil introuvable.' });
      }
      const registry = serverLicenses.getRegistry(isDeveloperRequestOrigin(req));
      serverSync.broadcastEvent({
        type: 'license_registry_updated',
        targetDeviceId: deviceId,
        targetAccountId: updated.accountId,
      });
      return res.json({
        success: true,
        device: updated,
        registry,
        onlineDeviceIds: serverSync.getOnlineDeviceIds(),
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || 'Erreur gestion à distance appareil.' });
    }
  });

  app.patch('/api/licenses/devices/:id', requireCreatorAuth, (req: Request, res: Response) => {
    try {
      const deviceId = decodeURIComponent(String(req.params.id || '').trim());
      const updated = serverLicenses.updateDeviceMeta(deviceId, req.body || {});
      if (!updated) {
        return res.status(404).json({ success: false, error: 'Appareil introuvable.' });
      }
      const registry = serverLicenses.getRegistry(isDeveloperRequestOrigin(req));
      serverSync.broadcastEvent({
        type: 'license_registry_updated',
        targetDeviceId: deviceId,
        targetAccountId: updated.accountId,
      });
      return res.json({
        success: true,
        device: updated,
        registry,
        onlineDeviceIds: serverSync.getOnlineDeviceIds(),
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || 'Erreur modification appareil.' });
    }
  });

  app.delete('/api/licenses/devices/:id', requireCreatorAuth, (req: Request, res: Response) => {
    try {
      const deviceId = decodeURIComponent(String(req.params.id || '').trim());
      serverLicenses.deleteDevice(deviceId);
      const registry = serverLicenses.getRegistry(isDeveloperRequestOrigin(req));
      serverSync.broadcastEvent({
        type: 'license_registry_updated',
        deletedDeviceId: deviceId,
      });
      return res.json({
        success: true,
        deletedDeviceId: deviceId,
        registry,
        onlineDeviceIds: serverSync.getOnlineDeviceIds(),
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || 'Erreur suppression appareil.' });
    }
  });

  app.post('/api/licenses/devices/:id/restore', requireCreatorAuth, (req: Request, res: Response) => {
    try {
      const deviceId = decodeURIComponent(String(req.params.id || '').trim());
      serverLicenses.restoreDeletedDevice(deviceId);
      const registry = serverLicenses.getRegistry(isDeveloperRequestOrigin(req));
      serverSync.broadcastEvent({
        type: 'license_registry_updated',
        restoredDeviceId: deviceId,
      });
      return res.json({
        success: true,
        registry,
        onlineDeviceIds: serverSync.getOnlineDeviceIds(),
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || 'Erreur réautorisation appareil.' });
    }
  });

  app.post('/api/licenses/accounts/:id/license', requireCreatorAuth, (req: Request, res: Response) => {
    try {
      const accountId = String(req.params.id || '').trim();
      const mode = req.body?.mode;
      if (mode !== 'trial' && mode !== 'perpetual' && mode !== 'revoked') {
        return res.status(400).json({ success: false, error: 'Mode de licence invalide.' });
      }
      const updated = serverLicenses.changeAccountLicense(accountId, {
        mode,
        licenseType: req.body?.licenseType,
        trialDurationDays: req.body?.trialDurationDays,
        customKey: req.body?.customKey,
        expiresAt: req.body?.expiresAt,
        notes: req.body?.notes,
        churchName: req.body?.churchName,
        ownerName: req.body?.ownerName,
        contactEmail: req.body?.contactEmail,
        contactPhone: req.body?.contactPhone,
      });
      if (!updated) {
        return res.status(404).json({ success: false, error: 'Compte introuvable.' });
      }
      const registry = serverLicenses.getRegistry(isDeveloperRequestOrigin(req));
      serverSync.broadcastEvent({ type: 'license_registry_updated', targetAccountId: accountId });
      return res.json({
        success: true,
        account: updated,
        registry,
        onlineDeviceIds: serverSync.getOnlineDeviceIds(),
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || 'Erreur modification licence.' });
    }
  });

  app.post('/api/licenses/accounts/:id/revoke', requireCreatorAuth, (req: Request, res: Response) => {
    try {
      const accountId = String(req.params.id || '').trim();
      const targetMode = req.body?.targetMode === 'trial' ? 'trial' : 'revoked';
      const updated = serverLicenses.revokeAccountLicense(accountId, {
        targetMode,
        reason: req.body?.reason,
        trialDays: req.body?.trialDays,
      });
      if (!updated) {
        return res.status(404).json({ success: false, error: 'Compte introuvable.' });
      }
      const registry = serverLicenses.getRegistry(isDeveloperRequestOrigin(req));
      serverSync.broadcastEvent({ type: 'license_registry_updated', targetAccountId: accountId });
      return res.json({
        success: true,
        account: updated,
        registry,
        onlineDeviceIds: serverSync.getOnlineDeviceIds(),
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || 'Erreur retrait licence.' });
    }
  });

  app.delete('/api/licenses/accounts/:id', requireCreatorAuth, (req: Request, res: Response) => {
    try {
      const accountId = String(req.params.id || '').trim();
      const ok = serverLicenses.deleteAccount(accountId);
      if (!ok) {
        return res.status(404).json({ success: false, error: 'Compte introuvable.' });
      }
      const registry = serverLicenses.getRegistry(isDeveloperRequestOrigin(req));
      serverSync.broadcastEvent({ type: 'license_registry_updated', deletedAccountId: accountId });
      return res.json({
        success: true,
        deletedAccountId: accountId,
        registry,
        onlineDeviceIds: serverSync.getOnlineDeviceIds(),
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || 'Erreur suppression compte.' });
    }
  });

  app.post('/api/licenses/keys', requireCreatorAuth, (req: Request, res: Response) => {
    try {
      const key = String(req.body?.key || '').trim();
      if (!key) {
        return res.status(400).json({ success: false, error: 'Clé requise.' });
      }
      const record = serverLicenses.createOrUpdateKey(req.body);
      const registry = serverLicenses.getRegistry(isDeveloperRequestOrigin(req));
      serverSync.broadcastEvent({ type: 'license_registry_updated' });
      return res.json({
        success: true,
        keyRecord: record,
        registry,
        onlineDeviceIds: serverSync.getOnlineDeviceIds(),
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || 'Erreur enregistrement clé.' });
    }
  });

  app.patch('/api/licenses/keys/:id', requireCreatorAuth, (req: Request, res: Response) => {
    try {
      const keyId = decodeURIComponent(String(req.params.id || '').trim());
      const updated = serverLicenses.updateKeyById(keyId, req.body || {});
      if (!updated) {
        return res.status(404).json({ success: false, error: 'Clé introuvable.' });
      }
      const registry = serverLicenses.getRegistry(isDeveloperRequestOrigin(req));
      serverSync.broadcastEvent({ type: 'license_registry_updated' });
      return res.json({
        success: true,
        keyRecord: updated,
        registry,
        onlineDeviceIds: serverSync.getOnlineDeviceIds(),
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || 'Erreur mise à jour clé.' });
    }
  });

  app.delete('/api/licenses/keys/:id', requireCreatorAuth, (req: Request, res: Response) => {
    try {
      const keyId = decodeURIComponent(String(req.params.id || '').trim());
      const ok = serverLicenses.deleteKeyById(keyId);
      if (!ok) {
        return res.status(400).json({ success: false, error: 'Impossible de supprimer cette clé.' });
      }
      const registry = serverLicenses.getRegistry(isDeveloperRequestOrigin(req));
      serverSync.broadcastEvent({ type: 'license_registry_updated' });
      return res.json({
        success: true,
        registry,
        onlineDeviceIds: serverSync.getOnlineDeviceIds(),
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || 'Erreur suppression clé.' });
    }
  });

  app.post('/api/licenses/submissions', (req: Request, res: Response) => {
    try {
      const sub = req.body;
      if (!sub || !sub.id || !sub.transactionRef) {
        return res.status(400).json({ success: false, error: 'Soumission de paiement invalide.' });
      }
      const saved = serverLicenses.addPaymentSubmission(sub);
      serverSync.broadcastEvent({ type: 'license_registry_updated' });
      return res.json({ success: true, submission: saved });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || 'Erreur enregistrement paiement.' });
    }
  });

  app.post('/api/licenses/submissions/:id/approve', requireCreatorAuth, (req: Request, res: Response) => {
    try {
      const subId = String(req.params.id || '').trim();
      const keyRecord = serverLicenses.approvePaymentSubmission(subId, req.body?.adminNotes);
      if (!keyRecord) {
        return res.status(404).json({ success: false, error: 'Demande introuvable.' });
      }
      const registry = serverLicenses.getRegistry(isDeveloperRequestOrigin(req));
      serverSync.broadcastEvent({ type: 'license_registry_updated' });
      return res.json({
        success: true,
        keyRecord,
        registry,
        onlineDeviceIds: serverSync.getOnlineDeviceIds(),
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || 'Erreur validation crédit.' });
    }
  });

  // --- Real-time Cloud Synchronization Between Pastor & Collaborators ---
  // 1. Get current full state
  app.get('/api/sync/state', (_req: Request, res: Response) => {
    try {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      const store = serverSync.getStore();
      res.json({
        success: true,
        version: store.version,
        lastUpdatedAt: store.lastUpdatedAt,
        appVersionInfo: getServerAppVersionInfo(distPath, isProd),
        connectedDevices: serverSync.getConnectedClientsCount(),
        data: store,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err?.message || 'Erreur lecture store' });
    }
  });

  // 2. Mutate state (called when collaborator or pastor creates/updates/deletes anything)
  app.post('/api/sync/mutate', (req: Request, res: Response) => {
    try {
      const mutation: ServerSyncMutation = req.body;
      if (!mutation || !mutation.type) {
        return res.status(400).json({ success: false, error: 'Mutation invalide' });
      }

      const updatedStore = serverSync.applyMutation(mutation);
      return res.json({
        success: true,
        version: updatedStore.version,
        lastUpdatedAt: updatedStore.lastUpdatedAt,
        connectedDevices: serverSync.getConnectedClientsCount(),
      });
    } catch (err: any) {
      console.error('[ServerSync] Error applying mutation:', err);
      return res.status(500).json({ success: false, error: err?.message || 'Erreur application mutation' });
    }
  });

  // 3. Server-Sent Events (SSE) Stream for Instant Real-Time Push to Pastor's & Collaborators' devices
  app.get('/api/sync/stream', (req: Request, res: Response) => {
    // Set headers for SSE
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no',
    });

    if (typeof (res as any).flushHeaders === 'function') {
      (res as any).flushHeaders();
    }

    const deviceId = typeof req.query?.deviceId === 'string' ? req.query.deviceId.slice(0, 120) : undefined;
    const accountId = typeof req.query?.accountId === 'string' ? req.query.accountId.slice(0, 120) : undefined;
    const unregister = serverSync.registerSseClient(
      res,
      getServerAppVersionInfo(distPath, isProd),
      { deviceId, accountId }
    );

    // Heartbeat every 20 seconds to keep connection alive through mobile proxies
    const heartbeatTimer = setInterval(() => {
      try {
        res.write(': heartbeat\n\n');
      } catch {
        clearInterval(heartbeatTimer);
        unregister();
      }
    }, 20000);

    req.on('close', () => {
      clearInterval(heartbeatTimer);
      unregister();
    });
  });

  // 4. Team Activity Log endpoint
  app.get('/api/sync/activities', (_req: Request, res: Response) => {
    res.json({
      success: true,
      activities: serverSync.getStore().teamActivities,
    });
  });

  // 5. Device Setup Verification (Code Église, Numéro Officiel ou Compte Google)
  app.post('/api/church/verify-device', (req: Request, res: Response) => {
    try {
      const identifier = String(req.body?.identifier || '').trim();
      if (!identifier) {
        return res.status(400).json({
          success: false,
          error: "Veuillez saisir un Code Église, un Numéro de téléphone ou un Compte Google.",
        });
      }

      const result = serverSync.verifyChurchIdentifier(identifier);
      if (!result.matched || !result.church) {
        return res.status(404).json({
          success: false,
          error: "Aucune église reconnue avec cet identifiant. Vérifiez le Code Église, le numéro officiel ou l'adresse Google de votre église.",
        });
      }

      return res.json({
        success: true,
        matchedBy: result.matchedBy,
        church: result.church,
      });
    } catch (err: any) {
      return res.status(500).json({
        success: false,
        error: err?.message || 'Erreur lors de la vérification de l’église.',
      });
    }
  });

  // 6. Collaborator Portal: Retrieve Pastor-Attributed Access Password
  app.post('/api/collaborators/retrieve-access', (req: Request, res: Response) => {
    try {
      const churchIdentifier = String(req.body?.churchIdentifier || '').trim();
      const collaboratorQuery = String(req.body?.collaboratorQuery || '').trim();

      if (!churchIdentifier) {
        return res.status(400).json({
          success: false,
          error: "Veuillez indiquer le Code Église, le Numéro officiel ou le Compte Google de votre église.",
        });
      }

      if (!collaboratorQuery) {
        return res.status(400).json({
          success: false,
          error: "Veuillez saisir votre numéro WhatsApp/téléphone ou votre nom complet enregistré par le Pasteur.",
        });
      }

      const result = serverSync.retrieveCollaboratorAccess(churchIdentifier, collaboratorQuery);
      if (!result.success) {
        return res.status(result.suspended ? 403 : 404).json({
          success: false,
          suspended: Boolean(result.suspended),
          error: result.error || 'Accès collaborateur introuvable.',
        });
      }

      return res.json({
        success: true,
        church: result.church,
        collaborator: result.collaborator,
      });
    } catch (err: any) {
      return res.status(500).json({
        success: false,
        error: err?.message || 'Erreur lors de la récupération des accès collaborateur.',
      });
    }
  });

  // --- Background Alarms & Web Push (24/7 Even when App is Closed) ---
  app.get('/api/alarms/vapid-public-key', (_req: Request, res: Response) => {
    res.json({
      success: true,
      publicKey: serverAlarms.getVapidPublicKey(),
    });
  });

  app.post('/api/alarms/subscribe', (req: Request, res: Response) => {
    try {
      const result = serverAlarms.subscribe(req.body);
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ success: false, error: err?.message || 'Erreur souscription' });
    }
  });

  app.post('/api/alarms/unsubscribe', (req: Request, res: Response) => {
    try {
      const result = serverAlarms.unsubscribe(req.body?.endpoint);
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ success: false, error: err?.message || 'Erreur désinscription' });
    }
  });

  app.post('/api/alarms/sync', (req: Request, res: Response) => {
    try {
      const { visits, prayerReminders } = req.body;
      const result = serverAlarms.syncAlarms(visits, prayerReminders);
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ success: false, error: err?.message || 'Erreur synchronisation alarmes' });
    }
  });

  app.post('/api/alarms/test-background', async (req: Request, res: Response) => {
    try {
      const delay = typeof req.body?.delaySeconds === 'number' ? req.body.delaySeconds : 5;
      await serverAlarms.triggerTestBackground(delay);
      res.json({
        success: true,
        message: `Alarme test programmée avec succès dans ${delay} secondes. Vous pouvez fermer ou masquer l'application !`,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err?.message || 'Erreur test alarme' });
    }
  });

  app.post('/api/alarms/stop', (req: Request, res: Response) => {
    try {
      if (req.body?.alarmId && req.body.alarmId !== 'all') {
        serverAlarms.stopAlarm(req.body.alarmId);
      } else {
        serverAlarms.stopAllAlarms();
      }
      // Send SSE notification to connected clients to silence audio immediately
      serverSync.broadcastEvent({
        type: 'alarm_stopped',
        title: 'Alarme arrêtée',
        description: 'Toutes les alarmes pastorales ont été arrêtées avec succès.',
        alarmId: req.body?.alarmId || 'all',
        stoppedAt: new Date().toISOString(),
      });
      res.json({ success: true, message: 'Toutes les alarmes ont été arrêtées avec succès.' });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err?.message || 'Erreur arrêt alarme' });
    }
  });

  app.post('/api/alarms/clear', (_req: Request, res: Response) => {
    try {
      serverAlarms.clearAllAlarms();
      serverSync.broadcastEvent({
        type: 'alarm_stopped',
        title: 'Alarmes supprimées',
        description: 'Toutes les alarmes pastorales ont été supprimées et vidées du serveur.',
        alarmId: 'all',
        stoppedAt: new Date().toISOString(),
      });
      res.json({ success: true, message: 'Toutes les alarmes ont été supprimées avec succès du serveur.' });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err?.message || 'Erreur suppression alarmes' });
    }
  });

  app.get('/api/alarms/status', (_req: Request, res: Response) => {
    res.json({
      success: true,
      status: serverAlarms.getStatus(),
    });
  });

  // OCR & Intelligence Artificielle : Analyse de la Pièce d'Identité
  app.post('/api/id-document/scan', async (req: Request, res: Response) => {
    try {
      const { rectoImage, versoImage, image } = req.body;
      const targetRecto = rectoImage || image;
      const targetVerso = versoImage;

      if (!targetRecto && !targetVerso) {
        return res.status(400).json({
          success: false,
          error: "Aucune image de pièce d'identité fournie pour l'analyse.",
        });
      }

      const contentParts: any[] = [];

      // Add recto image part
      if (targetRecto) {
        const parsedRecto = parseBase64Image(targetRecto);
        if (parsedRecto) {
          contentParts.push({
            inlineData: {
              mimeType: parsedRecto.mimeType,
              data: parsedRecto.base64Data,
            },
          });
        }
      }

      // Add verso image part if provided
      if (targetVerso) {
        const parsedVerso = parseBase64Image(targetVerso);
        if (parsedVerso) {
          contentParts.push({
            inlineData: {
              mimeType: parsedVerso.mimeType,
              data: parsedVerso.base64Data,
            },
          });
        }
      }

      const promptText = `Tu es un système expert de reconnaissance optique et de numérisation certifiée de pièces d'identité officielles pour les églises chrétiennes (Carte Nationale d'Identité CNI, Passeport, Permis de conduire, Carte Consulaire, Carte CMU, Titre de séjour).
Analyse minutieusement cette ou ces photo(s) de pièce d'identité (recto et/ou verso) et extrais avec une fidélité absolue toutes les informations civiles disponibles pour pré-remplir automatiquement la fiche d'inscription d'un fidèle :

1. lastName : Nom de famille officiel en lettres majuscules (ex: "KOUASSI", "DIALLO", "KOUAME").
2. firstName : Prénom ou ensemble des prénoms (ex: "Jean-Baptiste", "Emmanuel Koffi", "Aïcha Marie").
3. gender : Sexe / Genre : strictement 'M' pour masculin, 'F' pour féminin, ou null si non lisible.
4. birthDate : Date de naissance au format ISO YYYY-MM-DD (ex: "1988-06-14"). Si la date est en format français JJ/MM/AAAA, convertis-la obligatoirement en YYYY-MM-DD.
5. birthPlace : Lieu de naissance exact (ville, commune, village, pays, ex: "Abidjan Cocody", "Bouaké", "Dakar", "Kinshasa", "Paris").
6. idDocumentType : 'CNI', 'Permis de conduire', 'Passeport', 'Carte CMU', ou 'Autre'.
7. idDocumentTypeOther : Si type est 'Autre', précise la nature exacte (ex: "Carte Consulaire", "Attestation").
8. idDocumentNumber : Numéro officiel de la pièce d'identité ou Numéro National d'Identification (NNI) (ex: "C0123456789", "0123456789").
9. profession : Profession, fonction ou métier mentionné sur la pièce, ou null si absent.
10. address : Adresse, quartier, domicile ou mention de résidence visible, ou null si absent.
11. city : Ville ou commune de résidence visible, ou null si absente.
12. nationality : Nationalité mentionnée sur la pièce (ex: "Ivoirienne", "Sénégalaise", "Française").
13. expiryDate : Date d'expiration ou fin de validité de la pièce au format ISO YYYY-MM-DD.
14. issueDate : Date de délivrance ou d'émission au format ISO YYYY-MM-DD.

Si une information est introuvable ou illisible, renvoie null ou une chaîne vide. Sois très précis sur l'orthographe du nom, des prénoms et du lieu de naissance.`;

      contentParts.push({ text: promptText });

      const responseSchema = {
        type: Type.OBJECT,
        properties: {
          lastName: {
            type: Type.STRING,
            description: "Nom de famille en majuscules (ex: KOUASSI)",
          },
          firstName: {
            type: Type.STRING,
            description: "Prénom ou tous les prénoms (ex: Jean-Marc)",
          },
          gender: {
            type: Type.STRING,
            description: "Genre 'M' ou 'F'",
          },
          birthDate: {
            type: Type.STRING,
            description: "Date de naissance au format YYYY-MM-DD",
          },
          birthPlace: {
            type: Type.STRING,
            description: "Lieu de naissance complet (ville, commune, pays)",
          },
          idDocumentType: {
            type: Type.STRING,
            description: "Type de document ('CNI', 'Permis de conduire', 'Passeport', 'Carte CMU', 'Autre')",
          },
          idDocumentTypeOther: {
            type: Type.STRING,
            description: "Précision si type Autre",
          },
          idDocumentNumber: {
            type: Type.STRING,
            description: "Numéro officiel ou NNI de la pièce",
          },
          profession: {
            type: Type.STRING,
            description: "Profession ou métier si présent",
          },
          address: {
            type: Type.STRING,
            description: "Adresse ou quartier de résidence",
          },
          city: {
            type: Type.STRING,
            description: "Ville ou commune",
          },
          nationality: {
            type: Type.STRING,
            description: "Nationalité",
          },
          expiryDate: {
            type: Type.STRING,
            description: "Date d'expiration au format YYYY-MM-DD",
          },
          issueDate: {
            type: Type.STRING,
            description: "Date d'émission au format YYYY-MM-DD",
          },
        },
      };

      // Try primary model (gemini-3.8-flash), fallback to gemini-3.1-flash-lite on 503/high-demand
      let responseText: string | undefined;
      try {
        const geminiRes = await ai.models.generateContent({
          model: 'gemini-3.8-flash',
          contents: { parts: contentParts },
          config: {
            responseMimeType: 'application/json',
            responseSchema,
          },
        });
        responseText = geminiRes.text;
      } catch (err: any) {
        console.warn('Fallback to gemini-3.1-flash-lite due to:', err?.message || err);
        const fallbackRes = await ai.models.generateContent({
          model: 'gemini-3.1-flash-lite',
          contents: { parts: contentParts },
          config: {
            responseMimeType: 'application/json',
            responseSchema,
          },
        });
        responseText = fallbackRes.text;
      }

      if (!responseText) {
        throw new Error("Aucune réponse n'a été retournée par le modèle d'analyse d'image.");
      }

      const sanitizedText = responseText.replace(/```json/gi, '').replace(/```/g, '').trim();
      const parsedData = JSON.parse(sanitizedText);

      function cleanString(val: any): string | undefined {
        if (val === null || val === undefined) return undefined;
        const str = String(val).trim();
        if (!str || str.toLowerCase() === 'null' || str.toLowerCase() === 'undefined' || str === '-' || str.toLowerCase() === 'n/a' || str.toLowerCase() === 'non renseigné' || str.toLowerCase() === 'inconnu') {
          return undefined;
        }
        return str;
      }

      const lastNameVal = cleanString(parsedData.lastName);
      const firstNameVal = cleanString(parsedData.firstName);

      // Clean and normalize extracted values
      const cleanData: ExtractedIdData = {
        lastName: lastNameVal ? lastNameVal.toUpperCase() : undefined,
        firstName: firstNameVal,
        gender: (parsedData.gender === 'M' || parsedData.gender === 'F') ? parsedData.gender : undefined,
        birthDate: normalizeDateToIso(cleanString(parsedData.birthDate)),
        birthPlace: cleanString(parsedData.birthPlace),
        idDocumentType: ['CNI', 'Permis de conduire', 'Passeport', 'Carte CMU', 'Autre'].includes(parsedData.idDocumentType)
          ? parsedData.idDocumentType
          : undefined,
        idDocumentTypeOther: cleanString(parsedData.idDocumentTypeOther),
        idDocumentNumber: cleanString(parsedData.idDocumentNumber),
        profession: cleanString(parsedData.profession),
        address: cleanString(parsedData.address),
        city: cleanString(parsedData.city),
        nationality: cleanString(parsedData.nationality),
        expiryDate: normalizeDateToIso(cleanString(parsedData.expiryDate)),
        issueDate: normalizeDateToIso(cleanString(parsedData.issueDate)),
      };

      return res.json({
        success: true,
        data: cleanData,
        message: "Pièce d'identité analysée avec succès par l'IA.",
      });
    } catch (error: any) {
      console.error('Error in /api/id-document/scan:', error);
      return res.status(500).json({
        success: false,
        error: error?.message || "Une erreur est survenue lors de l'analyse automatique de la pièce d'identité.",
      });
    }
  });

  // Universal Multimodal Document Scanner (Images & PDF -> Member, Treasury, Expense, Assets, Pastoral, Events, General Archive)
  app.post('/api/documents/scan', async (req: Request, res: Response) => {
    try {
      const { fileDataUrl, secondaryFileDataUrl, domainHint, fileName } = req.body || {};

      if (!fileDataUrl || typeof fileDataUrl !== 'string') {
        return res.status(400).json({
          success: false,
          error: "Aucun document fourni. Veuillez capturer une photo ou importer un fichier (image ou PDF).",
        });
      }

      const ALLOWED_MIME_TYPES = new Set([
        'image/jpeg',
        'image/jpg',
        'image/png',
        'image/webp',
        'image/gif',
        'application/pdf',
      ]);

      const extractValidPart = (rawUrl: string) => {
        const match = rawUrl.match(/^data:([^;]+);base64,(.+)$/);
        if (!match) return null;
        const mime = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
        const base64Data = match[2].trim();
        if (!ALLOWED_MIME_TYPES.has(mime) || !base64Data) {
          return { invalidMime: mime };
        }
        // Reject abnormally large inline payloads (> 22MB base64 string ~ 16MB binary)
        if (base64Data.length > 22 * 1024 * 1024) {
          return { oversized: true };
        }
        return { mimeType: mime, base64Data };
      };

      const primaryPart = extractValidPart(fileDataUrl);
      if (!primaryPart || 'invalidMime' in primaryPart) {
        return res.status(400).json({
          success: false,
          error: "Format de document non supporté. Formats acceptés : JPG, PNG, WEBP, GIF et PDF.",
        });
      }
      if ('oversized' in primaryPart) {
        return res.status(400).json({
          success: false,
          error: "Le document est trop volumineux (limite 15 Mo). Veuillez compresser le fichier ou prendre une photo plus légère.",
        });
      }

      const contentParts: any[] = [
        {
          inlineData: {
            mimeType: primaryPart.mimeType,
            data: primaryPart.base64Data,
          },
        },
      ];

      if (secondaryFileDataUrl && typeof secondaryFileDataUrl === 'string') {
        const secondPart = extractValidPart(secondaryFileDataUrl);
        if (secondPart && !('invalidMime' in secondPart) && !('oversized' in secondPart)) {
          contentParts.push({
            inlineData: {
              mimeType: secondPart.mimeType,
              data: secondPart.base64Data,
            },
          });
        }
      }

      const hintLabel =
        domainHint && domainHint !== 'auto'
          ? `L'utilisateur indique que ce document concerne prioritairement le domaine : "${domainHint}".`
          : `Détermine automatiquement le domaine principal du document parmi : 'member', 'contribution', 'expense', 'asset', 'pastoral_care', 'event', 'general_document'.`;

      const safeFileName = typeof fileName === 'string' ? fileName.slice(0, 120) : '';

      const promptText = `Tu es un assistant expert en numérisation et extraction documentaire pour un système de gestion d'église (membres, trésorerie, patrimoine, vie pastorale, cultes et archives).
${hintLabel}
${safeFileName ? `Nom du fichier transmis : "${safeFileName}".` : ''}

Analyse intégralement ce document (photo, scan papier, pièce d'identité, passeport, fiche d'inscription manuscrite ou imprimée, attestation de baptême, lettre de transfert, reçu Mobile Money / bancaire, facture fournisseur, quittance, acte de propriété / bon de donation de bien matériel, fiche de cure d'âme / entretien pastoral, programme ou affiche de culte/événement, courrier administratif) et extrais avec fidélité toutes les informations lisibles :

Règles strictes :
- Toutes les dates doivent être converties au format ISO YYYY-MM-DD (ex: "2026-03-14").
- Les montants numériques doivent être des nombres purs sans devise ni espace (ex: 25000).
- Ne devine jamais d'informations inexistantes : laisse null ou vide si un champ n'apparaît pas sur le document.
- Pour detectedDomain, choisis exactement l'une de ces valeurs :
  * "member" : Pièce d'identité (CNI, passeport, permis, CMU), fiche d'inscription de membre, certificat de baptême, lettre de recommandation/transfert d'église.
  * "contribution" : Reçu de dîme, offrande, don, bordereau de versement, capture de transfert Mobile Money entrant (Wave, Orange Money, MTN, Moov) au profit de l'église.
  * "expense" : Facture à payer ou payée (eau, électricité, loyer, carburant, imprimeur, fournitures, cachet prédicateur, bon de sortie de caisse).
  * "asset" : Facture d'achat d'équipement/matériel/immobilier pour l'église (sono, instruments, ordinateur, chaises, climatiseur, véhicule, terrain), lettre de don de bien matériel ou titre foncier.
  * "pastoral_care" : Fiche d'entretien pastoral, notes de cure d'âme, demande de prière manuscrite, rapport de visite ou conseil conjugal.
  * "event" : Affiche, prospectus, programme de culte, croisade, conférence, séminaire ou veillée de prière.
  * "general_document" : Tout autre document administratif, juridique, récépissé, PV de réunion ou courrier officiel.
- Remplis obligatoirement le bloc correspondant au domaine détecté (et le bloc member si un nom de fidèle/membre est identifiable sur le document).`;

      contentParts.push({ text: promptText });

      const responseSchema = {
        type: Type.OBJECT,
        properties: {
          detectedDomain: {
            type: Type.STRING,
            description: "Domaine détecté: member, contribution, expense, asset, pastoral_care, event, ou general_document",
          },
          documentCategory: {
            type: Type.STRING,
            description: "Nature précise du document (ex: CNI, Fiche d'inscription, Reçu Mobile Money, Facture CIE, Facture Sonorisation, Programme de Culte, Courrier officiel)",
          },
          documentTitle: {
            type: Type.STRING,
            description: "Titre court descriptif pour archiver le document",
          },
          confidence: {
            type: Type.STRING,
            description: "Niveau de lisibilité: haute, moyenne, ou faible",
          },
          summary: {
            type: Type.STRING,
            description: "Résumé clair en français (1 à 2 phrases) de ce qui a été lu sur le document",
          },
          member: {
            type: Type.OBJECT,
            properties: {
              firstName: { type: Type.STRING },
              lastName: { type: Type.STRING },
              gender: { type: Type.STRING, description: "M ou F" },
              birthDate: { type: Type.STRING, description: "YYYY-MM-DD" },
              birthPlace: { type: Type.STRING },
              nationality: { type: Type.STRING },
              phone: { type: Type.STRING },
              email: { type: Type.STRING },
              address: { type: Type.STRING },
              city: { type: Type.STRING },
              profession: { type: Type.STRING },
              maritalStatus: { type: Type.STRING, description: "Célibataire, Marié(e), Veuf/Veuve, ou Autre" },
              idDocumentType: { type: Type.STRING, description: "CNI, Permis de conduire, Passeport, Carte CMU, ou Autre" },
              idDocumentTypeOther: { type: Type.STRING },
              idDocumentNumber: { type: Type.STRING },
              isBaptized: { type: Type.BOOLEAN },
              baptismDate: { type: Type.STRING, description: "YYYY-MM-DD" },
              baptismLocation: { type: Type.STRING },
              baptismOfficiant: { type: Type.STRING },
              originChurchName: { type: Type.STRING },
              originCity: { type: Type.STRING },
              pastoralNotes: { type: Type.STRING },
            },
          },
          contribution: {
            type: Type.OBJECT,
            properties: {
              donorName: { type: Type.STRING },
              amount: { type: Type.NUMBER },
              currency: { type: Type.STRING },
              type: { type: Type.STRING, description: "Dîme, Offrande Ordinaire, Don Spécial, Projet de Construction, Soutien Missionnaire, Action Sociale" },
              paymentMethod: { type: Type.STRING, description: "Wave, Orange Money, MTN MoMo, Moov Money, Espèces, Virement Bancaire, Chèque, Carte Bancaire, Autre" },
              transactionRef: { type: Type.STRING },
              date: { type: Type.STRING, description: "YYYY-MM-DD" },
              serviceOrCulte: { type: Type.STRING },
              notes: { type: Type.STRING },
            },
          },
          expense: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              category: { type: Type.STRING },
              amount: { type: Type.NUMBER },
              currency: { type: Type.STRING },
              date: { type: Type.STRING, description: "YYYY-MM-DD" },
              paymentMethod: { type: Type.STRING },
              beneficiary: { type: Type.STRING },
              receiptRef: { type: Type.STRING },
              serviceOrOccasion: { type: Type.STRING },
              notes: { type: Type.STRING },
            },
          },
          asset: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              category: { type: Type.STRING },
              quantity: { type: Type.NUMBER },
              acquisitionDate: { type: Type.STRING, description: "YYYY-MM-DD" },
              acquisitionMode: {
                type: Type.STRING,
                description:
                  "achat_fonds, don_volontaire, don_mixte, pret_determine, pret_indetermine, location, ou autre_mise_a_disposition",
              },
              unitValue: { type: Type.NUMBER },
              currency: { type: Type.STRING },
              donorName: { type: Type.STRING },
              ownerOrLessorName: { type: Type.STRING },
              ownerOrLessorPhone: { type: Type.STRING },
              possessionEndDate: { type: Type.STRING, description: "YYYY-MM-DD" },
              rentalAmount: { type: Type.NUMBER },
              rentalPeriod: { type: Type.STRING, description: "jour, semaine, mois, trimestre, annee, ou evenement" },
              dispositionLabel: { type: Type.STRING },
              dispositionConditions: { type: Type.STRING },
              supplierOrOrigin: { type: Type.STRING },
              invoiceOrReceiptRef: { type: Type.STRING },
              brandModel: { type: Type.STRING },
              serialNumber: { type: Type.STRING },
              location: { type: Type.STRING },
              notes: { type: Type.STRING },
            },
          },
          pastoralCare: {
            type: Type.OBJECT,
            properties: {
              memberName: { type: Type.STRING },
              date: { type: Type.STRING, description: "YYYY-MM-DD" },
              counselorName: { type: Type.STRING },
              sessionType: { type: Type.STRING },
              spiritualIssues: { type: Type.STRING },
              interviewNotes: { type: Type.STRING },
              scripturesGiven: { type: Type.STRING },
              followUpRecommendations: { type: Type.STRING },
            },
          },
          event: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              category: { type: Type.STRING },
              date: { type: Type.STRING, description: "YYYY-MM-DD" },
              startTime: { type: Type.STRING },
              endTime: { type: Type.STRING },
              location: { type: Type.STRING },
              preacherOrHost: { type: Type.STRING },
              theme: { type: Type.STRING },
              biblePassage: { type: Type.STRING },
              description: { type: Type.STRING },
            },
          },
          generalDocument: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              documentType: { type: Type.STRING },
              referenceNumber: { type: Type.STRING },
              date: { type: Type.STRING, description: "YYYY-MM-DD" },
              authorOrIssuer: { type: Type.STRING },
              recipientOrSubject: { type: Type.STRING },
              keyDetails: { type: Type.STRING },
            },
          },
        },
      };

      let responseText: string | undefined;
      try {
        const geminiRes = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: { parts: contentParts },
          config: {
            responseMimeType: 'application/json',
            responseSchema,
          },
        });
        responseText = geminiRes.text;
      } catch (primaryErr: any) {
        console.warn('[UniversalDocumentScan] Fallback to gemini-3.1-flash-lite due to:', primaryErr?.message || primaryErr);
        const fallbackRes = await ai.models.generateContent({
          model: 'gemini-3.1-flash-lite',
          contents: { parts: contentParts },
          config: {
            responseMimeType: 'application/json',
            responseSchema,
          },
        });
        responseText = fallbackRes.text;
      }

      if (!responseText) {
        throw new Error("Aucune réponse exploitable retournée par le moteur d'analyse.");
      }

      const sanitizedText = responseText.replace(/```json/gi, '').replace(/```/g, '').trim();
      const parsed = JSON.parse(sanitizedText);

      const cleanStr = (val: any): string | undefined => {
        if (val === null || val === undefined) return undefined;
        const s = String(val).trim();
        if (
          !s ||
          ['null', 'undefined', '-', 'n/a', 'non renseigné', 'inconnu', 'none'].includes(s.toLowerCase())
        ) {
          return undefined;
        }
        return s;
      };

      const cleanNum = (val: any): number | undefined => {
        if (typeof val === 'number' && !Number.isNaN(val) && val >= 0) return val;
        if (typeof val === 'string') {
          const n = Number(val.replace(/[^\d.,]/g, '').replace(',', '.'));
          if (!Number.isNaN(n) && n >= 0) return n;
        }
        return undefined;
      };

      const validDomains = new Set([
        'member',
        'contribution',
        'expense',
        'asset',
        'pastoral_care',
        'event',
        'general_document',
      ]);

      const detectedDomain = validDomains.has(parsed.detectedDomain)
        ? parsed.detectedDomain
        : (domainHint && domainHint !== 'auto' && validDomains.has(domainHint) ? domainHint : 'general_document');

      const memberRaw = parsed.member || {};
      const contribRaw = parsed.contribution || {};
      const expenseRaw = parsed.expense || {};
      const assetRaw = parsed.asset || {};
      const pastoralRaw = parsed.pastoralCare || {};
      const eventRaw = parsed.event || {};
      const generalRaw = parsed.generalDocument || {};

      const normalizedResult = {
        detectedDomain,
        documentCategory: cleanStr(parsed.documentCategory) || 'Document numérisé',
        documentTitle: cleanStr(parsed.documentTitle) || cleanStr(generalRaw.title) || 'Document scanné',
        confidence: ['haute', 'moyenne', 'faible'].includes(parsed.confidence) ? parsed.confidence : 'moyenne',
        summary: cleanStr(parsed.summary) || 'Document analysé avec succès.',
        member: {
          firstName: cleanStr(memberRaw.firstName),
          lastName: cleanStr(memberRaw.lastName)?.toUpperCase(),
          gender: memberRaw.gender === 'M' || memberRaw.gender === 'F' ? memberRaw.gender : undefined,
          birthDate: normalizeDateToIso(cleanStr(memberRaw.birthDate)),
          birthPlace: cleanStr(memberRaw.birthPlace),
          nationality: cleanStr(memberRaw.nationality),
          phone: cleanStr(memberRaw.phone),
          email: cleanStr(memberRaw.email),
          address: cleanStr(memberRaw.address),
          city: cleanStr(memberRaw.city),
          profession: cleanStr(memberRaw.profession),
          maritalStatus: cleanStr(memberRaw.maritalStatus),
          idDocumentType: ['CNI', 'Permis de conduire', 'Passeport', 'Carte CMU', 'Autre'].includes(memberRaw.idDocumentType)
            ? memberRaw.idDocumentType
            : undefined,
          idDocumentTypeOther: cleanStr(memberRaw.idDocumentTypeOther),
          idDocumentNumber: cleanStr(memberRaw.idDocumentNumber),
          isBaptized: typeof memberRaw.isBaptized === 'boolean' ? memberRaw.isBaptized : undefined,
          baptismDate: normalizeDateToIso(cleanStr(memberRaw.baptismDate)),
          baptismLocation: cleanStr(memberRaw.baptismLocation),
          baptismOfficiant: cleanStr(memberRaw.baptismOfficiant),
          originChurchName: cleanStr(memberRaw.originChurchName),
          originCity: cleanStr(memberRaw.originCity),
          pastoralNotes: cleanStr(memberRaw.pastoralNotes),
        },
        contribution: {
          donorName: cleanStr(contribRaw.donorName),
          amount: cleanNum(contribRaw.amount),
          currency: cleanStr(contribRaw.currency),
          type: cleanStr(contribRaw.type),
          paymentMethod: cleanStr(contribRaw.paymentMethod),
          transactionRef: cleanStr(contribRaw.transactionRef),
          date: normalizeDateToIso(cleanStr(contribRaw.date)),
          serviceOrCulte: cleanStr(contribRaw.serviceOrCulte),
          notes: cleanStr(contribRaw.notes),
        },
        expense: {
          title: cleanStr(expenseRaw.title),
          category: cleanStr(expenseRaw.category),
          amount: cleanNum(expenseRaw.amount),
          currency: cleanStr(expenseRaw.currency),
          date: normalizeDateToIso(cleanStr(expenseRaw.date)),
          paymentMethod: cleanStr(expenseRaw.paymentMethod),
          beneficiary: cleanStr(expenseRaw.beneficiary),
          receiptRef: cleanStr(expenseRaw.receiptRef),
          serviceOrOccasion: cleanStr(expenseRaw.serviceOrOccasion),
          notes: cleanStr(expenseRaw.notes),
        },
        asset: {
          name: cleanStr(assetRaw.name),
          category: cleanStr(assetRaw.category),
          quantity: cleanNum(assetRaw.quantity),
          acquisitionDate: normalizeDateToIso(cleanStr(assetRaw.acquisitionDate)),
          acquisitionMode: ['achat_fonds', 'don_volontaire', 'don_mixte'].includes(assetRaw.acquisitionMode)
            ? assetRaw.acquisitionMode
            : undefined,
          unitValue: cleanNum(assetRaw.unitValue),
          currency: cleanStr(assetRaw.currency),
          donorName: cleanStr(assetRaw.donorName),
          supplierOrOrigin: cleanStr(assetRaw.supplierOrOrigin),
          invoiceOrReceiptRef: cleanStr(assetRaw.invoiceOrReceiptRef),
          brandModel: cleanStr(assetRaw.brandModel),
          serialNumber: cleanStr(assetRaw.serialNumber),
          location: cleanStr(assetRaw.location),
          notes: cleanStr(assetRaw.notes),
        },
        pastoralCare: {
          memberName: cleanStr(pastoralRaw.memberName),
          date: normalizeDateToIso(cleanStr(pastoralRaw.date)),
          counselorName: cleanStr(pastoralRaw.counselorName),
          sessionType: cleanStr(pastoralRaw.sessionType),
          spiritualIssues: cleanStr(pastoralRaw.spiritualIssues),
          interviewNotes: cleanStr(pastoralRaw.interviewNotes),
          scripturesGiven: cleanStr(pastoralRaw.scripturesGiven),
          followUpRecommendations: cleanStr(pastoralRaw.followUpRecommendations),
        },
        event: {
          title: cleanStr(eventRaw.title),
          category: cleanStr(eventRaw.category),
          date: normalizeDateToIso(cleanStr(eventRaw.date)),
          startTime: cleanStr(eventRaw.startTime),
          endTime: cleanStr(eventRaw.endTime),
          location: cleanStr(eventRaw.location),
          preacherOrHost: cleanStr(eventRaw.preacherOrHost),
          theme: cleanStr(eventRaw.theme),
          biblePassage: cleanStr(eventRaw.biblePassage),
          description: cleanStr(eventRaw.description),
        },
        generalDocument: {
          title: cleanStr(generalRaw.title),
          documentType: cleanStr(generalRaw.documentType),
          referenceNumber: cleanStr(generalRaw.referenceNumber),
          date: normalizeDateToIso(cleanStr(generalRaw.date)),
          authorOrIssuer: cleanStr(generalRaw.authorOrIssuer),
          recipientOrSubject: cleanStr(generalRaw.recipientOrSubject),
          keyDetails: cleanStr(generalRaw.keyDetails),
        },
      };

      return res.json({
        success: true,
        data: normalizedResult,
        message: 'Document analysé et classé automatiquement.',
      });
    } catch (error: any) {
      console.error('Error in /api/documents/scan:', error);
      const rawMessage = String(error?.message || '');
      const status =
        rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('PERMISSION_DENIED') || error?.status === 403
          ? 403
          : error?.status === 429
          ? 429
          : 500;
      const friendlyError =
        status === 403
          ? "Clé d'analyse documentaire non autorisée ou invalide côté serveur (vérifiez Paramètres > Secrets)."
          : status === 429
          ? "Service momentanément sollicité. Veuillez réessayer dans quelques secondes."
          : rawMessage || "Erreur lors de l'analyse automatique du document.";
      return res.status(status).json({
        success: false,
        error: friendlyError,
      });
    }
  });

  // Enforce un-overwritable non-caching for root HTML, Service Worker scripts, manifest, and version metadata
  app.use((req: Request, res: Response, next) => {
    const reqPath = req.path || '';
    const isCriticalNoStore =
      reqPath === '/' ||
      reqPath === '' ||
      reqPath === '/sw.js' ||
      reqPath === '/dev-sw.js' ||
      reqPath === '/sw-custom.js' ||
      reqPath === '/registerSW.js' ||
      reqPath === '/manifest.webmanifest' ||
      reqPath === '/version.json' ||
      reqPath === '/index.html' ||
      /^\/workbox-.*\.js$/.test(reqPath);

    if (isCriticalNoStore) {
      const noStoreValue = 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0';
      const origSetHeader = res.setHeader.bind(res);
      res.setHeader = ((name: string, value: any) => {
        const lower = String(name).toLowerCase();
        if (lower === 'cache-control') {
          return origSetHeader(name, noStoreValue);
        }
        if (lower === 'etag') {
          return res;
        }
        return origSetHeader(name, value);
      }) as any;
      origSetHeader('Cache-Control', noStoreValue);
      origSetHeader('Surrogate-Control', 'no-store');
      origSetHeader('Pragma', 'no-cache');
      origSetHeader('Expires', '0');
    }
    next();
  });

  const serveUnifiedServiceWorker = (res: Response, swFilePath: string): boolean => {
    if (!fs.existsSync(swFilePath)) return false;
    try {
      const raw = fs.readFileSync(swFilePath, 'utf-8');
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Service-Worker-Allowed', '/');
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');
      res.setHeader('Surrogate-Control', 'no-store');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      res.send(`${raw}\n// ges-sw-boot: ${SERVER_BOOT_ID}\n`);
      return true;
    } catch {
      return false;
    }
  };

  // Always serve executable JS for legacy /registerSW.js requests (never HTML fallback)
  app.get('/registerSW.js', (_req: Request, res: Response) => {
    res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');
    if (!isProd) {
      res.send(
        `if ('serviceWorker' in navigator) {\n  navigator.serviceWorker.getRegistrations().then(function (regs) {\n    regs.forEach(function (r) { r.unregister().catch(function () {}); });\n  }).catch(function () {});\n}\n// ges-sw-dev-cleanup: ${SERVER_BOOT_ID}\n`
      );
      return;
    }
    res.send(
      `if ('serviceWorker' in navigator) {\n  window.addEventListener('load', function () {\n    navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).then(function (r) { r.update().catch(function () {}); }).catch(function () {});\n  });\n}\n// ges-sw-boot: ${SERVER_BOOT_ID}\n`
    );
  });

  // Unified SW & Workbox serving: in dev mode serve a lightweight self-unregistering cleanup worker; in prod serve dist/sw.js
  app.get(['/sw.js', '/dev-sw.js'], (_req: Request, res: Response, next) => {
    if (!isProd) {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Service-Worker-Allowed', '/');
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');
      res.send(
        `self.addEventListener('install', function () { self.skipWaiting(); });\nself.addEventListener('activate', function (event) {\n  event.waitUntil((async function () {\n    try {\n      var names = await caches.keys();\n      await Promise.all(names.map(function (n) { return caches.delete(n); }));\n    } catch (e) {}\n    try {\n      await self.registration.unregister();\n    } catch (e) {}\n  })());\n});\n// ges-sw-dev-cleanup: ${SERVER_BOOT_ID}\n`
      );
      return;
    }
    const primarySw = path.join(distPath, 'sw.js');
    if (serveUnifiedServiceWorker(res, primarySw)) {
      return;
    }
    next();
  });

  app.get(/^\/workbox-.*\.js$/, (req: Request, res: Response, next) => {
    if (!isProd) {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');
      return res.send(`// noop workbox stub in dev\n`);
    }
    const targetDir = distPath;
    const requestedFile = path.basename(req.path);
    const exactPath = path.join(targetDir, requestedFile);
    if (fs.existsSync(exactPath)) {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      return res.sendFile(exactPath);
    }
    // Fallback for older installed SW scripts looking for a previous workbox chunk hash
    try {
      if (fs.existsSync(targetDir)) {
        const files = fs.readdirSync(targetDir);
        const wbFile = files.find((f) => f.startsWith('workbox-') && f.endsWith('.js'));
        if (wbFile) {
          res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
          return res.sendFile(path.join(targetDir, wbFile));
        }
      }
    } catch {
      // fall through
    }
    next();
  });

  // Setup Vite development server middleware OR static file serving
  if (!isProd) {
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    if (hmrDisabled) {
      app.get('/@vite/client', (_req: Request, res: Response) => {
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.send(`
export class ErrorOverlay {}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    decline() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url) { return url; }
export function updateStyle(id, css) {
  let style = document.querySelector(\`style[data-vite-dev-id="\${id}"]\`);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('data-vite-dev-id', id);
    document.head.appendChild(style);
  }
  style.textContent = css;
}
export function removeStyle(id) {
  const style = document.querySelector(\`style[data-vite-dev-id="\${id}"]\`);
  if (style) style.remove();
}
`);
      });
    }

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrDisabled ? false : { server: httpServer },
        ...(hmrDisabled ? { ws: false as const } : {}),
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(
      express.static(distPath, {
        etag: false,
        setHeaders: (res, filePath) => {
          const base = path.basename(filePath);
          if (
            base === 'index.html' ||
            base === 'sw.js' ||
            base === 'sw-custom.js' ||
            base === 'registerSW.js' ||
            base === 'manifest.webmanifest' ||
            base === 'version.json' ||
            base.startsWith('workbox-')
          ) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');
            res.setHeader('Surrogate-Control', 'no-store');
            res.setHeader('Pragma', 'no-cache');
            res.setHeader('Expires', '0');
          }
        },
      })
    );
    app.get('*', (req: Request, res: Response) => {
      const reqPath = req.path || '';
      if (
        reqPath.startsWith('/assets/') ||
        /\.(?:js|mjs|css|map|png|jpg|jpeg|svg|gif|webp|ico|woff|woff2|json|webmanifest)$/i.test(reqPath)
      ) {
        return res.status(404).end();
      }
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');
      res.setHeader('Surrogate-Control', 'no-store');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`[GES-E-PRO] Server running on http://0.0.0.0:${PORT} (env: ${isProd ? 'production' : 'development'})`);
  });
}

startServer().catch((err) => {
  console.error('[GES-E-PRO] Failed to start server:', err);
  process.exit(1);
});
