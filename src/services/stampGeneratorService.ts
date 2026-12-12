import { ChurchConfig, UserRole } from '../types';

export interface RoleStampDefaults {
  mention: string;
  subTitle: string;
  colorHex: string;
  shape: 'round' | 'rect';
}

export const ROLE_STAMP_DEFAULTS: Record<UserRole, RoleStampDefaults> = {
  tresorier: {
    mention: 'TRÉSORERIE GÉNÉRALE',
    subTitle: 'SERVICE FINANCIER',
    colorHex: '#1e3a8a', // Bleu encre officiel
    shape: 'round',
  },
  secretariat: {
    mention: 'SECRÉTARIAT GÉNÉRAL',
    subTitle: 'ADMINISTRATION & REGISTRES',
    colorHex: '#1d4ed8', // Bleu royal
    shape: 'round',
  },
  protocole: {
    mention: 'SERVICE PROTOCOLE',
    subTitle: 'ACCUEIL & EFFECTIFS',
    colorHex: '#92400e', // Bronze ambré
    shape: 'round',
  },
  communication: {
    mention: 'COMMUNICATION & SUIVI',
    subTitle: 'RELATIONS FIDÈLES',
    colorHex: '#0e7490', // Cyan profond
    shape: 'round',
  },
  gestionnaire_biens: {
    mention: 'GESTION DES BIENS',
    subTitle: 'PATRIMOINE & LOGISTIQUE',
    colorHex: '#9a3412', // Terre cuite officiel
    shape: 'rect',
  },
  pasteur: {
    mention: 'DIRECTION PASTORALE',
    subTitle: 'PASTEUR PRINCIPAL',
    colorHex: '#7f1d1d', // Bordeaux officiel
    shape: 'round',
  },
  pasteur_region: {
    mention: 'SUPERVISION RÉGIONALE',
    subTitle: 'DISTRICT & ANTENNES',
    colorHex: '#581c87', // Pourpre épiscopal
    shape: 'round',
  },
  pasteur_annexe: {
    mention: 'PASTEUR ÉGLISE ANNEXE',
    subTitle: 'DIRECTION ANNEXE',
    colorHex: '#4338ca', // Indigo officiel
    shape: 'round',
  },
  missionnaire: {
    mention: 'CORPS MISSIONNAIRE',
    subTitle: 'MISSION & ÉVANGÉLISATION',
    colorHex: '#0f766e', // Vert sarcelle officiel
    shape: 'round',
  },
  fondateur: {
    mention: 'PASTEUR FONDATEUR',
    subTitle: 'CABINET DE LA VISION',
    colorHex: '#854d0e', // Or sombre
    shape: 'round',
  },
};

export interface GenerateStampOptions {
  role: UserRole;
  config?: Partial<ChurchConfig>;
  customMention?: string;
  subTitle?: string;
  collaboratorName?: string;
  shape?: 'round' | 'rect';
  colorHex?: string;
}

const stampCache = new Map<string, string>();

function extractCityLabel(address?: string): string {
  if (!address) return 'SIÈGE CENTRAL';
  const parts = address
    .split(/[,|-]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  const candidate = parts.length > 0 ? parts[parts.length - 1] : address.trim();
  const clean = candidate.toUpperCase();
  return clean.length > 26 ? `${clean.slice(0, 24)}…` : clean;
}

function drawArcText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  radius: number,
  centerAngle: number,
  inward: boolean,
  maxSpanRad: number,
  letterPad = 1.8
) {
  const chars = Array.from(text);
  if (chars.length === 0) return;

  let totalWidth = 0;
  const widths = chars.map((ch) => {
    const w = ctx.measureText(ch).width;
    totalWidth += w;
    return w;
  });

  const totalWithPad = totalWidth + letterPad * Math.max(0, chars.length - 1);
  let totalAngle = totalWithPad / radius;
  const scaleFactor = totalAngle > maxSpanRad ? maxSpanRad / totalAngle : 1;
  totalAngle = Math.min(totalAngle, maxSpanRad);

  let currentAngle = inward
    ? centerAngle + totalAngle / 2
    : centerAngle - totalAngle / 2;

  for (let i = 0; i < chars.length; i++) {
    const charArc = ((widths[i] + letterPad) * scaleFactor) / radius;
    const midAngle = inward ? currentAngle - charArc / 2 : currentAngle + charArc / 2;

    ctx.save();
    ctx.translate(cx + Math.cos(midAngle) * radius, cy + Math.sin(midAngle) * radius);
    ctx.rotate(midAngle + (inward ? -Math.PI / 2 : Math.PI / 2));
    if (scaleFactor < 0.92) {
      ctx.scale(Math.max(0.72, scaleFactor), 1);
    }
    ctx.fillText(chars[i], 0, 0);
    ctx.restore();

    currentAngle = inward ? currentAngle - charArc : currentAngle + charArc;
  }
}

function renderRoundStamp(
  churchTop: string,
  bottomArc: string,
  mention: string,
  subTitle: string,
  collaboratorName: string | undefined,
  acronym: string,
  colorHex: string
): string {
  const size = 360;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);
  ctx.strokeStyle = colorHex;
  ctx.fillStyle = colorHex;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Outer rings (crisp double ring)
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, 166, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 157, 0, Math.PI * 2);
  ctx.stroke();

  // Inner circle
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 108, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, 102, 0, Math.PI * 2);
  ctx.stroke();

  // Adaptive font size so the FULL church name fits cleanly along the upper rim without truncation
  const topLen = churchTop.length;
  const topFontSize = topLen <= 22 ? 17 : topLen <= 32 ? 14.5 : topLen <= 44 ? 12.5 : 10.5;
  const topPad = topLen > 32 ? 1.0 : 1.8;
  ctx.font = `bold ${topFontSize}px "Inter", "Segoe UI", Arial, sans-serif`;
  drawArcText(ctx, churchTop, cx, cy, 132, -Math.PI / 2, false, Math.PI * 1.18, topPad);

  const bottomLen = bottomArc.length;
  const bottomFontSize = bottomLen <= 24 ? 14 : 11.5;
  ctx.font = `bold ${bottomFontSize}px "Inter", "Segoe UI", Arial, sans-serif`;
  drawArcText(ctx, bottomArc, cx, cy, 133, Math.PI / 2, true, Math.PI * 0.64, 1.3);

  // Decorative stars positioned in the clean gap between top and bottom arcs (+23° and +157°)
  ctx.font = 'bold 16px Arial, sans-serif';
  const leftStarAngle = Math.PI - 0.128 * Math.PI;
  const rightStarAngle = 0.128 * Math.PI;
  ctx.fillText('★', cx + Math.cos(leftStarAngle) * 132, cy + Math.sin(leftStarAngle) * 132);
  ctx.fillText('★', cx + Math.cos(rightStarAngle) * 132, cy + Math.sin(rightStarAngle) * 132);

  // Center banner lines
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 94, cy - 30);
  ctx.lineTo(cx + 94, cy - 30);
  ctx.moveTo(cx - 94, cy + 30);
  ctx.lineTo(cx + 94, cy + 30);
  ctx.stroke();

  // Upper subtitle inside inner ring
  ctx.font = 'bold 12px "Inter", "Segoe UI", Arial, sans-serif';
  const safeAcronym = (acronym || 'OFFICIEL').toUpperCase().slice(0, 14);
  ctx.fillText(safeAcronym, cx, cy - 66);

  ctx.font = '700 11px "Inter", "Segoe UI", Arial, sans-serif';
  ctx.fillText(subTitle.toUpperCase().slice(0, 24), cx, cy - 46);

  // Central prominent role mention (wrapped cleanly across 1 or 2 lines if long)
  const mentionUpper = mention.toUpperCase().trim();
  const words = mentionUpper.split(/\s+/);
  if (mentionUpper.length > 17 && words.length >= 2) {
    const mid = Math.ceil(words.length / 2);
    const line1 = words.slice(0, mid).join(' ');
    const line2 = words.slice(mid).join(' ');
    ctx.font = '900 16px "Inter", "Segoe UI", Arial, sans-serif';
    ctx.fillText(line1, cx, cy - 10, 178);
    ctx.fillText(line2, cx, cy + 12, 178);
  } else {
    ctx.font = '900 17px "Inter", "Segoe UI", Arial, sans-serif';
    ctx.fillText(mentionUpper, cx, cy + 1, 180);
  }

  // Lower mention inside inner ring (collaborator name or CACHET OFFICIEL)
  if (collaboratorName && collaboratorName.trim()) {
    ctx.font = 'bold 12px "Inter", "Segoe UI", Arial, sans-serif';
    ctx.fillText(collaboratorName.trim().toUpperCase().slice(0, 24), cx, cy + 50, 146);
    ctx.font = '700 10px "Inter", "Segoe UI", Arial, sans-serif';
    ctx.fillText('VISA NUMÉRIQUE', cx, cy + 70);
  } else {
    ctx.font = 'bold 12px "Inter", "Segoe UI", Arial, sans-serif';
    ctx.fillText('CACHET OFFICIEL', cx, cy + 54);
    ctx.font = '700 10px "Inter", "Segoe UI", Arial, sans-serif';
    ctx.fillText('APPROUVÉ', cx, cy + 72);
  }

  // Subtle translucent ink watermark frame
  ctx.globalAlpha = 0.08;
  ctx.fillRect(0, 0, size, size);
  ctx.globalAlpha = 1;

  // Keep transparent background by clearing subtle fill
  const imgData = ctx.getImageData(0, 0, size, size);
  const px = imgData.data;
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] <= 25) {
      px[i + 3] = 0;
    }
  }
  ctx.putImageData(imgData, 0, 0);

  return canvas.toDataURL('image/png');
}

function renderRectStamp(
  churchTop: string,
  bottomLine: string,
  mention: string,
  subTitle: string,
  collaboratorName: string | undefined,
  acronym: string,
  colorHex: string
): string {
  const width = 440;
  const height = 220;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.clearRect(0, 0, width, height);
  ctx.strokeStyle = colorHex;
  ctx.fillStyle = colorHex;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const drawRoundRect = (x: number, y: number, w: number, h: number, r: number, lw: number) => {
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.stroke();
  };

  drawRoundRect(8, 8, width - 16, height - 16, 14, 5);
  drawRoundRect(16, 16, width - 32, height - 32, 10, 2);

  // Full Church Name in header (never sliced; auto-scaled with maxWidth)
  const rectHeaderFont = churchTop.length > 36 ? 12 : 13.5;
  ctx.font = `bold ${rectHeaderFont}px "Inter", "Segoe UI", Arial, sans-serif`;
  ctx.fillText(churchTop, width / 2, 37, width - 48);

  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(28, 56);
  ctx.lineTo(width - 28, 56);
  ctx.stroke();

  // Main role mention
  ctx.font = '900 22px "Inter", "Segoe UI", Arial, sans-serif';
  ctx.fillText(mention.toUpperCase(), width / 2, 92, width - 48);

  // Subtitle + Acronym
  ctx.font = 'bold 11.5px "Inter", "Segoe UI", Arial, sans-serif';
  const subBanner = acronym ? `★  ${acronym.toUpperCase()} • ${subTitle.toUpperCase()}  ★` : `★  ${subTitle.toUpperCase()}  ★`;
  ctx.fillText(subBanner, width / 2, 126, width - 48);

  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(28, 150);
  ctx.lineTo(width - 28, 150);
  ctx.stroke();

  // Bottom collaborator / city
  ctx.font = 'bold 12px "Inter", "Segoe UI", Arial, sans-serif';
  const footerText = collaboratorName && collaboratorName.trim()
    ? `${collaboratorName.trim().toUpperCase()} • ${bottomLine}`
    : bottomLine;
  ctx.fillText(footerText, width / 2, 176, width - 48);

  return canvas.toDataURL('image/png');
}

export function generateStandardRoleStamp(options: GenerateStampOptions): string {
  const defaults = ROLE_STAMP_DEFAULTS[options.role] || ROLE_STAMP_DEFAULTS.secretariat;
  const churchName = (options.config?.churchName || 'ASSEMBLÉE CHRÉTIENNE').toUpperCase().trim();
  const acronym = (options.config?.acronym || 'GES-PRO').toUpperCase().trim();
  const city = extractCityLabel(options.config?.address);
  const mention = (options.customMention || defaults.mention).toUpperCase().trim();
  const subTitle = (options.subTitle || defaults.subTitle).toUpperCase().trim();
  const shape = options.shape || defaults.shape;
  const colorHex = options.colorHex || defaults.colorHex;
  const collabName = options.collaboratorName?.trim();

  const cacheKey = [
    'v2',
    options.role,
    churchName,
    acronym,
    city,
    mention,
    subTitle,
    shape,
    colorHex,
    collabName || '',
  ].join('|');

  const cached = stampCache.get(cacheKey);
  if (cached) return cached;

  if (typeof document === 'undefined') return '';

  // Always keep the FULL church name on the stamp without ellipsis truncation
  const churchTop = churchName;
  const bottomArc = options.config?.legalRegistrationNumber
    ? `${city} • ${options.config.legalRegistrationNumber.split(' ')[0]}`
    : `${city} • OFFICIEL`;

  const result =
    shape === 'rect'
      ? renderRectStamp(churchTop, bottomArc, mention, subTitle, collabName, acronym, colorHex)
      : renderRoundStamp(churchTop, bottomArc, mention, subTitle, collabName, acronym, colorHex);

  if (result) {
    stampCache.set(cacheKey, result);
  }
  return result;
}
