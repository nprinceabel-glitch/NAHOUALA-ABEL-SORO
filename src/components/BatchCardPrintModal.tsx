import React, { useState, useEffect, useMemo, useRef } from 'react';
import QRCode from 'qrcode';
import html2canvas from 'html2canvas';
import {
  X,
  Printer,
  CreditCard,
  Droplets,
  Wine,
  CheckSquare,
  Square,
  Search,
  Users,
  Layers,
  CheckCircle2,
  Cross,
  Download,
  ChevronUp,
  ChevronDown,
  FileText,
  Receipt,
  Edit3,
  UserCheck,
  Sparkles,
  FileCode,
  Loader2,
} from 'lucide-react';
import { Member, ChurchConfig, Contribution } from '../types';
import { StorageService } from '../services/storage';
import { SignatureService } from '../services/signatureService';
import { formatDate, formatCurrency } from '../lib/formatters';

export type BatchDocumentType =
  | 'member_card'
  | 'baptism_simple'
  | 'baptism_communion'
  | 'attestation_membre'
  | 'attestation_bapteme'
  | 'attestation_dime'
  | 'attestation_autre';

export type BatchThemeKey =
  | 'gold'
  | 'royal_blue'
  | 'crimson'
  | 'emerald'
  | 'pure_white'
  | 'deep_black';

export type BatchPrintFace = 'front' | 'back' | 'both';
export type BatchLayoutDensity = 'auto' | '1' | '2' | '4' | '8';

interface BatchCardPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: ChurchConfig;
  members: Member[];
  contributions?: Contribution[];
  initialSelectedMemberIds?: string[];
  initialDocType?: BatchDocumentType;
}

interface HexTheme {
  name: string;
  cardBackground: string;
  cardText: string;
  mutedText: string;
  accentHex: string;
  borderHex: string;
  badgeBg: string;
  badgeText: string;
  subBoxBg: string;
  isLight: boolean;
}

const HEX_THEMES: Record<BatchThemeKey, HexTheme> = {
  gold: {
    name: 'Or Impérial Ecclésial',
    cardBackground: 'linear-gradient(135deg, #0f172a 0%, #3b2507 55%, #0f172a 100%)',
    cardText: '#ffffff',
    mutedText: '#cbd5e1',
    accentHex: '#fbbf24',
    borderHex: '#d97706',
    badgeBg: 'rgba(245, 158, 11, 0.18)',
    badgeText: '#fcd34d',
    subBoxBg: 'rgba(2, 6, 23, 0.55)',
    isLight: false,
  },
  royal_blue: {
    name: 'Bleu Majesté Céleste',
    cardBackground: 'linear-gradient(135deg, #0f172a 0%, #172554 55%, #020617 100%)',
    cardText: '#ffffff',
    mutedText: '#cbd5e1',
    accentHex: '#60a5fa',
    borderHex: '#2563eb',
    badgeBg: 'rgba(59, 130, 246, 0.18)',
    badgeText: '#93c5fd',
    subBoxBg: 'rgba(2, 6, 23, 0.55)',
    isLight: false,
  },
  crimson: {
    name: 'Pourpre Royale & Alliance',
    cardBackground: 'linear-gradient(135deg, #0f172a 0%, #4c0519 55%, #020617 100%)',
    cardText: '#ffffff',
    mutedText: '#cbd5e1',
    accentHex: '#fb7185',
    borderHex: '#e11d48',
    badgeBg: 'rgba(225, 29, 72, 0.2)',
    badgeText: '#fda4af',
    subBoxBg: 'rgba(2, 6, 23, 0.55)',
    isLight: false,
  },
  emerald: {
    name: 'Vert Espérance & Sanctuaire',
    cardBackground: 'linear-gradient(135deg, #0f172a 0%, #064e3b 55%, #020617 100%)',
    cardText: '#ffffff',
    mutedText: '#cbd5e1',
    accentHex: '#34d399',
    borderHex: '#059669',
    badgeBg: 'rgba(16, 185, 129, 0.18)',
    badgeText: '#6ee7b7',
    subBoxBg: 'rgba(2, 6, 23, 0.55)',
    isLight: false,
  },
  pure_white: {
    name: 'Blanc Épuré & Dorures (Officiel)',
    cardBackground: 'linear-gradient(135deg, #ffffff 0%, #f8fafc 60%, #fffbeb 100%)',
    cardText: '#0f172a',
    mutedText: '#475569',
    accentHex: '#b45309',
    borderHex: '#d97706',
    badgeBg: '#fef3c7',
    badgeText: '#92400e',
    subBoxBg: '#f8fafc',
    isLight: true,
  },
  deep_black: {
    name: 'Noir Ébène & Or Minimaliste',
    cardBackground: '#020617',
    cardText: '#ffffff',
    mutedText: '#cbd5e1',
    accentHex: '#f59e0b',
    borderHex: '#d97706',
    badgeBg: 'rgba(245, 158, 11, 0.15)',
    badgeText: '#fcd34d',
    subBoxBg: 'rgba(15, 23, 42, 0.75)',
    isLight: false,
  },
};

const COMMUNION_MONTHS = [
  'JANVIER',
  'FÉVRIER',
  'MARS',
  'AVRIL',
  'MAI',
  'JUIN',
  'JUILLET',
  'AOÛT',
  'SEPTEMBRE',
  'OCTOBRE',
  'NOVEMBRE',
  'DÉCEMBRE',
];

const DOC_TYPE_OPTIONS: {
  id: BatchDocumentType;
  label: string;
  shortLabel: string;
  category: 'card' | 'attestation';
  icon: React.ReactNode;
}[] = [
  {
    id: 'member_card',
    label: 'Carte de Membre Officielle (CR80)',
    shortLabel: 'Carte de Membre',
    category: 'card',
    icon: <CreditCard className="w-3.5 h-3.5" />,
  },
  {
    id: 'baptism_simple',
    label: 'Carte / Certificat de Baptême',
    shortLabel: 'Carte Baptême',
    category: 'card',
    icon: <Droplets className="w-3.5 h-3.5" />,
  },
  {
    id: 'baptism_communion',
    label: 'Carte Baptême & Sainte Cène (12 Mois)',
    shortLabel: 'Baptême & Cène',
    category: 'card',
    icon: <Wine className="w-3.5 h-3.5" />,
  },
  {
    id: 'attestation_membre',
    label: 'Attestation de Membre & Fidélité',
    shortLabel: 'Attestation Membre',
    category: 'attestation',
    icon: <FileText className="w-3.5 h-3.5" />,
  },
  {
    id: 'attestation_bapteme',
    label: 'Attestation Officielle de Baptême',
    shortLabel: 'Attestation Baptême',
    category: 'attestation',
    icon: <Droplets className="w-3.5 h-3.5" />,
  },
  {
    id: 'attestation_dime',
    label: 'Attestation Annuelle des Dîmes & Dons',
    shortLabel: 'Attestation Dîmes',
    category: 'attestation',
    icon: <Receipt className="w-3.5 h-3.5" />,
  },
  {
    id: 'attestation_autre',
    label: 'Attestation Personnalisée / Autre Document',
    shortLabel: 'Autre Document',
    category: 'attestation',
    icon: <Edit3 className="w-3.5 h-3.5" />,
  },
];

// Normalize modern CSS color strings (e.g. oklch) to standard #rrggbb / rgba() for html2canvas 1.4 compatibility
const colorNormalizerCanvas =
  typeof document !== 'undefined' ? document.createElement('canvas') : null;
const colorNormalizerCtx = colorNormalizerCanvas
  ? colorNormalizerCanvas.getContext('2d')
  : null;

const resolveColorStringToSafe = (rawColor: string): string => {
  if (!rawColor || !/(oklch|oklab|color-mix|light-dark)/i.test(rawColor)) {
    return rawColor;
  }
  if (!colorNormalizerCtx) return '#0f172a';
  const replaced = rawColor.replace(
    /(oklch|oklab|color-mix|light-dark)\([^()]*(\([^()]*\)[^()]*)*\)/gi,
    (fnMatch) => {
      try {
        colorNormalizerCtx.fillStyle = '#0f172a';
        colorNormalizerCtx.fillStyle = fnMatch;
        return colorNormalizerCtx.fillStyle || '#0f172a';
      } catch {
        return '#0f172a';
      }
    }
  );
  return replaced;
};

export const BatchCardPrintModal: React.FC<BatchCardPrintModalProps> = ({
  isOpen,
  onClose,
  config,
  members,
  contributions: propContributions,
  initialSelectedMemberIds,
  initialDocType = 'member_card',
}) => {
  const [docType, setDocType] = useState<BatchDocumentType>(initialDocType);
  const [printMode, setPrintMode] = useState<'grouped' | 'individual'>('grouped');
  const [layoutDensity, setLayoutDensity] = useState<BatchLayoutDensity>('auto');
  const [themeKey, setThemeKey] = useState<BatchThemeKey>('gold');
  const [printFace, setPrintFace] = useState<BatchPrintFace>('front');

  // Filters for member selection
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState<
    'all' | 'baptized' | 'non_baptized' | 'actif'
  >('all');
  const [filterDepartment, setFilterDepartment] = useState<string>('all');
  const [mobilePanelOpen, setMobilePanelOpen] = useState<boolean>(true);

  // Selected Member IDs
  const [selectedIds, setSelectedIds] = useState<string[]>(() => {
    if (initialSelectedMemberIds && initialSelectedMemberIds.length > 0) {
      return initialSelectedMemberIds;
    }
    return members.slice(0, Math.min(8, members.length)).map((m) => m.id);
  });

  // Fiscal year & custom attestation fields
  const currentYear = new Date().getFullYear();
  const [fiscalYear, setFiscalYear] = useState<number>(currentYear);
  const [customDocTitle, setCustomDocTitle] = useState<string>(
    'ATTESTATION DE RECOMMANDATION PASTORALE'
  );
  const [customDocBody, setCustomDocBody] = useState<string>(
    'Nous soussignés, Direction Pastorale de {eglise}, attestons que {nom} (Matricule : {matricule}), membre du département « {departement} » ({cellule}), jouit d\'une bonne réputation chrétienne et est pleinement engagé(e) au sein de notre assemblée depuis le {date_adhesion}.'
  );
  const [includeQrOnDocs, setIncludeQrOnDocs] = useState<boolean>(true);

  // QR codes cache by memberId
  const [qrUrlsByMemberId, setQrUrlsByMemberId] = useState<Record<string, string>>({});
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportFeedback, setExportFeedback] = useState<string | null>(null);

  const sheetRefs = useRef<(HTMLDivElement | null)[]>([]);
  const printRootRef = useRef<HTMLDivElement | null>(null);

  const contributions = useMemo(
    () => propContributions || StorageService.getContributions(),
    [propContributions, isOpen]
  );

  // Sync props when reopened with new selection
  useEffect(() => {
    if (!isOpen) return;
    if (initialDocType) setDocType(initialDocType);
    if (initialSelectedMemberIds && initialSelectedMemberIds.length > 0) {
      setSelectedIds(initialSelectedMemberIds);
      setPrintMode(initialSelectedMemberIds.length === 1 ? 'individual' : 'grouped');
    }
  }, [isOpen, initialSelectedMemberIds, initialDocType]);

  // Switch default theme cleanly when picking attestation vs card
  useEffect(() => {
    const isAtt = docType.startsWith('attestation_');
    if (isAtt && themeKey === 'gold') {
      setThemeKey('pure_white');
    }
  }, [docType]);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const isAttestationDoc = docType.startsWith('attestation_');
  const departments = useMemo(
    () => Array.from(new Set(members.map((m) => m.department).filter(Boolean))),
    [members]
  );

  const filteredForSelection = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return members.filter((m) => {
      const full = `${m.firstName} ${m.lastName} ${m.matricule} ${m.cellGroup} ${m.department} ${m.phone}`.toLowerCase();
      if (q && !full.includes(q)) return false;
      if (filterDepartment !== 'all' && m.department !== filterDepartment) return false;
      if (filterCategory === 'baptized' && !m.isBaptized) return false;
      if (filterCategory === 'non_baptized' && m.isBaptized) return false;
      if (filterCategory === 'actif' && m.status !== 'actif') return false;
      return true;
    });
  }, [members, searchQuery, filterCategory, filterDepartment]);

  const selectedMembers = useMemo(
    () => members.filter((m) => selectedIds.includes(m.id)),
    [members, selectedIds]
  );

  // Compute effective items per A4 page for automatic packing on the same page
  const effectivePerPage = useMemo(() => {
    if (printMode === 'individual') {
      return layoutDensity === '1' ? 1 : isAttestationDoc ? 1 : 1;
    }
    if (layoutDensity !== 'auto') {
      const n = parseInt(layoutDensity, 10);
      return Number.isNaN(n) ? 8 : n;
    }
    // AUTO ("sur une même page"): pack cleanly depending on doc type & face
    if (!isAttestationDoc) {
      return printFace === 'both' ? 4 : 8; // 4 Recto+Verso pairs (8 cards) OR 8 single-face cards per A4 page
    }
    if (selectedMembers.length <= 2) return 2; // 1 or 2 attestations neatly stacked on 1 page
    if (selectedMembers.length <= 4) return 4; // 3-4 attestations automatically fit on ONE same A4 page (2x2)
    return 4; // 4 per A4 page for grouped attestations (or user can choose 2/page or 1/page)
  }, [printMode, layoutDensity, isAttestationDoc, printFace, selectedMembers.length]);

  const pages = useMemo(() => {
    const list =
      printMode === 'individual' ? selectedMembers.slice(0, 1) : selectedMembers;
    const chunks: Member[][] = [];
    for (let i = 0; i < list.length; i += effectivePerPage) {
      chunks.push(list.slice(i, i + effectivePerPage));
    }
    return chunks;
  }, [selectedMembers, printMode, effectivePerPage]);

  // Generate QR codes for selected members
  useEffect(() => {
    if (!isOpen || !includeQrOnDocs || selectedMembers.length === 0) return;
    let cancelled = false;

    const missing = selectedMembers.filter((m) => !qrUrlsByMemberId[m.id]);
    if (missing.length === 0) return;

    Promise.all(
      missing.map(async (m) => {
        const payload = JSON.stringify({
          app: 'GES-E-PRO',
          type: isAttestationDoc
            ? 'ATTESTATION'
            : docType === 'member_card'
            ? 'MEMBER_CARD'
            : 'BAPTISM_CERT',
          id: m.id,
          mat: m.matricule,
          name: `${m.firstName} ${m.lastName}`.trim(),
          church: config.acronym || config.churchName,
          verified: true,
        });
        try {
          const url = await QRCode.toDataURL(payload, {
            width: 140,
            margin: 1,
            errorCorrectionLevel: 'M',
          });
          return [m.id, url] as const;
        } catch {
          return [m.id, ''] as const;
        }
      })
    ).then((entries) => {
      if (cancelled) return;
      setQrUrlsByMemberId((prev) => {
        const next = { ...prev };
        for (const [id, url] of entries) {
          if (url) next[id] = url;
        }
        return next;
      });
    });

    return () => {
      cancelled = true;
    };
  }, [isOpen, includeQrOnDocs, selectedMembers, docType, isAttestationDoc, config.acronym, config.churchName, qrUrlsByMemberId]);

  if (!isOpen) return null;

  const activeTheme = HEX_THEMES[themeKey] || HEX_THEMES.pure_white;

  const showExportToast = (msg: string) => {
    setExportFeedback(msg);
    setTimeout(() => {
      setExportFeedback((prev) => (prev === msg ? null : prev));
    }, 4500);
  };

  const handleToggleMember = (id: string) => {
    if (printMode === 'individual') {
      setSelectedIds([id]);
      return;
    }
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectIndividualMember = (id: string) => {
    setPrintMode('individual');
    setSelectedIds([id]);
    setLayoutDensity('1');
  };

  const handleSelectAllFiltered = () => {
    setPrintMode('grouped');
    const filteredIds = filteredForSelection.map((m) => m.id);
    const allFilteredSelected =
      filteredIds.length > 0 && filteredIds.every((id) => selectedIds.includes(id));

    if (allFilteredSelected) {
      setSelectedIds((prev) => prev.filter((id) => !filteredIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...filteredIds])));
    }
  };

  const handleClearSelection = () => {
    setSelectedIds([]);
  };

  const handlePrint = () => {
    window.print();
  };

  const captureSheetToPngDataUrl = async (sheetEl: HTMLDivElement): Promise<string> => {
    const canvas = await html2canvas(sheetEl, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      logging: false,
      onclone: (clonedDoc, clonedEl) => {
        // Strip no-print overlays from captured image
        clonedEl.querySelectorAll('.no-print').forEach((n) => n.remove());
        // Sanitize any oklch/oklab/color-mix styles to safe rgb/hex for html2canvas 1.4
        const view = clonedDoc.defaultView;
        const nodes = [clonedEl, ...Array.from(clonedEl.querySelectorAll<HTMLElement>('*'))];
        for (const node of nodes) {
          if (!view) break;
          const cs = view.getComputedStyle(node);
          const colorProps = [
            ['color', cs.color],
            ['backgroundColor', cs.backgroundColor],
            ['borderTopColor', cs.borderTopColor],
            ['borderRightColor', cs.borderRightColor],
            ['borderBottomColor', cs.borderBottomColor],
            ['borderLeftColor', cs.borderLeftColor],
            ['outlineColor', cs.outlineColor],
          ] as const;
          for (const [prop, val] of colorProps) {
            if (val && /(oklch|oklab|color-mix|light-dark)/i.test(val)) {
              (node.style as any)[prop] = resolveColorStringToSafe(val);
            }
          }
          if (cs.backgroundImage && /(oklch|oklab|color-mix)/i.test(cs.backgroundImage)) {
            node.style.backgroundImage = resolveColorStringToSafe(cs.backgroundImage);
          }
          if (cs.boxShadow && /(oklch|oklab|color-mix)/i.test(cs.boxShadow)) {
            node.style.boxShadow = 'none';
          }
        }
      },
    });
    return canvas.toDataURL('image/png');
  };

  const triggerDownloadUrl = (href: string, filename: string) => {
    const a = document.createElement('a');
    a.href = href;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleDownloadSinglePagePng = async (pageIndex: number) => {
    const el = sheetRefs.current[pageIndex];
    if (!el) return;
    try {
      setIsExporting(true);
      const dataUrl = await captureSheetToPngDataUrl(el);
      const docSlug = DOC_TYPE_OPTIONS.find((d) => d.id === docType)?.shortLabel || 'Document';
      const safeName = docSlug.replace(/[^a-zA-Z0-9]+/g, '_');
      triggerDownloadUrl(
        dataUrl,
        `${safeName}_${config.acronym || 'EGLISE'}_Page_${pageIndex + 1}.png`
      );
      showExportToast(`Page ${pageIndex + 1} téléchargée en image PNG haute définition !`);
    } catch (err) {
      console.error('PNG page export failed:', err);
      showExportToast(
        'Astuce : utilisez « Télécharger Document (.html) » ou « Imprimer / Enregistrer PDF ».'
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadAllPagesPng = async () => {
    if (pages.length === 0) return;
    try {
      setIsExporting(true);
      const docSlug = DOC_TYPE_OPTIONS.find((d) => d.id === docType)?.shortLabel || 'Document';
      const safeName = docSlug.replace(/[^a-zA-Z0-9]+/g, '_');
      for (let i = 0; i < pages.length; i++) {
        const el = sheetRefs.current[i];
        if (!el) continue;
        const dataUrl = await captureSheetToPngDataUrl(el);
        triggerDownloadUrl(
          dataUrl,
          `${safeName}_${config.acronym || 'EGLISE'}_Page_${i + 1}_sur_${pages.length}.png`
        );
        if (i < pages.length - 1) {
          await new Promise((r) => setTimeout(r, 250));
        }
      }
      showExportToast(
        `${pages.length} page(s) téléchargée(s) avec succès en format PNG !`
      );
    } catch (err) {
      console.error('Batch PNG export failed:', err);
      showExportToast('Utilisez « Document Complet (.html) » ou « Imprimer Directement ».');
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadPrintableHtml = () => {
    if (!printRootRef.current || pages.length === 0) return;
    const cloned = printRootRef.current.cloneNode(true) as HTMLElement;
    cloned.querySelectorAll('.no-print').forEach((n) => n.remove());

    const docLabel = DOC_TYPE_OPTIONS.find((d) => d.id === docType)?.label || 'Impression A4';
    const htmlContent = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <title>${docLabel} - ${config.churchName}</title>
  <style>
    @page { size: A4 portrait; margin: 8mm; }
    * { box-sizing: border-box; font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; }
    body { margin: 0; padding: 16px; background: #e2e8f0; color: #0f172a; }
    .toolbar { max-width: 210mm; margin: 0 auto 14px; background: #0f172a; color: #fff; padding: 12px 16px; border-radius: 12px; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .toolbar button { background: #f59e0b; color: #0f172a; border: none; padding: 8px 16px; border-radius: 8px; font-weight: 800; cursor: pointer; }
    .batch-a4-sheet { width: 210mm; min-height: 297mm; margin: 0 auto 20px; background: #fff; padding: 10mm; border-radius: 8px; box-shadow: 0 10px 25px rgba(0,0,0,0.15); page-break-after: always; break-after: page; }
    .batch-a4-sheet:last-child { page-break-after: auto; break-after: auto; }
    .grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
    .grid-1 { display: grid; grid-template-columns: 1fr; gap: 14px; }
    @media print {
      body { background: #fff; padding: 0; }
      .toolbar { display: none !important; }
      .batch-a4-sheet { margin: 0; box-shadow: none; border-radius: 0; padding: 4mm; width: 100%; min-height: auto; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <div>
      <strong>${config.churchName}</strong> — ${docLabel} (${pages.length} page(s) A4)
    </div>
    <button onclick="window.print()">Imprimer / Enregistrer PDF</button>
  </div>
  ${cloned.innerHTML}
</body>
</html>`;

    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const docSlug = DOC_TYPE_OPTIONS.find((d) => d.id === docType)?.shortLabel || 'Planche';
    triggerDownloadUrl(
      url,
      `${docSlug.replace(/[^a-zA-Z0-9]+/g, '_')}_${config.acronym || 'EGLISE'}_${new Date().toISOString().slice(0, 10)}.html`
    );
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showExportToast('Document complet (.html) téléchargé — prêt à imprimer ou convertir en PDF !');
  };

  // Compute annual tithing total for a member
  const getMemberYearContributions = (m: Member) => {
    const items = contributions.filter((c) => {
      const matchM =
        c.memberId === m.id ||
        (c.donorName &&
          `${m.firstName} ${m.lastName}`.toLowerCase() === c.donorName.toLowerCase());
      return matchM && c.date && c.date.startsWith(`${fiscalYear}`);
    });
    const total = items.reduce((sum, item) => sum + item.amount, 0);
    return { count: items.length, total };
  };

  const interpolateCustomBody = (template: string, m: Member) => {
    return template
      .replace(/\{nom\}/gi, `${m.firstName} ${m.lastName}`)
      .replace(/\{matricule\}/gi, m.matricule)
      .replace(/\{departement\}/gi, m.department || 'Assemblée Générale')
      .replace(/\{cellule\}/gi, (m.cellGroup || 'Assemblée Principale').split(' - ')[0])
      .replace(/\{telephone\}/gi, m.phone || 'Non renseigné')
      .replace(/\{date_adhesion\}/gi, formatDate(m.joinDate))
      .replace(/\{date_bapteme\}/gi, formatDate(m.baptismDate || m.joinDate))
      .replace(/\{eglise\}/gi, config.churchName)
      .replace(/\{pasteur\}/gi, config.leadPastor || 'Le Pasteur Principal');
  };

  // Render a single Front or Back Card (CR80 / Massicot format)
  const renderCardFace = (member: Member, face: 'front' | 'back') => {
    const qrUrl = qrUrlsByMemberId[member.id];
    const isBaptismType = docType === 'baptism_simple' || docType === 'baptism_communion';

    if (face === 'back') {
      return (
        <div
          style={{
            width: '85.6mm',
            height: '54mm',
            boxSizing: 'border-box',
            background: activeTheme.cardBackground,
            color: activeTheme.cardText,
            border: `1.5px solid ${activeTheme.borderHex}`,
            borderRadius: '8px',
            padding: '7px 9px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              borderBottom: `1px solid ${activeTheme.borderHex}44`,
              paddingBottom: '3px',
              textAlign: 'center',
              fontSize: '7px',
              fontStyle: 'italic',
              color: activeTheme.accentHex,
            }}
          >
            {docType === 'baptism_communion'
              ? '« Faites ceci en mémoire de moi » — 1 Cor. 11:24'
              : '« Car nous formons un seul corps en Christ » — Rom. 12:5'}
          </div>

          {docType === 'baptism_communion' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '7px',
                  fontWeight: 700,
                  color: activeTheme.accentHex,
                }}
              >
                <span>REGISTRE SAINTE CÈNE {fiscalYear}</span>
                <span>12 MOIS</span>
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(4, 1fr)',
                  gap: '2px',
                }}
              >
                {COMMUNION_MONTHS.map((m, idx) => (
                  <div
                    key={idx}
                    style={{
                      border: `1px solid ${activeTheme.borderHex}55`,
                      borderRadius: '3px',
                      backgroundColor: activeTheme.subBoxBg,
                      padding: '2px',
                      textAlign: 'center',
                      minHeight: '18px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '5.5px',
                        fontWeight: 800,
                        color: activeTheme.accentHex,
                      }}
                    >
                      {m}
                    </span>
                    <span style={{ fontSize: '5px', color: activeTheme.mutedText }}>
                      Visa: ....
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px', flex: 1, padding: '4px 0' }}>
              <div
                style={{
                  flex: 1,
                  fontSize: '7px',
                  lineHeight: 1.35,
                  backgroundColor: activeTheme.subBoxBg,
                  border: `1px solid ${activeTheme.borderHex}44`,
                  borderRadius: '5px',
                  padding: '6px',
                  color: activeTheme.mutedText,
                }}
              >
                <strong style={{ color: activeTheme.accentHex, display: 'block', marginBottom: '2px' }}>
                  Engagement & Appartenance :
                </strong>
                Certifie que <strong>{member.firstName} {member.lastName}</strong> ({member.matricule})
                est membre reconnu(e) de <strong>{config.churchName}</strong>. En cas de perte, prière de contacter le secrétariat ({config.phone}).
              </div>
              {includeQrOnDocs && qrUrl && (
                <div
                  style={{
                    backgroundColor: '#ffffff',
                    padding: '3px',
                    borderRadius: '4px',
                    flexShrink: 0,
                  }}
                >
                  <img src={qrUrl} alt="QR" style={{ width: '44px', height: '44px', display: 'block' }} />
                </div>
              )}
            </div>
          )}

          <div
            style={{
              borderTop: `1px solid ${activeTheme.borderHex}44`,
              paddingTop: '3px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '6.5px',
              color: activeTheme.mutedText,
              gap: '6px',
            }}
          >
            <span style={{ lineHeight: 1.2 }}>{config.churchName}</span>
            {member.signatureUrl ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
                <span>Titulaire :</span>
                <div
                  style={{
                    height: '15px',
                    width: '48px',
                    backgroundColor: '#ffffff',
                    borderRadius: '2px',
                    padding: '1px 3px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <img
                    src={member.signatureUrl}
                    alt="Signature"
                    style={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }}
                  />
                </div>
              </div>
            ) : (
              <span style={{ flexShrink: 0 }}>Sign. Titulaire : ...............</span>
            )}
          </div>
        </div>
      );
    }

    // FRONT FACE
    return (
      <div
        style={{
          width: '85.6mm',
          height: '54mm',
          boxSizing: 'border-box',
          background: activeTheme.cardBackground,
          color: activeTheme.cardText,
          border: `1.5px solid ${activeTheme.borderHex}`,
          borderRadius: '8px',
          padding: '7px 9px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          overflow: 'hidden',
        }}
      >
        {/* Top Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: `1px solid ${activeTheme.borderHex}44`,
            paddingBottom: '4px',
            gap: '6px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px', minWidth: 0 }}>
            <div
              style={{
                width: '20px',
                height: '20px',
                borderRadius: '4px',
                backgroundColor: '#ffffff',
                border: `1px solid ${activeTheme.borderHex}77`,
                padding: '1px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              {config.logoUrl ? (
                <img
                  src={config.logoUrl}
                  alt={config.acronym}
                  style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                />
              ) : (
                <Cross style={{ width: '12px', height: '12px', color: '#d97706' }} />
              )}
            </div>
            <div style={{ minWidth: 0 }}>
              <span
                style={{
                  fontWeight: 900,
                  fontSize: '9px',
                  textTransform: 'uppercase',
                  color: activeTheme.accentHex,
                  lineHeight: 1.05,
                  display: 'block',
                }}
              >
                {config.acronym || 'GES-E-PRO'}
              </span>
              <span
                style={{
                  fontSize: '6.5px',
                  color: activeTheme.mutedText,
                  lineHeight: 1.15,
                  display: 'block',
                }}
              >
                {config.churchName}
              </span>
            </div>
          </div>
          <span
            style={{
              fontSize: '7.5px',
              fontFamily: 'monospace',
              fontWeight: 800,
              color: activeTheme.accentHex,
              flexShrink: 0,
            }}
          >
            {member.matricule}
          </span>
        </div>

        {/* Body */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '7px', flex: 1, padding: '3px 0' }}>
          <div
            style={{
              width: '50px',
              height: '60px',
              borderRadius: '6px',
              overflow: 'hidden',
              border: `1.5px solid ${activeTheme.borderHex}`,
              backgroundColor: activeTheme.subBoxBg,
              flexShrink: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {member.photoUrl ? (
              <img
                src={member.photoUrl}
                alt={`${member.firstName} ${member.lastName}`}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              <span style={{ fontSize: '12px', fontWeight: 800, color: activeTheme.accentHex }}>
                {member.firstName.charAt(0)}
                {member.lastName.charAt(0)}
              </span>
            )}
          </div>

          <div style={{ flex: 1, minWidth: 0, fontSize: '7px', color: activeTheme.mutedText, lineHeight: 1.35 }}>
            <span
              style={{
                fontSize: '6px',
                fontWeight: 800,
                textTransform: 'uppercase',
                color: activeTheme.accentHex,
                display: 'block',
              }}
            >
              {isBaptismType ? 'CERTIFICAT DE BAPTÊME' : 'CARTE DE MEMBRE'}
            </span>
            <h4
              style={{
                fontWeight: 800,
                color: activeTheme.cardText,
                fontSize: '9.5px',
                margin: '1px 0 2px',
                lineHeight: 1.15,
              }}
            >
              {member.firstName} {member.lastName}
            </h4>
            {!isBaptismType ? (
              <>
                <div>
                  Dép : <strong style={{ color: activeTheme.cardText }}>{member.department}</strong>
                </div>
                <div>
                  Cellule :{' '}
                  <strong style={{ color: activeTheme.cardText }}>
                    {(member.cellGroup || '').split(' - ')[0]}
                  </strong>
                </div>
                <div style={{ color: activeTheme.accentHex, fontFamily: 'monospace', fontWeight: 700 }}>
                  Tél : {member.phone || '-'}
                </div>
              </>
            ) : (
              <>
                <div>
                  Baptisé(e) le :{' '}
                  <strong style={{ color: activeTheme.accentHex }}>
                    {formatDate(member.baptismDate || member.joinDate)}
                  </strong>
                </div>
                <div>
                  Lieu :{' '}
                  <strong style={{ color: activeTheme.cardText }}>
                    {member.baptismLocation || 'Temple Central'}
                  </strong>
                </div>
                <div style={{ color: activeTheme.accentHex }}>
                  Pst : {member.baptismOfficiant || config.leadPastor}
                </div>
              </>
            )}
          </div>

          {includeQrOnDocs && qrUrl && (
            <div
              style={{
                backgroundColor: '#ffffff',
                padding: '2px',
                borderRadius: '4px',
                flexShrink: 0,
                border: '1px solid #cbd5e1',
              }}
            >
              <img src={qrUrl} alt="QR" style={{ width: '40px', height: '40px', display: 'block' }} />
            </div>
          )}
        </div>

        {/* Bottom Bar */}
        <div
          style={{
            borderTop: `1px solid ${activeTheme.borderHex}44`,
            paddingTop: '3px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '6px',
            color: activeTheme.mutedText,
          }}
        >
          {(() => {
            const cardStamp =
              config.stampUrl ||
              SignatureService.resolveRoleStamp('pasteur', config, { collaboratorName: config.leadPastor });
            const cardSig =
              SignatureService.resolveRoleSignature('pasteur', config, config.leadPastor);
            return (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  {cardStamp && (
                    <img
                      src={cardStamp}
                      alt="Sceau"
                      style={{
                        width: '16px',
                        height: '16px',
                        objectFit: 'contain',
                        backgroundColor: 'rgba(255,255,255,0.9)',
                        borderRadius: '999px',
                        padding: '1px',
                      }}
                    />
                  )}
                  <span>Sceau de l'Église</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  {cardSig && (
                    <div
                      style={{
                        height: '14px',
                        backgroundColor: '#ffffff',
                        borderRadius: '2px',
                        padding: '1px 3px',
                        display: 'flex',
                        alignItems: 'center',
                      }}
                    >
                      <img
                        src={cardSig}
                        alt="Signature"
                        style={{ maxHeight: '100%', maxWidth: '40px', objectFit: 'contain' }}
                      />
                    </div>
                  )}
                  <span style={{ fontStyle: 'italic' }}>
                    {config.leadPastor ? config.leadPastor.split(' ')[0] : 'Direction'}
                  </span>
                </div>
              </>
            );
          })()}
        </div>
      </div>
    );
  };

  // Render an Attestation / Certificate Document (scales cleanly for 1/page, 2/page, or 4/page)
  const renderAttestationCard = (member: Member, perPage: number) => {
    const qrUrl = qrUrlsByMemberId[member.id];
    const compact = perPage >= 4;
    const fullPage = perPage === 1;
    const tithingInfo = docType === 'attestation_dime' ? getMemberYearContributions(member) : null;

    let heading = 'ATTESTATION OFFICIELLE DE MEMBRE';
    let subHeading = `Réf : ATT-${fiscalYear}-${member.matricule}`;
    let bodyParagraph = `Nous soussignés, Direction Pastorale de ${config.churchName}, attestons que M./Mme/Mlle ${member.firstName} ${member.lastName} (Matricule : ${member.matricule}) est membre actif(ve) et reconnu(e) de notre assemblée depuis le ${formatDate(member.joinDate)}. Il/Elle sert fidèlement au sein du département « ${member.department} » (Cellule : ${(member.cellGroup || 'Assemblée Principale').split(' - ')[0]}).`;
    let verseText = '« Car, comme nous avons plusieurs membres dans un seul corps, ainsi nous formons un seul corps en Christ. » — Romains 12:4-5';

    if (docType === 'attestation_bapteme') {
      heading = 'ATTESTATION DE BAPTÊME PAR IMMERSION';
      subHeading = `Registre Baptêmes • ${member.matricule}`;
      bodyParagraph = member.isBaptized
        ? `Nous certifions devant Dieu et devant l'Église que ${member.firstName} ${member.lastName} a confessé publiquement sa foi en Jésus-Christ et a reçu le Saint Baptême par immersion le ${formatDate(member.baptismDate || member.joinDate)} à ${member.baptismLocation || 'Temple Central'}, officié par ${member.baptismOfficiant || config.leadPastor || 'le Pasteur Principal'}.`
        : `Document préparatoire d'engagement et d'attestation pour ${member.firstName} ${member.lastName} (${member.matricule}) auprès de l'assemblée ${config.churchName}.`;
      verseText = '« Allez, faites de toutes les nations des disciples, les baptisant au nom du Père, du Fils et du Saint-Esprit. » — Matthieu 28:19';
    } else if (docType === 'attestation_dime' && tithingInfo) {
      heading = `ATTESTATION ANNUELLE DES DÎMES & DONS (${fiscalYear})`;
      subHeading = `Relevé Fiscal Ecclésial • ${member.matricule}`;
      bodyParagraph = `L'église ${config.churchName} atteste avoir reçu avec gratitude de la part de ${member.firstName} ${member.lastName} (${member.matricule}), au titre de l'exercice ${fiscalYear}, un total de ${tithingInfo.count} contribution(s) s'élevant à ${formatCurrency(tithingInfo.total, config.currency)}.`;
      verseText = '« Apportez à la maison du trésor toutes les dîmes, afin qu\'il y ait de la nourriture dans ma maison. » — Malachie 3:10';
    } else if (docType === 'attestation_autre') {
      heading = customDocTitle.trim() || 'ATTESTATION OFFICIELLE';
      subHeading = `Document Officiel • ${member.matricule}`;
      bodyParagraph = interpolateCustomBody(customDocBody, member);
      verseText = `« ${config.tagline} »`;
    }

    const paperLightBg = activeTheme.isLight ? '#ffffff' : undefined;

    return (
      <div
        key={member.id}
        style={{
          background: paperLightBg || activeTheme.cardBackground,
          color: activeTheme.cardText,
          border: `2px solid ${activeTheme.borderHex}`,
          borderRadius: '10px',
          padding: fullPage ? '28px 32px' : compact ? '11px 13px' : '16px 20px',
          minHeight: fullPage ? '248mm' : compact ? '118mm' : '125mm',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          boxSizing: 'border-box',
          position: 'relative',
          width: '100%',
        }}
      >
        {/* Inner decorative border */}
        <div
          style={{
            border: `1px solid ${activeTheme.borderHex}55`,
            borderRadius: '6px',
            padding: fullPage ? '22px' : compact ? '9px 11px' : '12px 15px',
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: fullPage ? '18px' : compact ? '6px' : '10px',
          }}
        >
          {/* Header with Logo & Church Name */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottom: `1.5px solid ${activeTheme.borderHex}66`,
              paddingBottom: compact ? '6px' : '10px',
              gap: '10px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
              <div
                style={{
                  width: fullPage ? '52px' : compact ? '28px' : '38px',
                  height: fullPage ? '52px' : compact ? '28px' : '38px',
                  borderRadius: '8px',
                  backgroundColor: '#ffffff',
                  border: `1px solid ${activeTheme.borderHex}66`,
                  padding: '2px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                {config.logoUrl ? (
                  <img
                    src={config.logoUrl}
                    alt={config.acronym}
                    style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                  />
                ) : (
                  <Cross style={{ width: '20px', height: '20px', color: '#d97706' }} />
                )}
              </div>
              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    fontWeight: 900,
                    fontSize: fullPage ? '14px' : compact ? '8.5px' : '11px',
                    color: activeTheme.accentHex,
                    textTransform: 'uppercase',
                    lineHeight: 1.15,
                  }}
                >
                  {config.churchName} ({config.acronym})
                </div>
                <div
                  style={{
                    fontSize: fullPage ? '10px' : compact ? '7px' : '8.5px',
                    color: activeTheme.mutedText,
                  }}
                >
                  {config.address} • Tél : {config.phone}
                </div>
              </div>
            </div>

            <div style={{ textAlign: 'right', flexShrink: 0 }}>
              <span
                style={{
                  fontSize: fullPage ? '10px' : compact ? '7px' : '8px',
                  fontFamily: 'monospace',
                  fontWeight: 700,
                  color: activeTheme.accentHex,
                  display: 'block',
                }}
              >
                {subHeading}
              </span>
              <span
                style={{
                  fontSize: fullPage ? '10px' : compact ? '7px' : '8px',
                  color: activeTheme.mutedText,
                }}
              >
                Le {formatDate(new Date().toISOString().slice(0, 10))}
              </span>
            </div>
          </div>

          {/* Document Title */}
          <div style={{ textAlign: 'center', padding: compact ? '2px 0' : '4px 0' }}>
            <h3
              style={{
                margin: 0,
                fontFamily: 'Georgia, serif',
                fontWeight: 900,
                fontSize: fullPage ? '22px' : compact ? '11.5px' : '15px',
                letterSpacing: '0.04em',
                color: activeTheme.accentHex,
                textTransform: 'uppercase',
              }}
            >
              {heading}
            </h3>
          </div>

          {/* Member Identity + Body */}
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: compact ? '8px' : '14px',
              flex: 1,
            }}
          >
            {member.photoUrl && (
              <div
                style={{
                  width: fullPage ? '84px' : compact ? '42px' : '58px',
                  height: fullPage ? '98px' : compact ? '48px' : '68px',
                  borderRadius: '8px',
                  overflow: 'hidden',
                  border: `1.5px solid ${activeTheme.borderHex}`,
                  flexShrink: 0,
                }}
              >
                <img
                  src={member.photoUrl}
                  alt={member.firstName}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>
            )}

            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  display: 'inline-block',
                  padding: compact ? '2px 7px' : '3px 10px',
                  borderRadius: '999px',
                  backgroundColor: activeTheme.badgeBg,
                  color: activeTheme.badgeText,
                  fontSize: fullPage ? '12px' : compact ? '8px' : '10px',
                  fontWeight: 800,
                  marginBottom: compact ? '4px' : '8px',
                }}
              >
                {member.firstName} {member.lastName} • {member.matricule}
              </div>

              <p
                style={{
                  margin: 0,
                  fontSize: fullPage ? '13.5px' : compact ? '8.5px' : '10.5px',
                  lineHeight: fullPage ? 1.7 : 1.45,
                  color: activeTheme.cardText,
                  textAlign: 'justify',
                }}
              >
                {bodyParagraph}
              </p>

              <p
                style={{
                  margin: compact ? '5px 0 0' : '8px 0 0',
                  fontSize: fullPage ? '11.5px' : compact ? '7.5px' : '9px',
                  fontStyle: 'italic',
                  color: activeTheme.accentHex,
                }}
              >
                {verseText}
              </p>
            </div>
          </div>

          {/* Footer: QR + Seal + Pastor Signature */}
          <div
            style={{
              borderTop: `1px solid ${activeTheme.borderHex}44`,
              paddingTop: compact ? '5px' : '8px',
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              gap: '10px',
              fontSize: fullPage ? '10.5px' : compact ? '7px' : '8.5px',
              color: activeTheme.mutedText,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {includeQrOnDocs && qrUrl && (
                <div
                  style={{
                    backgroundColor: '#ffffff',
                    padding: '2px',
                    borderRadius: '4px',
                    border: '1px solid #cbd5e1',
                  }}
                >
                  <img
                    src={qrUrl}
                    alt="QR"
                    style={{
                      width: fullPage ? '64px' : compact ? '34px' : '44px',
                      height: fullPage ? '64px' : compact ? '34px' : '44px',
                      display: 'block',
                    }}
                  />
                </div>
              )}
              <div>
                <div style={{ fontWeight: 700, color: activeTheme.cardText }}>
                  Vérification QR Officielle
                </div>
                <div>Statut : {member.status.toUpperCase()}</div>
              </div>
            </div>

            {(() => {
              const isTithingDoc = docType === 'attestation_dime';
              const pastorSigUrl = SignatureService.resolveRoleSignature(
                'pasteur',
                config,
                config.leadPastor
              );
              const pastorStampUrl =
                config.stampUrl ||
                SignatureService.resolveRoleStamp('pasteur', config, { collaboratorName: config.leadPastor });

              if (isTithingDoc) {
                const treasurerCollab = SignatureService.resolveCollaboratorForRole('tresorier');
                const treasurerSigUrl = SignatureService.resolveRoleSignature(
                  'tresorier',
                  config,
                  treasurerCollab?.name
                );
                const treasurerStampUrl = SignatureService.resolveRoleStamp('tresorier', config, {
                  collaboratorId: treasurerCollab?.id,
                  collaboratorName: treasurerCollab?.name,
                });
                const treasurerCaption = SignatureService.getRoleStampMention('tresorier', treasurerCollab);

                return (
                  <>
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontWeight: 700, color: activeTheme.cardText, marginBottom: '2px' }}>
                        {treasurerCaption}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                        {treasurerStampUrl && (
                          <img
                            src={treasurerStampUrl}
                            alt={treasurerCaption}
                            style={{
                              width: fullPage ? '54px' : compact ? '28px' : '38px',
                              height: fullPage ? '54px' : compact ? '28px' : '38px',
                              objectFit: 'contain',
                              backgroundColor: activeTheme.isLight ? 'transparent' : 'rgba(255,255,255,0.92)',
                              borderRadius: '999px',
                              padding: activeTheme.isLight ? '0px' : '2px',
                            }}
                          />
                        )}
                        {treasurerSigUrl && (
                          <div
                            style={{
                              height: fullPage ? '36px' : compact ? '18px' : '24px',
                              backgroundColor: '#ffffff',
                              borderRadius: '4px',
                              padding: '2px 5px',
                              display: 'inline-flex',
                              alignItems: 'center',
                            }}
                          >
                            <img
                              src={treasurerSigUrl}
                              alt="Signature Trésorerie"
                              style={{ maxHeight: '100%', maxWidth: '72px', objectFit: 'contain' }}
                            />
                          </div>
                        )}
                      </div>
                      <div style={{ fontSize: compact ? '6.5px' : '8px', fontWeight: 700, marginTop: '2px' }}>
                        {treasurerCollab?.name || 'Trésorier Général'}
                      </div>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontWeight: 700, color: activeTheme.cardText }}>
                        {config.signatoryTitle || 'Le Pasteur Principal'}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '4px', marginTop: '2px' }}>
                        {pastorStampUrl && (
                          <img
                            src={pastorStampUrl}
                            alt="Sceau Direction Pastorale"
                            style={{
                              width: fullPage ? '46px' : compact ? '24px' : '34px',
                              height: fullPage ? '46px' : compact ? '24px' : '34px',
                              objectFit: 'contain',
                              backgroundColor: activeTheme.isLight ? 'transparent' : 'rgba(255,255,255,0.92)',
                              borderRadius: '999px',
                              padding: activeTheme.isLight ? '0px' : '2px',
                            }}
                          />
                        )}
                        {pastorSigUrl && (
                          <div
                            style={{
                              height: fullPage ? '38px' : compact ? '18px' : '26px',
                              backgroundColor: '#ffffff',
                              borderRadius: '4px',
                              padding: '2px 5px',
                              display: 'inline-flex',
                              alignItems: 'center',
                            }}
                          >
                            <img
                              src={pastorSigUrl}
                              alt="Signature Pasteur"
                              style={{ maxHeight: '100%', maxWidth: '82px', objectFit: 'contain' }}
                            />
                          </div>
                        )}
                      </div>
                      <div style={{ fontWeight: 700, color: activeTheme.accentHex, marginTop: '2px' }}>
                        {config.leadPastor || 'Direction Pastorale'}
                      </div>
                    </div>
                  </>
                );
              }

              return (
                <>
                  <div style={{ textAlign: 'center' }}>
                    {pastorStampUrl && (
                      <img
                        src={pastorStampUrl}
                        alt="Sceau Direction Pastorale"
                        style={{
                          width: fullPage ? '64px' : compact ? '32px' : '46px',
                          height: fullPage ? '64px' : compact ? '32px' : '46px',
                          objectFit: 'contain',
                          margin: '0 auto 2px',
                          backgroundColor: activeTheme.isLight ? 'transparent' : 'rgba(255,255,255,0.92)',
                          borderRadius: '999px',
                          padding: activeTheme.isLight ? '0px' : '2px',
                        }}
                      />
                    )}
                    <div style={{ fontSize: compact ? '6.5px' : '8px', textTransform: 'uppercase', fontWeight: 700 }}>
                      Sceau de l'Église
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 700, color: activeTheme.cardText }}>
                      {config.signatoryTitle || 'Le Pasteur Principal'}
                    </div>
                    {pastorSigUrl && (
                      <div
                        style={{
                          height: fullPage ? '42px' : compact ? '20px' : '28px',
                          backgroundColor: '#ffffff',
                          borderRadius: '4px',
                          padding: '2px 6px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          marginTop: '3px',
                        }}
                      >
                        <img
                          src={pastorSigUrl}
                          alt="Signature Pasteur"
                          style={{ maxHeight: '100%', maxWidth: '90px', objectFit: 'contain' }}
                        />
                      </div>
                    )}
                    <div style={{ fontWeight: 700, color: activeTheme.accentHex, marginTop: '2px' }}>
                      {config.leadPastor || 'Direction Pastorale'}
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div
      id="midf-batch-print-overlay"
      onClick={onClose}
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 animate-in fade-in"
    >
      <div
        id="midf-batch-print-modal-shell"
        onClick={(e) => e.stopPropagation()}
        className="relative bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl w-full max-w-[96vw] xl:max-w-[1440px] max-h-[94vh] my-auto flex flex-col overflow-hidden text-slate-100"
      >
        {/* Top Header Bar */}
        <div className="px-4 sm:px-6 py-3.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-3 flex-wrap no-print shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center shrink-0">
              <Printer className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-white flex items-center gap-2 flex-wrap">
                <span>Impression & Téléchargement — Cartes, Baptêmes & Attestations</span>
                <span className="text-[11px] bg-amber-500/20 text-amber-300 font-bold px-2.5 py-0.5 rounded-full border border-amber-500/30">
                  {printMode === 'individual'
                    ? selectedMembers.length > 0
                      ? '1 membre (Individuel)'
                      : '0 sélectionné'
                    : `${selectedMembers.length} membre(s) • ${pages.length} page(s) A4`}
                </span>
              </h2>
              <p className="text-[11px] text-slate-400">
                Sélectionnez les membres concernés : mise en page automatique sur une même page, téléchargement ou impression directe
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setMobilePanelOpen((v) => !v)}
              className="lg:hidden px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              {mobilePanelOpen ? (
                <ChevronUp className="w-4 h-4 text-amber-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-amber-400" />
              )}
              <span>{mobilePanelOpen ? 'Masquer sélection' : 'Sélection & Options'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadAllPagesPng}
              disabled={selectedMembers.length === 0 || isExporting}
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50"
              title="Télécharger chaque page A4 préparée en image PNG haute qualité"
            >
              {isExporting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>
                Télécharger {pages.length > 1 ? `les ${pages.length} Pages (PNG)` : 'la Page (PNG)'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPrintableHtml}
              disabled={selectedMembers.length === 0}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50"
              title="Télécharger un fichier document complet regroupant toutes les pages prêtes à imprimer ou sauvegarder"
            >
              <FileCode className="w-4 h-4" />
              <span>Télécharger Document Complet</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              disabled={selectedMembers.length === 0}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center gap-1.5 shadow-md shadow-amber-500/20 cursor-pointer disabled:opacity-50"
              title="Lancer l'impression directe ou enregistrer au format PDF"
            >
              <Printer className="w-4 h-4 stroke-[2.5]" />
              <span>Imprimer Directement</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              title="Fermer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Toast Feedback */}
        {exportFeedback && (
          <div className="px-5 py-2 bg-emerald-700 text-white text-xs font-bold flex items-center justify-between border-b border-emerald-500 no-print shrink-0">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{exportFeedback}</span>
            </div>
            <button
              type="button"
              onClick={() => setExportFeedback(null)}
              className="p-0.5 rounded hover:bg-black/15 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Main Body: Left Controls & Member Selector | Right Live A4 Pages Preview */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
          {/* LEFT PANEL: Document Type, Layout, Member Checkboxes */}
          <aside
            className={`${
              mobilePanelOpen ? 'flex' : 'hidden lg:flex'
            } w-full lg:w-[400px] xl:w-[430px] shrink-0 bg-slate-950/90 border-b lg:border-b-0 lg:border-r border-slate-800 flex-col max-h-[48vh] lg:max-h-none overflow-hidden no-print`}
          >
            <div className="p-4 space-y-3.5 overflow-y-auto flex-1 text-xs">
              {/* 1. Mode: Groupé vs Individuel */}
              <div className="p-2.5 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                  1. Mode d'impression
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setPrintMode('grouped');
                      setLayoutDensity('auto');
                    }}
                    className={`py-2 px-2.5 rounded-xl font-bold flex items-center justify-center gap-1.5 border cursor-pointer transition-all ${
                      printMode === 'grouped'
                        ? 'bg-amber-500 text-slate-950 border-amber-400'
                        : 'bg-slate-950 text-slate-300 border-slate-700 hover:bg-slate-800'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>Groupée (Même page)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPrintMode('individual');
                      if (selectedIds.length === 0 && members[0]) {
                        setSelectedIds([members[0].id]);
                      } else if (selectedIds.length > 1) {
                        setSelectedIds([selectedIds[0]]);
                      }
                    }}
                    className={`py-2 px-2.5 rounded-xl font-bold flex items-center justify-center gap-1.5 border cursor-pointer transition-all ${
                      printMode === 'individual'
                        ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                        : 'bg-slate-950 text-slate-300 border-slate-700 hover:bg-slate-800'
                    }`}
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Individuelle (1 membre)</span>
                  </button>
                </div>
              </div>

              {/* 2. Document Type */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                  2. Type de document (Carte, Baptême, Attestation, Autre)
                </label>
                <div className="grid grid-cols-1 gap-1">
                  {DOC_TYPE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setDocType(opt.id)}
                      className={`px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer transition-all ${
                        docType === opt.id
                          ? 'bg-amber-500/20 border-amber-400 text-amber-200 font-bold'
                          : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span className="text-amber-400 shrink-0">{opt.icon}</span>
                        <span className="truncate">{opt.label}</span>
                      </span>
                      {docType === opt.id && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom fields when Attestation Dime or Autre */}
              {docType === 'attestation_dime' && (
                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5">
                  <label className="text-[10px] font-bold uppercase text-amber-300 block">
                    Année fiscale de l'attestation
                  </label>
                  <select
                    value={fiscalYear}
                    onChange={(e) => setFiscalYear(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-bold"
                  >
                    {[currentYear, currentYear - 1, currentYear - 2].map((y) => (
                      <option key={y} value={y}>
                        Exercice {y}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {docType === 'attestation_autre' && (
                <div className="p-3 rounded-xl bg-slate-900 border border-amber-500/40 space-y-2">
                  <span className="text-[10px] font-black uppercase text-amber-300 block">
                    Texte personnalisé du document
                  </span>
                  <input
                    type="text"
                    value={customDocTitle}
                    onChange={(e) => setCustomDocTitle(e.target.value)}
                    placeholder="Titre du document..."
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-bold text-xs"
                  />
                  <textarea
                    rows={3}
                    value={customDocBody}
                    onChange={(e) => setCustomDocBody(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-[11px]"
                  />
                  <p className="text-[10px] text-slate-400">
                    Variables auto : <code>{'{nom}'}</code>, <code>{'{matricule}'}</code>,{' '}
                    <code>{'{departement}'}</code>, <code>{'{cellule}'}</code>,{' '}
                    <code>{'{date_adhesion}'}</code>, <code>{'{eglise}'}</code>
                  </p>
                </div>
              )}

              {/* 3. Mise en page automatique, Face & Thème */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
                    Éléments / Page A4
                  </label>
                  <select
                    value={layoutDensity}
                    onChange={(e) => setLayoutDensity(e.target.value as BatchLayoutDensity)}
                    className="w-full px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-white font-semibold"
                  >
                    <option value="auto">✨ Auto (Même page)</option>
                    <option value="1">1 / page (Grand format)</option>
                    <option value="2">2 / page (A5)</option>
                    <option value="4">4 / page (Grille 2×2)</option>
                    {!isAttestationDoc && <option value="8">8 / page (CR80 2×4)</option>}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
                    Thème visuel
                  </label>
                  <select
                    value={themeKey}
                    onChange={(e) => setThemeKey(e.target.value as BatchThemeKey)}
                    className="w-full px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-white font-semibold"
                  >
                    {(Object.keys(HEX_THEMES) as BatchThemeKey[]).map((k) => (
                      <option key={k} value={k}>
                        {HEX_THEMES[k].name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {!isAttestationDoc && (
                <div className="grid grid-cols-1 gap-2">
                  <label className="text-[10px] font-bold uppercase text-slate-400 block">
                    Face à imprimer sur la planche
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: 'front', label: 'Recto' },
                      { id: 'back', label: 'Verso' },
                      { id: 'both', label: 'Recto + Verso' },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setPrintFace(f.id as BatchPrintFace)}
                        className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border cursor-pointer ${
                          printFace === f.id
                            ? 'bg-indigo-600 text-white border-indigo-400'
                            : 'bg-slate-900 text-slate-300 border-slate-700'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <label className="inline-flex items-center gap-2 text-[11px] font-semibold text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeQrOnDocs}
                  onChange={(e) => setIncludeQrOnDocs(e.target.checked)}
                  className="rounded border-slate-600 text-amber-500"
                />
                <span>Inclure le QR Code scannable sur chaque document</span>
              </label>

              {/* 4. Sélection Interactive des Membres */}
              <div className="pt-2 border-t border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-amber-400">
                    3. Sélectionner les Membres ({selectedMembers.length}/{members.length})
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleSelectAllFiltered}
                      className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-[10px] font-bold cursor-pointer"
                    >
                      Tout cocher
                    </button>
                    {selectedIds.length > 0 && (
                      <button
                        type="button"
                        onClick={handleClearSelection}
                        className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-rose-900/60 text-slate-300 hover:text-rose-200 text-[10px] font-bold cursor-pointer"
                      >
                        Vider
                      </button>
                    )}
                  </div>
                </div>

                {/* Search + Dept */}
                <div className="flex items-center gap-1.5">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Nom, matricule, tél..."
                      className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs"
                    />
                  </div>
                  <select
                    value={filterDepartment}
                    onChange={(e) => setFilterDepartment(e.target.value)}
                    className="w-28 px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-[11px]"
                  >
                    <option value="all">Tous dép.</option>
                    {departments.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Category Filter Pills */}
                <div className="flex flex-wrap gap-1">
                  {[
                    { id: 'all', label: 'Tous' },
                    { id: 'actif', label: 'Actifs' },
                    { id: 'baptized', label: 'Baptisés' },
                    { id: 'non_baptized', label: 'Non baptisés' },
                  ].map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setFilterCategory(cat.id as any)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${
                        filterCategory === cat.id
                          ? 'bg-amber-500 text-slate-950 border-amber-400'
                          : 'bg-slate-900 text-slate-300 border-slate-800'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                {/* Interactive Member Checkbox List */}
                <div className="space-y-1.5 max-h-64 lg:max-h-72 overflow-y-auto pr-1">
                  {filteredForSelection.length === 0 ? (
                    <p className="text-center py-4 text-slate-500 text-xs">
                      Aucun membre trouvé pour ce filtre.
                    </p>
                  ) : (
                    filteredForSelection.map((m) => {
                      const isChecked = selectedIds.includes(m.id);
                      return (
                        <div
                          key={m.id}
                          onClick={() => handleToggleMember(m.id)}
                          className={`p-2 rounded-xl border flex items-center justify-between gap-2 cursor-pointer transition-all ${
                            isChecked
                              ? 'bg-amber-500/15 border-amber-500/60 text-white'
                              : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:bg-slate-800/70'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {isChecked ? (
                              <CheckSquare className="w-4 h-4 text-amber-400 shrink-0" />
                            ) : (
                              <Square className="w-4 h-4 text-slate-500 shrink-0" />
                            )}
                            <div className="min-w-0">
                              <div className="font-bold text-xs truncate">
                                {m.firstName} {m.lastName}
                              </div>
                              <div className="text-[10px] text-slate-400 truncate">
                                {m.matricule} • {m.department}
                                {m.isBaptized ? ' • Baptisé(e)' : ''}
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectIndividualMember(m.id);
                            }}
                            title="Préparer uniquement ce membre (Impression individuelle)"
                            className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-emerald-600 text-[10px] font-bold text-slate-200 hover:text-white shrink-0 cursor-pointer"
                          >
                            Individuel
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </aside>

          {/* RIGHT PANEL: Prepared A4 Pages Preview */}
          <div
            ref={printRootRef}
            id="midf-batch-print-root"
            className="flex-1 min-h-0 overflow-auto p-3 sm:p-6 bg-slate-950 space-y-6"
          >
            {pages.length === 0 ? (
              <div className="py-20 text-center text-slate-400 space-y-2 no-print">
                <Users className="w-12 h-12 mx-auto text-slate-600" />
                <p className="font-bold text-base text-slate-200">
                  Aucun membre sélectionné pour l'impression
                </p>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  Cochez un ou plusieurs membres dans la liste à gauche : l'application composera automatiquement vos pages prêtes à télécharger ou imprimer.
                </p>
              </div>
            ) : (
              pages.map((pageMembers, pageIndex) => (
                <div key={`page-${pageIndex}`} className="space-y-2">
                  {/* Per-page quick actions bar (No-Print) */}
                  <div className="max-w-[210mm] mx-auto flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs no-print">
                    <div className="flex items-center gap-2 font-bold text-slate-200">
                      <Layers className="w-4 h-4 text-amber-400" />
                      <span>
                        Page {pageIndex + 1} / {pages.length} — {pageMembers.length} membre(s) préparé(s) sur cette page
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleDownloadSinglePagePng(pageIndex)}
                        disabled={isExporting}
                        className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[11px] flex items-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Télécharger Page {pageIndex + 1} (PNG)</span>
                      </button>
                      <button
                        type="button"
                        onClick={handlePrint}
                        className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[11px] flex items-center gap-1.5 cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Imprimer</span>
                      </button>
                    </div>
                  </div>

                  {/* Actual A4 Sheet */}
                  <div
                    ref={(el) => {
                      sheetRefs.current[pageIndex] = el;
                    }}
                    className="batch-a4-sheet bg-white keep-white text-slate-900 p-5 rounded-xl shadow-2xl mx-auto"
                    style={{
                      width: '210mm',
                      minHeight: '297mm',
                      boxSizing: 'border-box',
                      backgroundColor: '#ffffff',
                      color: '#0f172a',
                    }}
                  >
                    {/* Subtle Page Info Header */}
                    <div
                      style={{
                        borderBottom: '1px solid #cbd5e1',
                        paddingBottom: '6px',
                        marginBottom: '10px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        fontSize: '10px',
                        color: '#475569',
                      }}
                    >
                      <span style={{ fontWeight: 800, color: '#0f172a', textTransform: 'uppercase' }}>
                        {config.churchName} •{' '}
                        {DOC_TYPE_OPTIONS.find((d) => d.id === docType)?.shortLabel}
                      </span>
                      <span>
                        Page {pageIndex + 1}/{pages.length} ({pageMembers.length} élément
                        {pageMembers.length > 1 ? 's' : ''})
                      </span>
                    </div>

                    {/* Grid packed on this same A4 page */}
                    {isAttestationDoc ? (
                      <div
                        className={effectivePerPage >= 4 ? 'grid-2' : 'grid-1'}
                        style={{
                          display: 'grid',
                          gridTemplateColumns:
                            effectivePerPage >= 4 ? 'repeat(2, minmax(0, 1fr))' : '1fr',
                          gap: effectivePerPage >= 4 ? '10px' : '14px',
                        }}
                      >
                        {pageMembers.map((m) => renderAttestationCard(m, effectivePerPage))}
                      </div>
                    ) : (
                      <div
                        className="grid-2"
                        style={{
                          display: 'grid',
                          gridTemplateColumns:
                            effectivePerPage === 1
                              ? '1fr'
                              : printFace === 'both'
                              ? '1fr'
                              : 'repeat(2, minmax(0, 1fr))',
                          gap: '10px',
                          justifyItems: 'center',
                        }}
                      >
                        {pageMembers.map((member) =>
                          printFace === 'both' ? (
                            /* Recto + Verso side-by-side on the SAME row & page */
                            <div
                              key={member.id}
                              style={{
                                border: '1px dashed #94a3b8',
                                padding: '5px',
                                borderRadius: '10px',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                position: 'relative',
                              }}
                            >
                              {renderCardFace(member, 'front')}
                              {renderCardFace(member, 'back')}
                            </div>
                          ) : (
                            <div
                              key={member.id}
                              style={{
                                border: '1px dashed #94a3b8',
                                padding: '4px',
                                borderRadius: '10px',
                                position: 'relative',
                              }}
                            >
                              {renderCardFace(member, printFace === 'back' ? 'back' : 'front')}
                            </div>
                          )
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
