import {
  ChurchConfig,
  Department,
  Member,
  WhatsAppAudienceScope,
  WhatsAppGroupRecord,
} from '../types';

export const DEFAULT_DEPARTMENTS: Department[] = [
  'Pastorale',
  'Intercession & Délivrance',
  'Louange & Adoration',
  'Protocole & Accueil',
  'Médias & Communication',
  'École du Dimanche (Enfants)',
  'Jeunesse (Impact)',
  'Département des Femmes',
  'Département des Hommes',
  'Action Sociale & Diaconat',
];

export const normalizeWhatsAppPhone = (rawPhone?: string): string => {
  if (!rawPhone) return '';
  let digits = String(rawPhone).replace(/\D/g, '');
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }
  return digits;
};

export interface WhatsAppUrlValidation {
  valid: boolean;
  normalizedUrl: string;
  error?: string;
}

export const validateWhatsAppInviteUrl = (rawUrl?: string): WhatsAppUrlValidation => {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) {
    return { valid: true, normalizedUrl: '' };
  }

  let candidate = trimmed;
  if (!/^https?:\/\//i.test(candidate)) {
    if (/^(chat\.whatsapp\.com|wa\.me|api\.whatsapp\.com)\//i.test(candidate)) {
      candidate = `https://${candidate}`;
    } else {
      return {
        valid: false,
        normalizedUrl: '',
        error: 'Le lien doit commencer par https://chat.whatsapp.com/... ou https://wa.me/...',
      };
    }
  }

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return {
        valid: false,
        normalizedUrl: '',
        error: 'Protocole de lien non autorisé.',
      };
    }
    const host = parsed.hostname.toLowerCase();
    const allowedHosts = ['chat.whatsapp.com', 'wa.me', 'api.whatsapp.com', 'www.whatsapp.com'];
    if (!allowedHosts.includes(host)) {
      return {
        valid: false,
        normalizedUrl: '',
        error: 'Veuillez saisir un lien officiel WhatsApp (chat.whatsapp.com/... ou wa.me/...).',
      };
    }
    parsed.protocol = 'https:';
    return { valid: true, normalizedUrl: parsed.toString() };
  } catch {
    return {
      valid: false,
      normalizedUrl: '',
      error: 'Format de lien WhatsApp invalide.',
    };
  }
};

export const getAvailableDepartments = (members: Member[], config: ChurchConfig): string[] => {
  const set = new Set<string>(DEFAULT_DEPARTMENTS);
  for (const d of config.customDepartments || []) {
    if (d && d.trim()) set.add(d.trim());
  }
  for (const m of members) {
    if (m.department && m.department.trim()) set.add(m.department.trim());
  }
  return Array.from(set);
};

export const getMembersForAudience = (
  allMembers: Member[],
  scope: WhatsAppAudienceScope,
  department?: string,
  customMemberIds: string[] = [],
  excludedMemberIds: string[] = []
): Member[] => {
  const excludedSet = new Set(excludedMemberIds);
  const customSet = new Set(customMemberIds);

  let base: Member[] = [];
  if (scope === 'department') {
    const targetDept = (department || '').trim().toLowerCase();
    base = allMembers.filter(
      (m) => (m.department || '').trim().toLowerCase() === targetDept
    );
  } else if (scope === 'active_members') {
    base = allMembers.filter((m) => m.status === 'actif' || m.status === 'ancien');
  } else if (scope === 'all_members') {
    base = [...allMembers];
  } else {
    base = allMembers.filter((m) => customSet.has(m.id));
  }

  const byId = new Map<string, Member>();
  for (const m of base) {
    if (!excludedSet.has(m.id)) {
      byId.set(m.id, m);
    }
  }
  if (scope !== 'custom_selection' && customSet.size > 0) {
    for (const m of allMembers) {
      if (customSet.has(m.id) && !excludedSet.has(m.id)) {
        byId.set(m.id, m);
      }
    }
  }
  return Array.from(byId.values());
};

export const getEffectiveGroupMembers = (
  group: WhatsAppGroupRecord,
  allMembers: Member[]
): Member[] => {
  if (group.autoSyncAudience) {
    return getMembersForAudience(
      allMembers,
      group.audienceScope,
      group.department,
      group.memberIds || [],
      group.excludedMemberIds || []
    );
  }
  const allowed = new Set(group.memberIds || []);
  const excluded = new Set(group.excludedMemberIds || []);
  return allMembers.filter((m) => allowed.has(m.id) && !excluded.has(m.id));
};

export const getWhatsAppScopeLabel = (
  scope: WhatsAppAudienceScope,
  department?: string
): string => {
  switch (scope) {
    case 'department':
      return department ? `Département : ${department}` : 'Département';
    case 'active_members':
      return 'Membres Actifs';
    case 'all_members':
      return 'Tous les Membres';
    case 'custom_selection':
      return 'Sélection Personnalisée';
  }
};

export const buildWhatsAppDirectUrl = (text: string, rawPhone?: string): string => {
  const digits = normalizeWhatsAppPhone(rawPhone);
  const encoded = encodeURIComponent(text || '');
  return digits ? `https://wa.me/${digits}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
};

export const renderPersonalizedWhatsAppMessage = (
  template: string,
  member: Member,
  config: ChurchConfig,
  group?: WhatsAppGroupRecord | null
): string => {
  const fullName = `${member.firstName || ''} ${member.lastName || ''}`.trim();
  const groupLink = group?.inviteLink || '';
  return String(template || '')
    .replace(/\{prenom\}/gi, member.firstName || '')
    .replace(/\{nom\}/gi, member.lastName || '')
    .replace(/\{nom_complet\}/gi, fullName)
    .replace(/\{departement\}/gi, member.department || '')
    .replace(/\{eglise\}/gi, config.churchName || config.acronym || 'notre Église')
    .replace(/\{groupe\}/gi, group?.name || '')
    .replace(/\{lien_groupe\}/gi, groupLink)
    .trim();
};

export const downloadVCardContacts = (groupName: string, members: Member[]): number => {
  const withPhones = members.filter((m) => normalizeWhatsAppPhone(m.phone).length >= 6);
  if (withPhones.length === 0) return 0;

  const cleanTag = (groupName || 'GES-E-PRO')
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .slice(0, 28);

  const vcfBlocks = withPhones.map((m) => {
    const first = (m.firstName || '').trim();
    const last = (m.lastName || '').trim();
    const fn = `${first} ${last} (${cleanTag})`.trim();
    const phone = (m.phone || '').trim();
    const dept = (m.department || '').trim();
    return [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `N:${last};${first};;;`,
      `FN:${fn}`,
      `TEL;TYPE=CELL:${phone}`,
      dept ? `ORG:${dept}` : '',
      m.email ? `EMAIL:${m.email}` : '',
      'END:VCARD',
    ]
      .filter(Boolean)
      .join('\r\n');
  });

  const blob = new Blob([vcfBlocks.join('\r\n')], { type: 'text/vcard;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const slug = (groupName || 'contacts-whatsapp')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  a.href = url;
  a.download = `${slug || 'contacts-whatsapp'}.vcf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return withPhones.length;
};
